export class HtnEngine {
  constructor(primitives = {}) {
    this.primitives = primitives;
    this.runId = 0;
  }

  compoundTour(tour, stepIndex) {
    const step = tour.steps[stepIndex];
    return [{ type: 'compound', name: 'prepareObservation', children: this.decompose(step) }];
  }

  decompose(step) {
    const tasks = [];
    if (step.view) tasks.push({ type: 'primitive', name: 'setView', args: [step.view] });
    if (step.routeStage) tasks.push({ type: 'primitive', name: 'traceStage', args: [step.routeStage] });
    if (step.unitId) {
      tasks.push({ type: 'primitive', name: 'selectUnit', args: [step.unitId] });
      tasks.push({ type: 'primitive', name: 'focusUnit', args: [step.unitId] });
    }
    if (step.explode) tasks.push({ type: 'primitive', name: 'explodeUnit', args: [step.unitId] });
    return tasks;
  }

  async run(plan, context = {}) {
    const runId = ++this.runId;
    for (const task of plan) {
      if (runId !== this.runId) return false;
      if (task.type === 'compound') {
        const complete = await this.run(task.children, context);
        if (!complete) return false;
      } else {
        const primitive = this.primitives[task.name];
        if (!primitive) continue;
        await primitive(...task.args, context);
        if (context.delay !== 0) await new Promise((resolve) => setTimeout(resolve, context.delay ?? 120));
        if (runId !== this.runId) return false;
      }
    }
    return true;
  }

  stop() {
    this.runId += 1;
  }
}
