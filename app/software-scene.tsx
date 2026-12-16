'use client';

import {useEffect,useRef,type MutableRefObject,type PointerEvent} from 'react';
import type {ViewState} from './share-state';
import {BACKDROPS,type StudioSetup} from './lighting-preview';

type Texture={p:Uint8ClampedArray;w:number;h:number};
type Options={viewState?:MutableRefObject<ViewState|undefined>;initialView?:ViewState;studio:StudioSetup; background:string;image:string|null;auto:boolean;cameraMode:'orbit'|'pan';resetCamera:number;labelHeight:number;labelBottom:number;onReady:()=>void;still?:MutableRefObject<null|(()=>Promise<Blob>)>;capture?:MutableRefObject<null|((duration:number,quality:string)=>Promise<Blob>)>};
const clamp=(x:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x));
const R=.26,H=1.34, TAU=Math.PI*2;

function render(canvas:HTMLCanvasElement,o:Options,t:Texture|null,a:number,e:number,zoom:number,panX:number,panY:number,solid=false){
 const ctx=canvas.getContext('2d')!,w=canvas.width,h=canvas.height;
 const buf=ctx.createImageData(w,h),p=buf.data;
 const pitch=Math.sin(e), cp=Math.cos(e), yaw=Math.sin(a), cy=Math.cos(a);
 const scale=zoom*Math.min(w,h)/1.94;
 const oX=w/2+panX*w,oY=h/2+panY*h;
 const {key,width,fill,rim,side,softness,density}=o.studio;
 const keyPower=key/100, fillPower=fill/100, rimPower=rim/100, rimSide=side==='left'?-1:1;
 const spread=.06+width*.0066,soft=.004+softness*.0016;
 const floor=-H/2;
 const lx=-.58,lz=.74;
 for(let y=0;y<h;y++){
  const vv=(oY-y)/scale, oy=vv*cp, oz=-vv*pitch;
  for(let x=0;x<w;x++){
   const sx=(x-oX)/scale, idx=(y*w+x)*4;
   const qa=cp*cp,qb=2*oz*cp,qc=sx*sx+oz*oz-R*R;
   const disc=qb*qb-4*qa*qc;
   let hit=-Infinity, sy=0, sz=0, cap=false;
   if(disc>=0){const d=(-qb+Math.sqrt(disc))/(2*qa); const py=oy+d*pitch;if(py>=floor&&py<=H/2){hit=d;sy=py;sz=oz+d*cp;}}
   const end=(H/2-oy)/pitch, endZ=oz+end*cp;
   if(end>hit&&sx*sx+endZ*endZ<R*R){hit=end;cap=true;}
   if(hit===-Infinity){
    if(density>0){
     const along=(floor-oy)/pitch, gz=oz+along*cp, gx=sx;
     const vx=.68,vz=-.78,v2=vx*vx+vz*vz;
     const u=clamp((gx*vx+gz*vz)/v2),delta=Math.hypot(gx-u*vx,gz-u*vz);
     const penumbra=soft*(.3+.75*u);
     const q=clamp((R+penumbra-delta)/(2*penumbra));
     const occlusion=q*q*(3-2*q)*Math.exp(-u*.85);
     p[idx+3]=255*occlusion*density/100;
    }
    continue;
   }
   if(cap){
    const d=Math.hypot(sx,endZ),r=d/R, angled=(sx*.5-endZ*.25)/R;
    const rx=cy*sx+yaw*endZ,rz=-yaw*sx+cy*endZ;
    let silver=136+35*keyPower+32*fillPower+12*angled*keyPower;
    if(r>.92)silver+=48;
    if(r>.83&&r<.89)silver-=43;
    if(r>.78&&r<.83)silver+=34;
    if((rx*rx)/(.047*.047)+((rz+.015)*(rz+.015))/(.1*.1)<1){
     silver+=43;
     if((rx*rx)/(.025*.025)+((rz+.055)*(rz+.055))/(.036*.036)<1) silver-=57;
    }
    p[idx]=silver;p[idx+1]=silver+3;p[idx+2]=silver+8;p[idx+3]=255;continue;
   }
   const nx=sx/R,nz=sz/R;
   const main=Math.max(0,nx*lx+nz*lz);
   const grazing=(u:number,center:number,sigma:number)=>Math.exp(-.5*((u-center)/sigma)**2);
   const hl=grazing(nx,-.47,spread)*keyPower, edge=grazing(nx,rimSide*.963,.056)*rimPower;
   const fl=Math.max(0,nx*.65+nz*.52)*fillPower;
   const vv2=sy+H/2, isLabel=vv2>=o.labelBottom/100&&vv2<=(o.labelBottom+o.labelHeight)/100;
   const worldX=cy*nx+yaw*nz, worldZ=-yaw*nx+cy*nz;
   let u=Math.atan2(worldX,worldZ)/TAU+.5;
   u=(u+.000001+1)%1;
   if(isLabel&&u>.012&&u<.988){
    const j=t ? ((Math.min(t.h-1,Math.floor(clamp(1-(vv2-o.labelBottom/100)/(o.labelHeight/100))*t.h))*t.w+Math.min(t.w-1,Math.floor((u-.012)/.976*t.w)))*4) : 0;
    const alpha=t?t.p[j+3]/255:1;
    const f=.36+main*.54*keyPower+.35*fl;
    const stepShade=18*hl+99*edge;
    const alu=69+main*38*keyPower+88*hl+90*edge+56*fl;
    const boost=(c:number,fallback:number)=>((t?t.p[j+c]:fallback)*f+stepShade)*alpha+alu*(1-alpha);
    p[idx]=boost(0,207);p[idx+1]=boost(1,232);p[idx+2]=boost(2,94);
   }else{
    const bead=vv2<.023||vv2>1.316?44:vv2<.039||vv2>1.285?-15:0;
    const metallic=67+main*42*keyPower+112*hl+102*edge+58*fl+bead;
    p[idx]=metallic;p[idx+1]=metallic+3;p[idx+2]=metallic+7;
   }
   p[idx+3]=255;
  }
 }
 ctx.putImageData(buf,0,0);
 if(solid){ctx.globalCompositeOperation='destination-over';
  const bg=BACKDROPS[o.background];if(bg){const g=ctx.createRadialGradient(w/2,h*.34,0,w/2,h*.34,w*.8);bg.forEach((s,i)=>g.addColorStop(i/2,s));ctx.fillStyle=g;}else ctx.fillStyle=o.background;
  ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='source-over';}
}

export default function SoftwareScene(o:Options){
 const canvas=useRef<HTMLCanvasElement>(null),tex=useRef<Texture|null>(null),opts=useRef(o);
 const angle=useRef(.18),pitch=useRef(.24),zoom=useRef(1),pan=useRef([0,0]),dirty=useRef(true);
 const drag=useRef<{x:number;y:number;pan:boolean}|null>(null),record=useRef<{start:number;duration:number}|null>(null);
 useEffect(()=>{opts.current=o;dirty.current=true;});
 useEffect(()=>{
  const v=o.initialView;
  if(v){
   const [x,y,z]=v.position.map((n,i)=>n-v.target[i]), d=Math.hypot(x,y,z);
   angle.current=v.rotation-Math.atan2(x,z);pitch.current=clamp(Math.asin(y/d),.075,1.48);zoom.current=clamp(4.67/d,.45,2.6);
   pan.current=[-v.target[0]/1.94*zoom.current,v.target[1]/1.94*zoom.current];
  }else{angle.current=.18;pitch.current=.24;zoom.current=1;pan.current=[0,0];}
  dirty.current=true;
 },[o.resetCamera,o.initialView]);
 useEffect(()=>{let active=true;
   const scratch=document.createElement('canvas');scratch.width=768;scratch.height=578;
   const c=scratch.getContext('2d')!;
   const copy=()=>{tex.current={p:c.getImageData(0,0,scratch.width,scratch.height).data,w:scratch.width,h:scratch.height};dirty.current=true;};
   if(o.image){const im=new Image();im.onload=()=>{if(!active)return;c.drawImage(im,0,0,scratch.width,scratch.height);copy();};im.src=o.image;}
   else{c.fillStyle='#d7eb58';c.fillRect(0,0,768,578);c.fillStyle='#243b28';c.textAlign='center';c.font='bold 98px Georgia';c.fillText('zest',384,182);c.font='bold 26px sans-serif';c.fillText('YUZU & LIME',384,446);c.font='17px sans-serif';c.fillText('SPARKLING BOTANICAL WATER',384,486);c.fillText('250 ml / NATURALLY BRIGHT',384,529);for(let i=0;i<7;i++){c.beginPath();c.ellipse(384,324,78-i*8,54-i*8,-.4,0,TAU);c.strokeStyle='#4b7332';c.stroke();}copy();}
   return()=>{active=false;};
 },[o.image]);
 useEffect(()=>{
  const el=canvas.current!;let raf=0,last=0;
  const refresh=(to:HTMLCanvasElement,solid=false,rotation=angle.current)=>render(to,opts.current,tex.current,rotation,pitch.current,zoom.current,pan.current[0],pan.current[1],solid);
  const resize=()=>{const r=el.getBoundingClientRect();const k=Math.min(1,720/Math.max(r.width,r.height));el.width=Math.max(1,Math.round(r.width*k));el.height=Math.max(1,Math.round(r.height*k));dirty.current=true;};
  const ro=new ResizeObserver(resize);ro.observe(el);resize();
  const frame=(now:number)=>{if(now-last>38&&(dirty.current||opts.current.auto&&!drag.current)){if(opts.current.auto&&!drag.current)angle.current+=.021;refresh(el);
   if(opts.current.viewState){
    const d=4.67/zoom.current,target:[number,number,number]=[-pan.current[0]*1.94/zoom.current,pan.current[1]*1.94/zoom.current,0];
    opts.current.viewState.current={target,position:[target[0],target[1]+d*Math.sin(pitch.current),d*Math.cos(pitch.current)],rotation:angle.current};
   }
   dirty.current=false;last=now;}raf=requestAnimationFrame(frame);};raf=requestAnimationFrame(frame);
  if(o.still)o.still.current=()=>new Promise((resolve,reject)=>{
    const output=document.createElement('canvas');output.width=Math.max(980,el.width);output.height=Math.round(output.width*el.height/el.width);
    refresh(output,true);output.toBlob(b=>b?resolve(b):reject(new Error('Could not save PNG.')),'image/png');
  });
  if(o.capture)o.capture.current=(seconds,quality)=>new Promise((resolve,reject)=>{
    try{
     const output=document.createElement('canvas');output.width=Math.min(+quality,720);output.height=output.width;
     const mimeType=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(t=>typeof MediaRecorder!=='undefined'&&MediaRecorder.isTypeSupported(t));
     if(!mimeType)throw new Error('Your browser does not support WebM recording.');
     const stream=output.captureStream(20),rec=new MediaRecorder(stream,{mimeType}),chunks:Blob[]=[];
     const start=performance.now();let id=0;record.current={start,duration:seconds};
     rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
     rec.onerror=()=>{clearInterval(id);stream.getTracks().forEach(t=>t.stop());record.current=null;reject(new Error('Could not record this preview.'));};
     rec.onstop=()=>{clearInterval(id);stream.getTracks().forEach(t=>t.stop());record.current=null;resolve(new Blob(chunks,{type:rec.mimeType}));};
     refresh(output,true);rec.start();
     id=window.setInterval(()=>{const elapsed=(performance.now()-start)/1000;if(elapsed>=seconds)rec.stop();else refresh(output,true,angle.current+TAU*elapsed/seconds);},50);
    }catch(error){reject(error);}
  });
  const wheel=(e:WheelEvent)=>{e.preventDefault();zoom.current=clamp(zoom.current*Math.exp(-e.deltaY*.0015),.45,2.6);dirty.current=true;};
  el.addEventListener('wheel',wheel,{passive:false});o.onReady();
  return()=>{el.removeEventListener('wheel',wheel);ro.disconnect();cancelAnimationFrame(raf);if(o.still)o.still.current=null;if(o.capture)o.capture.current=null;};
 },[o.onReady,o.still,o.capture]);
 const move=(e:PointerEvent<HTMLCanvasElement>)=>{
  const d=drag.current;if(!d||record.current)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;d.x=e.clientX;d.y=e.clientY;
  if(d.pan){pan.current[0]+=dx/e.currentTarget.clientWidth;pan.current[1]+=dy/e.currentTarget.clientHeight;}
  else{angle.current-=dx*.011;pitch.current=clamp(pitch.current+dy*.007,.075,1.48);}
  dirty.current=true;
 };
 return <div className="scene-canvas software-scene"><canvas aria-label="Interactive 3D can" ref={canvas} style={{width:'100%',height:'100%',display:'block',touchAction:'none',cursor:o.cameraMode==='pan'?'move':'grab'}} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,pan:o.cameraMode==='pan'||e.button===2||e.shiftKey};}} onPointerMove={move} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}} onContextMenu={e=>e.preventDefault()}/><span className="compat-tag">Compatibility rendering</span></div>;
}
