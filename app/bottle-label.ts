import type {Bottle} from './bottle-profiles';
export const STANDARD_LABEL={width:80,height:110} as const;
export type BottleLabel={url:string;name:string;aspect:number;width:number;height:number;bottom:number;turn:number};
export function standardLabel(b:Bottle){
 const height=Math.min(STANDARD_LABEL.height,b.band[1]-b.band[0]);
 const bottom=b.band[0]+Math.min(10,b.band[1]-b.band[0]-height);
 return {width:STANDARD_LABEL.width,height,bottom};
}
export function labelArtwork(d:BottleLabel){
 if(!d.url||!Number.isFinite(d.aspect)||d.aspect<=0)return {width:d.width,height:d.height,bottom:d.bottom};
 const width=Math.min(d.width,d.height*d.aspect),height=width/d.aspect;
 return {width,height,bottom:d.bottom+(d.height-height)/2};
}
