import {Shape,Path,ExtrudeGeometry,Float32BufferAttribute,Vector3} from '../lib/three.module.js'
import {D,H,bevel,segments,supported,rail,point,rod,letters,bedHeight,smooth} from './config.js'
export const bore=i=>i===1?1.14:1.32
function outline(coords,r=.065){
  const s=new Shape()
  const n=coords.length
  function near(i,j){
    const [x,y]=coords[i],[a,b]=coords[(i+j+n)%n],f=Math.min(.33,r/Math.hypot(x-a,y-b))
    return [x+(a-x)*f,y+(b-y)*f]
  }
  s.moveTo(...near(0,-1))
  for(let i=0;i<n;i++){
    if(i)s.lineTo(...near(i,-1))
    s.quadraticCurveTo(...coords[i],...near(i,1))
  }
  s.closePath()
  return s
}
export function letterShape({w,id,i}){
  const a=w/2,b=a-1.035
  switch(id){
    case 'M':return outline([[-a,0],[-a,H],[-b,H],[0,2.14],[b,H],[a,H],[a,0],[b,0],[b,2.22],[.29,.93],[-.29,.93],[-b,2.22],[-b,0]])
    case 'O':{
      const s=new Shape(),h=new Path()
      s.absarc(0,2,2,0,Math.PI*2,false)
      h.absarc(0,2,bore(i),0,Math.PI*2,true)
      s.holes.push(h)
      return s
    }
    case 'T':return outline([[-a,4],[a,4],[a,3.08],[.54,3.08],[.54,0],[-.54,0],[-.54,3.08],[-a,3.08]])
    case 'I':return outline([[-a,0],[-a,H],[a,H],[a,0]])
    case 'V':return outline([[-a,H],[-a+1.12,H],[0,1.39],[a-1.12,H],[a,H],[.585,0],[-.585,0]])
    case 'A':{
      const s=outline([[-a,0],[-.591,H],[.591,H],[a,0],[a-1.12,0],[.663,.754],[-.663,.754],[-a+1.12,0]])
      s.holes.push(outline([[-.432,1.56],[0,2.855],[.432,1.56]],.036))
      return s
    }
    case 'N':return outline([[-a,0],[-a,4],[-b,4],[b,1.801],[b,4],[a,4],[a,0],[b,0],[-b,2.21],[-b,0]])
  }
}
// Intersect the extruded outlines with the floor, including separate feet
// and holes. Four centimetres of clearance is .4 in the set's decimetres.
export function floorCuts(){
  const outlines=letters.map(l=>{
    const {shape,holes}=letterShape(l).extractPoints(24)
    return [shape,...holes]
  })
  const hits=[]
  return (p,cuts)=>{
    let count=0
    for(const l of letters){
      const depth=-bedHeight(p,l.i)
      // The two lips meet as soon as the top clears the floor and the bed
      // reaches its stop. Reverse the same travel on the way back up.
      const opening=smooth(0,.12,depth)*(1-smooth(H,5.35,depth))
      if(opening<=0)continue
      // Slide the shoulders apart ahead of the T crossbar, then back
      // toward the stem once the crossbar has passed through.
      if(l.id==='T'){
        const shoulder=smooth(2.44,3.08,depth)*(1-smooth(H,4.8,depth))
        cuts[count++].set(l.x,.54+.4+(l.w/2-.54)*shoulder,(D/2+.4)*opening,opening)
        continue
      }
      const y=Math.min(depth,H-.03)
      hits.length=0
      for(const ring of outlines[l.i]){
        let a=ring[ring.length-1]
        for(const b of ring){
          if((a.y>y)!==(b.y>y))hits.push(l.x+a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y))
          a=b
        }
      }
      hits.sort((a,b)=>a-b)
      for(let j=0;j<hits.length;j+=2){
        const x=(hits[j]+hits[j+1])/2,half=(hits[j+1]-hits[j])/2
        cuts[count++].set(x,half+.4,(D/2+.4)*opening,opening)
      }
    }
    return count
  }
}
export function bodyGeometry(l){
  const g=new ExtrudeGeometry(letterShape(l),{depth:D-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:3,curveSegments:l.id==='O'?52:5})
  g.translate(0,0,-D/2+bevel)
  const pos=g.attributes.position,col=[]
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const side=Math.max(0,1-Math.abs(z)*2/D)
    const occlusion=1-.47*Math.exp(-y*4)-.13*side-.11*Math.exp(-Math.abs(Math.abs(x)-l.w/2)*5)*side
    col.push(occlusion,occlusion,occlusion)
  }
  g.setAttribute('color',new Float32BufferAttribute(col,3))
  return g
}
// Cubic joins are mitred by sharing the same support frame at both ends.
const v=new Vector3()
export function railPoint(s,t,side,out){
  point(s,t,out)
  return out.add(rail(s,t,side,v))
}
export const railSteps=s=>Math.max(46,Math.ceil(s.length*32))
export function rods(callback){
  for(let i=0;i<segments.length;i++){
    const s=segments[i]
    if(!supported(s))continue
    for(const side of [-1,1]){
      const row=[],n=railSteps(s)
      for(let k=0;k<=n;k++)row.push(railPoint(s,k/n,side,new Vector3()))
      callback(row,rod,i,side)
    }
  }
}

