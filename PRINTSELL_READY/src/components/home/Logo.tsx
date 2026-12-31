import Link from 'next/link';
import {STORE_NAME} from '@/lib/config';

// "AO" mark with glasses (from the shop sign) + store name. `light` = version for the dark footer.
export function LogoMark({className}:{className?:string}){
  return <svg className={className} viewBox="0 0 132 100" aria-hidden="true">
  <path d="M60 30A34 34 0 1 1 52 78" fill="none" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round"/>
  <path d="M51 6 16 88h6l31-70z" fill="currentColor"/>
  <path d="M51 6h9l34 82H80z" fill="currentColor"/>
  <path d="M8 88h22v4H8zM74 88h26v4H74z" fill="currentColor"/>
  <g fill="#fff8ea" stroke="currentColor" strokeWidth="4.5" strokeLinejoin="round">
    <path d="M24 44h34l-3 17q-1 7-9 7H34q-7 0-8-7z"/>
    <path d="M70 44h34l-2 17q-1 7-8 7H82q-8 0-9-7z"/>
  </g>
  <path d="M19 45h5M104 45h7M58 48q6-5 12 0" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round"/>
</svg>;
}
export function Logo({light=false}:{light?:boolean}){
  return <Link href="/" className={'ps-logo'+(light?' light':'')} aria-label={STORE_NAME+' home'}>
    <LogoMark className="ps-logo-mark"/>
    <span className="ps-logo-name" aria-hidden="true">{STORE_NAME}</span>
  </Link>;
}
