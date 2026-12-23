const key = "noir.settings.1";
export const ranges = {
  padLook:[25,250,100], deadZone:[5,40,18],
  touchOpacity:[35,100,100], touchSize:[90,125,100],
  exposure:[75,125,100], localLights:[0,6,0],
  master:[0,100,100], music:[0,100,100], ambience:[0,100,100],
  steps:[0,100,100], effects:[0,100,100], body:[0,100,100],
  sensitivity:[25,250,100], fov:[65,85,75], resolution:[60,100,100],
};
export const actions={KeyW:"Forward",KeyA:"Left",KeyS:"Back",KeyD:"Right",ShiftLeft:"Sprint",KeyC:"Crouch",KeyQ:"Lean left",KeyR:"Lean right",KeyF:"Flashlight",KeyE:"Use",Space:"Vault"};
export const choices=[..."ABCDEFGHIJKLNOPQRSTUVWXYZ"].map(k=>"Key"+k).concat(["ShiftLeft","ShiftRight","Space"]);
export const keyName=k=>k.replace("Key","").replace("ShiftLeft","Shift").replace("ShiftRight","R Shift");
export const standardKeys=Object.fromEntries(Object.keys(actions).map(k=>[k,k]));
export function remap(keys,action,code){
  const other=Object.keys(actions).find(k=>keys[k]===code);
  return {...keys,...(other?{[other]:keys[action]}:{}),[action]:code};
}
export const standardTouch=["KeyA","KeyW","KeyS","KeyD","KeyF","KeyE","KeyQ","KeyR","ShiftLeft","KeyC","Space"];
export function swapTouch(order,i,code){
  const next=order.slice(),j=order.indexOf(code);
  if(j>=0 && i>=0 && i<order.length)[next[i],next[j]]=[next[j],next[i]];
  return next;
}
export const defaults = {
  ...Object.fromEntries(Object.entries(ranges).map(([k,v])=>[k,v[2]])),
  touch:standardTouch,gamepad:true,forcePad:false,keys:standardKeys, muted:false, mono:false, night:false, invert:false, reduced:false,
  cap:0, shadowMode:"auto",particles:true,stats:false, adaptive:true, quality:"auto"
};
export function normalize(data) {
  const result={...defaults};
  for (const k of Object.keys(result)) {
    const v=data?.[k];
    if(k==="touch" && Array.isArray(v) && v.length===standardTouch.length && standardTouch.every(id=>v.includes(id)))result.touch=v.slice();
    else if(k==="keys" && v){
      const ids=Object.keys(actions);
      if(ids.every(id=>choices.includes(v[id])) && new Set(ids.map(id=>v[id])).size===ids.length)
        result.keys=Object.fromEntries(ids.map(id=>[id,v[id]]));
    }
    else if (ranges[k] && Number.isFinite(v))
      result[k]=Math.max(ranges[k][0], Math.min(ranges[k][1], Math.round(v)));
    else if (typeof result[k]==="boolean" && typeof v==="boolean") result[k]=v;
    else if (k==="cap" && [0,30,45,60,90,120].includes(v))result.cap=v;
    else if (k==="shadowMode" && ["hard","soft","auto"].includes(v))result[k]=v;
    else if (k==="quality" && ["lite","full","auto"].includes(v)) result[k]=v;
  }
  return result;
}
function restore(){
  try {return normalize(JSON.parse(localStorage.getItem(key)));} catch {return {...defaults};}
}
let current=restore();
const listeners=new Set();
export const settings=()=>current;
export const subscribe=fn=>{listeners.add(fn); return ()=>listeners.delete(fn);};
export function change(patch){
  const previous=current;
  current=normalize({...previous,...patch});
  try {localStorage.setItem(key,JSON.stringify(current));} catch {}
  for(const fn of listeners)fn(current,previous);
}
export function motionPreference(){
  const system=matchMedia("(prefers-reduced-motion: reduce)");
  return {get matches(){return current.reduced || system.matches;}};
}
