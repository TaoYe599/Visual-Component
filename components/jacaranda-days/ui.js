const MOODS = [
  ['day', 'Daylight'],
  ['golden', 'Golden hour'],
  ['night', 'After dark'],
];

const VIEWS = [
  ['overview', 'Overview'],
  ['bench', 'By the bench'],
  ['orbit', 'Slow orbit 360°'],
];

const compass = `
<svg class="compass" viewBox="0 0 24 24" aria-hidden="true">
  <circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width=".7" opacity=".55"/>
  <path d="M12 3.4v2.1M12 18.5v2.1M3.4 12h2.1M18.5 12h2.1" stroke="currentColor" stroke-width=".7" opacity=".55"/>
  <path d="M12 6.4l1.7 4.2 4.2 1.4-4.2 1.4-1.7 4.2-1.7-4.2-4.2-1.4 4.2-1.4z" fill="currentColor" opacity=".7"/>
  <circle cx="12" cy="12" r="1.4" fill="none" stroke="currentColor" stroke-width=".7"/>
</svg>`;

export function createUI({onMood, onView, onStory}) {
  const root = document.createElement('div');
  root.className = 'ui';
  root.innerHTML = `
  <div class="editorial">
    <header class="masthead-block">
      <div class="meta-line"><span>VOL. 01</span><span>SPRING</span><span>SYDNEY</span></div>
      <h1 class="masthead">SYDNEY</h1>
      <div class="issue-line">THE JACARANDA ISSUE <span class="dot">·</span> NOVEMBER</div>
      <div class="script-wrap">
        <h2 class="script">Jacaranda Days</h2>
        <svg class="script-rule" viewBox="0 0 260 12" preserveAspectRatio="none" aria-hidden="true">
          <path d="M2 8.5C48 7 118 3.2 176 4.6c26 .7 54 2.3 81 1.1" fill="none" stroke="currentColor" stroke-width="1" opacity=".55"/>
        </svg>
      </div>
      <p class="quote">“A little corner of Sydney, where spring falls softly.”</p>
    </header>

    <nav class="stories" aria-label="Stories">
      <button class="story" data-story="harbour">
        <span class="story-no">01</span>
        <span class="story-body">
          <span class="story-title">Under the jacaranda.</span>
          <span class="story-sub">A painting of the harbour, at dusk</span>
        </span>
        <span class="story-arrow" aria-hidden="true">→</span>
      </button>
      <button class="story" data-story="edit">
        <span class="story-no">02</span>
        <span class="story-body">
          <span class="story-title">Stories from the street.</span>
          <span class="story-sub">The Corner Edit — two covers</span>
        </span>
        <span class="story-arrow" aria-hidden="true">→</span>
      </button>
    </nav>

    <div class="views-block">
      <div class="label">VIEWPOINT</div>
      <div class="view-row" role="group" aria-label="Camera viewpoint">
        ${VIEWS.map(([id, label]) => `<button class="view" data-view="${id}">${label}</button>`).join('<span class="sep">/</span>')}
      </div>
    </div>

    <div class="coords">
      ${compass}
      <span class="coords-text">33.87° S <b>/</b> 151.21° E<br><em>SYDNEY COVE · GADIGAL</em></span>
    </div>

    <div class="light-block">
      <div class="label">THE LIGHT OF SYDNEY</div>
      <div class="mood-row" role="group" aria-label="Lighting mood">
        ${MOODS.map(([id, label]) => `<button class="mood" data-mood="${id}" aria-pressed="false"><i class="mood-dot"></i>${label}</button>`).join('')}
      </div>
    </div>

    <div class="hint"><span>DRAG TO EXPLORE</span><b>·</b><span>SCROLL TO ZOOM</span></div>
  </div>
  <div class="edge-note" aria-hidden="true">EST. 1862 — CORNER OF GEORGE &amp; KENT STS</div>
  <div class="vignette" aria-hidden="true"></div>
  <div class="grain" aria-hidden="true"></div>
  `;

  const moodButtons = [...root.querySelectorAll('[data-mood]')];
  const viewButtons = [...root.querySelectorAll('[data-view]')];
  const stories = [...root.querySelectorAll('[data-story]')];

  moodButtons.forEach((b) =>
    b.addEventListener('click', () => {
      moodButtons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      onMood(b.dataset.mood);
    }),
  );
  viewButtons.forEach((b) =>
    b.addEventListener('click', () => {
      viewButtons.forEach((x) => x.classList.toggle('active', x === b));
      onView(b.dataset.view);
    }),
  );
  stories.forEach((b) => b.addEventListener('click', () => onStory(b.dataset.story)));

  function setMood(id) {
    moodButtons.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.mood === id)));
  }
  function setView(id) {
    viewButtons.forEach((x) => x.classList.toggle('active', x.dataset.view === id));
  }

  return {root, setMood, setView};
}
