import {closureShape} from './bottle-closures';
import {smoothRadius,type Bottle} from './bottle-profiles';

export type NeckLabel={url:string;name:string;height:number;offset:number;turn:number;visible:boolean};
export const DEFAULT_NECK:NeckLabel={url:'',name:'',height:26,offset:-1,turn:0,visible:true};
const TAU=Math.PI*2;
export function neckPlacement(b:Bottle,design:NeckLabel,shape=closureShape(b)){
 const center=shape.bottom+design.offset;
 return {bottom:center-design.height/2,height:design.height,angle:design.turn*Math.PI/180};
}
export function neckRadius(b:Bottle,y:number,a:number,shape=closureShape(b)){
 const r=smoothRadius(b,y);
 // Span the cut edge of the foil without burying the paper in its folds.
 const t=Math.max(0,Math.min(1,(shape.top-y)/shape.length));
 const join=Math.max(0,Math.min(1,(y-shape.bottom+2.5)/2.5));
 return r+.22+Math.max(0,shape.radius(t,a)-r)*join;
}
export function neckU(angle:number,front:number){
 return (((angle-front+Math.PI)%TAU+TAU)%TAU)/TAU;
}
export function sampleNeckLabel(){
 const c=document.createElement('canvas');c.width=1536;c.height=340;
 const ctx=c.getContext('2d')!,w=c.width,h=c.height;
 const y=(x:number)=>Math.exp(-.5*((x-w/2)/145)**2);
 function contour(inset:number){
  ctx.beginPath();
  for(let x=0;x<=w;x+=4){const yy=108-93*y(x)+inset;x===0?ctx.moveTo(x,yy):ctx.lineTo(x,yy);}
  for(let x=w;x>=0;x-=4)ctx.lineTo(x,h-102+84*y(x)-inset);
  ctx.closePath();
 }
 contour(0);ctx.fillStyle='#17232a';ctx.fill();
 for(const [inset,color,line] of [[11,'#d5ad63',5],[23,'#a18456',1.5]] as const){
  contour(inset);ctx.lineWidth=line;ctx.strokeStyle=color;ctx.save();ctx.beginPath();ctx.rect(5,0,w-10,h);ctx.clip();contour(inset);ctx.stroke();ctx.restore();
 }
 ctx.fillStyle='#f1d39b';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.font='45px Georgia';ctx.fillText('♦',w/2,106);
 ctx.font='44px Georgia';ctx.fillText('ÉDITION',w/2,162);
 ctx.font='32px Georgia';ctx.fillText('PÉTILLANTE',w/2,218);
 ctx.font='20px Georgia';ctx.fillText('750 ML',w/2,269);
 return c;
}
