// Original procedural shoe Foley. Short heel/body and delayed sole/tread
// transients have independent material resonances. No external sample assets.
export const shoeProfiles = {
  carpet:{length:.16,body:74,ring:128,grit:.22,tail:40,heel:0.008,toe:.058},
  wood:{length:.21,body:116,ring:348,grit:.38,tail:32,heel:.003,toe:.058},
  tile:{length:.17,body:151,ring:1150,grit:.58,tail:47,heel:.002,toe:.047},
  stone:{length:.24,body:89,ring:485,grit:.69,tail:25,heel:.005,toe:.078},
  metal:{length:.28,body:140,ring:742,grit:.43,tail:15,heel:.002,toe:.064},
};
export const shoeKey=(finish,kind="step",variant=0)=>`${finish}/${kind}/${variant}`;
const tau=Math.PI*2;
export function shoeSample(ctx,finish,kind="step",variant=0) {
  const p=shoeProfiles[finish], landing=kind==="landing";
  const duration=landing?p.length+.18:p.length;
  const clip=ctx.createBuffer(1,Math.ceil(duration*ctx.sampleRate),ctx.sampleRate);
  const data=clip.getChannelData(0);
  let seed=(1831+variant*13913+Object.keys(shoeProfiles).indexOf(finish)*481+Number(landing)*3221)>>>0;
  let slow=0, fast=0;
  const tuning=1+(variant-1)*.035;
  const strike=(t,delay,decay,attack)=>t<=delay?0:Math.min(1,(t-delay)/attack)*Math.exp(-(t-delay)*decay);
  for(let i=0;i<data.length;i++) {
    const t=i/ctx.sampleRate;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1;
    slow+=.075*(noise-slow);fast+=.47*(noise-fast);
    const heel=strike(t,0,landing?21:48,p.heel);
    const toe=strike(t,p.toe+(variant-1)*.005,52,.007);
    const resonance=strike(t,.003,p.tail,.004);
    const weight=landing? .82:1;
    const fundamental=Math.sin(tau*p.body*t*tuning+1.1*(1-Math.exp(-25*t)));
    const ring=Math.sin(tau*p.ring*t*tuning)*.69+Math.sin(tau*p.ring*1.61*t)*.31;
    let v=heel*(.43*fundamental*weight+p.grit*(.48*fast+.23*(noise-fast)))+
      resonance*ring*(finish==="metal"?.24:finish==="tile"?.13:.07)+
      toe*(.27*slow+p.grit*.32*(fast-slow));
    if(finish==="stone")v+=strike(t,.026,36,.012)*(fast-slow)*.19;
    if(landing){
      const second=strike(t,.043+variant*.007,28,.005);
      v+=second*(.24*Math.sin(tau*p.body*.83*t)+.24*fast)+.23*strike(t,0,19,.01)*Math.sin(tau*52*t);
    }
    data[i]=v*Math.min(1,t*850,(duration-t)*55);
  }
  return clip;
}
