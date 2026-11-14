// Concept-study model; numbers are authored design units (1 unit = 1 mm), not metrology.
export const DESIGN = Object.freeze({
  base: {x:-135,y:-90,w:270,d:180,z:-14,h:14},
  travelMm:88,
  carriageRestX:-40,
  carriageHalfWidth:27,
  railStartX:-75,
  railEndX:109,
  leftStopX:-74,
  rightStopX:96,
  carriageY:0,
  runningSpeedMmS:22,
  endClearanceMm:5
});
export const META=Object.freeze({
  id:"precision-servo-stage",
  name:"精密伺服直线滑台标定台",
  version:"1.0.0",
  category:"mechanical-instrument",
  units:"mm (visual concept dimensions, uncalibrated)",
  dimensions:{w:270,d:180,h:106},
  origin:"base center at x=0,y=0,z=0",
  states:["idle","moving","aligned","limit"],
  parameters:{
    positionMm:{type:"number",min:0,max:DESIGN.travelMm,step:0.1,default:32},
    theme:{type:"enum",values:["light","dark"],default:"light"}
  },
  ports:[
    {id:"drive-power",direction:"in",payload:"electrical-power",position:{x:-122,y:10,z:36}},
    {id:"encoder-data",direction:"out",payload:"encoder-position",position:{x:-115,y:30,z:32}}
  ],
  sourceNotes:"Original authored educational visualization; not based on measured production equipment.",
  assetSource:["model.mjs","build.mjs","live.js"],
  outputs:["precision-servo-stage-light.html","precision-servo-stage.html","precision-servo-stage.svg"]
});
export function checkedPosition(value) {
  if(typeof value!=="number"||!Number.isFinite(value)||value<0||value>DESIGN.travelMm)
    throw new RangeError("positionMm must be a finite number within 0.."+DESIGN.travelMm);
  return value;
}
export function stateAt(positionMm, targetMm=positionMm, speedMmS=0) {
  const position=checkedPosition(positionMm), target=checkedPosition(targetMm);
  if(!Number.isFinite(speedMmS)||speedMmS<0)throw new RangeError("speedMmS must be finite and >=0");
  const gap=Math.abs(target-position);
  const phase=position<=0.05||position>=DESIGN.travelMm-0.05?"limit":
    gap>0.05||speedMmS>0.05?"moving":
    Math.abs(target-44)<=0.15?"aligned":"idle";
  return Object.freeze({
    positionMm:position,targetMm:target,
    carriageX:DESIGN.carriageRestX+position,
    travelPercent:position/DESIGN.travelMm*100,
    speedMmS,
    phase,
    readout:"X "+position.toFixed(1)+" mm  ·  "+(speedMmS>0.05?"MOVE":"HOLD")+"  ·  "+phase.toUpperCase()
  });
}
export function validateTravelEnvelope() {
  const failures=[];
  for(let p=0;p<=DESIGN.travelMm;p+=.5){
    const x=stateAt(p).carriageX;
    const min=x-DESIGN.carriageHalfWidth;
    const max=x+DESIGN.carriageHalfWidth;
    if(min<=DESIGN.leftStopX+DESIGN.endClearanceMm||max>=DESIGN.rightStopX-DESIGN.endClearanceMm)
      failures.push({p,min,max});
  }
  return failures;
}
