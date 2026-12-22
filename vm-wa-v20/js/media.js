import * as T from 'three';
import {panels,smooth} from './story.js';
import {surface,mesh,canvasMap} from './optics.js';

const vertexShader=`
varying vec2 tc;
void main(){
  tc=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
function display(parent,geometry,uniforms,fragmentShader,z=0){
  const m=mesh(parent,geometry,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,depthWrite:false}),z);
  m.renderOrder=3;return m;
}
export async function logoArt(parent){
  const xml=await (await fetch('assets/img/vm-logo.svg')).text();
  const paths=Array.from(new DOMParser().parseFromString(xml,'image/svg+xml').querySelectorAll('path'),el=>new Path2D(el.getAttribute('d')));
  const art=canvasMap(2048,2048,(c,w)=>{
    c.scale(w/1100,w/1100);c.translate(130.5,414);
    // Blue = construction, red = path contours, green = interior
    c.globalCompositeOperation='lighter';
    c.strokeStyle='blue';c.lineWidth=1.15;
    for(const y of [-24,0,75,149,184,251,272]){
      c.beginPath();c.moveTo(-106,y);c.lineTo(935,y);c.stroke();
    }
    for(const x of [0,197,285,405,475,615,839]){
      c.beginPath();c.moveTo(x,-228);c.lineTo(x,494);c.stroke();
    }
    for(const x of [285,475,407]){
      for(const r of [75,149,282]){
        c.beginPath();c.arc(x,75,r,0,2*Math.PI);c.stroke();
      }
    }
    c.strokeStyle='red';c.fillStyle='lime';c.lineWidth=3;
    for(const path of paths){c.fill(path);c.stroke(path)}
  });
  art.colorSpace=T.NoColorSpace;
  const u={art:{value:art},draw:{value:0},finale:{value:0},fade:{value:0}};
  const panel=display(parent,surface(1.491,.39,.092),u,`
    varying vec2 tc;
    uniform sampler2D art;uniform float draw,fade,finale;
    void main(){
      vec2 uv=(tc-.5)*(1.+finale*.2)+.5;
      float d=distance(tc,vec2(.5));
      vec3 a=texture2D(art,uv).rgb;
      float reveal=1.-smoothstep(draw-.084,draw,uv.x*.8+uv.y*.18);
      float guide=(1.-smoothstep(.36,.50,d))*a.b*(1.-finale)*.58;
      float lines=max(a.r,a.g*smoothstep(.68,1.,draw))*reveal;
      float light=exp(-20.*d*d)*finale;
      vec3 color=mix(vec3(.843,.976,.031),vec3(1.),finale*lines);
      gl_FragColor=vec4(color,fade*max(max(guide,lines),light*.27));
    }`);
  return (p,exit=0)=>{
    const end=smooth(.964,.994,p);
    u.finale.value=end;
    u.draw.value=smooth(.204,.249,p)+.1*end;
    u.fade.value=smooth(.197,.216,p)*(1-smooth(.269,.289,p))+end*(1-exit);
    panel.visible=u.fade.value>0;
  };
}

const movieShader=`
varying vec2 tc;
uniform sampler2D picture;
uniform float fade,roundScreen;
void main(){
  vec2 uv=tc;
  float rim=0.;
  if(roundScreen>.5){
    uv.x=.5+(tc.x-.5)*.75;
    float r=distance(tc,vec2(.5));
    rim=smoothstep(.47,.496,r);
  }else{
    vec2 b=abs(tc-.5)*vec2(1.333,1.)-vec2(.644,.477);
    float d=length(max(b,0.))-.022;
    if(d>0.)discard;
    rim=smoothstep(-.004,-.001,d);
  }
  vec3 c=texture2D(picture,uv).rgb;
  c=mix(c,vec3(.8,.81,.74),rim*.64);
  c=mix(c,vec3(.843,.976,.031),rim*smoothstep(.36,.94,uv.y-.3*uv.x)*(1.-roundScreen));
  gl_FragColor=vec4(c,fade);
}`;
function movie(img){
  const vid=document.createElement('video');
  vid.muted=true;vid.playsInline=true;vid.loop=true;vid.preload='auto';
  const still=new T.Texture(img),stream=new T.VideoTexture(vid);
  still.anisotropy=8;
  const poster=img.decode().catch(()=>{}).then(()=>{if(img.naturalWidth)still.needsUpdate=true});
  const first=new Promise(resolve=>{
    const timer=setTimeout(loaded,1250);
    function loaded(){
      clearTimeout(timer);
      vid.removeEventListener('loadeddata',loaded);
      vid.removeEventListener('error',loaded);
      vid.pause();
      resolve();
    }
    vid.addEventListener('loadeddata',loaded,{once:true});
    vid.addEventListener('error',loaded,{once:true});
  });
  vid.src=img.getAttribute('src').replace('.jpg','.mp4');
  // Some engines defer the decoder until play(). Stop at the first decoded frame.
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)vid.play().catch(()=>{});
  const u={picture:{value:still}};
  let active=false;
  function toggle(on,warm){
    if(active!==on){
      active=on;
      if(on)vid.play().catch(()=>{});
      else vid.pause();
    }
    u.picture.value=(on||warm)&&vid.readyState>=2?stream:still;
  }
  async function prepare(renderer){
    await Promise.all([poster,first]);
    if(img.naturalWidth)renderer.initTexture(still);
    if(vid.readyState>=2){
      stream.needsUpdate=true;
      renderer.initTexture(stream);
    }
  }
  return {u,toggle,prepare};
}
// A curved backing plate with a 2.6 mm return at the scale of an 80 mm barrel.
function backing(){
  const shape=new T.Shape(),x=1.238,y=.931,r=.047;
  shape.moveTo(-x+r,-y);
  shape.lineTo(x-r,-y);shape.quadraticCurveTo(x,-y,x,-y+r);
  shape.lineTo(x,y-r);shape.quadraticCurveTo(x,y,x-r,y);
  shape.lineTo(-x+r,y);shape.quadraticCurveTo(-x,y,-x,y-r);
  shape.lineTo(-x,-y+r);shape.quadraticCurveTo(-x,-y,-x+r,-y);
  // Subdivide the long edges before bending the extrusion.
  const outline=shape.getPoints(6);
  const dense=new T.Shape();
  dense.moveTo(outline[0].x,outline[0].y);
  for(let i=1;i<outline.length;i++){
    const a=outline[i-1],b=outline[i],n=Math.max(1,Math.ceil(Math.abs(a.x-b.x)*19));
    for(let j=1;j<=n;j++)dense.lineTo(a.x+(b.x-a.x)*j/n,a.y+(b.y-a.y)*j/n);
  }
  const g=new T.ExtrudeGeometry(dense,{depth:.11,bevelThickness:.009,bevelSize:.006,bevelSegments:2});
  const pos=g.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setZ(i,pos.getZ(i)-.126-.083*pos.getX(i)**2);
  g.computeVertexNormals();
  return g;
}
const reflectionShader=`
  varying vec2 tc;
  uniform sampler2D picture;
  uniform float fade;
  void main(){
    vec2 uv=vec2(tc.x,1.-tc.y);
    vec3 c=texture2D(picture,uv).rgb*.2;
    for(int i=0;i<8;i++){
      float a=float(i)*2.4;
      c+=texture2D(picture,clamp(uv+vec2(.08*cos(a),.18*sin(a)),0.,1.)).rgb*.1;
    }
    float mask=sin(tc.x*3.14159)*sin(tc.y*3.14159);
    gl_FragColor=vec4(c,fade*mask*mask*.23);
  }`;
export function projects(scene,screenLayer){
  const clips=Array.from(document.querySelectorAll('.case img'),movie);
  const screen=display(screenLayer,surface(1.413,.233,.02),{...clips[0].u,roundScreen:{value:1},fade:{value:0}},movieShader);
  screen.renderOrder=1;
  const curved=new T.PlaneGeometry(2.46,1.845,44,1);
  const pos=curved.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setZ(i,-.083*pos.getX(i)**2);
  const plate=backing(),reflections=[];
  const arc=new T.PlaneGeometry(1,1,56,1);
  const points=arc.attributes.position;
  for(let i=0;i<points.count;i++){
    const a=points.getX(i)*2.1;
    points.setXYZ(i,2.39*Math.sin(a),-2.39*Math.cos(a),-2.75+points.getY(i)*5.4);
  }
  const cards=panels.map((xyz,i)=>{
    const card=display(scene,curved,{...clips[i].u,roundScreen:{value:0},fade:{value:0}},movieShader);
    card.position.fromArray(xyz);
    const back=mesh(card,plate,new T.MeshStandardMaterial({color:0x6b6965,roughness:.32,metalness:.77,transparent:true,depthWrite:false}));
    back.renderOrder=2;
    const reflection=display(scene,arc,{...clips[i].u,fade:card.material.uniforms.fade},reflectionShader,xyz[2]);
    reflection.material.side=T.DoubleSide;reflection.material.forceSinglePass=true;
    reflection.material.blending=T.AdditiveBlending;reflection.renderOrder=1;
    reflection.rotation.z=i===1?-.67:.67;
    reflections.push(reflection);
    return card;
  });
  // Extend the inner tube behind the projection surface with concentric baffles.
  const tube=new T.Group();scene.add(tube);
  const wallMat=new T.MeshStandardMaterial({metalness:.65,color:0x262624,roughness:.45,side:T.BackSide});
  mesh(tube,new T.CylinderGeometry(2.53,2.53,12,96,1,true).rotateX(Math.PI/2),wallMat,-9.1);
  const ring=new T.InstancedMesh(new T.TorusGeometry(2.46,.049,6,96),wallMat.clone(),28);
  ring.material.side=T.FrontSide;
  const mat=new T.Matrix4();
  for(let i=0;i<28;i++)ring.setMatrixAt(i,mat.makeTranslation(0,0,-3.26-.42*i));
  tube.add(ring);
  const guide=new T.LineBasicMaterial({color:0x788332,transparent:true,opacity:.55});
  const tracks=[];
  for(let i=0;i<18;i++){
    const x=2.39*Math.sin(i*Math.PI/9),y=2.39*Math.cos(i*Math.PI/9);
    tracks.push(x,y,-3.14,x,y,-14.83);
  }
  const lines=new T.BufferGeometry();
  lines.setAttribute('position',new T.Float32BufferAttribute(tracks,3));tube.add(new T.LineSegments(lines,guide));
  function update(p,running,warm=false){
    const web=smooth(.388,.424,p)*(1-smooth(.465,.495,p));
    screen.visible=web>0;
    screen.material.uniforms.fade.value=web;
    const extension=smooth(.444,.47,p)*(1-smooth(.703,.715,p));
    tube.visible=extension>.001;
    tube.scale.set(1,1,extension);tube.position.z=-3.13*(1-extension);
    for(let i=0;i<3;i++){
      const card=cards[i],t=p-.067*i;
      const entry=smooth(.476,.521,t),leave=smooth(.547,.575,t);
      const alpha=entry*(1-leave);
      reflections[i].visible=card.visible=alpha>0;
      card.children[0].material.opacity=alpha;
      card.renderOrder=6-i;
      card.rotation.y=(i===1?-1:1)*(.155+.44*(1-entry)+leave*.78);
      card.rotation.x=.04*(i-1);
      card.position.x=panels[i][0]+(i===1?-1:1)*leave*1.78;
      card.material.uniforms.fade.value=alpha;
      clips[i].toggle(running&&((i===0&&p>.369&&p<.5)||(t>.484&&t<.577)),warm);
    }
  }
  function pause(){for(let i=0;i<3;i++)clips[i].toggle(false)}
  return {update,pause,prepare:renderer=>Promise.all(clips.map(c=>c.prepare(renderer)))};
}
