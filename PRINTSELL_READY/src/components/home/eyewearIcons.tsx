// Line icons for the header bar and the Shop menu, all drawn as glasses so they match:
// Frames (classic), Lenses (two clear lenses), Sunglasses (dark lenses),
// Men (square frame), Women (cat-eye frame), Kids (small round frame). 40x40, brown line + soft gold.
const B='#6b4a2e',G='#c9a25a';
const line={fill:'none',stroke:B,strokeWidth:1.9,strokeLinecap:'round' as const,strokeLinejoin:'round' as const};
const bridge=(y:number)=><path d={`M17.4 ${y}q2.6-2.2 5.2 0`} {...line}/>;
const arms=(y:number,l:number,r:number)=><path d={`M${l} ${y}l-3.5-1.6M${r} ${y}l3.5-1.6`} {...line}/>;

const ICONS:Record<string,()=>React.ReactNode>={
  // classic rounded-square frame
  frames:()=><g>{arms(18,7,33)}<rect x="7" y="16" width="10.4" height="9" rx="3.2" {...line}/><rect x="22.6" y="16" width="10.4" height="9" rx="3.2" {...line}/>{bridge(18)}</g>,
  // two clear lenses with a shine
  lenses:()=><g><circle cx="15.5" cy="20" r="7.5" {...line}/><circle cx="24.5" cy="20" r="7.5" {...line} stroke={G}/>
    <path d="M11.5 17.2q1.6-2 3.8-2.2" {...line} stroke={G}/></g>,
  // dark lenses
  shades:()=><g>{arms(18,7,33)}<path d="M7 16.5h10.4v3.6q0 4.9-5.2 4.9T7 20.1z" {...line} fill={B}/><path d="M22.6 16.5H33v3.6q0 4.9-5.2 4.9t-5.2-4.9z" {...line} fill={B}/>{bridge(18)}</g>,
  // men: straight, square frame
  men:()=><g>{arms(17.5,6.5,33.5)}<rect x="6.5" y="15.5" width="11" height="8.5" rx="1.4" {...line}/><rect x="22.5" y="15.5" width="11" height="8.5" rx="1.4" {...line}/><path d="M17.5 17.5h5" {...line}/></g>,
  // women: cat-eye frame with lifted outer corners
  women:()=><g><path d="M6 15.2q4.8 .3 11.4 1.6v3.4q-.6 4.6-5.4 4.6T6.4 20q-.7-2.6-.4-4.8z" {...line}/><path d="M34 15.2q-4.8 .3-11.4 1.6v3.4q.6 4.6 5.4 4.6t5.6-4.8q.7-2.6.4-4.8z" {...line}/>{bridge(18.2)}
    <circle cx="6.6" cy="15.4" r=".9" fill={G}/><circle cx="33.4" cy="15.4" r=".9" fill={G}/></g>,
  // kids: small round frame with a strap
  kids:()=><g><circle cx="14" cy="20" r="5.2" {...line}/><circle cx="26" cy="20" r="5.2" {...line}/>{bridge(19)}<path d="M8.8 20q-2.8 7 11.2 7.2T31.2 20" {...line} stroke={G} strokeDasharray="1.6 2.2"/></g>,
};
export function EyewearIcon({kind,size=34,className}:{kind:string;size?:number;className?:string}){
  const draw=ICONS[kind]||ICONS.frames;
  return <svg width={size} height={size} viewBox="4 6 32 28" className={'ps-sticker '+(className||'')} aria-hidden="true">{draw()}</svg>;
}
