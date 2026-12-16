import {smoothRadius,type Bottle} from './bottle-profiles';

export const SCREW_COLORS=[
 ['White','#eeeef1'],['Green','#456b44'],['Pink','#ae4669'],['Red','#a12a31'],['Black','#222325'],
] as const;
export const FOIL_COLORS=[
 ['Silver','#c4c1ad'],['Rosé gold','#ad7a69'],['Gold','#af8c51'],
] as const;

const gauss=(x:number,s:number)=>Math.exp(-.5*(x/s)**2);
const smooth=(a:number,b:number,x:number)=>{const q=Math.min(1,Math.max(0,(x-a)/(b-a)));return q*q*(3-2*q);};
const band=(x:number,a:number,b:number,fade:number)=>smooth(a,a+fade,x)*(1-smooth(b-fade,b,x));
// Radius profile of the rolled edge, knurl band, breakaway seam and long straight skirt.
const screwSections=[
 [0,.89],[.009,.943],[.027,.978],[.055,1.012],[.079,1.020],[.105,1.009],
 [.138,.974],[.163,.981],[.188,1.014],[.208,1.006],[.227,.978],
 [.244,.971],[.265,.999],[.302,1.002],[.329,1.001],[.347,.991],
 [.365,.968],[.376,.981],[.393,1.008],[.426,1.010],[.454,.990],
 [.474,.962],[.495,.982],[.524,.993],[.96,.992],[.992,.998],[1,.985],
] as const;
function screwShape(t:number){
 for(let i=1;i<screwSections.length;i++){
  const [a,r]=screwSections[i-1],[b,s]=screwSections[i];
  if(t<=b){const q=smooth(a,b,t);return r+(s-r)*q;}
 }
 return .985;
}
export function closureShape(b:Bottle){
 const H=b.height,kind=b.finish;
 const top=H+(kind==='sparkling'?4.8:kind==='screw'?1.15:.82);
 const length=kind==='sparkling'?103:kind==='screw'?61:61;
 const bottom=top-length;
 const stock=Array.from({length:25},(_,i)=>smoothRadius(b,bottom+(H-bottom)*i/24));
 const barrel=Math.max(...stock)+.44;
 function radius(t:number,a:number){
  const y=top-t*length,glass=smoothRadius(b,Math.min(y,H));
  if(kind==='screw'){
   const ribs=.38*band(t,.249,.354,.018)*(.5+.5*Math.cos(a*76))**2.1;
   const seam=-.29*gauss(t-.369,.006)*(.78+.22*Math.cos(a*13));
   return Math.max(glass+.10,barrel*screwShape(t)+ribs+seam);
  }
  if(kind==='sparkling'){
   const wrappedTop=15.9+1.45*gauss(t-.277,.085)+.73*gauss(t-.14,.095);
   const transition=smooth(.285,.43,t);
   const roundTop=.80+.20*smooth(0,.058,t);
   const target=((1-transition)*wrappedTop+transition*(glass+.62))*roundTop;
   const wrinkles=(.63*Math.sin(a*9+t*20)+.29*Math.sin(a*17-t*64)+.14*Math.sin(a*29+t*46))*(1-.8*smooth(.24,.70,t));
   const seam=.42*(.5+.5*Math.cos(a-.45+t*.21))**110;
   const stipple=.076*Math.sin(a*110+Math.sin(t*18))*Math.sin(t*1120+a*37);
   const press=.32*Math.sin(t*91+a*7)*gauss(t-.285,.074);
   const visible=Math.max(target,glass+.32);
   return Math.max(glass+.17,visible+wrinkles+seam+stipple+press);
  }
  return glass+.42+(1-smooth(.02,.14,t))*.18;
 }
 return {top,bottom,length,radius};
}
