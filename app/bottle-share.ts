import {BOTTLES} from './bottle-profiles';
import type {BottleLabel} from './bottle-label';
import type {NeckLabel} from './bottle-neck-label';
import type {StudioSetup} from './lighting-preview';
import {validateScene,type SharedScene} from './share-state';

export type BottleShare={
 version:4;kind:'bottle';model:string;wine:'red'|'white'|'rose';closure:string;background:string;
 studio:StudioSetup;auto:boolean;design:Omit<BottleLabel,'name'>;neck:Omit<NeckLabel,'name'>;
};
export const SHARE_GLASS={red:'dark',white:'olive',rose:'clear'} as const;
const finite=(n:unknown,min:number,max:number)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
const png=(v:unknown)=>typeof v==='string'&&(v===''||(v.length<10000000&&/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(v)));
const color=(v:unknown)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
export function validateBottleShare(input:unknown):BottleShare{
 const p=input as BottleShare;
 if(!p||p.version!==4||p.kind!=='bottle'||!['red','white','rose'].includes(p.wine)||!color(p.closure)||typeof p.auto!=='boolean')throw new Error('Invalid bottle preview.');
 const b=BOTTLES.find(b=>b.id===p.model),d=p.design,n=p.neck;
 if(!b||!d||!png(d.url)||!finite(d.aspect,.00001,32768)||!finite(d.width,20,Math.floor(b.diameter*Math.PI*.85))||!finite(d.bottom,b.band[0],b.band[1]-15)||!finite(d.height,15,b.band[1]-d.bottom)||!finite(d.turn,-180,180))throw new Error('Invalid bottle label.');
 if(!n||!png(n.url)||typeof n.visible!=='boolean'||b.finish!=='sparkling'&&(n.visible||n.url!=='')||!finite(n.height,12,38)||!finite(n.offset,-17,19)||!finite(n.turn,-180,180))throw new Error('Invalid neck label.');
 // Validate lighting with exactly the same rules as the current can snapshot.
 validateScene({version:3,image:null,variants:[],background:p.background,studio:p.studio,lightIntensity:100,lightHardness:45,labelHeight:120,labelBottom:4,auto:p.auto});
 return p;
}
export function validateReview(input:unknown):SharedScene|BottleShare{
 if(input&&typeof input==='object'&&'version' in input&&input.version===4)return validateBottleShare(input);
 return validateScene(input);
}
