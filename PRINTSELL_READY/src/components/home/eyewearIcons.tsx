// Round icons for the header bar: Frames, Lenses, Sunglasses (left) and Men, Women, Kids (right).
// 40x40 drawings in the Abbasi Optics colors: brown outline, gold and cream fills.
const B='#3b2716',G='#d9a441',C='#fff6e6',D='#2b2118';
const line={stroke:B,strokeWidth:2.2,strokeLinecap:'round' as const,strokeLinejoin:'round' as const};

function glasses(lens:string,y=20,w=11){
  return <g {...line}>
    <rect x={20-3-w} y={y-5} width={w} height={10} rx={4} fill={lens}/>
    <rect x={20+3} y={y-5} width={w} height={10} rx={4} fill={lens}/>
    <path d={`M17 ${y-1}q3-2.5 6 0M${20-3-w} ${y-3}l-3-1.5M${20+3+w} ${y-3}l3-1.5`} fill="none"/>
  </g>;
}
const D_ICONS:Record<string,()=>React.ReactNode>={
  frames:()=>glasses(C),
  shades:()=>glasses(D),
  lenses:()=><g {...line}><ellipse cx="15" cy="20" rx="8" ry="9" fill="#e6f3fb"/><ellipse cx="25" cy="20" rx="8" ry="9" fill={C} opacity=".9"/>
    <path d="M11 16q3-3 6-2M21 16q3-3 6-2" stroke="#fff" fill="none"/></g>,
  men:()=><g><circle cx="20" cy="17" r="8" fill={C} {...line}/><path d="M12 15q8-9 16 0" fill={B}/>{glasses(G,18,6)}<path d="M10 33q10-8 20 0" fill={G} {...line}/></g>,
  women:()=><g><path d="M10 26q-1-17 10-17t10 17z" fill={B}/><circle cx="20" cy="18" r="7.5" fill={C} {...line}/>{glasses(G,18,6)}<path d="M10 33q10-8 20 0" fill={G} {...line}/></g>,
  kids:()=><g><circle cx="20" cy="19" r="9" fill={C} {...line}/><path d="M13 13q7-6 14 0" fill="none" {...line}/>{glasses('#bfe7ff',20,6)}<path d="M17 25q3 2 6 0" fill="none" {...line}/></g>,
};
export function EyewearIcon({kind,size=34,className}:{kind:string;size?:number;className?:string}){
  const draw=D_ICONS[kind]||D_ICONS.frames;
  return <svg width={size} height={size} viewBox="0 0 40 40" className={'ps-sticker '+(className||'')} aria-hidden="true">{draw()}</svg>;
}
