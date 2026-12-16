'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Environment,Lightformer} from '@react-three/drei';
import * as THREE from 'three';
import type {StudioSetup} from './lighting-preview';

export function lightingSettings(intensity:number,hardness:number) {
 const strength=THREE.MathUtils.clamp(intensity,25,200)/100;
 const softness=1-THREE.MathUtils.clamp(hardness,0,100)/100;
 return {strength,spread:.12+softness*2.8,cardWidth:.45+softness*2.5,shadowRadius:1+softness*5};
}
export const KEY_POSITION=new THREE.Vector3(-3,1.3,4);
export function updateStudioFrame(camera:THREE.Camera,rig:THREE.Group,scene:THREE.Scene,strength:number,orientation=new THREE.Quaternion(),rotation=new THREE.Euler()) {
 camera.getWorldQuaternion(orientation);
 rig.quaternion.copy(orientation);
 // Three's PMREM shader negates Euler components. Encode the inverse camera
 // transform explicitly so combined yaw/pitch cannot make the reflections drift.
 orientation.invert();rotation.setFromQuaternion(orientation);
 rotation.set(-rotation.x,-rotation.y,-rotation.z,rotation.order);
 scene.environmentRotation.copy(rotation);
 scene.environmentIntensity=strength;
}
export default function StudioLighting({intensity,hardness,studio}:{intensity:number;hardness:number;studio?:StudioSetup}) {
 const rig=useRef<THREE.Group>(null);const {scene,camera}=useThree();
 const orientation=useMemo(()=>new THREE.Quaternion(),[]),rotation=useMemo(()=>new THREE.Euler(),[]);
 const settings=lightingSettings(intensity,hardness);
 const key=(studio?.key??100)/100, fill=(studio?.fill??45)/100, rim=(studio?.rim??0)/100;
 const right=studio?.side!=='left', width=studio?.width??(100-hardness), shadowSoftness=studio?.softness??0;
 const shadowLight=useRef<THREE.DirectionalLight>(null);
 useEffect(()=>{if(shadowLight.current)shadowLight.current.shadow.needsUpdate=true;},[shadowSoftness]);
 const [reflectionHardness,setReflectionHardness]=useState(hardness);
 const [look,setLook]=useState({key,width,fill,rim,right});
 // Rebuild the static studio map only after the size slider settles, not every frame.
 useEffect(()=>{const timer=setTimeout(()=>setReflectionHardness(hardness),150);return()=>clearTimeout(timer);},[hardness]);
 useEffect(()=>{const timer=setTimeout(()=>setLook({key,width,fill,rim,right}),120);return()=>clearTimeout(timer);},[key,width,fill,rim,right]);
 useFrame(()=>{
  if(rig.current)updateStudioFrame(camera,rig.current,scene,studio?1:settings.strength,orientation,rotation);
 });
 useEffect(()=>()=>{scene.environmentRotation.set(0,0,0);scene.environmentIntensity=1;},[scene]);
 const reflection=lightingSettings(100,reflectionHardness);
 const samples=useMemo(()=>[-1,0,1].flatMap(x=>[-1,0,1].filter(y=>x!==0||y!==0).map(y=>[x,y])),[]);
 return <>
 <ambientLight intensity={studio ? .045 : .05*settings.strength}/>
 {studio&&<mesh receiveShadow rotation={[-Math.PI/2,0,0]} position={[0,-.674,0]}><planeGeometry args={[40,40]}/><shadowMaterial transparent opacity={studio.density/100} depthWrite={false}/></mesh>}
 <group ref={rig}>
 <directionalLight ref={shadowLight} castShadow position={KEY_POSITION.toArray()} intensity={studio?2.15*key:2.3*settings.strength} color="#fffaf4" shadow-mapSize={[2048,2048]} shadow-camera-left={studio?-2.3:-.85} shadow-camera-right={studio?2.3:.85} shadow-camera-top={studio?2.3:1.1} shadow-camera-bottom={studio?-2.3:-1.1} shadow-camera-near={.1} shadow-camera-far={9} shadow-bias={-.00005} shadow-normalBias={.0007} shadow-radius={studio ? .65+shadowSoftness*.34 : settings.shadowRadius}/>
 {!studio&&samples.map(([x,y],i)=><directionalLight key={i} position={[-3+x*settings.spread*.5,1.3+y*settings.spread*.7,4]} intensity={2.3/8*settings.strength} color="#fffaf4"/>)}
 <directionalLight position={[3,.8,2]} intensity={studio?1.35*fill:.35*settings.strength} color="#f4f7ff"/>
 {studio&&rim>0&&<directionalLight position={[right?2.7:-2.7,1.4,-3.2]} intensity={rim*2.8} color="#edf4ff"/>}
 </group>
 <Environment key={studio?JSON.stringify(look):reflectionHardness} resolution={256}>
 <color attach="background" args={[studio?'#323640':'#656a72']}/>
 <Lightformer intensity={studio?5.8*look.key:5.5} position={[-2.6,.8,3.5]} rotation={[-.22,2.5,0]} scale={[studio ? .23+look.width*.034 : reflection.cardWidth,4,1]}/>
 <Lightformer intensity={studio?2.2*look.fill:.8} position={[3,1,2]} rotation={[0,-Math.PI*3/4,0]} scale={[.7,4,1]}/>
 <Lightformer intensity={studio ? .27 : 1.2} position={[-3,0,1]} rotation={[0,Math.PI/2,0]} scale={[1.5,4,1]}/>
 {studio ? <Lightformer intensity={7.2*look.rim} position={[look.right?2.9:-2.9,1.15,-2.65]} rotation={[0,look.right?-1.02:1.02,0]} scale={[.42,4.5,1]}/> : <Lightformer intensity={1} position={[0,2,-4]} scale={[4,3,1]}/>}
 <Lightformer intensity={studio ? .9 : 1.8} position={[0,4,0]} rotation={[Math.PI/2,0,.3]} scale={[3,2,1]}/>
 </Environment>
 </>;
}
