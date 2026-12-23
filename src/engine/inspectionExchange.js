import * as T from "three";
import { oppositeGrip } from "./contact.js";

// One anatomical right hand, two uses. The exchange boundary is below the
// frustum, not an in-view visibility jump. Clock units are seconds.
export function inspectionExchangeClock() {
  let phase=0;
  function reset(){phase=0;}
  function step(active,dt,reduced=false){
    const t=Math.max(0,Math.min(.1,dt));
    if(reduced)phase=active?1:0;
    else if(active){
      phase=phase<.5?Math.min(.5,phase+.5*t/.105):Math.min(1,phase+.5*t/.145);
    }else{
      phase=phase>.5?Math.max(.5,phase-.5*t/.13):Math.max(0,phase-.5*t/.18);
    }
    const support=phase>.5||active&&phase===.5;
    return {phase,support,lower:T.MathUtils.smoothstep(phase,0,.5),
      amount:support?T.MathUtils.smoothstep(phase,.5,1):0};
  }
  return {step,reset};
}

// A sphere around the wrist is a conservative transition proxy, not a
// complete skinned mesh. At zero support weight it lies below the view.
const tan=Math.tan(29*Math.PI/180);
export function supportDrop(point,radius=.22){
  return Math.max(.72,point.y+radius+tan*(-point.z+radius)+.055);
}
export function lowerLamp(arm,lower){
  arm.position.y-=.78*lower;
  arm.position.x-=.045*lower;
  arm.position.z+=.085*lower;
  arm.rotateX(-.25*lower);
}

// Retain the last full support transform relative to the camera, NOT the
// current left wrist. On release/cancellation the left hand can pocket its
// item or start another gesture while the right hand independently retreats.
export function inspectionExchange(){
  const clock=inspectionExchangeClock(),base=new T.Matrix4(),inverse=new T.Matrix4(),
    translated=new T.Matrix4(),point=new T.Vector3();
  let cached=false;
  function reset(){clock.reset();cached=false;}
  function apply(frame,left,inspection,dt,reduced=false,cut=false){
    if(cut)reset();
    const active=!!(frame?.collect&&frame.show&&frame.contact>.94&&
      (inspection?.active??(frame.mix>0)));
    if(active){
      left.updateWorldMatrix(true,false);
      base.multiplyMatrices(oppositeGrip({...frame,mix:1}),left.matrixWorld);
      cached=true;
    }
    const state=clock.step(active,dt,reduced);
    // The old mix-driven mirror remains useful for standalone grip tests;
    // in the actual inspection view only the exchange owns this transform.
    const normal=frame?.collect?{...frame,mirror:null}:frame;
    if(!state.support||!cached){
      if(state.phase===0)cached=false;
      return {...state,frame:normal};
    }
    left.updateWorldMatrix(true,false);
    point.setFromMatrixPosition(base);
    const offset=1-state.amount;
    translated.copy(base);
    translated.elements[13]-=supportDrop(point)*offset;
    translated.elements[12]+=.12*offset;
    translated.multiply(inverse.copy(left.matrixWorld).invert());
    return {...state,frame:{...normal,mirror:translated,
      supportExchange:true,supportAmount:state.amount,supportFrozen:!active}};
  }
  return {apply,reset};
}
