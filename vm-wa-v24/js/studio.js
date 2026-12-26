import * as T from '../lib/three.module.js'
import {letters, D, pin, R, smooth, bedHeight, Q, lime, tableYaw, fills, ballAt, segments, supported, point, rotateTable} from './config.js'
import {letterShape,rods,railPoint,floorCuts} from './solids.js'

export function paint(w,h,draw,linear=false){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(canvas)
  if(!linear)tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
}
// Project the silhouettes down the key light, layering increasingly soft penumbras.
// Atlas coordinates cover x [-24,24], z [-8,8].
function shadowAtlas(){
  return paint(2304,768,(ctx,w,h)=>{
    ctx.fillStyle='white';ctx.fillRect(0,0,w,h)
    ctx.translate(w/2,h/2);ctx.scale(48,48)
    ctx.fillStyle='#000'
    const forms=letters.map(l=>letterShape(l).extractPoints(28))
    const path=(arr,x,sx,sz,depth)=>{
      for(let j=0;j<arr.length;j++){
        const {x:a,y:b}=arr[j]
        const u=x+a+sx*b,v=depth+sz*b
        if(!j)ctx.moveTo(u,v);else ctx.lineTo(u,v)
      }
      ctx.closePath()
    }
    // The painted source stays outside the atlas. Only its shadow is visible.
    ctx.translate(-60,0)
    ctx.shadowOffsetX=60*48;ctx.shadowColor='#261b12'
    for(let i=0;i<letters.length;i++){
      const l=letters[i],form=forms[i]
      for(const [sx,sz,blur,alpha] of [[1.24,-.84,38,.076],[.89,-.56,16,.086],[.32,-.2,36,.065]]){
        ctx.shadowBlur=blur;ctx.globalAlpha=alpha
        for(let d=-.5;d<=.55;d+=.34){
          ctx.beginPath()
          path(form.shape,l.x,sx,sz,d)
          for(const hole of form.holes)path(hole,l.x,sx,sz,d)
          ctx.fill('evenodd')
        }
      }
      const feet={M:[[-1.71,1.03],[1.71,1.03]],N:[[-1.4,1.03],[1.4,1.03]],A:[[-1.47,1.12],[1.47,1.12]],O:[[0,1.42]],V:[[0,1.18]]}[l.id]||[[0,1.06]]
      for(const [u,size] of feet){
        for(const [b,a,pad] of [[51,.44,.47],[14,.64,.14],[4,.84,0],[1,.87,-.008]]){
          ctx.shadowBlur=b;ctx.globalAlpha=a
          ctx.fillRect(l.x+u-size/2-pad,-D/2-pad*.35,size+2*pad,D+pad*.7)
        }
      }
    }

  },true)
}
export function lighting(scene,cam,ball){
  const sun=new T.DirectionalLight(0xfff2df,2.64)
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-6.5,right:6.5,top:6.5,bottom:-6.5,near:1,far:32})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.radius=3.7;sun.shadow.normalBias=.012;sun.shadow.bias=-.00024
  const rim=new T.DirectionalLight(0xe4eeff,1.23)
  rim.position.set(4,3,-6)
  scene.add(sun,sun.target,rim,new T.HemisphereLight(0xf5f9ff,0xbeb6ad,1.97))
  const bounce=new T.PointLight(lime,.26,1.85,1.55)
  const strobe=new T.PointLight(0xfffaff,0,5)
  strobe.position.set(letters[1].x,2,1.76)
  scene.add(bounce,strobe)
  const atlas=shadowAtlas()
  const slots=letters.map(l=>new T.Vector4(l.x,l.w/2,0,0))
  const slice=floorCuts(),cuts=Array.from({length:24},()=>new T.Vector4())
  const uniforms={cuts:{value:cuts},cutCount:{value:0},slots:{value:slots},inv:{value:cam.projectionMatrixInverse},world:{value:cam.matrixWorld},atlas:{value:atlas},lift:{value:0},angle:{value:0},button:{value:0},marble:{value:ball.position}}
  const mat=new T.ShaderMaterial({
    uniforms,depthWrite:false,
    vertexShader:`varying vec2 xy;
      void main(){xy=position.xy;gl_Position=vec4(xy,1.,1.);}`,
    fragmentShader:`uniform mat4 inv,world;
      uniform sampler2D atlas;
      uniform float lift,angle,button;
      uniform vec4 slots[10],cuts[24];
      uniform int cutCount;
      uniform vec3 marble;
      varying vec2 xy;
      void main(){
        vec3 ray=normalize(mat3(world)*(inv*vec4(xy,1.,1.)).xyz);
        float down=max(.0001,-ray.y);
        vec2 floorXZ=cameraPosition.xz+ray.xz*cameraPosition.y/down;
        // Circular sweep from a horizontal floor into a vertical wall, radius 14.
        float lateral=max(.001,length(ray.xz));
        float slope=ray.y/lateral;
        float start=length(cameraPosition.xz)+24.;
        float h=cameraPosition.y+start*slope;
        float b=slope*(h-14.);
        float dx=(-b+sqrt(max(0.,b*b-(1.+slope*slope)*h*(h-28.))))/(1.+slope*slope);
        float bend=h<=0.?0.:(h+14.*slope>=14.?1.:clamp(dx/14.,0.,1.));
        float falloff=exp(-dot(xy+vec2(.32,-.36),xy+vec2(.32,-.36))*.84);
        float sun=exp(-pow(abs(xy.x+.52*xy.y+.36)*1.16,2.));
        vec3 c=vec3(.846,.826,.79)+.065*falloff+.028*sun;
        c+=.033*(1.-smoothstep(0.,1.,bend))-.012*xy.x;
        c+=.003*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5);
        vec2 uv=floorXZ/vec2(48.,-16.);
        float extent=max(abs(uv.x),abs(uv.y));
        vec3 shade=texture2D(atlas,clamp(.5+uv,.001,.999)).rgb;
        shade=mix(shade,vec3(1.),smoothstep(.445,.496,extent));
        vec2 q=floorXZ-vec2(${Q.toFixed(5)},0.);
        q=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*q;
        float base=exp(-dot(q,q)*.72)*.34+.52*exp(-pow(abs(q.x),4.)*3.-pow(abs(q.y),4.)*12.);
        float raised=lift;
        if(lift>0.){
          for(int i=0;i<10;i++){
            vec4 slot=slots[i];
            float dx=abs(floorXZ.x-slot.x)-slot.y;
            if(i!=8)raised=mix(raised,slot.w,1.-smoothstep(.04,.31,dx));
          }
        }
        shade=mix(shade,vec3(1.-base),raised);
        c*=mix(vec3(1.),shade,vec3(.87,.86,.83));
        // Union the actual cuts before shading, so adjoining openings have
        // one bevel and no bright seam where the clearances overlap.
        float aa=clamp(length(fwidth(floorXZ))*.38,.002,.028);
        if(cutCount>0){
          float gap=100.,front=0.,travel=0.;
          for(int i=0;i<24;i++){
            if(i>=cutCount)break;
            vec4 cut=cuts[i];
            float r=min(.074,cut.z);
            vec2 q=abs(floorXZ-vec2(cut.x,0.))-cut.yz+r;
            float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r;
            if(d<gap){
              gap=d;
              front=cut.z-floorXZ.y;
              travel=cut.w;
            }
          }
          float lip=.023*travel;
          float shadow=exp(-max(0.,front)*8.);
          vec3 interior=vec3(.19,.17,.15)*(1.-.72*shadow)*(1.-.46*exp(12.*min(gap,0.)));
          c=mix(c,vec3(1.,.987,.946),1.-smoothstep(lip-aa,lip+aa,gap));
          c=mix(c,interior,1.-smoothstep(-aa,aa,gap));
        }
        c*=1.-button*.7*(1.-smoothstep(.56,.89,distance(floorXZ,vec2(${pin[0].toFixed(4)},${pin[2].toFixed(4)}))));
        vec2 delta=floorXZ-marble.xz;
        float contact=exp(-dot(delta,delta)*7.-max(0.,marble.y-.38)*3.);
        c*=1.-.56*contact;
        c+=vec3(.054,.065,-.085)*exp(-dot(delta,delta)*2.-marble.y*1.36);
        gl_FragColor=vec4(c,1.);
      }`})
  const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  backdrop.frustumCulled=false;backdrop.renderOrder=100
  scene.add(backdrop)
  return (p,flash)=>{
    bounce.position.copy(ball.position);strobe.intensity=flash*7
    const v=sun.target.position
    v.copy(ball.position)
    v.x=Math.round(v.x*95)/95;v.y=Math.round(v.y*95)/95
    sun.position.set(v.x-9,v.y+11,v.z+6.9)
    uniforms.button.value=smooth(.824,.86,p)
    uniforms.cutCount.value=slice(p,cuts)
    let lift=0
    for(let i=0;i<slots.length;i++){
      const depth=-bedHeight(p,i)
      slots[i].w=smooth(0,2.4,depth)
      lift=Math.max(lift,slots[i].w)
    }
    uniforms.lift.value=lift
    uniforms.angle.value=tableYaw(cam.userData.orbit)
  }
}

// Soft stationary occlusion from the rails on the lacquer, independent of the moving shadow map.
export function railAtlas(){
  return paint(2432,320,(ctx,w,h)=>{
    ctx.fillStyle='white';ctx.fillRect(0,0,w,h)
    ctx.translate(w/2-3000,h-32);ctx.scale(64,-64)
    ctx.shadowOffsetX=3000;ctx.shadowColor='#000'
    ctx.lineWidth=.048
    rods(path=>{
      ctx.beginPath()
      for(const point of path){
        const dz=Math.max(0,point.z-.54)
        ctx.lineTo(point.x+.19*dz,point.y-.3*dz)
      }
      ctx.globalAlpha=.34;ctx.shadowBlur=6;ctx.stroke()
      ctx.globalAlpha=.25;ctx.shadowBlur=19;ctx.stroke()
    })
  },true)
}
// Use CSS pixels so the minimum diameter survives the adaptive render scale.
// The two attributes describe the radial offset and the local tie pitch in world units.
export const viewHeight={value:1}
export function trackFinish(base=null){
  const tie=!!base
  const mat=tie?base.clone():new T.MeshStandardMaterial({color:0x424446,roughness:.245,metalness:.55})
  mat.transparent=tie
  mat.depthWrite=!tie
  mat.customProgramCacheKey=()=>tie?'saddle':'guide'
  mat.onBeforeCompile=s=>{
    s.uniforms.viewHeight=viewHeight
    s.vertexShader=`uniform float viewHeight;
      attribute vec4 radial;
      ${tie?'attribute vec3 spacing; varying float visibility;':''}
    `+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec4 centre=modelViewMatrix*vec4(position-radial.xyz,1.);
      float px=viewHeight*projectionMatrix[1][1]*.5/max(.001,-centre.z);
      transformed+=radial.xyz*max(0.,.78/(radial.w*px)-1.);
      ${tie?`
        vec3 pitch=mat3(modelViewMatrix)*spacing;
        float interval=length(pitch.xy+centre.xy*pitch.z/max(.001,-centre.z))*px;
        visibility=smoothstep(3.,5.,interval);
      `:''}`)
    if(tie){
      s.fragmentShader='varying float visibility;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        diffuseColor.a*=visibility;
        #include <opaque_fragment>`)
    }else s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 rv=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float l=abs(dot(rv,normalize(vec3(.32,1.,.48)))-.48);
      outgoingLight+=vec3(.55,.54,.506)*(1.-smoothstep(.02,.135+fwidth(l)*.48,l));
      #include <opaque_fragment>`)
  }
  return mat
}
export function lacquer(occlusion,letter){
  const seed=new T.Vector3()
  ballAt([.088,.159,.247,.277,.35,.532,.623,.687,.735,.875][letter.i],seed)
  seed.x-=letter.x;seed.z=D/2

  const mat=new T.MeshStandardMaterial({color:0xf3efe7,vertexColors:true,roughness:.33})
  const level={value:-1}
  mat.userData.level=level;mat.userData.ao=occlusion
  mat.onBeforeCompile=s=>{
    s.uniforms.seed={value:seed}
    s.uniforms.level=level
    s.uniforms.occlusion={value:occlusion}
    s.vertexShader='varying vec3 localPos,studioPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPos=position; studioPos=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader='uniform float level; uniform vec3 seed; uniform sampler2D occlusion; varying vec3 localPos,studioPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 d=localPos-seed;
      float ripple=.069*sin(d.x*6.+d.y*3.)+.033*sin(d.y*10.-d.x*7.+d.z*4.);
      float radius=length(d*vec3(.97,.92,.83))-.16*d.y+ripple;
      float fill=1.-smoothstep(level*6.4-.18,level*6.4-.12,radius);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.747,1.05,.003)*diffuseColor.r,fill);`)
      .replace('#include <opaque_fragment>',`
      vec3 wn=inverseTransformDirection(normal,viewMatrix);
      float railAO=texture2D(occlusion,vec2((localPos.x+(${letter.x.toFixed(5)}))/38.+.5,(localPos.y+.5)/5.)).r;
      float front=smoothstep(.95,1.,wn.z);
      outgoingLight*=1.-.32*abs(wn.x);
      outgoingLight*=mix(1.,(1.04+.174*smoothstep(0.,4.,localPos.y))*railAO,front);
      outgoingLight+=vec3(.079,.081,.095)*front*(1.-fill)*smoothstep(.35,2.9,studioPos.y);
      float pocket=exp(-abs(localPos.z)*3.);
      outgoingLight*=1.-.16*exp(-max(0.,localPos.y)*2.8)-.24*pocket;
      float windowLight=sin(studioPos.x*.47+studioPos.y*.28);
      outgoingLight*=.965+.038*smoothstep(-.91,.49,windowLight);
      outgoingLight+=.06*fill*vec3(.64,1.,.0);
      #include <opaque_fragment>`)
  }
  return mat
}

// A reflection proxy of the actual cut outlines, including the bores of both O's.
function silhouettes(){
  return paint(2048,256,(ctx,w,h)=>{
    ctx.scale(w/38,-h/4.25);ctx.translate(19,-4.125)
    for(const l of letters){
      const pts=letterShape(l).extractPoints(48)
      ctx.beginPath()
      for(const arr of [pts.shape,...pts.holes]){
        ctx.moveTo(l.x+arr[0].x,arr[0].y)
        for(const a of arr)ctx.lineTo(l.x+a.x,a.y)
        ctx.closePath()
      }
      ctx.fillStyle='white';ctx.fill('evenodd')
    }
  },true)
}
export function marble(scene){
  const guide=Array.from({length:12},()=>new T.Vector3())
  const mat=new T.ShaderMaterial({
    uniforms:{flatten:{value:0},page:{value:new T.Color(lime)},tick:{value:0},forms:{value:silhouettes()},guide:{value:guide},paintX:{value:-20},travel:{value:0}},
    vertexShader:`varying vec3 pos,n,local;
      void main(){local=normal;pos=(modelMatrix*vec4(position,1.)).xyz;
      n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader:`uniform float tick,paintX,travel,flatten;
      uniform vec3 page;
      uniform sampler2D forms;
      uniform vec3 guide[12];
      varying vec3 pos,n,local;
      float rayGap(vec3 o,vec3 r,vec3 a,vec3 b){
        vec3 s=b-a,d=a-o;
        vec3 h=s-dot(s,r)*r;
        float t=clamp(-dot(h,d)/max(dot(h,h),.0000001),0.,1.);
        vec3 q=d+t*s;
        return length(q-r*max(dot(q,r),0.));
      }
      void main(){
        if(flatten>=1.){
          gl_FragColor=vec4(page,1.);
          #include <colorspace_fragment>
          return;
        }
        vec3 N=normalize(n),V=normalize(cameraPosition-pos),r=reflect(-V,N);
        float lit=dot(N,normalize(vec3(-.76,1.,.52)));
        float rim=1.-smoothstep(.02,.47,clamp(dot(V,N),0.,1.));
        vec3 c=vec3(.709,.966,.004)*(.24+.81*smoothstep(-.82,.77,lit));
        c+=vec3(.12,.113,.004)*max(0.,-N.y);
        float t=(.54-pos.z)/min(-.001,r.z);
        vec2 hit=pos.xy+t*r.xy;
        vec2 uv=(hit+vec2(19.,.125))/vec2(38.,4.25);
        float logo=texture2D(forms,clamp(uv,.001,.999)).a*step(r.z,-.001);
        vec3 tint=mix(vec3(.56,.83,.01),vec3(.99,.977,.935),step(paintX,hit.x));
        c=mix(c,tint,logo*.26*(1.-rim));
        float gap=10.;
        for(int j=0;j<5;j++){
          gap=min(gap,rayGap(pos,r,guide[j],guide[j+1]));
          gap=min(gap,rayGap(pos,r,guide[j+6],guide[j+7]));
        }
        c*=.29+.71*smoothstep(.009,.024,gap);
        c+=.084*exp(-abs(gap-.026)*126.);
        vec3 w=normalize(vec3(-.69+.075*sin(tick*.8+travel*.33),.89,.62));
        vec3 u=normalize(cross(w,vec3(0.,1.,0.)));
        vec2 panel=vec2(dot(u,r),dot(cross(w,u),r));
        vec2 edge=abs(panel)-vec2(.295,.197);
        float softbox=(1.-smoothstep(-.024,.048,max(edge.x,edge.y)))*step(.0,dot(r,w));
        c+=vec3(1.,.981,.92)*(.87*softbox*smoothstep(.002,.025,abs(panel.x+.055))+.26*pow(max(dot(w,r),0.),11.));
        c+=vec3(.84,.86,.93)*pow(max(dot(r,normalize(vec3(.89,.5,-.21))),0.),33.);
        c+=.046*pow(max(dot(r,normalize(vec3(.07,.43,1.))),0.),9.);
        c*=1.-.19*rim;
        if(local.z>0.)c*=1.-.19*(1.-smoothstep(.002,.011,abs(length(local.xy)-.128)));
        gl_FragColor=vec4(mix(c,page,flatten),1.);
        #include <colorspace_fragment>
      }`
  })
  const ball=new T.Mesh(new T.SphereGeometry(R,48,32),mat)
  ball.castShadow=true;scene.add(ball)
  const samples=[]
  for(const s of segments){
    if(!supported(s))continue
    const rows=Math.ceil(s.length/.021)
    for(let j=0;j<rows;j++)samples.push({
      center:point(s,j/rows,new T.Vector3()),
      a:railPoint(s,j/rows,-1,new T.Vector3()),
      b:railPoint(s,j/rows,1,new T.Vector3()),
      loop:s.kind==='loop'
    })
  }
  const target=new T.Vector3()
  ball.userData.reflect=(p,time,dist,yaw)=>{
    const uniforms=mat.uniforms
    uniforms.flatten.value=smooth(.970,.979,p)
    uniforms.tick.value=time;uniforms.travel.value=dist
    let i=0
    while(i<10&&p>=fills[i])i++
    uniforms.paintX.value=i===10?20:letters[i].x-letters[i].w/2
    ballAt(p,target)
    let nearest=0,min=Infinity
    const loop=p>=.735&&p<=.823
    for(let j=0;j<samples.length;j++){
      const row=samples[j]
      if(row.loop!==loop)continue
      const d=row.center.distanceToSquared(target)
      if(d<min){min=d;nearest=j}
    }
    for(let j=0;j<6;j++){
      const row=samples[Math.min(samples.length-1,Math.max(0,nearest+(j-2.5)*10))]
      if(row.loop!==loop||row.center.distanceToSquared(target)>1.32){
        guide[j].copy(target);guide[j+6].copy(target)
      }else{
        guide[j].copy(row.a);guide[j+6].copy(row.b)
      }
      if(loop){rotateTable(guide[j],yaw);rotateTable(guide[j+6],yaw)}
    }
  }
  return ball
}
