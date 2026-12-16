'use client';
import {useEffect,useMemo,useRef,useState,type ComponentRef} from 'react';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {OrbitControls} from '@react-three/drei';
import * as T from 'three';
import StudioLighting from './studio-lighting';
import {BACKDROPS} from './lighting-preview';
import {smoothRadius,type Bottle} from './bottle-profiles';
import {GLASS,WINE} from './bottle-materials';
import type {BottleRenderProps} from './bottle-canvas';
import {labelArtwork} from './bottle-label';
import {closureShape} from './bottle-closures';
import {neckPlacement,neckRadius,sampleNeckLabel} from './bottle-neck-label';
const S=1.34/329.5,TAU=2*Math.PI, EYE=[.32,.18,3.45] as const;
function bodyGeometry(b:Bottle,high:number,low=0,base=false){
 const h=high-low,steps=Math.ceil(h/2),p:T.Vector2[]=[];
 if(base){const r=smoothRadius(b,0),punt=b.finish==='sparkling'?24:b.finish==='cork'?18:13;[[0,punt],[r*.22,punt*.93],[r*.46,punt*.72],[r*.65,punt*.39],[r*.80,punt*.12],[r*.91,0]].forEach(([x,y])=>p.push(new T.Vector2(x*S,y*S)));}
 for(let j=0;j<=steps;j++){const y=low+h*j/steps;p.push(new T.Vector2(smoothRadius(b,y)*S,y*S));}
 return new T.LatheGeometry(p,160);
}
function photoDecal(){
 const canvas=document.createElement('canvas');canvas.width=560;canvas.height=770;const ctx=canvas.getContext('2d')!;
 ctx.fillStyle='#f5ecd7';ctx.fillRect(0,0,768,560);ctx.strokeStyle='#a78755';ctx.strokeRect(23,23,514,724);ctx.lineWidth=2;ctx.strokeRect(30,30,500,710);
 ctx.textAlign='center';ctx.fillStyle='#383127';ctx.font='28px Georgia';ctx.fillText('ÉDITION PRIVÉE',280,170);ctx.font='97px Georgia';ctx.fillText('Maison',280,365);
 ctx.font='38px Georgia';ctx.fillText('DE FRANCE',280,459);ctx.font='22px Georgia';ctx.fillText('ÉTIQUETTE D’EXEMPLE · 750 ML',280,633);
 return new T.CanvasTexture(canvas);
}
function labelGeometry(b:Bottle,d:BottleRenderProps['design']){
 const w=128,h=36,{width,height,bottom}=labelArtwork(d),r=smoothRadius(b,bottom+height/2);
 const angle=Math.min(TAU*.987,Math.max(.12,width/r)), phi=d.turn*Math.PI/180,p=[],u=[],ix=[];
 for(let j=0;j<=h;j++){const y=bottom+j/h*height;const rr=(smoothRadius(b,y)+.16)*S;
  for(let i=0;i<=w;i++){const a=phi+(i/w-.5)*angle;p.push(rr*Math.sin(a),y*S,rr*Math.cos(a));u.push(i/w,j/h);}
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=j*(w+1)+i,c=a+w+1;ix.push(a,a+1,c,a+1,c+1,c);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
function trimGeometry(b:Bottle){
 const shape=closureShape(b),n=b.finish==='screw'?456:b.finish==='sparkling'?384:144,
 m=b.finish==='sparkling'?192:152, positions:number[]=[],indices:number[]=[];
 for(let row=0;row<=m+5;row++){
  const t=Math.max(0,1-row/m); const scale=row<=m?1:Math.max(.0001,1-(row-m)/5),y=shape.top-t*shape.length;
  for(let k=0;k<n;k++){
   const a=k/n*TAU,r=shape.radius(t,a)*scale;
   const wrinkles=b.finish==='sparkling'&&row>=m ? .20*Math.sin(a*9+scale*7)*scale*(1-scale):0;
   positions.push(r*Math.sin(a)*S,(y+wrinkles)*S,r*Math.cos(a)*S);
  }
 }
 for(let row=0;row<m+5;row++)for(let i=0;i<n;i++){
  const a=row*n+i,d=row*n+(i+1)%n,c=a+n,e=d+n;
  indices.push(a,d,c,d,e,c);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();
 return g;
}
function useMesh<TGeometry extends T.BufferGeometry>(g:TGeometry){useEffect(()=>()=>g.dispose(),[g]);return g;}
function neckGeometry(b:Bottle,d:BottleRenderProps['neck'],mainTurn:number){
 const shape=closureShape(b),{bottom,height,angle}=neckPlacement(b,d,shape);
 const center=angle+mainTurn*Math.PI/180,w=384,h=44;
 const p:number[]=[],u:number[]=[],ix:number[]=[];
 for(let j=0;j<=h;j++){const y=bottom+j/h*height;
  for(let i=0;i<=w;i++){const a=center+(i/w-.5)*TAU,r=neckRadius(b,y,a,shape)*S;
   p.push(r*Math.sin(a),y*S,r*Math.cos(a));u.push(i/w,j/h);}
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=j*(w+1)+i,c=a+w+1;ix.push(a,a+1,c,a+1,c+1,c);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();
 const n=g.getAttribute('normal');
 for(let j=0;j<=h;j++){const a=j*(w+1),z=a+w;const avg=new T.Vector3().fromBufferAttribute(n,a).add(new T.Vector3().fromBufferAttribute(n,z)).normalize();n.setXYZ(a,avg.x,avg.y,avg.z);n.setXYZ(z,avg.x,avg.y,avg.z);}
 return g;
}
function NeckLabelMesh({o}:{o:BottleRenderProps}){
 const d=o.neck,b=o.bottle,turn=o.design.turn;
 const g=useMesh(useMemo(()=>neckGeometry(b,d,turn),[b,d.height,d.offset,d.turn,turn]));
 const [texture,setTexture]=useState<T.Texture|null>(null),gl=useThree(s=>s.gl);
 useEffect(()=>{
  let active=true;let owned:T.Texture|undefined;
  const use=(t:T.Texture)=>{if(!active){t.dispose();return;}owned=t;t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,gl.capabilities.getMaxAnisotropy());setTexture(t);};
  if(d.url)new T.TextureLoader().load(d.url,use,undefined,()=>{if(active)use(new T.CanvasTexture(sampleNeckLabel()));});
  else use(new T.CanvasTexture(sampleNeckLabel()));
  return()=>{active=false;owned?.dispose();};
 },[d.url,gl]);
 return texture?<mesh geometry={g}><meshPhysicalMaterial map={texture} alphaTest={.35} roughness={.62} envMapIntensity={.36} polygonOffset polygonOffsetFactor={-2}/></mesh>:null;
}
function BottleMesh({o}:{o:BottleRenderProps}){
 const b=o.bottle,d=o.design,group=useRef<T.Group>(null);const [tex,setTex]=useState<T.Texture|null>(null),gl=useThree(s=>s.gl);
 useEffect(()=>{
  let allow=true;let loaded:T.Texture|undefined;
  const use=(t:T.Texture)=>{loaded=t;if(!allow){t.dispose();return;}t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,gl.capabilities.getMaxAnisotropy());setTex(t);};
  if(d.url)new T.TextureLoader().load(d.url,use,undefined,()=>{if(allow)use(photoDecal());});else use(photoDecal());
  return()=>{allow=false;loaded?.dispose();};
 },[d.url,gl]);
 useEffect(()=>{if(group.current)group.current.rotation.y=0;},[o.reset,b.id]);
 useFrame((_,dt)=>{if(o.auto&&group.current)group.current.rotation.y+=dt*.44;});
 const filled=o.wine!=='empty',waterline=b.height-(b.finish==='sparkling'?88:69);
 const lower=useMesh(useMemo(()=>bodyGeometry(b,filled?waterline:b.height,0,true),[b,filled,waterline]));
 const upper=useMesh(useMemo(()=>bodyGeometry(b,b.height,waterline),[b,waterline]));
 const cap=useMesh(useMemo(()=>trimGeometry(b),[b]));
 const label=useMesh(useMemo(()=>labelGeometry(b,d),[b,d.bottom,d.height,d.aspect,d.width,d.turn,d.url]));
 const gs=GLASS[o.glass],liquid=WINE[o.wine];
 const colors=useMemo(()=>({glass:new T.Color(gs.absorption),filled:new T.Color(gs.absorption).multiply(new T.Color(liquid.color))}),[gs,liquid]);
 const common={metalness:0,roughness:o.glass==='dark'?.16:.092,ior:1.49,clearcoat:.33,clearcoatRoughness:.09,envMapIntensity:1.34,transmission:gs.transmission,color:o.tint,thickness:.27};
 return <group ref={group} position={[0,-.673,0]}>
  <mesh geometry={lower} castShadow><meshPhysicalMaterial {...common} attenuationColor={filled?colors.filled:colors.glass} attenuationDistance={filled?liquid.depth*gs.depth:gs.depth} thickness={filled?.43:.15}/></mesh>
  {filled&&<mesh geometry={upper}><meshPhysicalMaterial {...common} attenuationColor={colors.glass} attenuationDistance={gs.depth} thickness={.12}/></mesh>}
  {filled&&o.glass!=='dark'&&<mesh position={[0,waterline*S,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[(smoothRadius(b,waterline)-1.2)*S,128]}/><meshPhysicalMaterial color={liquid.color} transparent opacity={.14} depthWrite={false} roughness={.13} side={T.DoubleSide}/></mesh>}
  <mesh geometry={cap} castShadow><meshPhysicalMaterial color={o.closure} metalness={b.finish==='sparkling'?.86:b.finish==='screw'?.49:.18} roughness={b.finish==='cork'?.51:b.finish==='sparkling'?.26:.29} clearcoat={b.finish==='screw'?.55:.30} clearcoatRoughness={.19} envMapIntensity={b.finish==='sparkling'?1.42:1.16}/></mesh>
  {b.finish==='sparkling'&&o.neck.visible&&<NeckLabelMesh o={o}/>}
  {tex&&<mesh geometry={label}><meshPhysicalMaterial color="#fffdf9" map={tex} alphaTest={.25} roughness={.62} envMapIntensity={.23} polygonOffset polygonOffsetFactor={-2}/></mesh>}
 </group>;
}
function Camera({o}:{o:BottleRenderProps}){
 const controls=useRef<ComponentRef<typeof OrbitControls>>(null);const {camera,gl,scene}=useThree();
 const bg=useMemo(()=>{
  const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d')!;
  const stops=BACKDROPS[o.background];if(stops){const g=x.createRadialGradient(256,174,0,256,174,388);stops.forEach((s,i)=>g.addColorStop(i/2,s));x.fillStyle=g;}else x.fillStyle=o.background;x.fillRect(0,0,512,512);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
 },[o.background]);
 useEffect(()=>{scene.background=bg;return()=>{scene.background=null;bg.dispose();};},[scene,bg]);
 useEffect(()=>{if(!controls.current)return;controls.current.enableDamping=false;camera.position.set(...EYE);controls.current.target.set(0,-.03,0);controls.current.update();controls.current.enableDamping=true;},[o.reset,camera]);
 useEffect(()=>{
  const el=gl.domElement;o.onRenderer('webgl');
  o.still.current=()=>new Promise((resolve,reject)=>{
   try{const oldDpr=gl.getPixelRatio(),size=gl.getSize(new T.Vector2());gl.setPixelRatio(Math.max(oldDpr,1800/Math.max(size.x,size.y)));gl.render(scene,camera);
   el.toBlob(blob=>blob?resolve(blob):reject(new Error('PNG export failed')),'image/png');
   gl.setPixelRatio(oldDpr);gl.render(scene,camera);}catch(e){reject(e);}
  });
  return()=>{o.still.current=null;};
 },[camera,gl,scene,o.still,o.onRenderer]);
 return <OrbitControls ref={controls} makeDefault enabled={o.active} enableDamping dampingFactor={.085} enablePan screenSpacePanning minDistance={1.15} maxDistance={7.5}
  minPolarAngle={.015} maxPolarAngle={Math.PI-.015}
  mouseButtons={{LEFT:o.mode==='pan'?T.MOUSE.PAN:T.MOUSE.ROTATE,MIDDLE:T.MOUSE.DOLLY,RIGHT:T.MOUSE.PAN}}
  touches={{ONE:o.mode==='pan'?T.TOUCH.PAN:T.TOUCH.ROTATE,TWO:T.TOUCH.DOLLY_PAN}}/>;
}
export default function BottleWebGL(o:BottleRenderProps){
 return <div className="bottle-stage bottle-webgl" role="img" aria-label={o.bottle.name+' interactive 3D preview'}>
  <Canvas frameloop={o.active?'always':'never'} fallback={<p>WebGL is unavailable in this browser.</p>} shadows={{type:T.PCFShadowMap}}
   dpr={[1,2]} camera={{position:[...EYE],fov:33,near:.05,far:50}} gl={{antialias:true,alpha:false,preserveDrawingBuffer:true,toneMapping:T.ACESFilmicToneMapping,toneMappingExposure:1.05,powerPreference:'high-performance'}}>
   <StudioLighting intensity={100} hardness={45} studio={o.studio}/><BottleMesh o={o}/><Camera o={o}/>
  </Canvas>
 </div>;
}
