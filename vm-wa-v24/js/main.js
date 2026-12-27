import * as T from '../lib/three.module.js'
import {cameraPath,cues,cueAlpha,clamp,zone,ballAt,phones,pin,screenScale,smooth,rotateTable,tableYaw,coast,approach} from './config.js'
import {marble,lighting,viewHeight} from './studio.js'
import {build} from './machines.js'

/* мягкая тень со своим сравнением глубины: аппаратного (sampler2DShadow) нет, например, в симуляторе iOS, и там всё под светом уходило в тень */
{ const C=T.ShaderChunk, H=/float depth = textureLod\( shadowMap, shadowCoord\.xy, 0\.0 \)\.r;[\s\S]*?#endif/; if(H.test(C.shadowmap_pars_fragment)) C.shadowmap_pars_fragment=C.shadowmap_pars_fragment.replace(H,'vec2 g = shadowCoord.xy * shadowMapSize / 1.5 - .5, b = floor(g), f = g - b; float s = 0.; for (int y = -1; y < 3; y++) for (int x = -1; x < 3; x++) { vec2 w = vec2(x < 0 ? 1. - f.x : x > 1 ? f.x : 1., y < 0 ? 1. - f.y : y > 1 ? f.y : 1.); s += w.x * w.y * step(shadowCoord.z, textureLod(shadowMap, (b + vec2(x, y) + .5) * 1.5 / shadowMapSize, 0.).r); } shadow = s / 9.;') }

const $=s=>document.querySelector(s)
const root=document.documentElement,stage=$('#stage'),canvas=$('canvas'),main=$('main')
const final=$('#final'),dip=$('#dip')
const menu=$('nav'),burger=$('#burger'),pause=$('.pause'),transport=$('.transport'),next=$('.next'),meter=$('.meter i')
const tabs=[...menu.querySelectorAll('a')]
const touch=matchMedia('(pointer:coarse)'),motion=matchMedia('(prefers-reduced-motion: reduce)')
const labels=[...$('#social').querySelectorAll('li')]
const labelTime=[.598,.609,.621,.634,.646]
const links={intro:0,graphic:.087,innova:.424,contact:1}
const sections=cues.map(c=>document.getElementById(c[0]))
const targets=sections.map(section=>section.querySelectorAll('a'))
function setActive(i,active){
  sections[i].classList.toggle('shown',active)
  for(let k=0;k<targets[i].length;k++)targets[i][k].tabIndex=active?0:-1
}
const seek=[0,.087,.159,.275,.35,.424,.486,.548,.622,.69,.779,.878,.942,1]
const scene=new T.Scene(),cam=new T.PerspectiveCamera(35,1,.045,200)
const temp=new T.Vector3(),buttonPoint=new T.Vector3(...pin)
const frames=new Float32Array(60)
let lastUI=-1,shutter=-1,idle=0,extra=0
const axisY=new T.Vector3(0,1,0),yawQ=new T.Quaternion()
let renderer,path,world,lights,ball,width,height,range,p=0,goal=0,clock=0,previous=0,frame=0,raf=0
let ready=false,alive=true,onscreen=true,paused=false,portrait=false,activeNav=-1,prevCue=-1,menuTimer
let prevShadow=-1,media=[],lastScroll=-1,dipping=false,nextVisible=null
const hook=window.__v24={
  ready:false,
  setProgress(x){
    if(!ready||!alive)return
    go(clamp(Number(x)||0));resume()
  },
  getProgress:()=>p,
  stats(){
    const info=renderer?.info.render
    const last=[]
    for(let i=Math.min(frame,60);i>0;i--)last.push(+frames[(frame-i)%60].toFixed(2))
    return {calls:info?.calls||0,triangles:info?.triangles||0,frameTimes:last}
  }
}
function toggleMenu(open){
  $('header').classList.toggle('open',open)
  burger.setAttribute('aria-expanded',String(open))
}
burger.onclick=()=>toggleMenu(burger.getAttribute('aria-expanded')!=='true')
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&burger.getAttribute('aria-expanded')==='true'){toggleMenu(false);burger.focus()}
})
document.addEventListener('click',ev=>{
  if(!burger.contains(ev.target))toggleMenu(false)
})
function stopMedia(){
  for(let i=0;i<media.length;i++){
    const m=media[i]
    m.video.pause();m.playing=false
  }
}
function fallback(){
  if(!alive)return
  alive=false;ready=false;hook.ready=false
  cancelAnimationFrame(raf);stopMedia()
  root.classList.remove('cinema','loading')
  for(const node of sections){
    node.removeAttribute('style');node.classList.remove('shown')
  }
  for(const links of targets)for(const a of links)a.removeAttribute('tabindex')
  for(const node of labels)node.removeAttribute('style')
  for(const heading of document.querySelectorAll('h1,h2,h3'))heading.removeAttribute('style')
  dip.style.opacity=0
  if(p>.01){
    let i=0
    while(i<cues.length-1&&cues[i+1][1]<p)i++
    sections[i===9?10:i].scrollIntoView()
  }
}
canvas.addEventListener('webglcontextlost',ev=>{ev.preventDefault();fallback()})
function makeMedia(img,index){
  const video=document.createElement('video')
  video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=true;video.preload='auto'
  const poster=new T.Texture(img),texture=new T.VideoTexture(video)
  poster.colorSpace=texture.colorSpace=T.SRGBColorSpace
  const m={video,poster,texture,playing:false,live:false,loaded:false}
  m.start=new Promise(resolve=>{
    video.addEventListener('loadeddata',()=>{
      if(!alive)return
      texture.image=video;texture.needsUpdate=true;renderer.initTexture(texture)
      m.loaded=true;resolve()
    },{once:true})
    video.addEventListener('error',resolve,{once:true})
  })
  video.src=img.getAttribute('src').replace('.jpg','.mp4')
  video.load()
  m.image=img.decode().then(()=>{
    // Match the local MP4 dimensions even when Safari defers decoding until playback.
    const still=document.createElement('canvas')
    still.width=index===1?800:960;still.height=index===1?604:720
    still.getContext('2d').drawImage(img,0,0,still.width,still.height)
    poster.image=still;poster.needsUpdate=true;renderer.initTexture(poster)
    if(!m.loaded){
      texture.image=still;texture.needsUpdate=true;renderer.initTexture(texture)
    }
  }).catch(()=>{})   // a poster that failed to load must not stop the stage
  m.denied=error=>{if(error.name!=='AbortError'){m.live=false;m.playing=false;m.loaded=false}}
  return m
}
function playMedia(x){
  for(let i=0;i<3;i++){
    const m=media[i],play=screenScale(i,x)>.005&&!paused&&!motion.matches&&onscreen&&!document.hidden
    m.live=play&&m.loaded
    if(play===m.playing)continue
    m.playing=play
    if(play)m.video.play().catch(m.denied)
    else m.video.pause()
  }
}

function resize(){
  width=stage.clientWidth;height=stage.clientHeight
  range=Math.max(1,main.offsetHeight-innerHeight)
  viewHeight.value=height
  portrait=width/height<=1.1
  path=cameraPath(width/height)
  renderer.setPixelRatio(Math.min(devicePixelRatio,touch.matches?1.5:1.75,Math.sqrt(2700000/(width*height))))
  renderer.setSize(width,height,false)
  for(let i=0;i<cues.length;i++)sections[i].dataset.zone=zone(cues[i][0],portrait)
  // Fit unbreakable German words using the actual variable-font metrics.
  for(const el of document.querySelectorAll('h1,h2,h3')){
    el.style.fontSize=''
    if(el.scrollWidth>el.clientWidth+1)
      el.style.fontSize=(parseFloat(getComputedStyle(el).fontSize)*el.clientWidth/el.scrollWidth*.989)+'px'
  }
  lastUI=-1
  if(ready)go(p)
}
function render(x,time,warm=null){
  path(x,cam)
  const run=coast(x,extra),az=cam.userData.orbit,yaw=tableYaw(az)
  const dist=ballAt(run,ball.position,ball.quaternion)
  rotateTable(ball.position,yaw)
  approach(x,cam,ball.position)
  ball.quaternion.premultiply(yawQ.setFromAxisAngle(axisY,yaw))
  ball.userData.reflect(run,time,dist,yaw)
  world(x,time,az,run)
  lights(x,shutter<0?0:1-smooth(0,.168,time-shutter))
  if(prevShadow!==run||x>.66&&x<.72||warm){
    renderer.shadowMap.needsUpdate=true;prevShadow=run
  }
  if(warm)warm()
  renderer.render(scene,cam)
}
function overlay(x){
  if(!motion.matches&&!paused&&lastUI>=0&&Math.abs(lastUI-x)<.032&&
    ((lastUI<.159&&x>=.159)||(lastUI>.159&&x<=.159)))shutter=clock
  if(clock-shutter>.168||paused||motion.matches)shutter=-1
  if(x===lastUI)return
  lastUI=x
  let active=-1,alpha=0
  for(let i=0;i<cues.length;i++){
    const a=cueAlpha(cues[i],x)
    if(a>alpha){alpha=a;active=i}
  }
  if(active!==prevCue){
    if(prevCue>=0){
      sections[prevCue].style.opacity='0'
      setActive(prevCue,false)
    }
    if(active>=0)setActive(active,true)
    prevCue=active
  }
  if(active>=0)sections[active].style.opacity=alpha
  if(x>.9){
    temp.copy(buttonPoint).project(cam)
    const left=(.5+temp.x*.5)*width,top=(.5-temp.y*.5)*height
    final.style.left=left+'px'
    final.style.top=top+'px'
  }
  const nav=x<.038?0:x>=.956?3:x>=.357&&x<.578?2:1
  if(nav!==activeNav){
    for(const t of tabs)t.removeAttribute('aria-current')
    tabs[nav].setAttribute('aria-current','location');activeNav=nav
  }
  if(active===7){
    for(let i=0;i<5;i++){
      const label=labels[i],start=labelTime[i]
      label.style.opacity=smooth(start-.004,start+.001,x)*(1-smooth(start+.0045,start+.007,x))
      temp.set(phones[i*3]+.17,5.12,.69).project(cam)
      const px=clamp((temp.x+1)/2)
      label.style.left=width*(Math.min(portrait?.753:.88,Math.max(portrait?.246:.47,px)))+'px'
      label.style.top=height*(portrait?.424:Math.max(.266,.462-temp.y*.5))+'px'
    }
  }
  meter.style.left=100*x+'%'
  const showNext=x<.032
  if(showNext!==nextVisible){next.inert=!showNext;nextVisible=showNext}
  next.style.opacity=1-smooth(.002,.032,x)
  transport.style.opacity=1-smooth(.929,.954,x)
  transport.inert=x>=.954
}
function repaint(){
  playMedia(p);render(p,clock);overlay(p)
}
function go(x){
  idle=extra=0
  goal=p=x;window.scrollTo(0,x*range)
  lastScroll=window.scrollY
  repaint()
}
function tick(now){
  raf=0
  if(!alive||document.hidden||!onscreen)return
  const ms=previous?now-previous:16.67,dt=Math.min(.075,ms/1000)
  previous=now
  frames[frame++%60]=ms
  const delta=goal-p
  if(!paused&&!motion.matches){
    clock+=dt
    if(Math.abs(delta)>.00001){idle=0;extra*=Math.exp(-14*dt)}
    else {
      idle+=dt
      const creep=.057*(1-Math.cos(idle*1.14))
      extra+=(creep-extra)*(1-Math.exp(-8*dt))
    }
  }
  if(delta!==0){
    p+=delta*(1-Math.exp(-(touch.matches?17:12)*dt))
    if(Math.abs(p-goal)<.000003)p=goal
    repaint()
  }else if(!paused&&!motion.matches&&p<.982)repaint()
  if((!paused&&!motion.matches&&p<.982)||p!==goal)raf=requestAnimationFrame(tick)
}
function resume(){
  if(!ready||!alive)return
  if(document.hidden||!onscreen){cancelAnimationFrame(raf);raf=0;stopMedia();return}
  if(!raf){previous=0;raf=requestAnimationFrame(tick)}
}
pause.onclick=()=>{
  paused=!paused
  pause.setAttribute('aria-pressed',String(paused))
  pause.setAttribute('aria-label',paused?'Animation fortsetzen':'Animation anhalten')
  repaint();resume()
}
function scroll(){
  if(!ready||dipping||!alive||scrollY===lastScroll)return
  lastScroll=scrollY
  const x=clamp(lastScroll/range)
  if(motion.matches){
    let i=0
    while(i<seek.length-1&&(seek[i]+seek[i+1])*.5<x)i++
    if(p!==seek[i]){extra=idle=0;p=goal=seek[i];repaint()}
  }else goal=x
  resume()
}
function jump(ev){
  if(!ready||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return
  ev.preventDefault()
  const id=ev.currentTarget.hash.slice(1),x=links[id]
  clearTimeout(menuTimer)
  dipping=true;dip.style.opacity='1'
  menuTimer=setTimeout(()=>{
    if(!ready)return
    go(x);history.replaceState(null,'','#'+id)
    dipping=false;dip.style.opacity='0';resume()
    if(ev.detail===0){
      const target=document.getElementById(id)
      target.tabIndex=-1;target.focus({preventScroll:true})
    }
  },motion.matches?0:105)
}
// Metal also specializes pipelines on the first real draw. Keep the default
// framebuffer, samples, vertex layouts, clipping, light rig and shadow pass intact.
const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
// The page is short until the stage is built, so the browser cannot restore the scroll itself: keep the reader's place here.
let place=null
try{
  if(['reload','back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type))place=sessionStorage.getItem('v24-place')
}catch{}
addEventListener('pagehide',()=>{try{if(ready)sessionStorage.setItem('v24-place',clamp(scrollY/range).toFixed(5))}catch{}})
async function prime(gl){
  const pixel=new Uint8Array(4)
  const finish=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
  const nodes=[],meshes=[]
  scene.traverse(o=>{
    nodes.push([o,o.frustumCulled])
    o.frustumCulled=false
    if(o.isMesh)meshes.push(o)
  })
  const stops=[0,.003,.045,.087,.103,.119,.159,.174,.218,.255,.28,.31,
    .352,.37,.405,.424,.451,.486,.52,.548,.573,.598,.621,.627,.646,
    .678,.69,.705,.723,.732,.741,.757,.779,.801,.818,.823,.85,.89,
    .942,.955,.97,.98]
  // Introduce the first vertex/material combinations in small groups.
  const batchSize=12,batches=Math.ceil(meshes.length/batchSize)
  const visible=[],ranges=[]
  for(let i=-batches;i<stops.length&&alive;i++){
    await nextFrame()
    if(!alive)break
    if(width!==stage.clientWidth||height!==stage.clientHeight)resize()
    for(const m of media)m.live=i%2===0
    render(i<0?.424:stops[i],0,()=>{
      for(const [o] of nodes){visible.push(o.visible);o.visible=true}
      if(i<0)for(let j=0;j<meshes.length;j++)
        meshes[j].visible=Math.floor(j/batchSize)===i+batches
      for(const o of meshes){
        const g=o.geometry,r=g.drawRange
        if(r.count===Infinity)continue
        ranges.push([g,r.start,r.count])
        g.setDrawRange(0,Infinity)
      }
    })
    finish()
    for(let j=0;j<nodes.length;j++)nodes[j][0].visible=visible[j]
    for(const [g,start,count] of ranges)g.setDrawRange(start,count)
    ranges.length=visible.length=0
  }
  for(const [o,cull] of nodes)o.frustumCulled=cull
  if(!alive)return
  // Keep the warmed drawing buffer intact for the first visible frame.
  range=Math.max(1,main.offsetHeight-innerHeight)
  prevShadow=-1
  if(place&&motion.matches)place=seek.reduce((a,b)=>Math.abs(b-place)<Math.abs(a-place)?b:a)
  go(place?+place:links[location.hash.slice(1)]??clamp(scrollY/range))
  finish()
}
async function init(){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})
  if(!gl){fallback();return}
  try{history.scrollRestoration='manual'}catch{}
  root.classList.add('cinema')
  for(let i=0;i<sections.length;i++)setActive(i,false)
  renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false})
  renderer.clippingPlanes=[new T.Plane(new T.Vector3(0,1,0),.001)]
  renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=T.BasicShadowMap
  renderer.debug.onShaderError=(gl,program,vs,fs)=>{
    console.error(gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs))
    fallback()
  }
  media=[...document.querySelectorAll('.project img')].map(makeMedia)
  const loaded=Promise.race([Promise.all(media.map(m=>m.start)),new Promise(resolve=>setTimeout(resolve,1100))])
  await Promise.all([document.fonts.ready,$('.brand img').decode().catch(()=>{}),nextFrame()])
  if(!alive)return
  resize()
  ball=marble(scene);lights=lighting(scene,cam,ball)
  world=build(scene,media)
  world(0,0,0,0);ballAt(0,ball.position);path(0,cam);lights(0,0)
  await Promise.all([renderer.compileAsync(scene,cam),...media.map(m=>m.image),loaded])
  if(!alive)return
  for(const m of media)m.live=true
  world(.424,0,0,.424)
  await renderer.compileAsync(scene,cam)
  await prime(gl)
  if(!alive)return
  for(const a of document.querySelectorAll('a[href^="#"]'))a.addEventListener('click',jump)
  addEventListener('scroll',scroll,{passive:true})
  addEventListener('resize',()=>{
    if(!ready)return
    if(width===stage.clientWidth&&height===stage.clientHeight)range=Math.max(1,main.offsetHeight-innerHeight)
    else {resize();resume()}
  })
  document.addEventListener('visibilitychange',resume)
  new IntersectionObserver(entries=>{onscreen=entries[0].isIntersecting;resume()}).observe(stage)
  motion.addEventListener('change',()=>{
    pause.hidden=motion.matches
    lastScroll=-1;scroll();resume()
  })
  pause.hidden=motion.matches
  ready=hook.ready=true
  root.classList.remove('loading');resume()
}
init().catch(e=>{console.error(e);fallback()})
