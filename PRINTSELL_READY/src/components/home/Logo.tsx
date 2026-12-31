import Link from 'next/link';
import {STORE_NAME} from '@/lib/config';

// Gold "AO + glasses" logo (public/brand/ao-logo.png, transparent) + store name. `light` = version for the dark footer.
export function LogoMark({className}:{className?:string}){
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={className} src="/brand/ao-logo.png" alt="" width={600} height={519}/>;
}
export function Logo({light=false}:{light?:boolean}){
  return <Link href="/" className={'ps-logo'+(light?' light':'')} aria-label={STORE_NAME+' home'}>
    <LogoMark className="ps-logo-mark"/>
    <span className="ps-logo-name" aria-hidden="true">{STORE_NAME}</span>
  </Link>;
}
