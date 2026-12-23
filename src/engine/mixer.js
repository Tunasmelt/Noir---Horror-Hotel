// All stereo sources are spatialized before the accessibility downmix.
export function createMixer(ctx, initial){
  const master=ctx.createGain(), limiter=ctx.createDynamicsCompressor();
  master.channelCountMode="explicit";
  master.connect(limiter).connect(ctx.destination);
  limiter.attack.value=.004;
  limiter.release.value=.22;
  const channels={};
  for(const key of ["ambience","music","effects","steps","body"]){
    const bus=ctx.createGain();
    bus.connect(master);
    channels[key]=bus;
  }
  function apply(data, first=false){
    const set=(param,value)=>{
      if(first)param.value=value;
      else param.setTargetAtTime(value,ctx.currentTime,.018);
    };
    master.channelCount=data.mono?1:2;
    set(master.gain,data.muted?0:.72*data.master/100);
    for(const [name,bus] of Object.entries(channels))set(bus.gain,data[name]/100);
    set(limiter.threshold,data.night?-26:-3);
    set(limiter.knee,data.night?14:2);
    set(limiter.ratio,data.night?4:12);
  }
  apply(initial,true);
  return {channels,master,limiter,apply};
}
