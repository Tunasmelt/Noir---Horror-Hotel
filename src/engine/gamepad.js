// Standard Gamepad API layout. Convert to the same bounded actions as the
// keyboard. Analog values and hardware identifiers never leave this device.
export const padMap = {0:"KeyE",1:"KeyC",2:"KeyF",3:"Space",4:"KeyQ",5:"KeyR",7:"ShiftLeft",10:"ShiftLeft",12:"KeyW",13:"KeyS",14:"KeyA",15:"KeyD"};
export function stick(value,dead){
  if(!Number.isFinite(value) || Math.abs(value)<=dead)return 0;
  const scaled=Math.min(1,(Math.abs(value)-dead)/(1-dead));
  return Math.sign(value)*scaled*scaled;
}
export function controller(){
  const held=new Set();
  let slot=null, armed=false;
  function reset(){
    held.clear();slot=null;armed=false;
  }
  function poll(pad,prefs,dt,press,rotate){
    if(!prefs.gamepad || !pad || pad.connected===false || pad.mapping!=="standard"){
      reset();return;
    }
    if(slot!==pad.index){reset();slot=pad.index;}
    const dead=prefs.deadZone/100;
    const [x=0,y=0,rx=0,ry=0]=pad.axes;
    if(!armed){
      // Do not execute a held action on hot-plug, refocus or menu close.
      armed=!pad.buttons.some(b=>b.pressed) && [x,y,rx,ry].every(v=>Math.abs(v)<=dead);
      return;
    }
    const next=new Set();
    for(const id in padMap)if(pad.buttons[id]?.pressed)next.add(padMap[id]);
    const threshold=Math.max(.32,dead);
    if(Math.abs(x)>threshold)next.add(x>0?"KeyD":"KeyA");
    if(Math.abs(y)>threshold)next.add(y>0?"KeyS":"KeyW");
    for(const k of next)if(!held.has(k))press(k);
    held.clear();
    for(const k of next)held.add(k);
    const rate=prefs.padLook/100*Math.min(.1,dt);
    rotate(stick(rx,dead)*3.2,stick(ry,dead)*2.35,rate);
  }
  return {reset,poll,held};
}
export function standardPad(){
  if(typeof navigator==="undefined" || !navigator.getGamepads)return;
  try{
    for(const pad of navigator.getGamepads())
      if(pad?.connected && pad.mapping==="standard")return pad;
  }catch{ /* Browser policy may disable gamepads in embedded views. */ }
}
