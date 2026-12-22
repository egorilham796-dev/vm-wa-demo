import * as T from 'three';
import {mergeGeometries} from '../lib/jsm/utils/BufferGeometryUtils.js';
import {parts,partZ,glassShift} from './story.js';

const tau=Math.PI*2, lime=0xd7f908;
export function studio(renderer,scene){
  const room=new T.Scene(),plane=new T.PlaneGeometry();
  room.background=new T.Color(0x171716);
  function box(x,y,z,w,h,intensity,color=0xffffff){
    const mat=new T.MeshBasicMaterial({color,side:T.DoubleSide});
    mat.color.multiplyScalar(intensity);
    const panel=new T.Mesh(plane,mat);
    panel.position.set(x,y,z);
    panel.scale.set(w,h,1);panel.lookAt(0,0,0);room.add(panel);
  }
  box(-4,6,2,8,2.7,6);
  box(-4,5.4,3.8,8,.2,7);
  box(4,6,-4,6.5,1.7,10,0xfff6e7);
  box(7,1,2,1.1,6,3);
  box(7,1,3,.16,6,6);
  box(-6,-1,-4,1.5,8,5);
  box(1,-5,1,6,1,1.75,0xffecd7);
  box(-5,-2.1,6,2.8,8,1.45);
  box(0,1,7,4,5,.58);
  box(3,1,-7,4,7,2);
  const pm=new T.PMREMGenerator(renderer);
  scene.environment=pm.fromScene(room,0,.1,25).texture;
  pm.dispose();plane.dispose();
  for(const child of room.children)child.material.dispose();
  const key=new T.DirectionalLight(0xfffaf0,2.25);
  key.position.set(-3,5,3);scene.add(key);
  const rim=new T.DirectionalLight(0xfffee9,3.5);
  rim.position.set(2,3,-5);scene.add(rim);
}

export function mesh(parent,geo,mat,z=0){
  const m=new T.Mesh(geo,mat);m.position.z=z;parent.add(m);return m;
}
export function canvasMap(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;
  return t;
}
function dial(){
  return canvasMap(3072,3072,(ctx,w)=>{
    const r=w*.453;
    ctx.translate(w/2,w/2);
    function text(label,angle,reverse,size,tracking){
      ctx.save();ctx.rotate(angle);

      ctx.font='500 '+size+'px Poppins,sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      const sign=reverse?-1:1;
      const steps=Array.from(label,c=>(ctx.measureText(c).width+tracking)*sign/r);
      ctx.rotate(-steps.reduce((a,b)=>a+b,0)/2);
      for(let i=0;i<label.length;i++){
        ctx.rotate(steps[i]/2);
        ctx.fillText(label[i],0,-r*sign);ctx.rotate(steps[i]/2);
      }
      ctx.restore();
    }
    ctx.fillStyle='#f5f4ee';
    text('V&M WERBEAGENTUR',-.19,false,108,19);
    text('1:1.2 / 50',-.12,true,110,20);
    text('56244 KUHNHÖFEN',1.43,false,71,14);
    for(let j=0;j<3;j++){
      ctx.save();ctx.rotate(-1.7+j*.063);ctx.fillStyle=j===0?'#D7F908':'#f5f4ee';
      ctx.fillRect(-10,-r-39,20,78);ctx.restore();
    }
    ctx.beginPath();ctx.arc(-r*.84,r*.54,24,0,tau);ctx.fill();
  });
}
function scaleMap(aperture){
  return canvasMap(4096,192,(c,w,h)=>{
    c.translate(w,h);c.rotate(Math.PI);
    c.textAlign='center';c.fillStyle='#f4f4f4';
    c.font='500 74px Poppins,sans-serif';
    const labels=aperture?['1.2','2','2.8','4','5.6','8','11','16']:['m','0.5','0.7','1','1.5','2','3','5','10','∞'];
    for(let j=0;j<2;j++)for(let n=0;n<labels.length;n++){
      const x=j*2048+130+n*182;
      c.fillStyle=n===0?'#d7f908':'#f4f4f4';
      c.fillText(labels[n],x,100);
      c.fillRect(x-3,118,6,64);
      if(n<labels.length-1)for(let k=1;k<5;k++) c.fillRect(x+k*36.4,147,2.5,35);
    }
  });
}
function lathe(profile,n=144,length=tau){
  return new T.LatheGeometry(profile.map(v=>new T.Vector2(v[0],v[1])),n,0,length).rotateX(Math.PI/2);
}
function band(r,h,z,inner,b=.014,n=144,length=tau){
  const a=z-h/2,d=z+h/2;
  return lathe([[inner+b,a],[r-b,a],[r,a+b],[r,d-b],[r-b,d],[inner+b,d],[inner,d-b],[inner,a+b],[inner+b,a]],n,length);
}
function paint(geo,hex){
  const c=new T.Color(hex),colors=new Float32Array(geo.attributes.position.count*3);
  for(let i=0;i<colors.length;i+=3)c.toArray(colors,i);
  geo.setAttribute('color',new T.BufferAttribute(colors,3));return geo;
}
function repeat(parent,geo,material,n,r,z,phase=0){
  const inst=new T.InstancedMesh(geo,material,n);
  const m=new T.Matrix4();
  for(let i=0;i<n;i++){
    const a=i*tau/n+phase;
    m.makeRotationZ(a);m.setPosition(r*Math.cos(a),r*Math.sin(a),z);
    inst.setMatrixAt(i,m);
  }
  parent.add(inst);
}
// Thin overlapping leaves. The arc at the inside edge approaches a regular decagon.
// Only the vertex positions change when the opening changes.
const p0=new T.Vector3(),p1=new T.Vector3(),p2=new T.Vector3();
function updateNormals(g,indices){
  const n=g.attributes.normal,positions=g.attributes.position;
  n.array.fill(0);
  for(let i=0;i<indices.length;i+=3){
    p0.fromBufferAttribute(positions,indices[i]);
    p1.fromBufferAttribute(positions,indices[i+1]).sub(p0);
    p2.fromBufferAttribute(positions,indices[i+2]).sub(p0);
    p1.cross(p2);
    for(let j=i;j<i+3;j++){
      const a=indices[j]*3;
      n.array[a]+=p1.x;n.array[a+1]+=p1.y;n.array[a+2]+=p1.z;
    }
  }
  g.normalizeNormals();n.needsUpdate=true;
}
function diaphragm(parent){
  const g=new T.BufferGeometry(),pos=[],colors=[],indices=[],N=10;
  const rows=[0,.007,.18,.4,.65,.82,1];
  const cols=[0,.009,.02,.18,.4,.6,.82,.975,1.009];
  for(let b=0;b<N;b++)for(let j=0;j<rows.length;j++)for(let i=0;i<cols.length;i++){
    const k=pos.length/3,l=cols.length;
    pos.push(0,0,0);
    const v=(i===0?.003:i===1||j===0?.17:.019+.043*cols[i])*(.65+.35*Math.sin(b*2.6+2));
    colors.push(v,v*.99,v*.96);
    if(j&&i)indices.push(k-l-1,k-1,k,k-l-1,k,k-l);
  }
  const attr=new T.Float32BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage);
  g.setIndex(indices);g.setAttribute('position',attr);
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const m=mesh(parent,g,new T.MeshStandardMaterial({metalness:.55,roughness:.47,vertexColors:true,side:T.DoubleSide}));
  m.frustumCulled=false;
  let last=-1;
  function set(value){
    if(value===last)return;
    last=value;
    let k=0;
    for(let b=0;b<N;b++)for(let j=0;j<rows.length;j++)for(let i=0;i<cols.length;i++){
      const u=cols[i],v=rows[j],start=.035+value*1.38;
      const r=start*(1-.034*Math.sin(Math.PI*u))*(1-v)+1.57*v;
      const a=(b+u)*tau/N+.92*Math.sqrt(v+.025)*(1-value*.83)+value*.59;
      attr.setXYZ(k++,r*Math.cos(a),r*Math.sin(a),.006*u+.012*Math.sin(u*2.8)+v*.005);
    }
    attr.needsUpdate=true;
    if(!g.attributes.normal)g.computeVertexNormals();
    else updateNormals(g,indices);
  }
  set(.3);return set;
}

// Analytic softbox reflections over a polished convex surface. Each coating has
// a slightly different curvature and reflectivity. No screen-space refraction.
const glassVertex=`
varying vec3 N,V; varying vec2 xy;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  N=normalMatrix*normal; V=-p.xyz; xy=uv*2.-1.;
  gl_Position=projectionMatrix*p;
}`;
const glassFragment=`
varying vec3 N,V; varying vec2 xy;
uniform float weight, powerOn, diagram;
float strip(float d,float width,float softness){
  return 1.-smoothstep(width,width+softness,abs(d));
}
void main(){
  vec3 v=normalize(V), n=normalize(N);
  vec3 r=reflect(-v,n);
  float f=pow(max(0.,1.-abs(dot(n,v))),2.);
  float radius=length(xy);
  float edge=smoothstep(.79,1.,radius);
  float a=r.y+.34*r.x-.21*r.x*r.x;
  float b=r.x-.17*r.y;
  float key=strip(a-.59,.104,.047)*smoothstep(-.88,-.32,-b)*(1.-smoothstep(.57,.9,a));
  float line=strip(a-.403,.006,.013)*smoothstep(-.5,.44,-b);
  float bounce=strip(b-.78,.032,.09)*strip(a+.04,.23,.22);
  float glow=exp(-9.*dot(r.xy-vec2(-.5,.4),r.xy-vec2(-.5,.4)));
  float bank=r.y-.34*r.z-.15*r.z*r.z;
  float fall=strip(r.z+.12,.21,.49)*smoothstep(.61,.95,-r.x);
  float upper=strip(bank-.055,.081,.043)*fall;
  float soft=exp(-11.*pow(abs(bank-.09),2.))*fall;
  float returnLight=strip(r.y+.84+.18*r.z,.013,.045)*strip(r.z+.22,.18,.32);
  float flare=exp(-46.*dot(r.xy+vec2(.64,.72),r.xy+vec2(.64,.72)));
  float scratch=strip(bank+.079,.005,.012)*fall;
  float arc=strip(radius-.962,.004,.009);
  float arc2=strip(length(xy+vec2(.07,-.08))-.78,.004,.014);
  vec3 film=vec3(.49,.59,.61)*(.056+.34*glow+.19*edge+.47*soft);
  film+=vec3(.92,.97,1.)*(.78*key+line+.51*bounce+.55*upper+.93*scratch);
  film+=vec3(.85,.92,.38)*powerOn*(arc2*.28+arc*.53+edge*.07+.82*returnLight+.3*flare);
  film+=vec3(.86,.78,.58)*strip(a+.63,.025,.055)*.34;
  float alpha=weight*(.34+.28*soft+.31*upper+.55*scratch+.64*returnLight+.38*flare+.64*key+.72*line+.6*bounce+.38*glow+.39*edge+.48*arc+.28*arc2+.36*f);
  float sheen=strip(xy.x+.42*xy.y-.22,.092,.16);
  film+=diagram*(vec3(.23,.27,.27)*(.6+sheen)+vec3(.86,.93,.62)*smoothstep(.89,1.,radius));
  alpha+=diagram*(.21+.44*edge+.16*sheen);
  gl_FragColor=vec4(film,clamp(alpha,0.,.92));
}`;
// Front of each element doubles as the substrate for graphics / media.
export function surface(r,sag,offset,n=128,steps=20){
  const points=[];
  for(let i=steps;i>=0;i--){
    const t=i/steps;
    points.push([r*t,offset+sag*(1-t*t)*(.98+.02*t*t)]);
  }
  const geo=lathe(points,n);
  const {position,uv}=geo.attributes;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/r*.5,.5+position.getY(i)/r*.5);
  return geo;
}
export function buildLens(scene){
  const layers=parts.map(()=>{const g=new T.Group();scene.add(g);return g});
  const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.82,roughness:.305});
  const diagram={value:0};
  metal.onBeforeCompile=shader=>{
    shader.uniforms.diagram=diagram;
    shader.fragmentShader='uniform float diagram;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float silhouette=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      float stripLight=smoothstep(.35,.97,abs(normal.y-.3*normal.x));
      outgoingLight+=diagram*(vec3(.016,.017,.017)+vec3(.56,.60,.52)*silhouette*(.2+.8*stripLight)+vec3(.13)*stripLight);
      #include <opaque_fragment>
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))))-.5;
    roughnessFactor+=grain*.038;
    diffuseColor.rgb*=1.+grain*.085;
    `);
  };
  const ink=new T.MeshStandardMaterial({color:0xfffef9,metalness:.17,roughness:.46,transparent:true,depthWrite:false});
  const glass=[], lamp=new T.MeshBasicMaterial({color:lime});
  const dark=0x161615,satin=0x383838,bright=0x777773,edge=0x575756;
  const rib=new T.Shape();
  rib.moveTo(-.024,-.028);rib.lineTo(.018,-.026);rib.lineTo(.028,-.016);
  rib.lineTo(.028,.016);rib.lineTo(.018,.026);rib.lineTo(-.024,.028);rib.closePath();
  const teeth=paint(new T.ExtrudeGeometry(rib,{depth:.52,bevelEnabled:false}).translate(0,0,-.26),0x343435);
  const bolt=mergeGeometries([
    paint(band(.06,.019,0,.005,.004,24),dark),
    paint(band(.045,.02,.007,.017,.004,24),bright),
    paint(band(.019,.006,.009,0,.001,6),dark)
  ]);
  let blade;
  for(let i=0;i<parts.length;i++){
    const layer=layers[i],batch=[];
    const add=(color,...args)=>batch.push(paint(band(...args),color));
    function print(tex,geo){
      const m=ink.clone();m.map=tex;
      m.emissive.setHex(0x777777);m.emissiveMap=tex;
      return mesh(layer,geo,m);
    }
    function baffled(r,h,z,count){
      add(0x101011,r+.078,h,z,r,.007);
      for(let j=0;j<count;j++)add(0x242426,r+.012,.024,z+h*((j+.5)/count-.5),r-.041,.009,96);
    }
    if(i===0){
      add(satin,1.977,.508,-.022,1.51,.04);
      add(edge,1.994,.042,.149,1.959,.009);
      add(0x29292a,1.984,.085,.21,1.53,.016);
      add(bright,1.978,.014,.25,1.953,.005);
      add(dark,1.932,.016,.253,1.586,.005);
      add(0x494948,1.916,.009,.263,1.901,.003);
      add(satin,1.61,.036,.245,1.539,.01);
      add(edge,1.557,.03,.211,1.492,.005);
      baffled(1.536,.38,-.004,7);
      print(dial(),dialFace());
      add(dark,1.994,.106,.065,1.96);
      add(0x666560,1.994,.017,.007,1.958,.006);
      mesh(layer,band(2.001,.055,.068,1.97,.009,192),lamp);
      for(let j=0;j<4;j++)add(j===3?edge:satin,1.99,.039,-.039-.055*j,1.957,.008);
    }else if(i===1){
      add(dark,1.947,.87,0,1.49,.035);
      add(satin,1.973,.61,.103,1.921);
      add(edge,1.986,.034,.402,1.942,.008);
      add(edge,1.986,.034,-.187,1.942,.008);
      repeat(layer,teeth,metal,174,1.982,.106);
      add(satin,1.961,.216,-.318,1.88);
      print(scaleMap(false),lathe([[1.964,-.423],[1.964,-.207]],192));
      baffled(1.45,.84,0,12);
      repeat(layer,bolt,metal,8,1.72,.432);
    }else if(i===2){
      add(satin,1.93,.105,0,1.405);
      add(edge,1.912,.025,.06,1.85,.005);
      add(bright,1.48,.016,.058,1.462,.005);
      add(dark,1.83,.034,.05,1.519,.008);
      repeat(layer,bolt,metal,10,1.705,.065);
      repeat(layer,paint(new T.BoxGeometry(.097,.012,.006),bright),metal,100,1.604,.07);
      blade=diaphragm(layer);
    }else if(i===3){
      add(satin,1.92,.512,.03,1.452,.033);
      add(bright,1.954,.021,.26,1.898,.006);
      add(edge,1.962,.039,.21,1.899,.008);
      add(dark,1.955,.253,.056,1.9);
      print(scaleMap(true),lathe([[1.958,-.071],[1.958,.181]],192));
      repeat(layer,paint(new T.BoxGeometry(.066,.041,.103),satin),metal,144,1.94,-.153);
      baffled(1.43,.33,-.045,6);
      add(edge,1.54,.023,.288,1.441,.007);
    }else if(i===4||i===5){
      const r=i===4?1.856:1.715;
      add(satin,r,.35,0,1.32,.029);
      add(edge,r+.018,.051,.102,r-.07);
      add(dark,r+.006,.115,-.035,r-.084);
      add(bright,r,.022,-.124,r-.061,.005);
      add(edge,1.379,.021,.177,1.305,.006);
      baffled(1.313,.29,0,5);
      repeat(layer,bolt,metal,6,1.51,.17);
    }else{
      add(0x939391,1.663,.171,.02,1.21,.019);
      add(dark,1.396,.255,-.034,1.164);
      add(edge,1.492,.025,-.068,1.438,.008);
      for(let j=0;j<3;j++)batch.push(paint(band(1.693,.079,-.139,1.369,.012,38,1.24).rotateZ(j*tau/3),0xa5a5a2));
      repeat(layer,bolt.clone().rotateX(Math.PI),metal,6,1.55,-.066,0);
      for(let j=0;j<9;j++)batch.push(paint(band(1.327,.018,-.165,1.222,.004,5,.051).rotateZ(.4+j*.076),0xb4a682));
    }
    mesh(layer,mergeGeometries(batch),metal);
    if(i!==2&&i!==6){
      const r=[1.499,1.42,0,1.42,1.292,1.292][i],sag=[.388,.292,0,.232,.19,.194][i],z=[.087,.028,0,.013,-.038,-.045][i];
      const front=surface(r,sag,z),back=surface(r,i===0?.23:.118,-z+.024,96,12).rotateY(Math.PI);
      const mat=new T.ShaderMaterial({vertexShader:glassVertex,fragmentShader:glassFragment,transparent:true,
        depthWrite:false,uniforms:{weight:{value:1},powerOn:{value:0},diagram}});
      const element=mesh(layer,mergeGeometries([front,back]),mat);
      glass.push(element);
    }
  }
  // Diffuse falloff from the illuminated strip on the surrounding black metal.
  const auraMap=canvasMap(8,128,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,0,h);
    for(let i=0;i<=32;i++)grad.addColorStop(i/32,'rgba(215,249,8,'+Math.exp(-Math.abs(i-16)*.31)+')');
    c.fillStyle=grad;c.fillRect(0,0,w,h);
  });
  const auraMat=new T.MeshBasicMaterial({map:auraMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  mesh(layers[0],lathe([[2.014,-.141],[2.014,.277]],192),auraMat);
  const spill=auraMat.clone();
  spill.map=auraMap.clone();spill.map.repeat.y=.5;
  mesh(layers[0],lathe([[2.236,.065],[2.002,.065]],192),spill);
  const axis=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0,0,-10),new T.Vector3(0,0,8.15)]),
    new T.LineBasicMaterial({color:lime,transparent:true,depthWrite:false}));
  axis.renderOrder=1;scene.add(axis);
  const beam=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(3*17),3);
  beam.setAttribute('position',xyz);
  const sparks=new T.Points(beam,new T.PointsMaterial({color:lime,size:.081,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  sparks.frustumCulled=false;sparks.renderOrder=2;scene.add(sparks);
  function update(q,light,time=0){
    diagram.value=q.diagram;
    sparks.visible=axis.visible=q.diagram>0;
    if(axis.visible){
      axis.material.opacity=.64*q.diagram;sparks.material.opacity=q.diagram;
      for(let i=0;i<xyz.count;i++){
        const d=(i*.618034+time*.15)%1;
        xyz.setXYZ(i,.032*Math.sin(i*32),.032*Math.cos(i*32),8.15-18.15*d);
      }
      xyz.needsUpdate=true;
    }
    for(let j=0;j<layers.length;j++)layers[j].position.z=partZ(j,q.split,q.tail,q.diagram);
    blade(q.iris);
    lamp.color.setHex(lime).multiplyScalar(.04+.96*light);
    auraMat.opacity=light*.58;spill.opacity=light*.28;
    for(let j=0;j<glass.length;j++){
      const el=glass[j],u=el.material.uniforms;
      el.position.z=q.diagram*glassShift[j];
      el.scale.z=1+.5*q.diagram;
      u.weight.value=(j===0?.84:.34)+.37*q.diagram;u.powerOn.value=light;
    }
  }
  return {layers,update,glass};
}
function dialFace(){
  const g=new T.RingGeometry(1.61,1.917,192),a=g.attributes.position;
  for(let i=0;i<a.count;i++)g.attributes.uv.setXY(i,.5+a.getX(i)/3.88,.5+a.getY(i)/3.88);
  return g.translate(0,0,.266);
}
