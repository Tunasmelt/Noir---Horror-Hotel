// Per human seat, retained across socket replacement. No permanent identity.
export function integrityGuard(limit=8) {
  const events=[];
  return (reason,now=performance.now())=>{
    while(events.length && now-events[0].at>=10000)events.shift();
    // Duplicate sequences are weaker evidence than malformed state packets.
    events.push({at:now,weight:reason==="replay"?1:3});
    return events.reduce((sum,e)=>sum+e.weight,0)>=limit*3;
  };
}

// The Silencer needs the roster and a non-colliding hidden marker. Keep
// visible entry/exit animations, but withhold settled hiding data and notes.
export function hunterView(s){
  if(!s||s.end)return s;
  return {...s,players:s.players.map(p=>{
    if(p.hunter)return p;
    if(p.hidden!=null&&!p.cover)return {
      id:p.id,role:p.role,hunter:false,bot:p.bot,hidden:-1,
      x:0,z:0,yaw:0,pitch:0,light:false,motion:"Idle",stride:0,
      captures:p.captures,rescues:p.rescues
    };
    const {note,noteTime,...actor}=p;
    return actor;
  })};
}
