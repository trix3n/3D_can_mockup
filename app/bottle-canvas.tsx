'use client';
import {useEffect,useRef,type MutableRefObject,type PointerEvent} from 'react';
import {BACKDROPS,type StudioSetup} from './lighting-preview';
import {radiusAt,type Bottle} from './bottle-profiles';
import {WINE,type Glass,type Wine} from './bottle-materials';
import {labelArtwork,type BottleLabel} from './bottle-label';
import {closureShape} from './bottle-closures';
import {neckPlacement,neckU,sampleNeckLabel,type NeckLabel} from './bottle-neck-label';
export type BottleRenderProps={active:boolean;bottle:Bottle;studio:StudioSetup;background:string;tint:string;glass:Glass;wine:Wine;mode:'orbit'|'pan';closure:string;design:BottleLabel;neck:NeckLabel;auto:boolean;reset:number;still:MutableRefObject<null|(()=>Promise<Blob>)>;onRenderer:(s:string)=>void};
type Pixels={data:Uint8ClampedArray;width:number;height:number};
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2;
function rgb(s:string):[number,number,number]{const n=parseInt(s.slice(1),16);return [(n>>16)&255,(n>>8)&255,n&255];}
function gradient(t:number){t=clamp(t);return t*t*(3-2*t);}
function render(el:HTMLCanvasElement,o:BottleRenderProps,tex:Pixels|null,neckTex:Pixels|null,yaw:number,elevation:number,zoom:number,opaque=false,panX=0,panY=0) {
 const ctx=el.getContext('2d',{alpha:true})!,w=el.width,h=el.height;
 if(w<2||h<2)return;
 const img=ctx.createImageData(w,h),data=img.data;
 const use=Math.min(h,w*1.7), scale=use*.78/o.bottle.height*zoom;
 const originX=w/2+panX*w,originY=h*.48+panY*h,H=o.bottle.height, floor=-H/2,R=o.bottle.diameter/2;
 const c=Math.cos(elevation),s=Math.sin(elevation),c2=c*c;
 const {key,width,fill,rim,side,softness,density}=o.studio;
 const k=key/100,f=fill/100,ri=rim/100,sign=side==='left'?-1:1,card=.055+width*.005;
 const glass=rgb(o.tint),fillColor=rgb(WINE[o.wine].color),foil=rgb(o.closure),{bottom,height,width:labelWidth}=labelArtwork(o.design),turn=o.design.turn, midRadius=radiusAt(o.bottle.profile,bottom+height/2);
 const labelSpan=Math.min(TAU*.987,Math.max(.12,labelWidth/midRadius)),labelCenter=yaw+turn*Math.PI/180;
 const closure=closureShape(o.bottle),highest=closure.top+floor,topRadius=closure.radius(0,0);
 const neck=o.bottle.finish==='sparkling'&&o.neck.visible&&neckTex?neckPlacement(o.bottle,o.neck,closure):null;
 const combined=[...o.bottle.profile.filter(([,y])=>y<closure.bottom),...Array.from({length:69},(_,i)=>{
  const t=1-i/68;return [closure.radius(t,0),closure.top-t*closure.length] as const;
 })];
 const segments=[];
 for(let i=1;i<combined.length;i++){
  const [r0,y0]=combined[i-1],[r1,y1]=combined[i];
  if(y1===y0)continue;
  const slope=(r1-r0)/(y1-y0),a=c2-slope*slope*s*s;
  segments.push({y0:y0+floor,y1:y1+floor,r0,slope,a});
 }

 for(let py=0;py<h;py++){
  const y2=(originY-py)/scale,oy=y2*c,oz=-y2*s;
  const yA=oy+(R-oz)/c*s,yB=oy+(-R-oz)/c*s;
  const ranges=segments.filter(t=>Math.max(yA,yB)>=t.y0-.01&&Math.min(yA,yB)<=t.y1+.01)
   .map(t=>{const rr=t.r0+t.slope*(oy-t.y0),m=t.slope*s;
     return {...t,rr,quadB:2*(oz*c-rr*m),constant:oz*oz-rr*rr};});
  const ground=(floor-oy)/s,groundZ=oz+ground*c;
  for(let px=0;px<w;px++){
   const x=(px-originX)/scale,xx=x*x,idx=(py*w+px)*4;
   let at=-Infinity,nY=0,y=0,z=0,normalR=1,top=0;
   if(Math.abs(x)<=R+.5){
    for(const t of ranges){
     const d=t.quadB*t.quadB-4*t.a*(xx+t.constant);
     if(d<0)continue;
     const root=Math.sqrt(d);
     for(const ray of Math.abs(t.a)<1e-7?[-(xx+t.constant)/t.quadB]:[(-t.quadB+root)/(2*t.a),(-t.quadB-root)/(2*t.a)]){
      if(!Number.isFinite(ray)||ray<=at)continue;
      const yy=oy+ray*s;
      if(yy+1e-3<t.y0||yy-1e-3>t.y1)continue;
      at=ray;y=yy;z=oz+ray*c;normalR=Math.max(.01,t.r0+t.slope*(yy-t.y0));nY=-t.slope;
     }
    }
    const cap=(highest-oy)/s,capZ=oz+cap*c;
    if(s>0&&cap>at&&xx+capZ*capZ<topRadius*topRadius){at=cap;y=highest;z=capZ;top=1;}
    if(s<0&&ground>at&&xx+groundZ*groundZ<o.bottle.profile[1][0]**2){at=ground;y=floor;z=groundZ;top=-1;}
   }
   if(at===-Infinity){
    if(density>0&&s>0){
     const vx=H*.43,vz=-H*.43, q=clamp((x*vx+groundZ*vz)/(vx*vx+vz*vz));
     const dist=Math.hypot(x-q*vx,groundZ-q*vz);
     const edge=1+softness*(.10+.14*q);
     const radius=R*(.84-.16*q);
     const a=gradient((radius+edge-dist)/(2*edge))*Math.exp(-q*.9);
     data[idx+3]=255*a*density/100;
    }
    continue;
   }
   let nx=x/normalR,nz=z/normalR,ny=nY;
   if(top){nx=0;nz=0;ny=top;}else{const l=Math.hypot(nx,nz,ny);nx/=l;nz/=l;ny/=l;}
   const direct=Math.max(0,-.58*nx+.20*ny+.79*nz)*k;
   const bounce=Math.max(0,.67*nx+.13*ny+.65*nz)*f;
   const hilite=Math.exp(-.5*((nx+.46)/card)**2)*k*Math.max(0,nz);
   const rimShade=Math.exp(-.5*((nx-sign*.94)/.12)**2)*ri;
   const heightMm=y-floor;
   const cap=heightMm>=closure.bottom;
   const inLabel=heightMm>=bottom&&heightMm<=bottom+height;
   let texI=-1, texAlpha=0;
   if(inLabel&&tex&&!top){
    const angle=Math.atan2(x,z)-labelCenter;
    const delta=((angle+Math.PI)%TAU+TAU)%TAU-Math.PI;
    if(Math.abs(delta)<labelSpan/2){
     const uu=clamp(delta/labelSpan+.5),vv=clamp(1-(heightMm-bottom)/height);
     texI=(Math.min(tex.height-1,Math.floor(vv*tex.height))*tex.width+Math.min(tex.width-1,Math.floor(uu*tex.width)))*4;
     texAlpha=tex.data[texI+3]/255;
    }
   }
   let neckIndex=-1,neckAlpha=0;
   if(neck&&neckTex&&!top&&heightMm>=neck.bottom&&heightMm<=neck.bottom+neck.height){
    const u=neckU(Math.atan2(x,z),labelCenter+neck.angle);
    const v=clamp(1-(heightMm-neck.bottom)/neck.height);
    neckIndex=(Math.min(neckTex.height-1,Math.floor(v*neckTex.height))*neckTex.width+Math.min(neckTex.width-1,Math.floor(u*neckTex.width)))*4;
    neckAlpha=neckTex.data[neckIndex+3]/255;
   }
   const heel=heightMm<9?-.12:heightMm<13?.14:0;
   const glare=Math.pow(1-clamp(nz),3)*33;
   const ct=(closure.top-heightMm)/closure.length,az=Math.atan2(x,z)+yaw;
   const capFine=!cap||top?0:o.bottle.finish==='screw'&&ct>.25&&ct<.35?6*Math.cos(76*az):o.bottle.finish==='sparkling'?10*Math.sin(az*12+ct*22)*(1-.75*ct)+5*Math.sin(az*81+ct*550):0;
   for(let j=0;j<3;j++){
    let base;
    if(cap){base=foil[j]*(.50+.46*direct+.30*bounce)+125*hilite+55*rimShade +capFine+(top?18:0);}
    else{
     const tint=o.wine!=='empty'&&heightMm<H-69?glass[j]*fillColor[j]/255:glass[j];
     const pass=o.glass==='dark'?.40:.76;
     base=tint*(pass+direct*.22+bounce*.22+heel)+5+glare+100*hilite+65*rimShade;
    }
    if(texI>=0){const label=tex!.data[texI+j]*(.48+.47*direct+.23*bounce)+27*hilite+45*rimShade;base=texAlpha*label+(1-texAlpha)*base;}
    if(neckIndex>=0&&neckAlpha>0){const ink=neckTex!.data[neckIndex+j]*(.48+.47*direct+.23*bounce)+24*hilite+36*rimShade;base=neckAlpha*ink+(1-neckAlpha)*base;}
    data[idx+j]=base;
   }
   data[idx+3]=255;
  }
 }
 ctx.putImageData(img,0,0);
 if(opaque){ctx.globalCompositeOperation='destination-over';
  const stops=BACKDROPS[o.background];if(stops){const g=ctx.createRadialGradient(w/2,h*.34,0,w/2,h*.34,w*.8);stops.forEach((v,i)=>g.addColorStop(i/2,v));ctx.fillStyle=g;}else ctx.fillStyle=o.background;ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='source-over';}
}
function defaultDecal():Pixels{
 const c=document.createElement('canvas');c.width=480;c.height=660;const x=c.getContext('2d')!;
 x.fillStyle='#f5ecd7';x.fillRect(0,0,480,660);x.strokeStyle='#b89354';x.lineWidth=2;x.strokeRect(16,16,448,628);
 x.fillStyle='#2f3024';x.textAlign='center';x.font='20px Georgia';x.fillText('ÉDITION PRIVÉE',240,152);x.font='62px Georgia';x.fillText('Maison',240,302);x.font='24px Georgia';x.fillText('DE FRANCE',240,392);x.font='14px Georgia';x.fillText('ÉTIQUETTE D’EXEMPLE · 750 ML',240,552);
 return x.getImageData(0,0,480,660);
}
export function BottleCanvas(o:BottleRenderProps){
 const ref=useRef<HTMLCanvasElement>(null),tex=useRef<Pixels|null>(null), neckTex=useRef<Pixels|null>(null), live=useRef(o), dirty=useRef(true), yaw=useRef(0), elevation=useRef(.15),zoom=useRef(1),pan=useRef([0,0]);
 const drag=useRef(new Map<number,{x:number;y:number;pan?:boolean}>()),pinch=useRef(0);
 useEffect(()=>{live.current=o;dirty.current=true;});
 useEffect(()=>{yaw.current=0;elevation.current=.15;zoom.current=1;pan.current=[0,0];dirty.current=true;},[o.reset]);
 useEffect(()=>{
  let allowed=true;
  if(o.design.url){
   const im=new Image();im.onload=()=>{if(!allowed)return;
    const s=Math.min(1,1024/Math.max(im.width,im.height));
    const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));const ctx=c.getContext('2d')!;ctx.drawImage(im,0,0,c.width,c.height);
    tex.current=ctx.getImageData(0,0,c.width,c.height);dirty.current=true;};
   im.onerror=()=>{if(allowed){tex.current=defaultDecal();dirty.current=true;}};im.src=o.design.url;
  } else {tex.current=defaultDecal();dirty.current=true;}
  return()=>{allowed=false;};
 },[o.design.url]);
 useEffect(()=>{
  let allowed=true;
  const sample=()=>{const c=sampleNeckLabel();neckTex.current=c.getContext('2d')!.getImageData(0,0,c.width,c.height);dirty.current=true;};
  if(o.neck.url){const im=new Image();im.onload=()=>{
   if(!allowed)return;
   const scale=Math.min(1,1536/Math.max(im.width,im.height));
   const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));
   const ctx=c.getContext('2d')!;ctx.drawImage(im,0,0,c.width,c.height);neckTex.current=ctx.getImageData(0,0,c.width,c.height);dirty.current=true;
  };im.onerror=()=>{if(allowed)sample();};im.src=o.neck.url;}else sample();
  return ()=>{allowed=false;};
 },[o.neck.url]);
 useEffect(()=>{
  const c=ref.current!;let raf=0,previous=0;
  const resize=()=>{const r=c.getBoundingClientRect();if(r.width<1||r.height<1)return;const cap=940/Math.max(r.width,r.height);c.width=Math.max(1,Math.round(r.width*cap));c.height=Math.max(1,Math.round(r.height*cap));dirty.current=true;};
  const ro=new ResizeObserver(resize);ro.observe(c);resize();
  const wheel=(e:WheelEvent)=>{e.preventDefault();zoom.current=clamp(zoom.current*Math.exp(-e.deltaY*.001),.7,2.5);dirty.current=true;};c.addEventListener('wheel',wheel,{passive:false});
  const draw=(now:number)=>{if(live.current.active&&(dirty.current||live.current.auto&&!drag.current.size)&&(now-previous>30)){
   if(live.current.auto&&!drag.current.size)yaw.current+=Math.min(60,now-previous)*.00065;
   render(c,live.current,tex.current,neckTex.current,yaw.current,elevation.current,zoom.current,false,...pan.current as [number,number]);dirty.current=false;previous=now;
  }raf=requestAnimationFrame(draw);};raf=requestAnimationFrame(draw);
  o.still.current=()=>new Promise((resolve,reject)=>{const out=document.createElement('canvas');const ratio=c.width/c.height;
   out.width=ratio>=1?1440:Math.round(1440*ratio);out.height=ratio>=1?Math.round(1440/ratio):1440;
   render(out,live.current,tex.current,neckTex.current,yaw.current,elevation.current,zoom.current,true,...pan.current as [number,number]);out.toBlob(b=>b?resolve(b):reject(new Error('PNG unavailable')),'image/png');});
  o.onRenderer('bottle-profile');
  return()=>{cancelAnimationFrame(raf);ro.disconnect();c.removeEventListener('wheel',wheel);o.still.current=null;};
 },[o.still,o.onRenderer]);
 const start=(e:PointerEvent<HTMLCanvasElement>)=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:o.mode==='pan'||e.button===2||e.shiftKey});pinch.current=0;};
 const move=(e:PointerEvent<HTMLCanvasElement>)=>{const past=drag.current.get(e.pointerId);if(!past)return;drag.current.set(e.pointerId,{...past,x:e.clientX,y:e.clientY});
  const a=[...drag.current.values()]; if(a.length>1){const d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(pinch.current>0)zoom.current=clamp(zoom.current*d/pinch.current,.7,2.5);pinch.current=d;}
  else if(past.pan){pan.current[0]+=(e.clientX-past.x)/e.currentTarget.clientWidth;pan.current[1]+=(e.clientY-past.y)/e.currentTarget.clientHeight;}
  else{yaw.current-=(e.clientX-past.x)*.012;elevation.current=clamp(elevation.current+(e.clientY-past.y)*.004,-1.48,1.48);if(Math.abs(elevation.current)<.002)elevation.current=.002;}
  dirty.current=true;
 };
 const up=(e:PointerEvent<HTMLCanvasElement>)=>{drag.current.delete(e.pointerId);pinch.current=0;};
 return <canvas ref={ref} className="bottle-stage" role="img" aria-label={o.bottle.name+' interactive 3D preview'} onPointerDown={start} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onContextMenu={e=>e.preventDefault()}/>;
}
