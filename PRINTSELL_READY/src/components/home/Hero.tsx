'use client';
import Link from 'next/link';
import {ArrowRight,Eye,ShieldCheck,Truck} from 'lucide-react';
import {productTypeHref} from '@/lib/config';
import {useStore} from '@/lib/store';
import {thumbUrl} from '@/lib/api';


export function Hero(){
  // A banner uploaded in admin > Content replaces the built-in one: the whole image is one link, with buttons under it on phones
  const {hero}=useStore();
  if(hero)return <section className="ps-hero ps-hero-custom" aria-labelledby="ps-hero-title">
    <h1 id="ps-hero-title" className="ps-sr-only">{hero.alt||'Abbasi Optics'}</h1>
    <Link href={hero.link} aria-label={hero.alt||'Shop eyewear'}><img src={thumbUrl(hero.image_url,2400)!} alt={hero.alt} fetchPriority="high"/></Link>
    <div className="ps-hero-custom-buttons"><Link href={hero.link} className="ps-btn ps-btn-orange">Shop Now <ArrowRight size={16}/></Link><Link href={productTypeHref('frames')} className="ps-btn ps-btn-ghost-dark">Shop Frames</Link></div>
  </section>;
  // Built-in hero: the eyewear photo (public/hero-optics.webp) with the text on its empty left side
  return <section className="ps-hero ao-hero" aria-labelledby="ps-hero-title">
    <picture className="ao-hero-bg">
      <source media="(max-width:760px)" srcSet="/hero-optics-sm.webp"/>
      <img src="/hero-optics.webp" alt="" width={1344} height={756} fetchPriority="high"/>
    </picture>
    <div className="ao-hero-inner">
      <div className="ao-hero-copy">
        <p className="ps-hero-eyebrow">Abbasi Optics</p>
        <h1 id="ps-hero-title" className="ps-hero-heading">See Better. <em>Look Sharper.</em></h1>
        <p className="ps-hero-sub">Eyeglass frames, lenses made to your prescription, sunglasses and kids eyewear. Delivered all over Pakistan, cash on delivery.</p>
        <div className="ps-hero-buttons">
          <Link href={productTypeHref('frames')} className="ps-btn ps-btn-purple">Shop Frames <ArrowRight size={16}/></Link>
          <Link href={productTypeHref('lenses')} className="ps-btn ao-btn-outline">Get Lenses</Link>
        </div>
        <ul className="ps-hero-trust">
          <li><Eye size={15}/> Lenses to Your Prescription</li>
          <li><ShieldCheck size={15}/> UV-Protected Shades</li>
          <li><Truck size={15}/> Cash on Delivery</li>
        </ul>
      </div>
    </div>
  </section>;
}
