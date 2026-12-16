'use client';
import dynamic from 'next/dynamic';
import {useRef,useState} from 'react';
import {BottleCanvas,type BottleRenderProps} from './bottle-canvas';
import {BOTTLES} from './bottle-profiles';
import {GLASS} from './bottle-materials';
import {cssBackdrop} from './lighting-preview';
import {SHARE_GLASS,type BottleShare} from './bottle-share';
const BottleWebGL=dynamic(()=>import('./bottle-webgl'),{ssr:false});

export default function BottleShareViewer({snapshot:s,webGL}:{snapshot:BottleShare;webGL:boolean|null}){
 const [reset,setReset]=useState(0),[mode,setMode]=useState<'orbit'|'pan'>('orbit'),[auto,setAuto]=useState(s.auto),[renderer,setRenderer]=useState('');
 const still=useRef<null|(()=>Promise<Blob>)>(null);
 const b=BOTTLES.find(x=>x.id===s.model)!;
 const glass=SHARE_GLASS[s.wine];
 const scene:BottleRenderProps={active:true,bottle:b,studio:s.studio,background:s.background,tint:GLASS[glass].color,glass,wine:s.wine,closure:s.closure,
  design:{...s.design,name:''},neck:{...s.neck,name:''},auto,reset,mode,still,onRenderer:setRenderer};
 return <main className="shared-preview shared-bottle" style={{background:cssBackdrop(s.background)}}>
  <header><strong>slim studio</strong><span>Shared 3D bottle · View only</span></header>
  <h1 className="share-headline">{b.name}</h1>
  {webGL===true?<BottleWebGL {...scene}/>:webGL===false?<BottleCanvas {...scene}/>:null}
  {!renderer&&<div className="loading">Loading shared bottle…</div>}
  <div className="shared-footer"><div className="shared-navigation" role="group" aria-label="Preview navigation">
   <button type="button" aria-pressed={mode==='orbit'} onClick={()=>setMode('orbit')}>Orbit</button>
   <button type="button" aria-pressed={mode==='pan'} onClick={()=>setMode('pan')}>Pan</button>
   <button type="button" onClick={()=>setReset(n=>n+1)}>Reset view</button>
   <button type="button" aria-pressed={auto} onClick={()=>setAuto(v=>!v)}>Auto-rotate</button>
   <button type="button" onClick={()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen();}}>Fullscreen</button>
  </div><p className="shared-help">Drag to {mode==='pan'?'pan':'orbit'} · Scroll or pinch to zoom</p>
  <div className="share-signature"><span className="share-signature-caption">3D BOTTLE MOCKUP</span><strong>LONGRAY</strong><span className="share-signature-studio">STUDIO</span></div></div>
 </main>;
}
