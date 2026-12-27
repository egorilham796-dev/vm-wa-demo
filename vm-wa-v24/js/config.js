// World units are decimetres. x reads left to right, y is up, +z faces the visitor.
import {Vector3, Quaternion, PerspectiveCamera} from '../lib/three.module.js'
export const H=4, D=1.08, bevel=.027, R=.335, rod=.0174, gauge=.185
export const lime=0xd7f908, gap=.35
const widths=[4.45,4,3.37,1.06,4.04,4.06,3.97,1.06,4,3.83]
export const length=widths.reduce((a,b)=>a+b)+gap*9
let cursor=-length/2
export const letters=widths.map((w,i)=>{
  const x=cursor+w/2
  cursor+=w+gap
  return {x,w,id:'MOTIVATION'[i],i}
})
export const [M,O,T,I,V,A,S,L,Q,N]=letters.map(l=>l.x)
export const clamp=x=>Math.max(0,Math.min(1,x))
export const mix=(x,y,t)=>x+(y-x)*t
export function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const pin=[N+2.32,.18,3.35]
export const panel={w:4.53,h:3.3975,y:6.23,z:-.84}
export const phones=Array.from({length:16},(_,i)=>S-1.82+i*.237)
export const fills=[.118,.219,.281,.325,.405,.579,.66,.718,.825,.906]
// Cubic control points. A null control pair is a straight line. Track gaps are ballistic or actuator driven.
const pt=(x,y,z=1.03)=>new Vector3(x,y,z)
export const segments=[]
let prev=pt(M-1.69,4.588,.20), time=0
function to(p,end,a=null,b=null,kind='rail'){
  segments.push({start:time,end:p,a:prev,b:a||prev.clone().lerp(end,1/3),c:b||prev.clone().lerp(end,2/3),d:end,kind})
  time=p;prev=end
}
to(.048,pt(M-1.02,3.88),pt(M-1.3,4.588,.2),pt(M-1.373,4.524225,1.03))
to(.088,pt(M,2.53),pt(M-.62,3.15),pt(M-.31,2.53))
to(.116,pt(M+1.46,4.32),pt(M+.51,2.53),pt(M+.74,4.32))
to(.134,pt(O-1.23,2),pt(O-1.9,4.32),pt(O-1.23,3.17))
to(.159,pt(O,.77),pt(O-1.23,1.32),pt(O-.68,.77))
to(.186,pt(O+1.23,2),pt(O+.68,.77),pt(O+1.23,1.32))
to(.218,pt(T-1.60,4.49),pt(O+1.23,3.16),pt(O+1.31,4.49))
to(.255,pt(T+1.23,4.40),pt(T-.69,4.49),pt(T+.63,4.4))
to(.275,pt(I,3.31,1.47),pt(T+1.85,4.4),pt(I-.14,3.95,1.42),'fall')
to(.28,pt(I+.055,3.19,1.47),null,null,'key')
to(.309,pt(V-1.78,4.34),pt(I+.57,3.19,1.47),pt(V-2.40,4.34))
to(.35,pt(V,.82),pt(V-.72,4.34),pt(V-.8,.82))
to(.402,pt(V+1.78,4.12),pt(V+.91,.82),pt(V+.71,4.12))
to(.56,pt(A+.97,3.87),pt(A-.99,4.12),pt(A+.17,3.87))
to(.598,pt(S-2.16,4.40,.94),pt(A+1.58,3.87),pt(S-2.72,4.40,.94))
to(.615,pt(S-1.21,3.75,1.25),pt(S-1.635,4.4,.94),pt(S-1.63,4.07,1.10))
to(.653,pt(S+1.43,3.24,1.25),pt(S-.475,3.19,1.5125),pt(S+.78,3.72,1.25))
to(.678,pt(L-.14,.72,1.25),pt(S+2.25,2.63,1.25),pt(L-1,.72,1.25))
to(.687,pt(L,.72,1.25))
to(.705,pt(L,3.1,1.25),null,null,'lift')
to(.727,pt(Q-1.99,1.61,1.03),pt(L,4.95,1.25),pt(Q-2.62,2.03,1.03),'launch')
to(.735,pt(Q,.78),pt(Q-1.45,1.25),pt(Q-.98,.78))
for(let i=0;i<8;i++){
  const a=i*Math.PI/4,b=(i+1)*Math.PI/4,k=1.22*4/3*Math.tan(Math.PI/16)
  const circle=(ang,off)=>pt(Q+1.22*Math.sin(ang)+off*Math.cos(ang),2-1.22*Math.cos(ang)+off*Math.sin(ang))
  to(.735+(i+1)*.011,circle(b,0),circle(a,k),circle(b,-k),'loop')
}
to(.849,pt(N-1.36,3.98,1.6),pt(Q+1.84,.78),pt(Q+1.68,3.98,1.6))
to(.877,pt(N+1.34,.87,1.92),pt(N-.52,3.98,1.6),pt(N+.76,.87,1.85))
to(.883,pt(N+1.77,1,2.28),pt(N+1.56,.87,1.947),pt(N+1.65,.96,2.15))
to(.894,pt(pin[0],pin[1]+R,pin[2]),pt(N+2.15,1.12667,2.69167),pt(pin[0],1.12,3.14),'jump')
to(.9,pt(pin[0],.445,pin[2]),null,null,'click')

export function point(seg,t,out){
  const u=1-t
  return out.copy(seg.a).multiplyScalar(u*u*u).addScaledVector(seg.b,3*t*u*u)
    .addScaledVector(seg.c,3*t*t*u).addScaledVector(seg.d,t*t*t)
}
export function tangent(s,t,out){
  const u=1-t
  return out.copy(s.a).multiplyScalar(-u*u).addScaledVector(s.b,u*u-2*t*u)
    .addScaledVector(s.c,2*t*u-t*t).addScaledVector(s.d,t*t).normalize()
}
export const supported=s=>s.kind==='rail'||s.kind==='loop'
// Two rail centres at a fixed gauge in the track's local normal plane.
const along=new Vector3(),across=new Vector3()
export function rail(s,t,side,out){
  tangent(s,t,along)
  out.set(along.y,-along.x,0).normalize()
  across.crossVectors(out,along).normalize()
  return out.multiplyScalar(Math.sqrt((R+rod)**2-gauge**2)).addScaledVector(across,side*gauge)
}
const samples=[],n=120,up=new Vector3(),axis=new Vector3(),q=new Quaternion()
let dist=0,rotation=new Quaternion(),last=null
for(const seg of segments){
  const tmp=[]
  let cost=0
  for(let i=0;i<=n;i++){
    const t=i/n,pos=point(seg,t,pt(0,0)),ds=last?pos.distanceTo(last):0
    dist+=ds
    const speed=Math.sqrt(Math.max(.26,5.04-pos.y))
    cost+=ds/speed
    tangent(seg,t,along)
    up.set(-along.y,along.x,0).normalize()
    axis.crossVectors(up,along).normalize()
    rotation.premultiply(q.setFromAxisAngle(axis,ds/R)).normalize()
    tmp.push({pos,dist,cost,rot:rotation.clone()})
    last=pos
  }
  seg.length=tmp[n].dist-tmp[0].dist
  seg.cost=cost
  seg.startDist=tmp[0].dist
  for(let i=samples.length?1:0;i<=n;i++){
    const f=tmp[i]
    f.p=mix(seg.start,seg.end,f.cost/cost)
    samples.push(f)
  }
}
// Continuous time remapping at segment junctions for the prescribed station timings.
for(let i=0;i<segments.length;i++){
  const s=segments[i],a=segments[i-1],b=segments[i+1]
  const v=s.cost/(s.end-s.start)
  s.slope0=a?2/(1+v*(a.end-a.start)/a.cost):0
  s.slope1=b?2/(1+v*(b.end-b.start)/b.cost):0
}
export function ballAt(p,out,rot){
  p=clamp(p)
  let k=0
  while(k<segments.length-1 && p>segments[k].end)k++
  const s=segments[k],u=clamp((p-s.start)/(s.end-s.start))
  let f=u+u*(1-u)*((1-u)*(s.slope0-1)-u*(s.slope1-1))
  if(s.kind==='lift')f=1-(1-u)**1.6
  if(s.kind==='jump'||s.kind==='fall')f=u*(.52+.48*u)
  let lo=k*n,hi=lo+n
  const t=mix(s.start,s.end,f)
  while(hi-lo>1){const mid=(hi+lo)>>1;if(samples[mid].p<t)lo=mid;else hi=mid}
  const a=samples[lo],b=samples[hi],r=clamp((t-a.p)/(b.p-a.p))
  out.lerpVectors(a.pos,b.pos,r)
  if(rot)rot.slerpQuaternions(a.rot,b.rot,r)
  if(p>.95&&p<.958){
    const bounce=(p-.95)/.008
    out.y+=4*1.24*bounce*(1-bounce)
  }
  return mix(a.dist,b.dist,r)
}

// Exponential approach keeps the apparent growth continuous. Reconstruct the
// centre ray from the shifted lens, leaving the front surface clear of near.
export function approach(p,cam,out){
  if(p<=.958)return out
  const t=smooth(.958,.98,p),e=cam.projectionMatrix.elements
  out.applyMatrix4(cam.matrixWorldInverse)
  const depth=-out.z,z=depth*Math.pow((R+cam.near+.009)/depth,t)
  const aim=smooth(0,.8,t)
  return out.set(z*mix(out.x/depth,e[8]/e[0],aim),z*mix(out.y/depth,e[9]/e[5],aim),-z)
    .applyMatrix4(cam.matrixWorld)
}

// Each lens row contains target xyz, visible height there, yaw, elevation, optical centre xy, vertical FOV.
// The last three fields of each station are the HTML cue and the landscape and portrait copy zones.
const d=(x,y,h,yaw=-10,angle=13,sx=.345,sy=.54,z=.7,fov=34)=>[x,y,z,h,yaw,angle,sx,sy,fov]
const m=(x,y,h,yaw=-13,angle=14,sy=.61,z=.7,fov=40)=>[x,y,z,h,yaw,angle,.5,sy,fov]
const prod=(x,angle)=>d(x,5.36,6.44,angle,6,.655,.574,-.25,31)
const still=x=>m(x,5.46,11.05,0,5,.64,-.25,35)
export const stations=[
 [0,d(-.31,2,22.49,-4,7,.509,.58,0,29),m(-7,2,27,-60,26,.55,0,38),'intro','center','top'],
 [.046,d(M-.52,3.32,7,-13,13,.65,.6),m(M-.75,3.29,10,-24,14,.67)],
 [.087,d(M,2.38,6.26,9,10,.676,.59),m(M,2.8,10.7,3,11,.66),'graphic','left','top'],
 [.114,d(M+.4,2.9,6.41,14,12,.688,.6),m(M+1.12,3.2,10.2,6,13,.66)],
 [.144,d(O-.32,2.55,7.65,17,10,.32,.648),m(O-.38,2.36,10.8,10,9,.65)],
 [.168,d(O,2.36,7.25,6,9,.297,.622),m(O,2.37,10.85,0,8,.65),'photo','right','top'],
 [.196,d(O+.68,2.9,7.8,5,12,.3,.653),m(O+.7,2.62,10.7,-8,10,.65)],
 [.225,d(T-.5,3.68,6.41,8,19,.3,.68),m(T-.54,3.53,9.22,-13,16,.64)],
 [.257,d(T+1.13,3.76,5.38,12,22,.31,.67),m(T+1.12,3.7,8.24,-6,18,.64),'web','right','top'],
 [.281,d(I,3.38,5.7,16,23,.305,.694),m(I,3.21,8.4,14,18,.65)],
 [.31,d(V-1.55,3.24,6.1,22,17,.48),m(V-1.43,3.4,10,22,19)],
 [.35,d(V,2.4,6.84,-9,10,.56,.58),m(V,2.32,10,-13,10)],
 [.385,d(V+1.21,4.92,7.21,-14,9,.64),m(V+1.13,4.97,11,-12,10,.64)],
 [.41,prod(.17,-3),still(.17),'innova','left','top'],
 [.443,prod(.58,1),still(.58)],
 [.47,prod(1.55,-2),still(1.55),'allerhand','left','top'],
 [.503,prod(2.05,2),still(2.05)],
 [.531,prod(2.97,-1),still(2.97),'befamed','left','top'],
 [.56,prod(3.6,4),still(3.6)],
 [.573,d(4.17,5.29,6.55,10,8,.65,.57,-.1,32),m(4.17,5.31,10.91,6,8,.637,-.1,36)],
 [.595,d(S-1.19,4.21,6.34,-8,14,.65,.66),m(S-1.11,4.14,9.56,10,16,.68)],
 [.623,d(S,4.02,5.66,-12,14,.665,.652),m(S,4.06,9.24,-10,14,.68),'social','left','top'],
 [.652,d(S+.85,3.69,6.44,-8,16,.65,.665),m(S+.8,3.85,9.34,10,17,.67)],
 [.679,d(L-.41,2,6.8,-10,13,.51,.6),m(L-.3,1.57,8.53,-24,13)],
 [.701,d(L,2.69,6,-16,13,.5,.6),m(L,2.58,8.5,-27,14)],
 [.726,d(Q-.65,2.23,6.1,-12,15,.59),m(Q-.66,2.42,10,-14,17)],
 [.735,d(Q,2,6.44,0,13,.58,.555,0,36),m(Q,2,10,0,13,.625,0,48),'marketing','left','top'],
 [.757,d(Q,2,5.84,90,18,.668,.56,0,38),m(Q,2,10,90,18,.623,0,48)],
 [.779,d(Q,2,5.71,180,9,.67,.554,0,38),m(Q,2,9.88,180,9,.623,0,48)],
 [.801,d(Q,2,5.94,270,18,.667,.56,0,38),m(Q,2,10,270,18,.623,0,48)],
 [.823,d(Q,2,6.44,360,13,.58,.555,0,36),m(Q,2,10,360,13,.625,0,48)],
 [.849,d(N-1,3.1,5.84,381,24,.48,.53,1.25),m(N-.95,3.04,9.5,380,23,.55,1.25)],
 [.878,d(N+1.23,1.56,6.8,362,17,.51,.63,1.86),m(N+1.25,1.48,8.5,347,15,.54,1.9)],
 [.898,d(pin[0]-.15,1.6,5.38,344,11,.49,.62,3),m(pin[0]-.23,1.46,7.75,344,17,.62,3)],
 [.938,d(0,2,25,356,18,.477,.455,0,29),m(6,2,27,418,26,.45,0,38),'final','button','button'],
 [.97,d(0,2,24.8,357,18,.477,.456,0,29),m(6,2,27,418,26,.45,0,38)],
 [1,d(0,2,24.7,360,21,.477,.45,0,29),m(6,2,26,418,28,.45,0,38),'contact','center','center']
]
export const cues=[
 ['intro',-.1,-.05,.006,.028],['graphic',.045,.055,.107,.114],['photo',.144,.151,.192,.211],
 ['web',.215,.229,.284,.296],['innova',.389,.404,.442,.455],['allerhand',.455,.467,.503,.516],
 ['befamed',.516,.528,.561,.574],['social',.591,.598,.648,.657],['marketing',.748,.755,.805,.81],
 ['final',.902,.91,.95,.963],['contact',.98,.99,1.1,1.2]
]
export const cueAlpha=(c,p)=>smooth(c[1],c[2],p)*(1-smooth(c[3],c[4],p))
export const zone=(id,portrait)=>stations.find(s=>s[3]===id)[portrait?5:4]

// Fit a shifted lens to the set once on resize. Leave the bottom controls
// free and include the cocked plunger in the horizontal gate.
function portraitTotal(aspect,end){
  const camera=new PerspectiveCamera(50,aspect)
  const side=end?1:-1, wide=clamp((aspect-.46)/.54)
  const closer=end?0:1-smooth(.5,.67,aspect)
  const az=end?mix(76,58,wide):-mix(82,55,wide)-closer
  const pitch=end?12:mix(56,24,wide)+2*closer,rad=Math.PI/180
  const eye=camera.position.set(side*(end?31:33),end?10.1:15.8,end?mix(11,16,wide):mix(14,23,wide))
  if(closer)eye.lerp(new Vector3(M,H/2,0),.15*closer)
  const range=end?17:25
  const target=new Vector3(-Math.sin(az*rad),-Math.tan(pitch*rad),-Math.cos(az*rad))
    .normalize().multiplyScalar(range).add(eye)
  camera.lookAt(target);camera.rotateZ(side*6*rad);camera.updateMatrixWorld()
  let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity
  function include(x,y,z){
    const v=new Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse)
    left=Math.min(left,-v.x/v.z);right=Math.max(right,-v.x/v.z)
    top=Math.max(top,-v.y/v.z);bottom=Math.min(bottom,-v.y/v.z)
  }
  for(const l of letters)for(const k of [-1,1])for(const y of [0,H])
    for(const z of [-D/2,D/2])include(l.x+k*l.w/2,y,z)
  include(M-3.42,4.59,.1);include(M-1.69,4.93,.2);include(S-1.82,5,.65)
  if(end)include(...pin)
  else include(N+1.9,1,2.48)
  const focal=Math.min((end?.78:.93+.039*closer)*aspect/(right-left),(.65+.067*closer)/(top-bottom))
  const sx=(end?.46:.5)-focal*(left+right)*.5/aspect
  // On phones the headline ends near 18% and the scroll button starts near 93%.
  const sy=(end?.48:.59-.037*closer)+focal*(top+bottom)*.5
  return [...target.toArray(),range/focal,(end?360:0)+az,pitch,sx,sy,2*Math.atan(.5/focal)/rad]
}
export function cameraPath(aspect){
  const portrait=aspect<=1.1
  const rows=stations.map(([p,wide,tall])=>{
    const r=(portrait?tall:wide).slice()
    if(!portrait){
      const all=p===0||p>=.938
      r[3]*=all?1.778/aspect:Math.max(1,1.70/aspect)
      if(aspect>2&&!all)r[3]*=.97
    }else{
      if(p===0||p>=.938)return portraitTotal(aspect,p!==0)
      else r[3]*=Math.max(.90,.47/aspect)
    }
    return r
  })
  const slopes=rows.map((r,i)=>r.map((v,j)=>{
    if(!i||i===rows.length-1||j===4&&(stations[i][0]===.735||stations[i][0]===.823))return 0
    const a=(v-rows[i-1][j])/(stations[i][0]-stations[i-1][0])
    const b=(rows[i+1][j]-v)/(stations[i+1][0]-stations[i][0])
    return a*b<=0?0:2*a*b/(a+b)
  }))
  const vals=new Float64Array(9),rad=Math.PI/180
  return (p,cam)=>{
    let k=0
    while(k<rows.length-2 && p>stations[k+1][0])k++
    const span=stations[k+1][0]-stations[k][0],t=clamp((p-stations[k][0])/span)
    const ease=t*t*(3-2*t)
    for(let j=0;j<9;j++) vals[j]=mix(rows[k][j],rows[k+1][j],ease)+
      span*t*(1-t)*((1-t)*slopes[k][j]-t*slopes[k+1][j])
    const az=vals[4]*rad,el=vals[5]*rad,r=vals[3]/(2*Math.tan(vals[8]*rad*.5))
    cam.aspect=aspect;cam.fov=vals[8]
    cam.position.set(vals[0]+Math.sin(az)*r*Math.cos(el),vals[1]+r*Math.sin(el),vals[2]+Math.cos(az)*r*Math.cos(el))
    cam.lookAt(vals[0],vals[1],vals[2])
    if(p>=.735&&p<=.823)cam.userData.orbit=az
    else cam.userData.orbit=0
    if(!portrait)cam.rotateZ(rad*(6*smooth(.114,.144,p)*(1-smooth(.29,.318,p))-6*smooth(.574,.593,p)*(1-smooth(.657,.68,p))))
    if(portrait)cam.rotateZ(rad*6*(smooth(.898,.938,p)-(1-smooth(0,.046,p))))
    cam.updateProjectionMatrix()
    cam.projectionMatrix.elements[8]=1-2*vals[6]
    cam.projectionMatrix.elements[9]=2*vals[7]-1
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    cam.updateMatrixWorld()
  }
}
export const screenX=[.34,1.8,3.28]
const deploy=[.33,.438,.499],shown=[.396,.472,.533],fold=[.438,.499,.559],stowed=[.472,.533,.581]
export function screenScale(i,p){
  return smooth(deploy[i],shown[i],p)*(1-smooth(fold[i],stowed[i],p))
}
// The spindle withdraws towards the back of the studio as the panel turns.
export function panelPose(i,p,out){
  const f=screenScale(i,p),sign=p<shown[i]?1:-1
  const t=1-f,arc=(1.07*t+.15*Math.sin(Math.PI*t))*Math.PI/2
  out.x=screenX[i]+sign*1.46*t
  out.z=panel.z-Math.sin(arc)*panel.w*.53
  out.y=panel.y-4.14*(1-smooth(0,.215,f))
  out.yaw=sign*arc
  out.f=f
}


// Only the second T, lift I and N move near the orbit. Keep the other
// beds down until the camera has moved past them even in the widest shot.
const farLift=[.700,.725,.872,.902]
export const liftTimes=letters.map(({i})=>{
  if(i===6)return [.708,.738,.818,.850]
  if(i===7)return [.705,.735,.815,.847]
  if(i===9)return [.700,.732,.812,.844]
  return i===8?null:farLift
})
export function bedHeight(p,i=7){
  const t=liftTimes[i]
  return t?-5.35*smooth(t[0],t[1],p)*(1-smooth(t[2],t[3],p)):0
}
export function trackHeight(p,i){
  // The short guides transfer the ball at .735 and .823 independently of the beds.
  if(i===21)return -1.9*smooth(.735,.74,p)*(1-smooth(.85,.87,p))
  if(i>=22&&i<30)return 0
  if(i>=30)return -5.35*smooth(.7,.732,p)*(1-smooth(.812,.823,p))
  return bedHeight(p,i<15?0:7)
}
export const tableYaw=a=>a-.88*Math.sin(a)
export function rotateTable(point,yaw){
  const x=point.x-Q,z=point.z
  point.x=Q+x*Math.cos(yaw)+z*Math.sin(yaw)
  point.z=z*Math.cos(yaw)-x*Math.sin(yaw)
  return point
}
// Lower quadrant gates slide under the fixed upper guides during transfer.
export function gateAngle(i,p){
  if(i>=27&&i<=29)return -2.37*smooth(.697,.721,p)*(1-smooth(.734,.738,p))
  if(i>=22&&i<=24)return 2.37*smooth(.82,.824,p)*(1-smooth(.857,.874,p))
  return 0
}

// Travel a bounded distance along the same arc table during a pause.
export function coast(p,ds){
  if(!ds||p>=.883)return p
  let k=0
  while(k<segments.length-1&&segments[k].end<p)k++
  const s=segments[k]
  if(!supported(s))return p
  let hi=s.end
  while(segments[k+1]&&supported(segments[k+1])&&segments[k+1].kind===s.kind){
    k++;hi=segments[k].end
  }
  const target=ballAt(p,along)+ds
  let lo=p
  for(let j=0;j<17;j++){
    const mid=(lo+hi)*.5
    if(ballAt(mid,along)<target)lo=mid
    else hi=mid
  }
  return (lo+hi)*.5
}
