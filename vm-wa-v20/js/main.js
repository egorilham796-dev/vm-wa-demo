import * as T from 'three';
import {clamp,pose,frame,contactPose,holds,windows,chapters,smooth} from './story.js';
import {buildLens,studio} from './optics.js';
import {projects,logoArt} from './media.js';
import {drawing} from './diagram.js';
import {atmosphere} from './dust.js';

const $=selector=>document.querySelector(selector);
const root=document.documentElement,header=$('header'),menu=$('#menu'),stage=$('#stage'),canvas=$('canvas');
const progress=$('progress'),number=$('#number'),next=$('#next'),ruler=$('#ruler i'),full=$('#full');
const shade=$('.shade'),shadeRight=$('.shade-right'),flash=$('#flash'),halo=$('#halo'),diagram=drawing(),links=document.querySelectorAll('nav a');
const story=$('#story'),finalLink=$('#finale a'),split=$('#split'),contactSection=$('#kontakt'),footer=$('footer');
const sections=Array.from(document.querySelectorAll('#stage section'));

const reduced=matchMedia('(prefers-reduced-motion: reduce)'),coarse=matchMedia('(pointer: coarse)');
const camera=new T.PerspectiveCamera(38,1,.024,80),scene=new T.Scene(),q={};
const times=new Float32Array(90);
let contact=0,contactGoal=0,observer,prepared=false,unavailable=false;
let cursor=0,frames=0,renderer,lens,art,media,air;
let width,height,travel=12000,pr=1,live=false,inView=true,raf=0;
let p=0,goal=0,last=0,t=0,activeNav=-1,activeChapter=-1,activeTarget=-1,activeCopy=-1,initial=true;
let lastBeam=-1,lastGlow=-1;
let mx=0,my=0,dx=0,dy=0,dipTimer,previousCopy=-1;
function measure(){
  const w=stage.clientWidth,h=stage.clientHeight;
  travel=story.offsetHeight-h;
  const ratio=Math.min(devicePixelRatio,coarse.matches?1.5:1.75);
  // The fixed desktop canvas stays outside the sticky scrolling layer for the whole film.
  if(w>h&&canvas.parentNode===stage)story.before(canvas);
  if(w<=h&&canvas.parentNode!==stage)stage.prepend(canvas);
  if(pr!==ratio)renderer.setPixelRatio(ratio);
  if(w!==width||h!==height)renderer.setSize(w,h,false);
  width=w;height=h;pr=ratio;
  camera.aspect=w/h;
  previousCopy=-1;
  if(observer){
    observer.disconnect();
    observer.observe(camera.aspect>1?canvas:stage);
  }
}
function fitText(){
  // Measure the actual loaded face, including the letter spacing in the stylesheet.
  const portrait=matchMedia('(max-aspect-ratio:1/1)').matches;
  const ctx=document.createElement('canvas').getContext('2d');
  const vw=root.clientWidth,vh=stage.clientHeight||innerHeight;
  const headings=stage.querySelectorAll('section h1,section h2');
  for(const el of headings){
    const hero=el.tagName==='H1';
    const words=Array.from(el.childNodes).filter(n=>n.nodeName!=='SMALL').map(n=>n.textContent).join(' ').trim().toUpperCase().split(/\s+/);
    ctx.font='700 100px Syne,sans-serif';
    let longest=0;
    for(const s of words)longest=Math.max(longest,ctx.measureText(s).width-5.8*(s.length-1));
    if(el.parentElement.id==='marketing'){
      const digits=el.querySelector('.digits');
      const digitWidth=digits.getBoundingClientRect().width/parseFloat(getComputedStyle(el).fontSize);
      longest+=100*digitWidth-ctx.measureText('360').width+19;
    }
    const box=vw*(portrait?.864:hero?.423:.395);
    const max=portrait?(hero?.059:.054)*vh:(hero?.11:.081)*vh;
    el.style.fontSize=Math.min(box*100/longest,max,vw*(portrait?.108:hero?.064:.05))+'px';
  }
}
function setLink(n){
  if(n===activeNav)return;
  activeNav=n;
  for(let j=0;j<links.length;j++){
    if(j===n)links[j].setAttribute('aria-current','location');
    else links[j].removeAttribute('aria-current');
  }
}
function navigation(){
  if(live){
    setLink(window.scrollY>travel+height*.36?3:p<.18?0:p>=.489&&p<.72?2:p>.96?3:1);
  }else{
    const y=innerHeight*.4;
    setLink($('#kontakt').getBoundingClientRect().top<=y?3:$('#social').getBoundingClientRect().top<=y?1:
      $('#projekte').getBoundingClientRect().top<=y?2:$('#grafik').getBoundingClientRect().top<=y?1:0);
  }
}
function setChapter(x){
  let n=0;
  while(n<chapters.length-1 && x>=chapters[n+1])n++;
  if(n!==activeChapter){
    activeChapter=n;number.textContent='0'+(n+1);
  }
  const target=n===5&&x>=.636?8:n===5&&x>=.568?7:n>=6?n+3:n+1;
  if(target!==activeTarget){
    activeTarget=target;
    next.href=target<holds.length?'#'+holds[target][0]:'#kontakt';
  }
  ruler.style.left=x*100+'%';
}
const opacity=new Float32Array(sections.length).fill(-1);
function copy(x){
  if(x===previousCopy)return;
  previousCopy=x;
  let selected=-1;
  for(let i=0;i<sections.length;i++){
    const w=windows[i];
    const a=(i===0?1:smooth(w[0],w[1],x))*(i===9?1:1-smooth(w[2],w[3],x));
    if(a>.5)selected=i;
    if(a!==opacity[i])sections[i].style.opacity=a;
    opacity[i]=a;
  }
  if(selected!==activeCopy){
    if(activeCopy>=0)sections[activeCopy].classList.remove('active');
    if(selected>=0)sections[selected].classList.add('active');
    finalLink.inert=selected!==9;
    activeCopy=selected;
  }
  const strength=.97*smooth(.272,.31,x)*(1-smooth(.713,.76,x))+.32*(1-smooth(.055,.13,x));
  const right=camera.aspect>1?smooth(.552,.583,x)-smooth(.62,.65,x):0;
  shade.style.opacity=strength*(1-right);
  shadeRight.style.opacity=strength*right;
  flash.style.opacity=smooth(.353,.355,x)*(1-smooth(.355,.36,x));
  setChapter(x);navigation();
}
function draw(){
  const x=p;
  pose(x,camera.aspect,q);
  let power=1;
  if(initial){
    power=smooth(.06,.73,t);
    q.iris=.042+(q.iris-.042)*smooth(.23,1.48,t);
  }
  const time=t;
  if(contact)contactPose(q,contact,time);
  const tilt=1-.62*smooth(.04,.12,x);
  frame(camera,q,dx*tilt+.026*Math.sin(time*.606),dy*tilt+.018*Math.sin(time*.69));
  lens.update(q,power,time);
  for(let i=0;i<lens.glass.length;i++){
    const el=lens.glass[i];
    const dist=camera.position.distanceTo(el.parent.position);
    el.visible=dist>.64;
    el.material.uniforms.weight.value*=smooth(.64,1.65,dist);
  }
  media.update(x,!document.hidden&&inView);
  art(x,contact);
  air(x,time,camera,lens.layers[6].position.z,pr);
  diagram.update(x,camera,q,width,height);
  const beam=smooth(.97,1,x);
  if(beam!==lastBeam){
    halo.style.transform=beam===1?'none':'scale('+(.12+.88*beam)+')';
    lastBeam=beam;
  }
  const glow=beam*(1-smooth(0,.23,contact));
  if(glow!==lastGlow){halo.style.opacity=glow;lastGlow=glow}
  copy(x);
  renderer.render(scene,camera);
}
function tick(now){
  raf=0;
  if(!live||document.hidden||!inView)return;
  const ms=last?now-last:16.67;
  if(last){
    times[cursor++%times.length]=ms;frames++;
  }
  last=now;
  const dt=Math.min(ms*.001,.08);
  t+=dt;
  if(t>1.48||p>.02)initial=false;
  const damping=1-Math.exp(-10.5*dt);
  p+=(goal-p)*damping;
  if(Math.abs(p-goal)<.000002)p=goal;
  contact+=(contactGoal-contact)*damping;
  if(Math.abs(contact-contactGoal)<.0001)contact=contactGoal;
  dx+=(mx-dx)*(1-Math.exp(-6*dt));
  dy+=(my-dy)*(1-Math.exp(-6*dt));
  draw();
  raf=requestAnimationFrame(tick);
}
function resume(){
  if(live&&!raf&&inView&&!document.hidden)raf=requestAnimationFrame(tick);
}
function suspend(){
  cancelAnimationFrame(raf);raf=last=0;media?.pause();
}
function visibility(){
  if(document.hidden||!inView)suspend();else resume();
}
function jump(value){
  initial=false;
  p=goal=clamp(Number(value)||0);
  mx=my=dx=dy=contact=contactGoal=0;
  if(!live){
    if(window.__v20.ready){
      let i=0;
      while(i<holds.length-1&&p>=(holds[i][1]+holds[i+1][1])*.5)i++;
      document.getElementById(holds[i][0]).scrollIntoView();
    }
    return;
  }
  stage.inert=false;
  window.scrollTo(0,Math.round(p*travel));
  if(!document.hidden)draw();
  resume();
}
function stats(){
  const latest=[];
  for(let j=Math.min(frames,times.length);j>0;j--)latest.push(times[(cursor-j)%times.length]);
  const info=renderer?.info.render;
  return {calls:info?.calls||0,drawCalls:info?.calls||0,triangles:info?.triangles||0,frameTimes:latest};
}
window.__v20={setProgress:jump,getProgress:()=>p,stats,ready:false};
function staticLayout(){
  const restore=live?(scrollY>travel?contactSection:!split.inert?split:sections[Math.max(0,activeCopy)]):null;
  live=false;suspend();observer?.disconnect();
  root.classList.remove('film','loading','dipping','priming');
  diagram.reset();
  stage.inert=finalLink.inert=false;
  for(const s of sections){
    s.style.opacity='';s.classList.remove('active');
  }
  for(const heading of stage.querySelectorAll('section h1,section h2'))heading.style.fontSize='';
  opacity.fill(-1);activeCopy=-1;previousCopy=-1;
  restore?.scrollIntoView();
  window.__v20.ready=true;
  navigation();
}
function fallback(){
  unavailable=true;
  staticLayout();
}
function onScroll(){
  if(live){
    const y=scrollY/travel;
    const pastStage=scrollY-travel>=height*.85;
    if(stage.inert!==pastStage)stage.inert=pastStage;
    contactGoal=camera.aspect>1?smooth(0,height*.94,scrollY-travel):0;
    if(Math.abs(y-goal)>.51/travel)goal=clamp(y);
    resume();
  }
  navigation();
}
function toggleMenu(on){
  header.classList.toggle('open',on);menu.setAttribute('aria-expanded',String(on));
}
menu.onclick=()=>toggleMenu(!header.classList.contains('open'));
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false)});
full.hidden=!document.fullscreenEnabled;
full.onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await root.requestFullscreen();
  }catch{full.hidden=true}
};
document.addEventListener('fullscreenchange',()=>full.setAttribute('aria-pressed',String(!!document.fullscreenElement)));
function go(hash){
  const id=hash.slice(1),target=document.getElementById(id);
  const key=holds.find(k=>k[0]===id);
  if(!live||id==='kontakt'){
    if(live){initial=false;p=goal=1}
    target?.scrollIntoView();
    if(live){onScroll();contact=contactGoal;draw()}
  }else if(key)jump(key[1]);
  if(target){target.setAttribute('tabindex','-1');target.focus({preventScroll:true})}
}
document.addEventListener('click',e=>{
  const anchor=e.target.closest('a[href^="#"]');
  if(!anchor||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();toggleMenu(false);
  const hash=anchor.hash;
  clearTimeout(dipTimer);
  if(reduced.matches||!live)return go(hash);
  root.classList.add('dipping');
  dipTimer=setTimeout(()=>{
    go(hash);
    requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.remove('dipping')));
  },85);
});
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse')return;
  mx=(e.clientX/innerWidth-.5)*.117;my=(.5-e.clientY/innerHeight)*.104;
},{passive:true});
window.addEventListener('resize',()=>{
  if(live){measure();fitText();onScroll()}
});
reduced.addEventListener('change',()=>{
  if(unavailable)return;
  if(reduced.matches)staticLayout();
  else if(prepared)activate();
  else if(!renderer)start();
});
document.addEventListener('visibilitychange',visibility);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
async function primeFinale(){
  // At 830px high, 92% of native scroll is still in the expanding halo.
  // Paint the CSS layers under the loader without moving the scroll position.
  const shift='translateY('+(-contactSection.getBoundingClientRect().top)+'px)';
  root.classList.add('priming');
  contactSection.style.transform=footer.style.transform=shift;
  try{
    for(const [x,exit] of [[.984,0],[1,.16],[1,1]]){
      pose(x,camera.aspect,q);
      if(camera.aspect>1)contactPose(q,exit,0);
      frame(camera,q);
      lens.update(q,1);
      art(x,exit);
      air(x,0,camera,lens.layers[6].position.z,pr);
      renderer.render(scene,camera);
      if(!document.hidden)await new Promise(resolve=>requestAnimationFrame(resolve));
    }
  }finally{
    contactSection.style.transform=footer.style.transform='';
    root.classList.remove('priming');
  }
}
async function warmup(videoReady){
  pose(0,camera.aspect,q);frame(camera,q);lens.update(q,0);
  const textures=new Set();
  scene.traverse(o=>{
    o.visible=true;
    const m=o.material;
    if(!m)return;
    for(const value of Object.values(m))if(value?.isTexture)textures.add(value);
    if(m.uniforms)for(const u of Object.values(m.uniforms))if(u.value?.isTexture)textures.add(u.value);
  });
  // PMREM already lives on the GPU. The media preparer handles decoded posters and streams.
  for(const tex of textures)if(tex.version>0&&!tex.isRenderTargetTexture)renderer.initTexture(tex);
  progress.value=70;
  const target=new T.WebGLRenderTarget(96,64);
  const screenPrograms=renderer.compileAsync(scene,camera);
  renderer.setRenderTarget(target);
  const targetPrograms=renderer.compileAsync(scene,camera);
  renderer.setRenderTarget(null);
  await Promise.all([videoReady,screenPrograms,targetPrograms]);
  progress.value=84;
  // Exercise both render destinations. Output color space affects the program cache key.
  for(let pass=0;pass<2;pass++){
    renderer.setRenderTarget(pass===0?target:null);
    if(pass===1)renderer.setViewport(0,0,96,64);
    for(const [,x] of holds){
      pose(x,camera.aspect,q);frame(camera,q);
      lens.update(q,1);media.update(x,false,pass===1);art(x);
      air(x,0,camera,lens.layers[6].position.z,pr);
      renderer.render(scene,camera);
    }
    progress.value+=6;
  }
  renderer.setViewport(0,0,width,height);
  target.dispose();
  if(!unavailable&&!reduced.matches)await primeFinale();
}
async function boot(){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
  if(!gl)return fallback();
  root.classList.add('film');
  stage.inert=true;
  renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  renderer.setClearColor(0x13110f,0);
  measure();
  progress.value=12;
  const fonts=Promise.all([document.fonts.load('700 64px Syne'),document.fonts.load('500 40px Poppins'),document.fonts.load('400 16px Poppins')]);
  studio(renderer,scene);
  progress.value=32;
  await fonts;
  lens=buildLens(scene);
  media=projects(scene,lens.layers[3]);
  const videoReady=media.prepare(renderer);
  air=atmosphere(scene,coarse.matches);
  progress.value=59;
  art=await logoArt(lens.layers[0]);
  fitText();
  await warmup(videoReady);
  if(gl.isContextLost()||unavailable)return fallback();
  prepared=true;
  if(reduced.matches)return staticLayout();
  activate();
}
function activate(){
  if(!root.classList.contains('film')){
    root.classList.add('film');
    measure();fitText();
  }
  live=true;inView=true;finalLink.inert=true;
  p=goal=clamp(scrollY/travel);initial=p===0&&t===0;
  onScroll();contact=contactGoal;
  if(location.hash)go(location.hash);
  draw();
  observer??=new IntersectionObserver(entries=>{
    inView=entries[0].isIntersecting;
    visibility();
  });
  observer.observe(camera.aspect>1?canvas:stage);
  progress.value=100;
  root.classList.remove('loading');
  window.__v20.ready=true;
  resume();
}
function start(){
  if(reduced.matches)return staticLayout();
  root.classList.add('loading');
  window.__v20.ready=false;
  boot().catch(e=>{console.error(e);fallback()});
}
start();
