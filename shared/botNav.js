// Shared AI navigation. All travel still passes through the ordinary movement
// and collision controller; this grid is only a route planner, not physics.
import { walls, solid, doors, dist } from "./world.js";
import { panelHit } from "./props.js";
import { shutterBlocks } from "./foyer.js";
import { level } from "./levels.js";

const step=.5, margin=.39;
const bounds={main:[-13.5,16,-21.5,19.5],roof:[30.5,49.5,-9.5,5.5],basement:[-46.5,-33.5,-14.5,5.5]};
const grids=new Map(), obstacles=[...walls,...solid];
// Broad phase for immutable obstacles. Keep the narrow test identical to
// the original, including the strict boundary at exactly margin metres.
const bins=new Map();
const cell=v=>Math.floor(v/2);
const key=(x,z)=>x*256+z;
for(const box of obstacles){
  const [x,z,w,h]=box;
  for(let i=cell(x-w/2-margin);i<=cell(x+w/2+margin);i++)
    for(let j=cell(z-h/2-margin);j<=cell(z+h/2+margin);j++){
      const k=key(i,j);
      if(!bins.has(k))bins.set(k,[]);
      bins.get(k).push(box);
    }
}
const empty=[];
function inside(x,z,floor){
  if(floor!=="main")return true;
  if(z>10)return Math.abs(x)<=6.5;
  return x<=13.5 || (z< -10 && x<=16);
}
function staticFree(x,z,floor){
  const [a,b,c,d]=bounds[floor];
  return x>=a&&x<=b&&z>=c&&z<=d&&inside(x,z,floor)&&
    !(bins.get(key(cell(x),cell(z)))||empty).some(([cx,cz,w,h])=>Math.abs(x-cx)<w/2+margin&&Math.abs(z-cz)<h/2+margin);
}
function grid(floor){
  if(grids.has(floor))return grids.get(floor);
  const [a,b,c,d]=bounds[floor], nodes=[], index=new Map();
  for(let x=a;x<=b;x+=step)for(let z=c;z<=d;z+=step)
    if(staticFree(x,z,floor)){const id=nodes.length;nodes.push({x,z,id});index.set(key(x/step,z/step),id);}
  const edges=nodes.map(p=>{
    const out=[];
    for(const dx of [-step,0,step])for(const dz of [-step,0,step]){
      if(!dx&&!dz)continue;
      const id=index.get(key((p.x+dx)/step,(p.z+dz)/step));
      if(id===undefined)continue;
      if(dx&&dz&&(!index.has(key((p.x+dx)/step,p.z/step))||!index.has(key(p.x/step,(p.z+dz)/step))))continue;
      if(!staticFree(p.x+dx/2,p.z+dz/2,floor))continue;
      out.push([id,Math.hypot(dx,dz)]);
    }
    return out;
  });
  const result={nodes,edges,index};grids.set(floor,result);return result;
}
// Closed doors are planned through, then opened by a legal Use. A fully
// opened leaf and the live shutter, however, are actual route obstacles.
function dynamicFree(s,x,z){
  return !shutterBlocks(s,x,z,margin)&&
    !doors.some((_,i)=>s.open[i]&&!s.swings?.[i]&&panelHit(s,i,x,z,margin));
}
export function routeClear(s,a,b){
  const floor=level(a);
  if(level(b)!==floor)return false;
  const n=Math.max(1,Math.ceil(dist(a,b)/.17));
  for(let i=1;i<=n;i++){
    const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;
    if(!staticFree(x,z,floor)||!dynamicFree(s,x,z))return false;
  }
  return true;
}
function nearest(nodes,index,p,free){
  // Only nodes within 1.65 m qualify. Retain x-major order for ties.
  let best=-1,d=Infinity;
  for(let i=Math.ceil((p.x-1.65)/step);i<=Math.floor((p.x+1.65)/step);i++)
    for(let j=Math.ceil((p.z-1.65)/step);j<=Math.floor((p.z+1.65)/step);j++){
      const id=index.get(key(i,j));
      if(id===undefined)continue;
      const n=nodes[id],cost=(p.x-n.x)**2+(p.z-n.z)**2;
      if(cost<d&&dist(n,p)<1.65&&free(n)){best=id;d=cost;}
    }
  return best;
}
// Binary heap: one entry per relaxation, stale entries discarded.
function push(heap,v){
  let i=heap.length;heap.push(v);
  while(i){const p=(i-1)>>1;if(heap[p][0]<=v[0])break;heap[i]=heap[p];i=p;}
  heap[i]=v;
}
function pop(heap){
  const top=heap[0],last=heap.pop();if(!heap.length)return top;
  let i=0;
  while(i*2+1<heap.length){
    let c=i*2+1;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;
    if(heap[c][0]>=last[0])break;heap[i]=heap[c];i=c;
  }
  heap[i]=last;return top;
}
export function botRoute(s,p,goal){
  const floor=level(p);
  if(level(goal)!==floor)return [];
  if(routeClear(s,p,goal))return [{x:goal.x,z:goal.z}];
  const {nodes,edges,index}=grid(floor);
  // Each node is visited by up to eight neighbours. Cache only within this
  // query so a moved actor or opened door affects the very next route.
  const weights=new Int8Array(nodes.length);
  function weight(n){
    if(weights[n.id])return weights[n.id];
    if(!dynamicFree(s,n.x,n.z))return weights[n.id]=-1;
    const crowded=s.players.some(q=>q.id!==p.id&&!q.out&&q.hidden==null&&dist(n,q)<.66);
    return weights[n.id]=crowded?3:1;
  }
  const free=n=>weight(n)>0;
  const from=nearest(nodes,index,p,free),to=nearest(nodes,index,goal,free);
  if(from<0||to<0)return [];
  const cost=new Float64Array(nodes.length).fill(Infinity), parent=new Int32Array(nodes.length).fill(-1), heap=[];
  cost[from]=0;push(heap,[dist(nodes[from],nodes[to]),from,0]);
  while(heap.length){
    const [,id,base]=pop(heap);
    if(base!==cost[id])continue;
    if(id===to)break;
    for(const [next,d] of edges[id]){
      const n=nodes[next];if(!free(n))continue;
      // Crowd penalty discourages all investigators choosing the same aisle.
      const crowd=weights[next]-1;
      const nextCost=base+d+crowd;
      if(nextCost>=cost[next])continue;
      cost[next]=nextCost;parent[next]=id;
      push(heap,[nextCost+dist(n,nodes[to]),next,nextCost]);
    }
  }
  if(!Number.isFinite(cost[to]))return [];
  const path=[];
  for(let i=to;i!==-1;i=parent[i])path.push(nodes[i]);
  path.reverse();
  // Compress only along geometrically valid segments, keeping door planning.
  const out=[];let at=p;
  for(let i=0;i<path.length;){
    let j=i;
    while(j+1<path.length&&routeClear(s,at,path[j+1]))j++;
    out.push(path[j]);at=path[j];i=j+1;
  }
  if(routeClear(s,at,goal))out.push({x:goal.x,z:goal.z});
  return out;
}
