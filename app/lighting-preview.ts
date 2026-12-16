export type StudioSetup = { key: number; width: number; fill: number; rim: number; side: 'left'|'right'; softness: number; density: number; background: string };
export const PRESETS: Record<'catalog'|'rim'|'hard',StudioSetup> = {
 catalog: {key:100,width:80,fill:55,rim:45,side:'right',softness:80,density:35,background:'gradient'},
 rim: {key:85,width:56,fill:18,rim:110,side:'right',softness:42,density:56,background:'night'},
 hard: {key:122,width:12,fill:20,rim:17,side:'left',softness:5,density:65,background:'sand'},
};
export const BACKDROPS: Record<string,[string,string,string]> = {
 gradient:['#f4f5ef','#e5e9e0','#cdd5ca'],
 night:['#384052','#252d3c','#121722'],
 sand:['#fff5e5','#ead6bb','#bfa484'],
};
export function cssBackdrop(value:string) {
 const stops=Object.hasOwn(BACKDROPS,value)?BACKDROPS[value]:undefined;return stops ? `radial-gradient(ellipse at 50% 34%, ${stops[0]} 0%, ${stops[1]} 50%, ${stops[2]} 100%)` : value;
}

export function supportsWebGL() {
 try {
  const gl=document.createElement('canvas').getContext('webgl2');
  if(!gl)return false;
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return true;
 }catch{return false;}
}
