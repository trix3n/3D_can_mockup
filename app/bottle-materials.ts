export const GLASS = {
 clear:{name:'Clear',color:'#fbfdf4',transmission:.96,absorption:'#fafdf4',depth:2.2},
 olive:{name:'Light olive',color:'#e5dca6',transmission:.91,absorption:'#c1ac70',depth:.65},
 dark:{name:'Dark antique',color:'#111612',transmission:.18,absorption:'#252d13',depth:.16},
} as const;
export type Glass=keyof typeof GLASS;
export const WINE = {
 empty:{name:'Empty',color:'#ffffff',depth:2.5},
 white:{name:'White',color:'#f2db94',depth:.86},
 rose:{name:'Rosé',color:'#e7a672',depth:.7},
 red:{name:'Red',color:'#4b1720',depth:.26},
} as const;
export type Wine=keyof typeof WINE;
