import {createPortal} from "react-dom";
import {useEffect,useRef,useState,useSyncExternalStore} from "react";
import {settings,subscribe,change,defaults,ranges,actions,choices,keyName,remap,swapTouch,standardTouch} from "./settings.js";
import "./settings.css";
import {standardPad} from "./engine/gamepad.js";
const groups=[
  ["Audio", {master:"Master volume", music:"Chase music", ambience:"Weather & rooms", steps:"Footsteps & landings",effects:"Objects & alerts",body:"Breathing & heartbeat",muted:"Mute all audio",night:"Night mode · soften peaks",mono:"Mono audio"}],
  ["View & controls",{sensitivity:"Look sensitivity",invert:"Invert vertical look",fov:"Field of view",reduced:"Reduce motion & flashes"}],
  ["Controller",{gamepad:"Enable gamepad",padLook:"Stick look speed",deadZone:"Stick dead zone"}],
  ["Touch",{forcePad:"Always show touch buttons",touchOpacity:"Button opacity",touchSize:"Button height"}],
  ["Performance",{resolution:"Render resolution",adaptive:"Adaptive resolution",stats:"Show frame rate",exposure:"Exposure",particles:"Dust in Full graphics",localLights:"Room lights"}]
];
export function Settings({game,canvas}){
  const data=useSyncExternalStore(subscribe,settings);
  const [device,setDevice]=useState("");
  const [connected,setConnected]=useState(false);
  const dialog=useRef(null), trigger=useRef(null);
  function open(){
    if(document.pointerLockElement) document.exitPointerLock();
    game?.current?.input.block(true);
    setConnected(!!standardPad());
    dialog.current.showModal();
  }
  useEffect(()=>{
    function toggle(e){
      if(!game)return;
      if(e.code==="KeyM" && !e.repeat && !e.metaKey && !e.altKey && !e.ctrlKey){
        if(dialog.current.open)dialog.current.close();else trigger.current.click();
      }
    }
    const detect=()=>setConnected(!!standardPad());
    window.addEventListener("gamepadconnected",detect);
    window.addEventListener("gamepaddisconnected",detect);
    window.addEventListener("keydown",toggle);
    return ()=>{
      window.removeEventListener("keydown",toggle);
      window.removeEventListener("gamepadconnected",detect);
      window.removeEventListener("gamepaddisconnected",detect);
    };
  },[game]);
  return <>
    <button ref={trigger} className="settingsOpen" aria-label="Settings" title="Settings (M)" onClick={open}>{game?"⚙":"Settings"}</button>
    {createPortal(<dialog ref={dialog} className="settingsPanel" aria-label="Game settings"
      onClose={()=>{game?.current?.input.block(false);canvas?.current?.focus({preventScroll:true});}}>
      <div className="settingsHead"><strong>Hotel settings</strong>
        <button onClick={()=>dialog.current.close()}>Done</button></div>
      <p>{game?"Play continues while this panel is open. ":""}Preferences save on this device. Room lights and shadow changes take effect when you next enter the hotel.</p>
      {groups.map(([name,fields])=><fieldset key={name}><legend>{name}</legend>
        {Object.entries(fields).map(([k,title])=><label key={k}>
          {title}
          {ranges[k]?<>
            <input aria-label={title} type="range" min={ranges[k][0]} max={ranges[k][1]} value={data[k]} onChange={e=>change({[k]:e.target.valueAsNumber})}/>
            <output>{k==="localLights"?(data[k]||"Auto"):data[k]+(k==="fov"?"°":"%")}</output>
          </>:<input type="checkbox" checked={data[k]} onChange={e=>change({[k]:e.target.checked})}/>}
        </label>)}
        {name==="Audio" && game && <>
          <button onClick={()=>game.current?.audio.preview()}>Test desk bell</button>{" "}
          {navigator.mediaDevices?.selectAudioOutput && window.AudioContext?.prototype.setSinkId ?
            <button onClick={async()=>{
              try{const d=await navigator.mediaDevices.selectAudioOutput();
                await game.current.audio.output(d.deviceId);
                setDevice("Using "+(d.label||"selected device")+" for this session.");}
              catch{setDevice("Audio output unchanged.");}
            }}>Choose speakers</button>:<p>Use your system settings to change speakers.</p>}
          {device && <p role="status">{device}</p>}
        </>}
        {name==="Performance" && <>
          <label>Frame limit<select value={data.cap} onChange={e=>change({cap:Number(e.target.value)})}>
            {[30,45,60].map(n=><option key={n} value={n}>{n} FPS</option>)}
          </select></label>
          <label>Shadow filtering<select value={data.shadowMode} onChange={e=>change({shadowMode:e.target.value})}>
            <option value="auto">Auto</option><option value="hard">Sharp</option><option value="soft">Soft</option>
          </select></label>
        </>}
        {name==="Controller" && <>
          <p>{connected?"Standard controller detected.":"Press a controller button to connect. Some browsers require HTTPS or localhost."}</p>
          <p>Left stick or D-pad to move. Right stick to look or turn an item. A uses, B crouches, X toggles light and Y vaults. Bumpers lean. Hold RT or L3 to sprint.</p>
        </>}
        {name==="Touch" && <>
          <p>Choose what each slot does, from left to right. Occupied slots swap.</p>
          <div className="padEditor">{data.touch.map((id,i)=><select key={i} aria-label={"Touch slot "+(i+1)} value={id}
            onChange={e=>change({touch:swapTouch(data.touch,i,e.target.value)})}>
            {standardTouch.map(code=><option key={code} value={code}>{i+1} · {actions[code]}</option>)}
          </select>)}</div>
          <button onClick={()=>change({touch:data.touch.slice().reverse()})}>Reverse order</button>
        </>}
      </fieldset>)}
      <fieldset><legend>Keyboard</legend>
        <p>M opens settings. Choosing a key already in use swaps the two actions.</p>
        {Object.entries(actions).map(([id,label])=><label key={id}>{label}
          <select aria-label={label+" key"} value={data.keys[id]} onChange={e=>change({keys:remap(data.keys,id,e.target.value)})}>
            {choices.map(k=><option key={k} value={k}>{keyName(k)}</option>)}
          </select>
        </label>)}
      </fieldset>
      <p>Graphics quality is selected in the lobby. Adaptive resolution targets 45–60 FPS at the default 60 FPS limit. Fast uses simpler lighting and up to 400 pixels on the long edge. Select Lite or Full for more detail and dynamic shadows. System reduced motion always takes priority.</p>
      <button onClick={()=>{change({...defaults,quality:data.quality});}}>Reset these settings</button>
    </dialog>,document.body)}
  </>;
}
