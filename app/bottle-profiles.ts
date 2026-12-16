export type Point=readonly [radiusMm:number,heightMm:number];
export type Bottle={
 id:string; name:string; subtitle:string; height:number; diameter:number;
 volume:number; finish:'screw'|'sparkling'|'cork'; tint:string;
 band:readonly [bottom:number,top:number]; profile:readonly Point[];
};

export const BOTTLES:readonly Bottle[]=[
 {id:'bordeaux-europa',name:'Bordeaux Europa',subtitle:'BVS screw finish',height:316,diameter:75.3,volume:750,finish:'screw',tint:'#394b28',band:[15,195],
  profile:[[0,0],[32.5,0],[35.8,2],[36.8,7],[37.65,15],[37.65,195],[37.1,200],[36.1,205],[34.5,210],[32.1,215],[28.5,220],[23.7,225],[18.8,230],[16.5,235],[15.7,240],[15.3,250],[14.8,260],[14.15,273],[12.25,296.5],[13.55,297],[13.8,313],[13.3,316],[0,316]]},
 {id:'burgundy-estate',name:'Burgundy Estate',subtitle:'BVS screw finish',height:310,diameter:85.7,volume:750,finish:'screw',tint:'#4b5728',band:[12,122],
  profile:[[0,0],[38.4,0],[41.7,2],[42.6,4],[42.85,12],[42.85,122],[42.1,135],[41,145],[38,160],[31.8,180],[24.6,200],[18.9,220],[15.6,240],[14.8,250.5],[13.9,260],[13.3,275],[13,286.1],[14.45,288.6],[14.45,308],[13.6,310],[0,310]]},
 {id:'bordeaux-s15',name:'Bordeaux S15',subtitle:'Tall tapered · cork finish',height:329.5,diameter:79.2,volume:750,finish:'cork',tint:'#3c472d',band:[20,175],
  profile:[[0,0],[31.5,0],[35.7,3],[36.6,5],[36.7,30],[37.4,70],[38.4,120],[39,160],[39.6,194],[39.4,199],[39,205],[38.4,210],[35.7,218],[31.4,225],[27.2,230],[21.1,235],[16.4,240],[14.8,245],[14.5,250],[14.1,260],[14,284.5],[13.75,312.3],[15,313.5],[15,320],[14.1,323],[13.8,327],[12,329.5],[0,329.5]]},
 {id:'sparkling-collio',name:'Sparkling Collio',subtitle:'Cork wrapped in foil · styled preview',height:292.5,diameter:94.2,volume:750,finish:'sparkling',tint:'#555c31',band:[15,85],
  profile:[[0,0],[36,0],[38.5,2],[40.3,5],[41.4,12],[42,20],[43.4,40],[44.7,60],[46.1,80],[47.1,97],[46.8,105],[45.2,120],[43.3,130],[40.7,140],[37.3,150],[33.2,160],[28.3,170],[23.8,180],[20.4,190],[17.7,200],[15.6,210],[14.3,220],[13.7,230],[13.5,240],[13.5,255],[13.75,275.5],[15.8,276.5],[16.1,280],[13.6,285],[13.3,288],[14.5,290],[13,292.5],[0,292.5]]},
];
export function radiusAt(p:readonly Point[], y:number) {
 for(let i=1;i<p.length;i++){const [r0,y0]=p[i-1],[r1,y1]=p[i];
  if(y1>y0&&y<=y1&&y>=y0)return r0+(r1-r0)*(y-y0)/(y1-y0);
 }
 return 0;
}
export function labelLimits(b:Bottle, bottom:number, height:number) {
 const btm=Math.max(b.band[0],Math.min(b.band[1]-15,bottom));
 return {bottom:btm,height:Math.max(15,Math.min(b.band[1]-btm,height))};
}

// Monotone cubic interpolation smooths sampled shoulders without exceeding drawing diameters.
export function smoothRadius(b:Bottle,y:number){
 const p=b.profile.filter(([r])=>r>0);
 if(y<=0)return p[0][0];
 const delta=(i:number)=>(p[i+1][0]-p[i][0])/(p[i+1][1]-p[i][1]);
 function tangent(i:number){
  if(i<=0)return delta(0);if(i===p.length-1)return delta(i-1);
  const d0=delta(i-1),d1=delta(i);
  return d0*d1>0?2*d0*d1/(d0+d1):0;
 }
 for(let i=0;i<p.length-1;i++){
  const [a,lo]=p[i],[v,hi]=p[i+1];if(y>hi)continue;
  const t=(y-lo)/(hi-lo),s=t*t,c=s*t,dy=hi-lo;
  return (2*c-3*s+1)*a+(c-2*s+t)*dy*tangent(i)+(-2*c+3*s)*v+(c-s)*dy*tangent(i+1);
 }
 return p.at(-1)![0];
}
