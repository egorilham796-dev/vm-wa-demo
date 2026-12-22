import * as T from 'three';
import {smooth,partZ,glassShift} from './story.js';

// Each leader starts on an optical surface, the blade carrier or the mount.
// Its caption follows the projection within a bounded lane reserved for type.
const pins=[
  [0,0,0,-.96],[2,-1,0,1.64],[3,2,0,-1.08],[5,4,.74,.78],[6,-1,0,1.49]
];
const mobilePins=[[0,0,0,.96],[2,-1,0,1.64],[3,2,0,.12],[5,4,0,-.55],[6,-1,0,-1.49]];
const desktop=[[.156,.746,134],[.417,.24,155],[.509,.846,270],[.616,.319,163],[.885,.451,181]];
const portrait=[[.766,.242],[.766,.36],[.184,.598],[.184,.731],[.184,.834]];
const point=new T.Vector3();
export function projectLabel(i,camera,q,w,h,box){
  const mobile=w<=h;
  const pin=(mobile?mobilePins:pins)[i],pos=mobile?portrait[i]:desktop[i];
  const z=partZ(pin[0],q.split,q.tail,q.diagram)+(pin[1]>=0?glassShift[pin[1]]*q.diagram:.06);
  point.set(pin[2],pin[3],z).project(camera);
  box.x=(1+point.x)*.5*w;box.y=(1-point.y)*.5*h;
  box.width=mobile?Math.min(145,w*.372):pos[2];
  const x=w*pos[0]+.13*(box.x-w*pos[0]);
  const y=h*pos[1]+.07*(box.y-h*pos[1]);
  box.left=Math.max(w*.04,Math.min(w*.96-box.width,x-box.width/2));
  box.top=y-22;
  box.base=y+(box.y>y?21:-21);
  const fromLeft=mobile?i<2:i===4;
  const edge=box.left+(fromLeft?0:box.width);
  box.elbow=edge+Math.max(-w*.016,Math.min(w*.016,(box.x-edge)*.2));
  box.end=box.left+(fromLeft?box.width:0);
}
export function drawing(){
  const wrap=document.getElementById('split'),svg=wrap.querySelector('svg');
  function add(tag){
    const el=document.createElementNS(svg.namespaceURI,tag);svg.append(el);return el;
  }
  const labels=Array.from(wrap.querySelectorAll('a'),a=>{
    const line=add('path'),dot=add('circle');
    line.setAttribute('pathLength','1');line.style.strokeDasharray='1';
    dot.setAttribute('r','3');
    return {a,line,dot};
  });
  const b={};
  let last=-1;
  function update(p,camera,q,w,h){
    const alpha=smooth(.101,.118,p)*(1-smooth(.157,.171,p));
    if(last!==alpha){
      wrap.style.opacity=alpha;wrap.inert=alpha<.85;last=alpha;
    }
    if(!alpha)return;
    for(let i=0;i<labels.length;i++){
      const {a,line,dot}=labels[i];
      projectLabel(i,camera,q,w,h,b);
      const start=.106+i*.0036,show=smooth(start,start+.015,p);
      line.setAttribute('d',`M${b.x} ${b.y} L${b.elbow} ${b.base} H${b.end}`);
      line.style.strokeDashoffset=1-show;
      dot.setAttribute('cx',b.x);dot.setAttribute('cy',b.y);dot.style.opacity=show;
      a.style.width=b.width+'px';
      a.style.transform=`translate3d(${b.left}px,${b.top}px,0)`;
      const opacity=smooth(.38,1,show);
      a.style.opacity=opacity;
      if(a.inert!==(opacity<.5))a.inert=opacity<.5;
    }
  }
  function reset(){
    last=-1;
    wrap.inert=false;
    wrap.style.opacity='';
    for(const {a} of labels){
      a.inert=false;
      a.removeAttribute('style');
    }
  }
  return {update,reset};
}
