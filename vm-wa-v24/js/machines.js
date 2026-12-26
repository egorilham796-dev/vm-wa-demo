import * as T from '../lib/three.module.js'
import {RoundedBoxGeometry} from '../lib/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from '../lib/jsm/utils/BufferGeometryUtils.js'
import {letters,segments,point,tangent,rail,phones,panel,pin,panelPose,screenX,ballAt,smooth,clamp,fills,M,O,I,L,Q,R,lime,gateAngle,bedHeight,trackHeight,tableYaw,supported} from './config.js'
import {bodyGeometry,rods,bore} from './solids.js'
import {paint,lacquer,railAtlas,trackFinish} from './studio.js'

const pi=Math.PI,tau=2*pi
const standard=(color,roughness=.43,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness})
const unlit=color=>new T.MeshBasicMaterial({color})
const v=(x,y,z)=>new T.Vector3(x,y,z)
const oak=standard(0xffffff,.56),ink=standard(0x232321,.31,.39),edge=standard(0x4f4d49,.28,.36)
const paper=standard(0xfffefa),steel=standard(0xcdc9c1,.25,.62),black=standard(0x10100f),signal=unlit(lime)
const group=(to,x=0,y=0,z=0)=>{
  const g=new T.Group();g.position.set(x,y,z);to.add(g);return g
}
function mesh(to,geo,mat,x=0,y=0,z=0,shadows=true){
  const obj=new T.Mesh(geo,mat)
  obj.position.set(x,y,z)
  obj.castShadow=obj.receiveShadow=shadows
  to.add(obj);return obj
}
const box=(to,mat,x,y,z,w,h,d,r=.02)=>mesh(to,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),mat,x,y,z)
const cylinders=new Map()
function disc(to,mat,x,y,z,r,len,r2=r,n=32){
  if(r!==r2)return mesh(to,new T.CylinderGeometry(r,r2,len,n),mat,x,y,z)
  if(!cylinders.has(n))cylinders.set(n,new T.CylinderGeometry(1,1,1,n))
  const out=mesh(to,cylinders.get(n),mat,x,y,z)
  out.scale.set(r,len,r)
  return out
}
function bolt(to,x,y,z,size=.048){
  disc(to,steel,x,y,z,size,.026,size,16).rotation.x=pi/2
  disc(to,ink,x,y,z+.013,size*.48,.006,size*.48,6).rotation.x=pi/2
}
function hoop(to,mat,x,y,z,r,tube){
  return mesh(to,new T.TorusGeometry(r,tube,10,112),mat,x,y,z)
}
function beam(to,mat,a,b,r){
  const dir=b.clone().sub(a),mid=a.clone().lerp(b,.5)
  const o=disc(to,mat,mid.x,mid.y,mid.z,r,dir.length(),r,10)
  o.quaternion.setFromUnitVectors(v(0,1,0),dir.normalize())
  return o
}
function pipe(to,mat,points,r,sides=9){
  const path=new T.CatmullRomCurve3(points)
  return mesh(to,new T.TubeGeometry(path,points.length-1,r,sides),mat)
}
// Bake cylinder offsets before merging. Project caps from the same axis as
// their sides so a thickened end cannot detach.
function trackAttributes(geo,obj){
  const {position,normal}=geo.attributes,step=obj.userData.spacing
  const radial=new T.BufferAttribute(new Float32Array(position.count*4),4)
  const pitch=step?new T.BufferAttribute(new Float32Array(position.count*3),3):null
  const r=step?obj.scale.x:obj.userData.radius,delta=v()
  for(let j=0;j<position.count;j++){
    if(step){
      delta.set(position.getX(j),0,position.getZ(j)).applyQuaternion(obj.quaternion)
      pitch.setXYZ(j,step.x,step.y,step.z)
    }else delta.fromBufferAttribute(normal,j)
    radial.setXYZW(j,delta.x*r,delta.y*r,delta.z*r,r)
  }
  geo.setAttribute('radial',radial)
  if(pitch)geo.setAttribute('spacing',pitch)
}
// Bake static clusters by material, retaining separate frustum bounds for each machine.
function batch(g){
  g.updateMatrixWorld(true)
  const sets=new Map()
  for(const o of g.children){
    o.updateMatrix()
    let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
    if(o.userData.spacing||o.userData.radius)trackAttributes(geo,o)
    geo.applyMatrix4(o.matrix)
    if(!sets.has(o.material))sets.set(o.material,[])
    sets.get(o.material).push(geo)
  }
  g.clear()
  for(const [mat,list] of sets){
    const merged=mergeGeometries(list,false)
    merged.computeBoundingSphere()
    mesh(g,merged,mat)
  }
}
function grain(ctx,w,h){
  ctx.fillStyle='#dec09a';ctx.fillRect(0,0,w,h)
  let seed=17
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let i=0;i<460;i++){
    const x=random()*w,y=random()*h
    ctx.strokeStyle=random()>.5?'#734614':'#fff6df';ctx.globalAlpha=.05+random()*.21
    ctx.lineWidth=.3+random()*1.5
    ctx.beginPath();ctx.moveTo(x,y)
    ctx.bezierCurveTo(x+3,y+14,x-1,y+22,x,y+random()*180);ctx.stroke()
  }
}
function graphic(scene){
  const base=group(scene)
  for(const k of [-1,1]){
    const x=M+k*1.71
    box(base,oak,x,1.885,.532,.54,3.69,.18,.045)
    box(base,paper,x,1.93,.64,.36,3.43,.071,.014)
    for(const y of [.18,.24,.37])box(base,steel,x,y,.65,.562,.041,.09,.012)
    box(base,ink,x,.091,.62,.544,.138,.14,.026)
    disc(base,oak,x,3.917,.567,.061,.52,.293,6)
    disc(base,ink,x,4.219,.567,.004,.155,.087,6)
    for(const y of [.65,3.19])bolt(base,x,y,.68)
  }
  // Machined brass slide and spring-loaded striker.
  const cue=group(scene,M-2.05,4.588,.2)
  beam(cue,ink,v(-.938,0,0),v(0,0,0),.088)
  beam(cue,steel,v(-.18,0,0),v(-.064,0,0),.103)
  beam(cue,black,v(-.051,0,0),v(.022,0,0),.147)
  box(base,oak,M-2.34,4.04,.19,.94,.15,.52,.046)
  box(base,ink,M-2.62,4.36,.19,.19,.65,.34,.035)
  box(base,steel,M-1.69,4.114,.2,.327,.223,.46,.032)
  bolt(base,M-1.69,4.12,.441)
  batch(base)
  const trace=[],markers=[]
  for(let i=0;i<=120;i++){
    const t=i/60,s=segments[t<1?1:2]
    const a=point(s,t<1?t:t-1,v());a.z=1.05;trace.push(a)
    if(i%30===0){
      const g=group(scene,a.x,a.y,1.067)
      box(g,signal,0,0,0,.138,.138,.023,.008)
      box(g,black,0,0,.017,.085,.085,.013,.003)
      box(g,signal,0,0,.026,.054,.054,.009,0)
      if(i===60||i===120){
        box(g,ink,0,0,0,1.17,.012,.013,0)
        for(const dx of [-.58,.58])disc(g,signal,dx,0,0,.041,.02).rotation.x=pi/2
      }
      batch(g);markers.push(g)
    }
  }
  const line=pipe(scene,signal,trace,.034)
  const test=v()
  return (p,time)=>{
    cue.position.x=M-2.05-.32*smooth(.002,.032,p)-.038*(1-Math.cos(time*1.8))
    const d=ballAt(p,test)
    const i=p<.088?1:2,s=segments[i]
    const f=(clamp((d-s.startDist)/s.length)+i-1)*.5
    line.visible=f>0
    line.geometry.setDrawRange(0,Math.floor(f*120)*54)
    for(let j=0;j<markers.length;j++){
      markers[j].scale.setScalar(smooth(j*.25,j*.25+.034,f+.034*smooth(.115,.119,p)))
      markers[j].visible=markers[j].scale.x>.001
    }
  }
}

function lens(scene,posters){
  const base=group(scene,O,2,0)
  hoop(base,ink,0,0,.542,1.237,.116)
  hoop(base,steel,0,0,.595,1.356,.019)
  hoop(base,ink,0,0,.55,1.669,.018)
  hoop(base,steel,0,0,.551,1.713,.01)
  for(let j=0;j<120;j++){
    const a=j*tau/120,b=j%5===0
    const r=b?1.526:1.485
    box(base,ink,Math.sin(a)*r,Math.cos(a)*r,.548,b?.021:.012,b?.171:.074,.015,0).rotation.z=-a
  }
  for(let j=0;j<8;j++)bolt(base,Math.sin(j*pi/4)*1.836,Math.cos(j*pi/4)*1.836,.554)
  disc(base,black,0,0,-.34,1.153,.17).rotation.x=pi/2
  batch(base)
  const dial=paint(1024,1024,(ctx,w)=>{
    ctx.translate(w/2,w/2);ctx.fillStyle='#262420';ctx.font='500 22px sans-serif';ctx.textAlign='center'
    for(const text of ['1.4','2','2.8','4','5.6','8','11','16','22','32']){
      ctx.rotate(pi*.2);ctx.fillText(text,0,-449)
    }
  })
  const dm=unlit(0xffffff);dm.map=dial;dm.transparent=true;dm.depthWrite=false
  mesh(scene,new T.PlaneGeometry(4,4),dm,O,2,.555,false)
  const blades=[],shape=new T.Shape()
  shape.moveTo(1.09,-.19);shape.bezierCurveTo(.32,-.42,-.23,-.31,-.035,.08)
  shape.quadraticCurveTo(.57,-.028,1.06,.61);shape.quadraticCurveTo(1.23,.16,1.09,-.19)
  const geometry=new T.ExtrudeGeometry(shape,{depth:.008,bevelEnabled:false,curveSegments:14})
  geometry.translate(-1.08,0,0)
  for(let j=0;j<10;j++){
    const a=j*tau/10
    const holder=group(scene,O+1.08*Math.cos(a),2+1.08*Math.sin(a),.05+j*.012)
    holder.rotation.z=a
    blades.push(mesh(holder,geometry,standard(j%2?0x393937:0x474743,.31,.41)))
  }
  const button=disc(scene,ink,O,.397,1.04,.275,.101)
  const prints=[]
  for(let i=0;i<2;i++){
    const g=group(scene)
    box(g,paper,0,0,0,.815,.79,.027,.012)
    const mat=standard(0xece9df);mat.map=posters[i];mat.color.setRGB(.88,.86,.82)
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        diffuseColor.rgb=vec3(dot(diffuseColor.rgb,vec3(.213,.715,.072))); `)
    }
    mesh(g,new T.PlaneGeometry(.731,.548),mat,0,.074,.015,false)
    prints.push(g)
  }
  return (p,time)=>{
    const shut=smooth(.136,.159,p)*(1-smooth(.162,.198,p))
    for(let j=0;j<10;j++)blades[j].rotation.z=.675-.60*shut+.054*Math.sin(time*1.67)
    button.position.y=.397-.096*shut
    for(let i=0;i<2;i++){
      const g=prints[i],k=smooth(.159+i*.006,.19+i*.006,p)
      g.visible=k>0
      g.position.set(O+(i?1:-1)*(.58+.55*k),.53*(1-k)+.041+i*.048,.35+1.44*k)
      g.rotation.set(-pi/2*k,.1*(i-.5),(.43-.76*i)*k)
    }
  }
}

function keyboard(scene){
  const g=group(scene,I,2.73,1.41)
  box(g,ink,0,-.1,0,1.25,.28,1.13,.08)
  box(g,paper,0,.095,0,1.16,.285,1.031,.09)
  const arrow=new T.Shape()
  arrow.moveTo(.32,.245)
  for(const [x,y] of [[.32,-.097],[-.206,-.097],[-.09,-.21],[-.137,-.255],[-.337,-.062],[-.14,.139],[-.09,.093],[-.206,-.027],[.25,-.027],[.25,.245]])arrow.lineTo(x,y)
  arrow.closePath()
  mesh(g,new T.ExtrudeGeometry(arrow,{depth:.006,bevelEnabled:false}),black,0,.235,0).rotation.x=-pi/2
  batch(g)
  const rack=group(scene)
  box(rack,oak,I,2.29,1.16,1.31,.14,1.39,.054)
  for(let k of [-1,1])disc(rack,steel,I+k*.39,2.46,1.42,.075,.275)
  batch(rack)
  return (p,time)=>{g.position.y=2.73-.013*(1-Math.cos(time*2.9))-.12*smooth(.275,.28,p)*(1-smooth(.281,.295,p))}
}

function display(scene,media){
  const screens=[]
  const logo=unlit(0xe1ddd4)
  logo.map=new T.Texture(document.querySelector('.brand img'))
  logo.map.needsUpdate=true;logo.transparent=true;logo.depthWrite=false
  const contact=unlit(0x261c15)
  contact.transparent=true;contact.depthWrite=false
  contact.map=paint(128,128,ctx=>{
    const grad=ctx.createRadialGradient(64,64,0,64,64,64)
    grad.addColorStop(0,'#ffffffff');grad.addColorStop(.37,'#ffffffaf')
    grad.addColorStop(.61,'#ffffff40');grad.addColorStop(1,'#ffffff00')
    ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
  })
  for(let i=0;i<3;i++){
    const g=group(scene,screenX[i],panel.y,panel.z-i*.08)
    box(g,ink,0,0,-.11,panel.w+.144,panel.h+.144,.154,.092)
    box(g,black,0,0,-.164,panel.w+.072,panel.h+.072,.094,.044)
    const mark=mesh(g,new T.PlaneGeometry(1.18,.383),logo,0,.28,-.214,false)
    mark.rotation.y=pi
    disc(g,edge,-.61,-.62,-.23,.074,.063).rotation.x=pi/2
    const cord=new T.CubicBezierCurve3(v(-.61,-.62,-.25),v(-.61,-1.34,-.56),
      v(0,-1.29,-.4),v(0,-panel.h*.5-.14,-.17))
    mesh(g,new T.TubeGeometry(cord,32,.027,10),ink)
    const mat=unlit(0xffffff),moving=unlit(0xffffff)
    mat.map=media[i].poster;moving.map=media[i].texture
    const panelFace=mesh(g,new T.PlaneGeometry(panel.w,panel.h),mat,0,0,-.022,false)
    const stand=group(scene)
    const post=disc(stand,steel,0,2.23,0,.051,4.58)
    disc(stand,black,0,.044,0,.19,.092,.232,48)
    disc(stand,ink,0,.113,0,.11,.064)
    mesh(stand,new T.PlaneGeometry(1.05,1.05),contact,0,.003,0,false).rotation.x=-pi/2
    const axle=disc(g,ink,0,-panel.h*.5-.14,-.08,.143,.17)
    const joint=disc(g,steel,0,-panel.h*.5-.11,-.08,.149,.041)
    axle.castShadow=joint.castShadow=false
    screens.push({g,mat,stand,post,moving,panelFace,pose:{}})
  }
  return p=>{
    for(let i=0;i<3;i++){
      const s=screens[i],m=media[i],pose=s.pose
      panelPose(i,p,pose)
      s.g.visible=s.stand.visible=pose.f>.001
      s.g.rotation.y=pose.yaw
      s.g.scale.y=smooth(0,.104,pose.f)
      s.g.position.set(pose.x,pose.y,pose.z)
      const h=pose.y-(panel.h/2+.14)*s.g.scale.y
      s.stand.position.set(pose.x-.08*Math.sin(pose.yaw),0,pose.z-.08*Math.cos(pose.yaw))
      s.post.position.y=h*.5
      s.post.scale.y=h
      s.panelFace.material=m.live?s.moving:s.mat
    }
  }
}

function dominoes(scene){
  const frameGeom=new RoundedBoxGeometry(.092,.912,.502,2,.042)
  const screenGeom=new RoundedBoxGeometry(.014,.82,.434,2,.007)
  const frames=new T.InstancedMesh(frameGeom,black,16),panes=new T.InstancedMesh(screenGeom,unlit(0xffffff),16)
  scene.add(frames,panes)
  frames.castShadow=true;frames.frustumCulled=panes.frustumCulled=false
  const pins=new T.InstancedMesh(new T.BoxGeometry(.018,.027,.122),ink,16)
  pins.frustumCulled=false;scene.add(pins)
  const pose=new T.Object3D(),dim=new T.Color(0x393936),lit=new T.Color(lime),tint=new T.Color()
  const paths=[]
  for(let j=0;j<15;j++){
    const arcs=[]
    for(let k=0;k<=24;k++){
      const t=k/24
      arcs.push(v(phones[j]+.06+t*.237,4.86+.332*Math.sin(pi*t),.886))
    }
    paths.push(pipe(scene,signal,arcs,.017,6))
  }
  return (p,time)=>{
    for(let j=0;j<16;j++){
      const t=(p-.598-j*.00336)/.0074,f=clamp(t)
      pose.rotation.set(0,0,-(1.138+.325*smooth(11,16,j))*f*f)
      pose.position.set(phones[j],4.055,.654)
      pose.translateY(.456)
      pose.rotateY(.32);pose.updateMatrix()
      frames.setMatrixAt(j,pose.matrix)
      pose.translateX(-.048);pose.updateMatrix()
      panes.setMatrixAt(j,pose.matrix)
      pose.translateY(.34);pose.updateMatrix();pins.setMatrixAt(j,pose.matrix)
      const glow=smooth(0,.46,t)*(.85+.15*Math.sin(time*2+j))*(1-.89*smooth(1.13,4,t))
      tint.copy(dim).lerp(lit,glow);panes.setColorAt(j,tint)
      if(j<15){
        const arc=paths[j];arc.visible=t>0&&t<1.9
        if(arc.visible){
          const start=Math.floor(clamp(t-.9)*24),end=Math.floor(clamp(t*1.6)*24)
          arc.geometry.setDrawRange(start*36,(end-start)*36)
        }
      }
    }
    pins.instanceMatrix.needsUpdate=frames.instanceMatrix.needsUpdate=panes.instanceMatrix.needsUpdate=panes.instanceColor.needsUpdate=true
  }
}
function launcher(scene){
  const base=group(scene)
  for(const y of [.18,.319,3.256,3.38]){
    const o=hoop(base,steel,L,y,1.25,.415,.052);o.rotation.x=pi*.5
    box(base,ink,L,y,.746,.42,.105,.46,.037)
    bolt(base,L,y,1.67)
  }
  for(let k=0;k<2;k++){
    const x=L+(k?1:-1)*.391
    disc(base,edge,x,1.815,1.08,.03,3.06)
  }
  batch(base)
  const glass=new T.MeshPhongMaterial({color:0xc9e2e5,transparent:true,opacity:.128,shininess:110,specular:0xffffff,depthWrite:false,side:T.DoubleSide})
  mesh(scene,new T.CylinderGeometry(.407,.407,2.20,64,1,true),glass,L,2.22,1.25,false)
  const springPoints=[]
  for(let i=0;i<=180;i++){
    const f=i/180
    springPoints.push(v(.243*Math.cos(f*12*pi),f,.243*Math.sin(f*12*pi)))
  }
  const spring=pipe(scene,edge,springPoints,.029)
  spring.position.set(L,.13,1.25)
  const top=disc(scene,steel,L,.4,1.25,.325,.113)
  const pivot=group(scene,L-.26,3.58,.601)
  beam(pivot,steel,v(0,0,0),v(0,-.69,0),.021)
  disc(pivot,oak,0,-.69,0,.133,.092).rotation.x=pi/2
  bolt(pivot,0,-.69,.051);batch(pivot)
  return (p,time)=>{
    const t=.41-.267*smooth(.663,.678,p)+.64*smooth(.687,.693,p)-.373*smooth(.694,.72,p)
    top.position.y=.186+t+.021*Math.sin(time*4.9);spring.scale.y=top.position.y-.186
    pivot.rotation.z=.36*Math.sin(time*3.6)*smooth(.646,.695,p)*(1-.61*smooth(.71,.744,p))
  }
}
function landing(scene){
  const g=group(scene,pin[0],0,pin[2])
  for(const [r,y,h,mat] of [[.749,.024,.048,ink],[.679,.052,.07,steel],[.652,.082,.069,black]])disc(g,mat,0,y,0,r,h,r,80)
  const ring=hoop(g,steel,0,.108,0,.539,.016);ring.rotation.x=pi/2
  for(let i=0;i<4;i++)disc(g,steel,Math.cos(i*pi/2)*.599,.117,Math.sin(i*pi/2)*.599,.024,.01,.024,8)
  batch(g)
  const key=disc(scene,standard(0x141310,.66),pin[0],.135,pin[2],.5,.09,.508,80)
  const on=hoop(scene,signal,pin[0],.112,pin[2],.507,.014);on.rotation.x=pi/2
  return p=>{
    g.position.y=-.21*(1-smooth(.824,.86,p))
    const rebound=smooth(.95,.952,p)*(1-smooth(.956,.958,p))
    const press=smooth(.894,.9,p)*(1-rebound)*(1-smooth(.958,.961,p))
    key.position.y=g.position.y+.135-.07*press
    on.visible=p>.898
  }
}
function structure(scene,rotor,beds){
  const bodies=[],ao=railAtlas()
  for(const l of letters){
    const mat=lacquer(ao,l)
    const holder=l.i===8?rotor:beds[l.i]
    mesh(holder,bodyGeometry(l),mat,l.x,0,0)
    const g=group(holder,l.x,0,0)
    if(l.id==='O'){
      if(l.i===8){
        for(const z of [-.541,.541]){
          hoop(g,steel,0,2,z,bore(8)+.117,.032)
          hoop(g,ink,0,2,z,1.867,.017)
          for(let j=0;j<12;j++)bolt(g,Math.sin(j*pi/6)*1.682,2+Math.cos(j*pi/6)*1.682,z)
        }
      }
      box(g,ink,0,.051,0,1.45,.106,.852,.032)
    }else{
      const feet={M:[-1.714,1.714],N:[-1.4,1.4],A:[-1.478,1.478]}[l.id]||[0]
      for(const x of feet){
        box(g,ink,x,.026,0,1.015,.056,1.096,.019)
        if(l.i!==0)bolt(g,x,.213,.546)
        if(l.id!=='M')box(g,edge,x,.426,.543,l.id==='A'?.814:.932,.012,.005,0)
      }
      if(l.id==='T'){
        for(const k of [-1,1]){
          bolt(g,k*(l.w/2-.206),3.54,.55)
          box(g,steel,k*.69,3.542,.54,.014,.884,.007,0)
        }
      }
      if(l.id==='V'||l.id==='A'||l.id==='N'){
        for(const k of [-1,1])bolt(g,k*(l.id==='A'?.321:l.w/2-.55),3.75,.55)
      }
    }
    batch(g);bodies.push(mat)
  }
  const gates=[group(rotor),group(rotor)]
  const runs=Array.from({length:8},(_,i)=>group(i===6?rotor:i===5?gates[0]:i===7?gates[1]:scene))
  const inlet=group(scene)
  const holder=i=>i===21?inlet:runs[i<4?0:i<10?1:i<15?2:i<21?3:i>=30?4:i<25?5:i<27?6:7]
  const railSteel=trackFinish()
  const finishes=new Map([edge,steel,ink].map(m=>[m,trackFinish(m)]))
  rods((path,r,i)=>{pipe(holder(i),railSteel,path,r,10).userData.radius=r})
  // Space the saddles by measured distance, continuing through cubic joins.
  let left=.12,count=0
  const prev=v(),here=v(),offset=v()
  for(let i=0;i<segments.length;i++){
    const seg=segments[i]
    if(!supported(seg)){left=.11;continue}
    if(i===22||i===30)left=.16
    const g=holder(i)
    point(seg,0,prev)
    for(let j=1;j<=120;j++){
      point(seg,j/120,here)
      const ds=here.distanceTo(prev)
      left-=ds;prev.copy(here)
      if(left>0)continue
      const u=(j+left/ds)/120
      left+=R
      const pos=point(seg,u,v())
      const a=rail(seg,u,-1,v()),b=rail(seg,u,1,v())
      offset.addVectors(a,b).normalize().multiplyScalar(.066)
      a.add(pos);b.add(pos)
      const low=a.clone().add(offset),high=b.clone().add(offset)
      const first=g.children.length,spacing=tangent(seg,u,v()).multiplyScalar(R)
      beam(g,edge,low,high,.017)
      beam(g,steel,low,a,.021);beam(g,steel,high,b,.021)
      const anchored=i>=22&&i<30?g===runs[6]:low.y<=4||i===7
      if(count++%3===0&&low.z>=.58&&anchored){
        const end=low.clone()
        end.z=.525
        if(low.y>4&&i===7)end.y=3.95
        beam(g,steel,end,low,.024)
        bolt(g,low.x,low.y,low.z,.033)
      }
      for(let k=first;k<g.children.length;k++){
        const obj=g.children[k]
        obj.material=finishes.get(obj.material)
        obj.userData.spacing=spacing
      }
    }
  }
  for(const g of [...runs,inlet])batch(g)
  const firstSegment=[0,4,10,15,30]
  return p=>{
    inlet.position.y=trackHeight(p,21)
    for(let i=0;i<5;i++)runs[i].position.y=trackHeight(p,firstSegment[i])
    for(let i=0;i<2;i++){
      const obj=gates[i],a=gateAngle(i?28:22,p)
      obj.position.set(Q-Q*Math.cos(a)+2*Math.sin(a),2-Q*Math.sin(a)-2*Math.cos(a),-.105*Math.abs(a))
      obj.rotation.z=a
    }
    for(let i=0;i<bodies.length;i++)
      bodies[i].userData.level.value=smooth(fills[i]-.009,fills[i]+.012,p)
  }
}
export function build(scene,media){
  oak.map=paint(128,512,grain)
  const beds=letters.map(()=>group(scene)),turn=group(scene,Q),rotor=group(turn,-Q)
  const mount=group(scene,Q)
  turn.name='orbit-ring';mount.name='orbit-base'
  disc(mount,ink,0,.029,0,.96,.059,.99,72)
  disc(mount,steel,0,.066,0,.91,.026,.92,72)
  for(let i=0;i<36;i++){
    const angle=tau*i/36
    box(mount,ink,.826*Math.sin(angle),.081,.826*Math.cos(angle),.018,.006,i%3?.065:.132,0).rotation.y=angle
  }
  batch(mount)
  const updates=[structure(scene,rotor,beds),graphic(beds[0]),lens(beds[1],media.map(m=>m.poster)),
    keyboard(beds[3]),display(beds[4],media),dominoes(beds[6]),launcher(beds[7]),landing(beds[9])]
  return (p,time,az,run)=>{
    for(let i=0;i<beds.length;i++){
      beds[i].position.y=bedHeight(p,i)
      beds[i].visible=beds[i].position.y> -5.28
    }
    turn.rotation.y=tableYaw(az)
    for(let i=0;i<updates.length;i++)updates[i](i===1?run:p,time)
  }
}
