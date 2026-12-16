'use client';
import {upload} from '@vercel/blob/client';
import {MAX_SHARE_BYTES,payloadPath} from './review-lifecycle';
import {validateBottleShare,type BottleShare} from './bottle-share';

export async function shareArtwork(url:string):Promise<string>{
 if(!url)return '';
 const image=new Image();
 image.src=url;await image.decode();
 // Keep alpha and aspect ratio, but avoid putting full-resolution source artwork in the public payload.
 const c=document.createElement('canvas'),scale=Math.min(1,2048/Math.max(image.naturalWidth,image.naturalHeight));
 c.width=Math.max(1,Math.round(image.naturalWidth*scale));c.height=Math.max(1,Math.round(image.naturalHeight*scale));
 const ctx=c.getContext('2d');if(!ctx)throw new Error('Could not prepare label artwork.');
 ctx.drawImage(image,0,0,c.width,c.height);
 return c.toDataURL('image/png');
}
export async function uploadBottleSnapshot(snapshot:BottleShare,onProgress:(n:number)=>void){
 validateBottleShare(snapshot);
 const body=new Blob([JSON.stringify(snapshot)],{type:'application/json'});
 if(body.size>MAX_SHARE_BYTES)throw new Error('This preview is too large. Try smaller PNG labels.');
 const start=await fetch('/api/review',{method:'POST'});
 if(!start.ok)throw new Error('Could not start the share. Try again later.');
 const {id,ticket}=await start.json();
 await upload(payloadPath(id),body,{access:'public',handleUploadUrl:'/api/share/upload',clientPayload:ticket,contentType:'application/json',multipart:true,onUploadProgress:e=>onProgress(Math.round(e.percentage))});
 const end=await fetch('/api/review',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({ticket})});
 if(!end.ok)throw new Error('Could not finish the share. No link was created.');
 return location.origin+'/share?review='+encodeURIComponent(id);
}
