'use client';
import {useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
import {Box,Check,Download,RotateCcw,Upload,Wine} from 'lucide-react';
import {BOTTLES,labelLimits,type Bottle} from './bottle-profiles';
import {PRESETS,type StudioSetup,cssBackdrop,supportsWebGL} from './lighting-preview';
import {BottleCanvas,type BottleRenderProps} from './bottle-canvas';
import {SCREW_COLORS,FOIL_COLORS} from './bottle-closures';
import {GLASS,type Glass,type Wine as WineFill} from './bottle-materials';
import {DEFAULT_NECK,type NeckLabel} from './bottle-neck-label';
import {shareArtwork,uploadBottleSnapshot} from './bottle-share-client';
const winePresets={red:{name:'Red',glass:'dark',color:'#682d3a'},white:{name:'White',glass:'olive',color:'#e1cc85'},rose:{name:'Rosé',glass:'clear',color:'#d58592'}} as const;
const BottleWebGL=dynamic(()=>import('./bottle-webgl'),{ssr:false});
const baseLooks:Record<string,{glass:Glass;wine:WineFill;closure:string}>={
 'bordeaux-europa':{glass:'dark',wine:'red',closure:'#a12a31'},
 'burgundy-estate':{glass:'olive',wine:'white',closure:'#eeeef1'},
 'bordeaux-s15':{glass:'dark',wine:'red',closure:'#542d29'},
 'sparkling-collio':{glass:'olive',wine:'white',closure:'#c4c1ad'},
};
import {STANDARD_LABEL,standardLabel,type BottleLabel as Design} from './bottle-label';
const first=(b:Bottle):Design=>({url:'',name:'',aspect:80/110,turn:0,...standardLabel(b)});
export default function BottleStudio({active}:{active:boolean}){
 const [id,setId]=useState(BOTTLES[0].id),[designs,setDesigns]=useState<Record<string,Design>>({}),[studio,setStudio]=useState<StudioSetup>(PRESETS.catalog),[preset,setPreset]=useState('catalog'),[bg,setBg]=useState(PRESETS.catalog.background),[looks,setLooks]=useState<Record<string,{glass:Glass;wine:WineFill;closure:string}>>({}),[auto,setAuto]=useState(false),[reset,setReset]=useState(0),[status,setStatus]=useState(''),[renderer,setRenderer]=useState(''),[busy,setBusy]=useState(false);
 const [shareOpen,setShareOpen]=useState(false),[sharing,setSharing]=useState(false),[shareLink,setShareLink]=useState(''),[shareStatus,setShareStatus]=useState('');
 const [neck,setNeck]=useState<NeckLabel>(DEFAULT_NECK);
 const patchNeck=(v:Partial<NeckLabel>)=>setNeck(n=>({...n,...v}));
 const [webgl,setWebgl]=useState<boolean|null>(null),[mode,setMode]=useState<'orbit'|'pan'>('orbit');
 useEffect(()=>setWebgl(supportsWebGL()),[]);
 const b=BOTTLES.find(b=>b.id===id)!,d=designs[id]??first(b);
 const urls=useRef(new Set<string>()), input=useRef<HTMLInputElement>(null),neckInput=useRef<HTMLInputElement>(null),still=useRef<null|(()=>Promise<Blob>)>(null),generation=useRef<Record<string,number>>({});
 useEffect(()=>()=>urls.current.forEach(u=>URL.revokeObjectURL(u)),[]);
 const patch=(v:Partial<Design>)=>setDesigns(o=>({...o,[id]:{...(o[id]??first(b)),...v}}));
 function select(model:Bottle){setId(model.id);setStatus('');setReset(r=>r+1);}
 function usePreset(name:keyof typeof PRESETS){setPreset(name);setStudio(PRESETS[name]);setBg(PRESETS[name].background);}
 function light<K extends keyof StudioSetup>(k:K,v:StudioSetup[K]){setPreset('');setStudio(s=>({...s,[k]:v}));}
 function upload(f?:File,isNeck=false){if(!f)return;if(f.type!=='image/png'||f.size>20*1024*1024){setStatus('Choose a PNG up to 20 MB.');return;}
  const slot=isNeck?'neck':id;const rev=(generation.current[slot]??0)+1;generation.current[slot]=rev;
  const url=URL.createObjectURL(f);const im=new Image();
  im.onload=()=>{if(generation.current[slot]!==rev){URL.revokeObjectURL(url);return;}
   if(im.width*im.height>32000000){URL.revokeObjectURL(url);setStatus('Use a PNG with 32 megapixels or fewer.');return;}
   urls.current.add(url);if(isNeck){patchNeck({url,name:f.name,visible:true});setStatus('');return;}setDesigns(o=>{const old=o[id]??first(b);return {...o,[id]:{...old,url,name:f.name,aspect:im.width/im.height}};});setStatus('');};
  im.onerror=()=>{URL.revokeObjectURL(url);if(generation.current[slot]===rev)setStatus('This PNG could not be opened.');}; im.src=url;
 }
 async function save(){if(!still.current)return;setBusy(true);setStatus('');try{const blob=await still.current();const url=URL.createObjectURL(blob);Object.assign(document.createElement('a'),{download:b.id+'-studio.png',href:url}).click();setTimeout(()=>URL.revokeObjectURL(url),2000);}catch{setStatus('Could not save the frame. Try again.');}finally{setBusy(false);}}
 const appearance=looks[id]??baseLooks[id],{glass,wine,closure}=appearance;
 function setLook(p:Partial<typeof appearance>){setLooks(all=>({...all,[id]:{...(all[id]??baseLooks[id]),...p}}));}
 async function createShare(){
  if(sharing||wine==='empty')return;
  setSharing(true);setShareStatus('Preparing artwork…');
  try{
   const showNeck=b.finish==='sparkling'&&neck.visible;
   const [bodyUrl,neckUrl]=await Promise.all([shareArtwork(d.url),shareArtwork(showNeck?neck.url:'')]);
   const scene={version:4,kind:'bottle',model:id,wine,closure,background:bg,studio:{...studio,background:bg},auto,
    design:{url:bodyUrl,aspect:d.aspect,width:d.width,height:d.height,bottom:d.bottom,turn:d.turn},
    neck:{url:neckUrl,visible:showNeck,height:neck.height,offset:neck.offset,turn:neck.turn}} as const;
   setShareLink(await uploadBottleSnapshot(scene,n=>setShareStatus('Uploading preview · '+n+'%')));setShareStatus('');
  }catch(e){setShareStatus(e instanceof Error?e.message:'Could not create a link. Try again.');}
  finally{setSharing(false);}
 }
 const openShare=()=>{setShareLink('');setShareStatus('');setShareOpen(true);};
 const closeShare=()=>{if(!sharing)setShareOpen(false);};
 async function copyLink(){try{await navigator.clipboard.writeText(shareLink);setShareStatus('Link copied.');}catch{setShareStatus('Select and copy the link below.');}}
 const scene:BottleRenderProps={active,bottle:b,studio,background:bg,tint:GLASS[glass].color,glass,wine,closure,design:d,neck,auto,reset,mode,still,onRenderer:setRenderer};
 return <div className="app bottle-app"><header><span className="brand"><span className="brand-icon"><Wine size={20}/></span>slim<span className="brand-light">studio</span><span className="beta">BOTTLE LAB</span></span><div className="header-right"><button type="button" className="share-button" disabled={!renderer||sharing} onClick={openShare}>Share preview</button><span className="saved"><i/> Artwork uploads only when you share</span></div></header>
 <main>
 <div className="intro bottle-intro"><div><div className="eyebrow">DRAWING TO MOCKUP</div><h1>Wine Bottle Studio<span>.</span></h1><p>Choose a bottle, fit your label and style the light.</p></div><div className="spec-tag"><Wine size={27}/><div><strong>{b.name}</strong><span>{b.volume} ml · Ø{b.diameter} × {b.height} mm</span></div></div></div>
 <div className="workspace bottle-workspace">
 <section className="viewport bottle-viewport" style={{background:cssBackdrop(bg)}} aria-label="Bottle viewport"><div className="viewport-top"><span><i/> LIVE PREVIEW</span><button aria-pressed={auto} onClick={()=>setAuto(v=>!v)}>{auto?'Pause rotation':'Auto-rotate'}</button></div>
 {webgl===true?<BottleWebGL {...scene}/>:webgl===false?<BottleCanvas {...scene}/>:null}
 <div className="scene-caption"><span>{b.subtitle}</span><strong>{b.name}</strong></div><div className="viewport-bottom"><span>{renderer==='webgl'?'3D · orbit, pan and zoom':'Compatibility render · use WebGL for best glass'}</span><div className="bottle-view-tools" role="group" aria-label="Bottle camera"><button type="button" aria-pressed={mode==='orbit'} onClick={()=>setMode('orbit')}>Orbit</button><button type="button" aria-pressed={mode==='pan'} onClick={()=>setMode('pan')}>Pan</button><button onClick={()=>setReset(i=>i+1)} title="Reset view" aria-label="Reset bottle view"><RotateCcw size={17}/></button></div></div></section>
 <aside className="bottle-panel">
 <section className="control-section"><div className="section-label"><h3>Bottle model</h3></div><div className="bottle-options" aria-label="Bottle models">
 {BOTTLES.map(x=><button key={x.id} aria-pressed={x.id===id} onClick={()=>select(x)}><svg viewBox="0 0 100 100" aria-hidden="true"><path d={x.profile.slice(1,-1).map(([r,y],i)=>(i?'L':'M')+(50-r*.63)+','+(94-y*82/x.height)).join(' ')+' '+x.profile.slice(1,-1).reverse().map(([r,y])=>'L'+(50+r*.63)+','+(94-y*82/x.height)).join(' ')+' Z'}/></svg><span><strong>{x.name}</strong><small>{x.height} × Ø{x.diameter} mm</small></span>{x.id===id&&<Check size={16}/>}</button>)}</div><p className="hint">Profiles and main dimensions follow the supplied drawings. Glass, closures and base interiors are stylized for visualization.</p></section>
 <section className="control-section"><div className="section-label"><h3>Glass and wine</h3></div>
 <div className="light-presets bottle-material-select" role="group" aria-label="Wine presets">
 {(Object.keys(winePresets) as Array<keyof typeof winePresets>).map(k=>{const v=winePresets[k];return <button key={k} aria-pressed={wine===k} onClick={()=>setLook({glass:v.glass,wine:k})}><i style={{background:v.color}}/>{v.name}</button>;})}
 </div>
 <p className="hint">{wine==='red'?'Dark Antique glass':wine==='white'?'Clear glass · subtle olive look':'Clear glass · neutral tint'}</p>
 <div className="closure-controls"><div className="bottle-colors"><label>{b.finish==='screw'?'Screw cap':b.finish==='sparkling'?'Foil capsule':'Neck capsule'} <input type="color" aria-label="Closure color" value={closure} onChange={e=>setLook({closure:e.target.value})}/></label></div>
 {b.finish!=='cork'&&<div className="light-presets bottle-material-select" role="group" aria-label={b.finish==='screw'?'Screw cap colors':'Foil colors'}>
 {(b.finish==='screw'?SCREW_COLORS:FOIL_COLORS).map(([name,value])=><button key={name} aria-pressed={closure.toLowerCase()===value} onClick={()=>setLook({closure:value})}><i style={{background:value}}/>{name}</button>)}
 </div>}</div>
</section>
 <section className="control-section"><div className="section-label"><h3>{b.finish==='sparkling'?'Main label':'Label design'}</h3></div><input hidden ref={input} type="file" accept="image/png" onChange={e=>{upload(e.target.files?.[0]);e.target.value='';}}/><button className="upload bottle-upload" type="button" onClick={()=>input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();upload(e.dataTransfer.files[0]);}}><Upload size={20}/><strong>{d.name||'Upload your label'}</strong><span>PNG · transparent backgrounds supported</span></button>
 {d.url&&<button className="text-button" onClick={()=>{generation.current[id]=(generation.current[id]??0)+1;patch({url:'',name:'',aspect:80/110});}}>Remove label</button>}
 <div className="bottle-size-row"><strong aria-live="polite">{d.width} × {d.height} mm</strong><button type="button" onClick={()=>patch(standardLabel(b))}>Standard 80 × 110</button></div>
 {standardLabel(b).height<STANDARD_LABEL.height&&<p className="hint">On this model, the preview label zone is {standardLabel(b).height} mm high, so the standard is fitted to that height.</p>}
 <p className="hint">Width × height. PNG artwork is fitted inside this size without stretching.</p>
 {([['height','Label height',15,b.band[1]-d.bottom,d.height,' mm'],['bottom','Distance from base',b.band[0],b.band[1]-15,d.bottom,' mm'],['width','Label width',20,Math.floor(b.diameter*Math.PI*.85),d.width,' mm'],['turn','Rotate label',-180,180,d.turn,'°']] as const).map(([key,label,min,max,value,unit])=><div className="light-row" key={key}><div className="slider-label"><label htmlFor={'b-'+key}>{label}</label><output>{Math.round(value)}{unit}</output></div><input id={'b-'+key} type="range" min={min} max={max} value={value} onChange={e=>{const n=+e.target.value;if(key==='height')patch(labelLimits(b,d.bottom,n));else if(key==='bottom')patch(labelLimits(b,n,d.height));else if(key==='width')patch({width:n});else patch({turn:n});}}/></div>)}</section>
 {b.finish==='sparkling'&&<section className="control-section"><div className="section-label"><h3>Neck label</h3></div>
 <input hidden ref={neckInput} type="file" accept="image/png" onChange={e=>{upload(e.target.files?.[0],true);e.target.value='';}}/>
 <button className="upload bottle-upload" type="button" onClick={()=>neckInput.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();upload(e.dataTransfer.files[0],true);}}><Upload size={20}/><strong>{neck.name||'Upload neck label'}</strong><span>PNG · full wrap from rear seam to rear seam</span></button>
 <div className="light-presets" role="group" aria-label="Neck label artwork">
 <button type="button" aria-pressed={neck.visible&&!neck.url} onClick={()=>{generation.current.neck=(generation.current.neck??0)+1;patchNeck({url:'',name:'',visible:true});}}>Use sample</button>
 <button type="button" aria-pressed={!neck.visible} onClick={()=>{generation.current.neck=(generation.current.neck??0)+1;patchNeck({visible:false});}}>Hide</button>
 {!neck.visible&&neck.url&&<button type="button" onClick={()=>patchNeck({visible:true})}>Show uploaded label</button>}</div>
 <p className="hint">Center the artwork on the PNG. Transparent edges set the shape of the band. Position is relative to the bottom of the foil; rotation is relative to the main label.</p>
 {neck.visible&&([['height','Neck label height',12,38,' mm'],['offset','Move up or down',-17,19,' mm'],['turn','Rotate neck label',-180,180,'°']] as const).map(([key,title,min,max,unit])=><div className="light-row" key={key}><div className="slider-label"><label htmlFor={'neck-'+key}>{title}</label><output>{neck[key]}{unit}</output></div><input id={'neck-'+key} type="range" min={min} max={max} value={neck[key]} onChange={e=>patchNeck({[key]:+e.target.value})}/></div>)}</section>}
 <section className="control-section"><div className="section-label"><h3>Studio lighting</h3></div>
 <div className="light-presets" role="group" aria-label="Bottle studio presets">{([['catalog','Soft Catalog'],['rim','Dramatic Rim'],['hard','Hard Flash']] as const).map(([key,l])=><button key={key} aria-pressed={preset===key} onClick={()=>usePreset(key)}>{l}</button>)}</div>
 {([['key','Key light',160],['width','Highlight width',100],['fill','Fill light',100],['rim','Rim light',150],['softness','Shadow softness',100],['density','Shadow density',85]] as const).map(([key,label,max])=><div className="light-row" key={key}><div className="slider-label"><label htmlFor={'b-light-'+key}>{label}</label><output>{studio[key]}%</output></div><input id={'b-light-'+key} type="range" min={0} max={max} value={studio[key]} onChange={e=>light(key,+e.target.value)}/></div>)}<div className="rim-side" role="group" aria-label="Rim light side">{(['left','right'] as const).map(s=><button key={s} aria-pressed={studio.side===s} onClick={()=>light('side',s)}>Rear {s}</button>)}</div>
 <label className="field-label">Backdrop</label><div className="light-presets" role="group" aria-label="Backdrop">{[['gradient','Sage'],['night','Midnight'],['sand','Warm paper'],['#ffffff','White']].map(([v,l])=><button key={v} aria-pressed={bg===v} onClick={()=>{setPreset('');setBg(v);}}>{l}</button>)}</div>
</section>
 <section className="control-section export-section"><button className="preview-still" disabled={busy||!renderer} onClick={save}><Download size={16}/> {busy?'Saving…':'Download current frame · PNG'}</button>{status&&<p role="status" className="hint">{status}</p>}</section>
 </aside></div><footer><span><Box size={14}/> WINE BOTTLE STUDIO</span><span>Drawing-based proportions · not a manufacturing model</span></footer></main>
 {shareOpen&&<div className="editor-overlay bottle-share-overlay" role="dialog" aria-modal="true" aria-labelledby="bottle-share-title" onKeyDown={e=>{if(e.key==='Escape')closeShare();}}>
  <div className="share-dialog"><h2 id="bottle-share-title">Share interactive bottle preview</h2>
   <p>Anyone with the link can turn and zoom the bottle, but can’t edit it. The uploaded artwork is included. The link expires after 5 days.</p>
   {shareLink?<><label>Public preview link<textarea readOnly value={shareLink} aria-label="Public preview link" onFocus={e=>e.currentTarget.select()}/></label><div className="share-actions"><button type="button" onClick={copyLink}>Copy link</button><a href={shareLink} target="_blank" rel="noreferrer">Open preview</a></div></>:<button type="button" autoFocus disabled={sharing} onClick={createShare}>{sharing?'Creating link…':'Create link'}</button>}
   {shareStatus&&<p role="status">{shareStatus}</p>} <button type="button" disabled={sharing} onClick={closeShare}>Close</button>
  </div>
 </div>}
 </div>
}
