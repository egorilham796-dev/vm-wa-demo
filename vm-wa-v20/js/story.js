// All lengths in optical assembly units. +Z is the front of the lens.
// Keys use spherical camera position relative to target (degrees), then
// target Z, vertical FOV, horizontal framing, explosion, iris and tunnel extension.
// Portrait has its own reference FOV and vertical framing. X/Y are fractions
// of the viewport measured from top left. Keys with no copy are travel points.
export const stops = [
  // p     yaw  pitch range  z     vfov   x     split iris tail   portraitFov y     copy
  [0,       37,  21, 9.65, 0,      37, .727, 0,   .56, 0,    57,.305,'intro'],
  [.036,    43,  20, 10,   0,      37, .727, .09, .60, 0,    58,.305],
  [.091,    67,  14, 15,  -0.2,    41, .552, .47, .66, 0,    73,.45],
  [.12,     72,   0, 13.5, 0,      46, .55,  1,   .79, 0,    61,.48,'split'],
  [.162,    72,   0, 13.5, 0,      46, .55,  1,   .79, 0,    61,.48],
  [.19,     54, -19, 11,   5.6,    39, .585, 1,   .72, 0,    89,.38],
  [.222,    10,  -9, 8.1,  7.55,   38, .72,  1,   .6,  0,    62,.315,'grafik'],
  [.262,     7,  -6, 8.1,  7.55,   38, .72,  1,   .6,  0,    62,.315],
  [.302,    -1,   0, 8.7,  0,      45, .61,  1,   .68, 0,    70,.34],
  [.335,    -5,   4, 4.1,  0,      66, .723, 1,   .43, 0,    93,.315,'foto'],
  [.353,    -5,   4, 4.1,  0,      66, .723, 1,   .03, 0,    93,.315],
  [.378,    -5,   4, 4.1,  0,      66, .723, 1,   .9,  0,    93,.315],
  [.426,     0,   0, 3.98,-2.75,   71, .728, 1,   1,   0,    99,.315,'web'],
  [.468,     0,   0, 3.98,-2.75,   71, .728, 1,   1,   1,    99,.315],
  [.495,     0,   0, 3.65,-5,      57, .62,  1,   1,   1,    88,.32],
  [.522,     4,  -3, 3.35,-6,      55, .714, 1,   1,   1,    79,.32,'projekte'],
  [.547,     4,  -3, 3.35,-6,      55, .714, 1,   1,   1,    79,.32],
  [.589,    -6,   3, 3.35,-9.7,    55, .282, 1,   1,   1,    79,.32,'allerhand'],
  [.614,    -6,   3, 3.35,-9.7,    55, .282, 1,   1,   1,    79,.32],
  [.656,     5,   2, 3.35,-13.4,   49, .717, 1,   1,   1,    76,.32,'befamed'],
  [.681,     5,   2, 3.35,-13.4,   49, .717, 1,   1,   1,    76,.32],
  [.713,     0,   0, 2,  -15.9,      62, .54,  1,   1,   1,    90,.4],
  [.733,   -65,  12, 5,  -11.8,    60, .54,  1,   1,   1,   101,.4],
  [.765,  -137,  18, 17,  -0.5,    41, .708, .57, .87, 0,    69,.325,'social'],
  [.806,  -147,  14, 17,  -0.5,    41, .708, .57, .85, 0,    69,.325],
  [.837,  -166,  10, 17,  -0.35,   41, .716, .56, .85, 0,    68,.315,'marketing'],
  [.866,  -251,   4, 16,  -0.24,   42, .716, .38, .76, 0,    68,.315],
  [.895,  -346, -16, 12,  -0.1,    41, .716, .21, .65, 0,    67,.315],
  [.923,  -435,  -7, 10,   0,      40, .716, .055,.57, 0,    65,.315],
  [.949,  -526,  10, 9.7,  0,      39, .716, 0,   .52, 0,    63,.315],
  [.974,  -653,  14, 9.35, 0,      39, .54,  0,   .43, 0,    62,.41],
  [.992,  -720,   0, 9.6,  0,      40, .5,   0,   1,   0,    61,.43,'finale'],
  [1,     -720,   0, 9.6,  0,      40, .5,   0,   1,   0,    61,.43]
];
// Text windows include fade in and fade out. The technical drawing has its own stagger.
export const windows = [
  [0,0,.043,.078], [.19,.218,.265,.291], [.313,.334,.381,.405],
  [.401,.424,.472,.493], [.497,.518,.55,.568], [.568,.586,.617,.636],
  [.636,.654,.685,.704], [.743,.764,.808,.825], [.819,.838,.942,.963], [.97,.991,1,1]
];
export const chapters = [0,.074,.191,.309,.401,.493,.732,.822,.961];
export const holds = [
  ['intro',0],['split',.136],['grafik',.254],['foto',.338],['web',.433],
  ['projekte',.525],['allerhand',.593],['befamed',.661],
  ['social',.775],['marketing',.841],['finale',1]
];
export const parts = [
  // z assembled, z separated, stagger
  [1.22,7.5,0], [.49,4.85,.09], [0,0,0], [-.36,-2.75,.15],
  [-.79,-5,.12], [-1.15,-7,.06], [-1.45,-8.4,0]
];
export const clamp = x=>Math.max(0,Math.min(1,x));
export function smooth(a,b,x){
  const t=clamp((x-a)/(b-a));
  return t*t*(3-2*t);
}
const separation=[0,-.5,1.15,1.75,1.2,.8,-.4];
export const glassShift=[-1.55,-1.58,-1.38,-1.13,-1.25];
export function partZ(index,s,t,diagram=0){
  const a=parts[index];
  return a[0]+(a[1]-a[0])*smooth(a[2],1,s)-(index>3?10.5*t:0)+diagram*separation[index];
}
export const panels = [[.46,.12,-6],[-.39,.36,-9.7],[.05,-.46,-13.4]];
const rad=Math.PI/180;
const slopes=stops.map((b,i)=>{
  const a=stops[i-1], c=stops[i+1];
  return b.map((v,j)=>{
    if(!a||!c||!j)return 0;
    const l=(v-a[j])/(b[0]-a[0]),r=(c[j]-v)/(c[0]-b[0]);
    return l*r>0 ? 2*l*r/(l+r) : 0;
  });
});
const v=new Float64Array(13);
// Shape-preserving cubic Hermite, with zero velocity at holds.
export function pose(p,aspect,out){
  let i=0;
  while(i<stops.length-2 && stops[i+1][0]<p)i++;
  const a=stops[i],b=stops[i+1],d=b[0]-a[0],u=(p-a[0])/d,k=u*u*(3-2*u);
  for(let j=1;j<=11;j++){
    v[j]=a[j]+k*(b[j]-a[j])+u*(1-u)*d*((1-u)*slopes[i][j]-u*slopes[i+1][j]);
  }
  const portrait=aspect<=1;
  let x=0,y=0;
  for(let j=0;j<3;j++){
    const w=smooth(.496+j*.067,.522+j*.067,p)*(1-smooth(.547+j*.067,.563+j*.067,p));
    x+=panels[j][0]*w;y+=panels[j][1]*w;
  }
  out.x=x; out.y=y; out.z=v[4]; out.yaw=v[1]*rad;out.pitch=v[2]*rad;out.range=v[3];
  out.split=v[7];out.iris=v[8];out.tail=v[9];
  out.cx=portrait?.5:v[6];
  out.cy=portrait?v[11]:.475+.03*smooth(.04,.18,p)-.065*smooth(.953,.993,p);
  const wide=smooth(.04,.119,p)*(1-smooth(.162,.222,p));
  const diagram=smooth(.084,.12,p)*(1-smooth(.162,.2,p));
  out.diagram=diagram;
  if(portrait){
    out.yaw+=29*rad*diagram;out.pitch-=10*rad*diagram;
    out.range+=5.5*diagram;out.cx-=.035*diagram;
  }else out.cy+=.079*diagram;
  out.roll=wide*(portrait?1.36:.248);
  // Orbit between panels and ease back to an almost level horizon for reading.
  for(let j=0;j<2;j++){
    const start=.546+j*.067;
    out.roll+=(j===0?1:-1)*.32*smooth(start,start+.021,p)*(1-smooth(start+.021,start+.043,p));
  }
  const scale=portrait ? Math.min(1.04,aspect/(.53-.13*wide)) : Math.min(1,aspect/1.61);
  out.fov=2*Math.atan(Math.tan((portrait?v[10]:v[5])*rad*.5)/scale)/rad;
}
export function frame(camera,q,dx=0,dy=0){
  const yaw=q.yaw+dx,pitch=q.pitch+dy,arm=q.range*Math.cos(pitch);
  camera.position.set(q.x+Math.sin(yaw)*arm,q.y+Math.sin(pitch)*q.range,q.z+Math.cos(yaw)*arm);
  camera.lookAt(q.x,q.y,q.z);
  camera.rotateZ(q.roll);
  camera.fov=q.fov;
  camera.updateProjectionMatrix();
  const e=camera.projectionMatrix.elements;
  e[8]=1-2*q.cx;e[9]=2*q.cy-1;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld();
}

export function contactPose(q,amount,time){
  q.cx+=amount*.486;
  q.cy+=amount*.012;
  q.yaw+=amount*(.64+.14*Math.sin(time*.24));
  q.pitch+=amount*.22;
  q.fov+=amount*3;
}
