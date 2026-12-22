import * as T from 'three';
import {smooth} from './story.js';
let seed=2707;
function random(){
  seed=(1664525*seed+1013904223)>>>0;
  return seed/4294967296;
}
const attribute=(array,size=3)=>new T.Float32BufferAttribute(array,size);
function points(geometry,uniforms,vertexShader,fragmentShader){
  const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,depthWrite:false,transparent:true,blending:T.AdditiveBlending});
  const obj=new T.Points(geometry,mat);obj.frustumCulled=false;
  return obj;
}
export function atmosphere(scene,touch){
  const cloud=new T.BufferGeometry(),loc=[],tone=[];
  for(let i=0;i<(touch?1350:3700);i++){
    const r=2.34+random()*10,a=random()*Math.PI*2;
    loc.push(Math.sin(a)*r,Math.cos(a)*r,random()*26-15);
    tone.push(random(),random(),random());
  }
  cloud.setAttribute('position',attribute(loc));cloud.setAttribute('tint',attribute(tone));
  const dust=points(cloud,{pixel:{value:1},t:{value:0}},`
    attribute vec3 tint; uniform float pixel,t;
    varying vec3 color;varying float intensity;
    void main(){
      vec3 p=position+.072*sin(t*.35+position*3.);
      vec4 v=modelViewMatrix*vec4(p,1.);
      float nearFade=smoothstep(1.,5.,-v.z);
      gl_Position=projectionMatrix*v;
      gl_PointSize=pixel*clamp((1.1+pow(tint.x,6.)*4.)*10./max(1.,-v.z),1.,15.);
      color=mix(vec3(1.,.94,.8),vec3(.83,.99,.055),step(.74,tint.z));
      intensity=(.17+.62*tint.y)*nearFade*(1.-smoothstep(12.,27.,-v.z));
    }`,`
    varying vec3 color;varying float intensity;
    void main(){
      float d=length(gl_PointCoord-.5);
      gl_FragColor=vec4(color,intensity*(1.-smoothstep(.0,.5,d)));
    }`);
  scene.add(dust);
  const labels=document.querySelectorAll('#social li');
  const anchors=[
    [[.555,.227],[.828,.201],[.841,.765],[.55,.685],[.661,.838]],
    [[.24,.155],[.729,.18],[.656,.492],[.844,.371],[.234,.445]]
  ];
  let mode=-1;
  const count=42,nodes=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(count*3),3);
  nodes.setAttribute('position',pos);
  const links=new T.BufferGeometry();links.setAttribute('position',pos);
  const pairs=[];
  for(let i=0;i<5;i++)pairs.push(i,5+Math.round([.617,.833,.122,.398,.286][i]*count)%(count-5));
  for(let i=5;i<count;i++){
    pairs.push(i,5+(i-4)%(count-5),i,5+(i-2)%(count-5));
    if(i%3===0)pairs.push(i,5+(i+2)%(count-5));
  }
  links.setIndex(pairs);
  const net=new T.LineSegments(links,new T.LineBasicMaterial({color:0xd7f908,transparent:true,opacity:.25,depthWrite:false}));
  net.frustumCulled=false;scene.add(net);
  const uniforms={alpha:{value:0},pixel:{value:1}};
  const stars=points(nodes,uniforms,`
    uniform float pixel;
    void main(){
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      gl_PointSize=pixel*(12.+7.*sin(float(gl_VertexID)*12.));
    }`,`
    uniform float alpha;
    void main(){
      float d=length(gl_PointCoord-.5);
      gl_FragColor=vec4(.85,1.,.055,alpha*(exp(-8.*d)+1.-smoothstep(.07,.15,d)));
    }`);
  scene.add(stars);
  const stream=new T.BufferGeometry(),n=touch?380:980;
  const flow=new T.BufferAttribute(new Float32Array(3*n),3),offset=[];
  for(let i=0;i<n;i++)offset.push(random(),random(),random());
  stream.setAttribute('position',flow);stream.setAttribute('noise',attribute(offset));
  const sparks=points(stream,uniforms,`
    attribute vec3 noise;uniform float pixel;
    void main(){
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      gl_PointSize=pixel*(1.+noise.x*3.);
    }`,`
    uniform float alpha;
    void main(){
      gl_FragColor=vec4(.85,1.,.05,alpha*(1.-smoothstep(.05,.5,length(gl_PointCoord-.5))));
    }`);
  scene.add(sparks);
  const v=new T.Vector3();
  return (p,time,camera,rear,pr)=>{
    dust.material.uniforms.pixel.value=pr;dust.material.uniforms.t.value=time;
    const a=smooth(.721,.758,p)*(1-smooth(.806,.831,p));
    const returning=smooth(.948,.97,p)*(1-smooth(.992,1,p));
    stars.visible=net.visible=a>0;
    sparks.visible=a>0||returning>0;
    if(returning>0){
      for(let i=0;i<n;i++){
        const k=smooth(.947+.026*offset[i*3],1,p);
        const angle=offset[i*3+1]*6.283+1.8*k;
        const r=(2.7+offset[i*3+2]*3.7)*(1-k);
        flow.setXYZ(i,r*Math.cos(angle),r*Math.sin(angle),1.72+(1-k)*3*offset[i*3]);
      }
      flow.needsUpdate=true;
      uniforms.alpha.value=returning*.73;uniforms.pixel.value=pr;
      return;
    }
    if(a===0)return;
    const mobile=camera.aspect<=1?1:0;
    const layout=anchors[mobile];
    const w=2/camera.projectionMatrix.elements[0],h=2/camera.projectionMatrix.elements[5];
    for(let i=0;i<count;i++){
      const phase=(i-5)*Math.PI*2/(count-5);
      const x=i<5?layout[i][0]:(mobile?.5:.718)+(mobile?.386:.221)*Math.cos(phase)*(.9+.18*Math.sin(phase*13.));
      const y=i<5?layout[i][1]:(mobile?.326:.5)+(mobile?.177:.306)*Math.sin(phase)*(.9+.18*Math.cos(phase*11.));
      const depth=14+2.2*Math.sin(7*phase);
      v.set((x-.5+camera.projectionMatrix.elements[8]*.5)*w*depth,(.5-y+camera.projectionMatrix.elements[9]*.5)*h*depth,-depth);
      v.applyMatrix4(camera.matrixWorld);
      pos.setXYZ(i,v.x*a,v.y*a,rear+(v.z-rear)*a);
      if(i<5&&mode!==mobile){
        labels[i].style.left=x*100+'%';labels[i].style.top=y*100+'%';
      }
    }
    mode=mobile;pos.needsUpdate=true;
    for(let i=0;i<n;i++){
      const k=i%count,b=smooth(.719+offset[i*3]*.035,.771,p);
      const drift=(1.08-.72*b)*Math.sin(b*Math.PI)+.22;
      flow.setXYZ(i,b*pos.getX(k)+drift*(offset[i*3+1]-.5),b*pos.getY(k)+drift*(offset[i*3+2]-.5),rear+(pos.getZ(k)-rear)*b);
    }
    flow.needsUpdate=true;
    uniforms.alpha.value=a;uniforms.pixel.value=pr;
    net.material.opacity=a*.28;
  };
}
