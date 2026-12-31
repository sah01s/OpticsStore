'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {ArrowLeft,ArrowRight,Check,CreditCard,Lock,Mail,MapPin,Package,Phone,ShieldCheck,Smartphone,Truck,Wallet} from 'lucide-react';
import {type PaymentMethod,ApiError,createCheckout,getCartQuote,getCartToken,getCities,getCountries,getMe,getMyAddresses,addMyAddress,getShippingMethods,getStates,imageUrl,placeOrder,type ApiCart,type ApiQuote,type ApiAddress} from '@/lib/api';
import type {Shipping} from '@/components/data';
import {RETURN_DAYS} from '@/lib/config';
import {useApi} from '@/components/home/useApi';
import {useStore} from '@/lib/store';
import {CheckoutSteps,ColorTee,PromoBox,errText,money,quoteWithPromo,usePromo} from './ShopBits';

// Checkout state (server quote + address form) lives in sessionStorage so the Review & Pay step and a refresh can read it.
// Key names are unchanged from the previous checkout pages.
const CHECKOUT_KEY='printsell-checkout',LAST_ORDER_KEY='printsell-last-order';
type CheckoutState={quote:ApiQuote;form:Shipping};
function readSession<T>(key:string):T|null{try{const x=sessionStorage.getItem(key);return x?JSON.parse(x) as T:null}catch{return null}}
function writeSession(key:string,value:unknown){try{sessionStorage.setItem(key,JSON.stringify(value))}catch{}}
function clearSession(key:string){try{sessionStorage.removeItem(key)}catch{}}
type Billing={first:string;last:string;line1:string;line2:string;country:string;stateId:string;state:string;city:string;zip:string};
const blankBilling:Billing={first:'',last:'',line1:'',line2:'',country:'',stateId:'',state:'',city:'',zip:''};
const blankShipping:Shipping={fullName:'',email:'',phone:'',country:'',stateId:'',state:'',city:'',address:'',apartment:'',zip:'',shippingMethod:'standard'};
// "2026-11-20" -> "Nov 20" (date-only strings are read as local time so the day does not shift)
const shortDate=(s:string)=>new Date(/^\d{4}-\d{2}-\d{2}$/.test(s)?s+'T00:00:00':s).toLocaleDateString(undefined,{month:'short',day:'numeric'});
// "Alex Rivera" -> ["Alex","Rivera"]; the backend stores one full name
const splitName=(full:string):[string,string]=>{const t=full.trim(),i=t.indexOf(' ');return i<0?[t,'']:[t.slice(0,i),t.slice(i+1).trim()]};

function CheckoutHero(){
  return <section className="sh-co-hero">
    <div className="sh-wrap sh-co-hero-in">
      <div><h1>Checkout</h1><p>Secure checkout for your Abbasi Optics order</p></div>
      <div className="sh-co-hero-art" aria-hidden="true">
        <svg viewBox="0 0 400 160" preserveAspectRatio="none"><path d="M120 190 L330 -30" stroke="#734a28" strokeWidth="60" strokeLinecap="round"/><path d="M210 200 L400 0" stroke="#e1a52e" strokeWidth="34" strokeLinecap="round"/><path d="M300 210 L420 80" stroke="#e6b451" strokeWidth="14" strokeLinecap="round"/></svg>
        <img src="/mockups/tee-black.webp" alt=""/>
      </div>
    </div>
  </section>;
}

function Section({n,title,sub,children}:{n:number;title:string;sub?:string;children:React.ReactNode}){
  return <section className="sh-card sh-co-sec" aria-labelledby={'sh-co-'+n}>
    <header className="sh-co-sec-head"><span className="sh-co-num" aria-hidden="true">{n}</span><div><h2 id={'sh-co-'+n}>{title}</h2>{sub&&<p>{sub}</p>}</div></header>
    {children}
  </section>;
}

// Order summary items: thumbnails from the cart (it has each variant's color)
function SummaryItems({items}:{items:{key:string;title:string;product:string;color:string|null;hex?:string|null;size:string|null;qty:number;total:string|number;image:string|null;dark?:string|null;scale?:number|null;offset?:number|null;ptype?:string}[]}){
  return <ul className="sh-sum-items">{items.map(x=><li key={x.key}>
    <span className="sh-sum-pic"><ColorTee product={x.ptype} scale={x.scale} offset={x.offset} darkImage={x.dark} hex={x.hex} colorName={x.color} image={x.image}/></span>
    <div><b>{x.title}</b><small>{x.product}</small><small>{[x.size&&'Size: '+x.size,x.color&&'Color: '+x.color].filter(Boolean).join('  ')}</small><small className="sh-sum-q">Qty: {x.qty}</small></div>
    <b className="sh-sum-total">{money(x.total)}</b>
  </li>)}</ul>;
}

// ---------- Step 2: contact, address, shipping method (POST /checkout makes the server quote) ----------
export function CheckoutShippingPage({cart,onOrderPlaced}:{cart:ApiCart|null;onOrderPlaced:()=>void}){
  const router=useRouter();
  const methods=useApi(getShippingMethods,'shipping-methods');
  const [form,setForm]=useState<Shipping>(blankShipping),[first,setFirst]=useState(''),[last,setLast]=useState('');
  const [sameBilling,setSameBilling]=useState(true),[bill,setBill]=useState<Billing>(blankBilling);
  // how the customer pays: Cash on Delivery, or a transfer already made + its transaction ID
  const [payMethod,setPayMethod]=useState<PaymentMethod>('cod'),[payRef,setPayRef]=useState('');
  const {paymentAccounts:acc}=useStore();
  const [error,setError]=useState(''),[errs,setErrs]=useState<{first?:string;last?:string;city?:string;zip?:string}>({}),[busy,setBusy]=useState(false);
  // Country -> state -> city lists come from the API; each list reloads when the choice above it changes
  const countries=useApi(getCountries,'countries'),states=useApi(async()=>form.country?await getStates(form.country):[],'states|'+form.country),cities=useApi(async()=>form.stateId?await getCities(form.stateId):[],'cities|'+form.stateId);
  const billStates=useApi(async()=>!sameBilling&&bill.country?await getStates(bill.country):[],'bstates|'+sameBilling+bill.country),billCities=useApi(async()=>!sameBilling&&bill.stateId?await getCities(bill.stateId):[],'bcities|'+sameBilling+bill.stateId);
  const setB=(k:keyof Billing,v:string)=>{setBill(b=>({...b,[k]:v}));setError('')};
  // Signed in: saved addresses (account > Addresses) can fill the form; a new address can be saved after the order
  const [saved,setSaved]=useState<ApiAddress[]|null>(null),[pendingState,setPendingState]=useState(''),[saveAddr,setSaveAddr]=useState(true);
  useEffect(()=>{getMe().then(u=>{if(!u)return;setForm(f=>({...f,email:f.email||u.email}));const [fn,ln]=splitName(u.full_name);setFirst(v=>v||fn);setLast(v=>v||ln);
    getMyAddresses().then(list=>{setSaved(list);const d=list.find(a=>a.is_default_shipping);if(d)pickSaved(d)}).catch(()=>{})}).catch(()=>{})},[]);
  function pickSaved(a:ApiAddress){
    const [fn,ln]=splitName(a.recipient_name);setFirst(fn);setLast(ln);
    setForm(f=>({...f,country:a.country_code,stateId:'',state:'',city:a.city,address:a.line_1,apartment:a.line_2||'',zip:a.postal_code,phone:a.phone_number||f.phone}));
    setPendingState(a.state_region);setSaveAddr(false);setErrs({});setError('');
  }
  // the state list loads after the country is set: then pick the saved state (by name or code)
  useEffect(()=>{if(!pendingState||!states.data)return;const st=states.data.find(x=>x.state_name.toLowerCase()===pendingState.toLowerCase()||(x as {state_code?:string}).state_code?.toLowerCase()===pendingState.toLowerCase());
    if(st)setForm(f=>({...f,stateId:String(st.state_id),state:st.state_name}));setPendingState('')},[states.data,pendingState]);
  useEffect(()=>{const list=countries.data;if(list&&list.length===1)setForm(f=>f.country?f:{...f,country:list[0].code})},[countries.data]);
  useEffect(()=>{const list=methods.data;if(list&&list.length&&!list.some(x=>x.code===form.shippingMethod))setForm(f=>({...f,shippingMethod:list[0].code}))},[methods.data]);
  // live totals for the chosen shipping method (same rules as the final quote; no address needed)
  const token=getCartToken();
  const sig=cart?cart.items.map(x=>x.cart_item_id+':'+x.quantity).join(','):'';
  const promo=usePromo();
  // the delivery charge depends on the city (admin can set one per city; otherwise the standard charge)
  const quote=useApi(async()=>token&&cart&&cart.items.length?await quoteWithPromo(token,form.shippingMethod,promo.code,form.state,form.city):null,'co-quote|'+sig+'|'+form.shippingMethod+'|'+promo.code+'|'+form.state+'|'+form.city,true);

  const update=(k:keyof Shipping,v:string)=>{setForm(x=>({...x,[k]:v}));setError('');if(k==='zip'||k==='city')setErrs(e=>({...e,[k]:undefined}))};
  const pickCountry=(code:string)=>{setForm(x=>({...x,country:code,stateId:'',state:'',city:''}));setError('');setErrs({})};
  const pickState=(id:string)=>{const s=states.data?.find(x=>String(x.state_id)===id);setForm(x=>({...x,stateId:id,state:s?s.state_name:'',city:''}));setError('');setErrs({})};
  const country=countries.data?.find(x=>x.code===form.country);const locError=countries.error||states.error||cities.error;

  async function submit(e:React.FormEvent){
    e.preventDefault();
    const token=getCartToken();
    if(!cart||cart.items.length===0||!token){setError('Your cart is empty. Add a product first.');return}
    const fe:typeof errs={};
    if(!first.trim())fe.first='Please enter your first name.';
    if(!last.trim())fe.last='Please enter your last name.';
    if(Object.keys(fe).length){setErrs(fe);return}
    if(!form.country){setError('Please choose a country.');return}
    if(!form.stateId){setError('Please choose a state.');return}
    const city=cities.data?.find(x=>x.city_name.toLowerCase()===form.city.trim().toLowerCase());
    if(!city){setErrs({city:'Please choose a city from the list.'});return}
    if(!form.phone.trim()){setError('Please enter your mobile number so the rider can call you.');return}
    if(payMethod!=='cod'&&!payRef.trim()){setError('Please enter the transaction ID of your payment.');return}
    if(!form.shippingMethod){setError('Please choose a shipping method.');return}
    const fullName=(first.trim()+' '+last.trim()).trim();
    let billingCity:string|undefined;
    if(!sameBilling){
      if(!bill.first.trim()||!bill.last.trim()||!bill.line1.trim()||!bill.country||!bill.stateId){setError('Please fill in the billing address.');return}
      const bc=billCities.data?.find(x=>x.city_name.toLowerCase()===bill.city.trim().toLowerCase());
      if(!bc){setError('Please choose a billing city from the list.');return}
      billingCity=bc.city_name;
    }
    setBusy(true);setError('');setErrs({});
    try{
      const phone=form.phone.trim();
      const address={full_name:fullName,phone:phone.startsWith('+')||!country?phone:'+'+country.phone_code+' '+phone,line_1:form.address.trim(),...(form.apartment.trim()?{line_2:form.apartment.trim()}:{}),city:city.city_name,state_region:form.state,postal_code:form.zip.trim(),country_code:form.country};
      // 1) the server prices the cart and holds the quote, 2) the demo payment places the order from that quote
      const usePromoCode=promo.code&&!quote.data?.promoError?promo.code:'';
      const billing=!sameBilling&&billingCity?{full_name:(bill.first.trim()+' '+bill.last.trim()).trim(),phone:address.phone,line_1:bill.line1.trim(),...(bill.line2.trim()?{line_2:bill.line2.trim()}:{}),city:billingCity,state_region:bill.state,postal_code:bill.zip.trim(),country_code:bill.country}:undefined;
      const created=await createCheckout({cart_token:token,contact_email:form.email.trim(),shipping_method_code:form.shippingMethod,shipping_address:address,...(billing?{billing_address:billing}:{}),...(usePromoCode?{promo_code:usePromoCode}:{})});
      const r=await placeOrder(created.checkout_session_id,token,{method:payMethod,reference:payRef.trim()||undefined});
      writeSession(LAST_ORDER_KEY,{code:r.order_public_code,total:Number(r.order_total),email:form.email.trim()});
      clearSession(CHECKOUT_KEY);promo.set('');onOrderPlaced();
      if(saved&&saveAddr)addMyAddress({address_label:saved.length?'Address '+(saved.length+1):'Home',recipient_name:fullName,phone_number:phone,line_1:address.line_1,line_2:address.line_2||null,city:address.city,state_region:address.state_region,postal_code:address.postal_code,country_code:address.country_code,is_default_shipping:saved.length===0}).catch(()=>{});
      // Stripe mode: the customer pays on Stripe's page, which sends them back to Track Order
      if(r.payment_url){window.location.href=r.payment_url;return}
      router.push('/checkout/confirmation');
      return;
    }catch(err){setError(errText(err))}
    setBusy(false);
  }
  const fieldError=(id:string,m?:string)=>m?<small className="sh-field-err" id={id} role="alert">{m}</small>:null;
  const q=quote.data?.quote;
  const items=(cart?.items||[]).map(x=>({key:String(x.cart_item_id),title:x.title,product:x.product_name,color:x.color_name,hex:x.color_hex,size:x.size_code,qty:x.quantity,total:x.line_total,image:imageUrl(x.preview_url),dark:imageUrl(x.dark_preview_url),scale:x.scale_percent,offset:x.offset_y,ptype:x.product_type}));
  const count=cart?.item_count||0;

  return <main className="sh-page sh-co">
    <CheckoutHero/>
    <div className="sh-wrap">
      <CheckoutSteps active={1}/>
      {cart&&cart.items.length===0?<div className="sh-empty"><Package size={46} strokeWidth={1.5} aria-hidden="true"/><h2>Your cart is empty</h2><p>Add a design to your cart before checking out.</p><Link className="ps-btn ps-btn-purple" href="/designs">Browse all designs <ArrowRight size={16}/></Link></div>:
      <div className="sh-two">
        <form id="sh-checkout-form" className="sh-col-main sh-co-form" onSubmit={submit} noValidate>
          <Section n={1} title="Contact Information" sub="We'll use this to send your order updates and receipt.">
            <div className="sh-grid">
              <label className="sh-field">Email Address <i aria-hidden="true">*</i><span className="sh-input"><Mail aria-hidden="true"/><input required type="email" autoComplete="email" value={form.email} onChange={e=>update('email',e.target.value)} placeholder="you@example.com"/></span></label>
              <label className="sh-field">Phone Number <i aria-hidden="true">*</i><span className="sh-input">{country?<span className="sh-prefix">+{country.phone_code}</span>:<Phone aria-hidden="true"/>}<input required type="tel" autoComplete="tel-national" value={form.phone} onChange={e=>update('phone',e.target.value)} placeholder="Phone number"/></span></label>
            </div>
          </Section>

          <Section n={2} title="Shipping Address" sub="Where should we send your tees?">
            {saved&&saved.length>0&&<div className="sh-saved-addr"><span>Saved addresses:</span>{saved.map(a=><button type="button" key={a.address_id} onClick={()=>pickSaved(a)}><b>{a.address_label}</b> {a.line_1}, {a.city}</button>)}</div>}
            <div className="sh-grid">
              <label className="sh-field">First Name <i aria-hidden="true">*</i><span className="sh-input"><input required autoComplete="given-name" value={first} onChange={e=>{setFirst(e.target.value);setErrs(x=>({...x,first:undefined}))}} aria-invalid={!!errs.first} aria-describedby={errs.first?'err-first':undefined}/></span>{fieldError('err-first',errs.first)}</label>
              <label className="sh-field">Last Name <i aria-hidden="true">*</i><span className="sh-input"><input required autoComplete="family-name" value={last} onChange={e=>{setLast(e.target.value);setErrs(x=>({...x,last:undefined}))}} aria-invalid={!!errs.last} aria-describedby={errs.last?'err-last':undefined}/></span>{fieldError('err-last',errs.last)}</label>
              <label className="sh-field wide">Country <i aria-hidden="true">*</i><span className="sh-input"><select required value={form.country} onChange={e=>pickCountry(e.target.value)} disabled={!countries.data}><option value="">{countries.data?'Select a country':'Loading…'}</option>{countries.data?.map(c=><option key={c.code} value={c.code}>{c.name}</option>)}</select></span></label>
              <label className="sh-field">State <i aria-hidden="true">*</i><span className="sh-input"><select required value={form.stateId} onChange={e=>pickState(e.target.value)} disabled={!form.country||!states.data}><option value="">{!form.country?'Choose a country first':states.data?'Select a state':'Loading…'}</option>{states.data?.map(s=><option key={s.state_id} value={String(s.state_id)}>{s.state_name}</option>)}</select></span></label>
              <label className="sh-field">City <i aria-hidden="true">*</i><span className="sh-input"><input required list="city-options" autoComplete="off" disabled={!form.stateId||!cities.data} value={form.city} onChange={e=>update('city',e.target.value)} placeholder={!form.stateId?'Choose a state first':cities.data?'Start typing your city':'Loading cities…'} aria-invalid={!!errs.city} aria-describedby={errs.city?'err-city':undefined}/></span><datalist id="city-options">{cities.data?.map(c=><option key={c.city_id} value={c.city_name}/>)}</datalist>{fieldError('err-city',errs.city)}</label>
              <label className="sh-field wide">Address <i aria-hidden="true">*</i><span className="sh-input"><MapPin aria-hidden="true"/><input required autoComplete="address-line1" value={form.address} onChange={e=>update('address',e.target.value)} placeholder="Street address"/></span></label>
              <label className="sh-field">Apartment, Suite, etc. <em>(Optional)</em><span className="sh-input"><input autoComplete="address-line2" value={form.apartment} onChange={e=>update('apartment',e.target.value)}/></span></label>
              <label className="sh-field">Postal Code <small>(optional)</small><span className="sh-input"><input autoComplete="postal-code" value={form.zip} onChange={e=>update('zip',e.target.value)} placeholder={form.country==='US'?'12345':'Postal code'} aria-invalid={!!errs.zip} aria-describedby={errs.zip?'err-zip':undefined}/></span>{fieldError('err-zip',errs.zip)}</label>
            </div>
            {locError&&<div className="sh-inline-err"><p className="error">{locError}</p><button type="button" className="sh-link" onClick={()=>{countries.retry();states.retry();cities.retry()}}>Retry</button></div>}
          </Section>

          <Section n={3} title="Billing Address">
            <label className="sh-check"><input type="checkbox" checked={sameBilling} onChange={e=>setSameBilling(e.target.checked)}/> Billing same as shipping</label>
            {saved&&<label className="sh-check"><input type="checkbox" checked={saveAddr} onChange={e=>setSaveAddr(e.target.checked)}/> Save this address to my account</label>}
            {!sameBilling&&<div className="sh-grid">
              <label className="sh-field">First Name <i aria-hidden="true">*</i><span className="sh-input"><input required autoComplete="billing given-name" value={bill.first} onChange={e=>setB('first',e.target.value)}/></span></label>
              <label className="sh-field">Last Name <i aria-hidden="true">*</i><span className="sh-input"><input required autoComplete="billing family-name" value={bill.last} onChange={e=>setB('last',e.target.value)}/></span></label>
              <label className="sh-field wide">Country <i aria-hidden="true">*</i><span className="sh-input"><select required value={bill.country} onChange={e=>setBill(b=>({...b,country:e.target.value,stateId:'',state:'',city:''}))} disabled={!countries.data}><option value="">Select a country</option>{countries.data?.map(c=><option key={c.code} value={c.code}>{c.name}</option>)}</select></span></label>
              <label className="sh-field">State <i aria-hidden="true">*</i><span className="sh-input"><select required value={bill.stateId} onChange={e=>{const s=billStates.data?.find(x=>String(x.state_id)===e.target.value);setBill(b=>({...b,stateId:e.target.value,state:s?s.state_name:'',city:''}))}} disabled={!bill.country||!billStates.data}><option value="">{!bill.country?'Choose a country first':'Select a state'}</option>{billStates.data?.map(s=><option key={s.state_id} value={String(s.state_id)}>{s.state_name}</option>)}</select></span></label>
              <label className="sh-field">City <i aria-hidden="true">*</i><span className="sh-input"><input required list="bill-city-options" autoComplete="off" disabled={!bill.stateId||!billCities.data} value={bill.city} onChange={e=>setB('city',e.target.value)} placeholder={!bill.stateId?'Choose a state first':'Start typing your city'}/></span><datalist id="bill-city-options">{billCities.data?.map(c=><option key={c.city_id} value={c.city_name}/>)}</datalist></label>
              <label className="sh-field wide">Address <i aria-hidden="true">*</i><span className="sh-input"><input required autoComplete="billing address-line1" value={bill.line1} onChange={e=>setB('line1',e.target.value)}/></span></label>
              <label className="sh-field">Apartment, Suite, etc. <em>(Optional)</em><span className="sh-input"><input autoComplete="billing address-line2" value={bill.line2} onChange={e=>setB('line2',e.target.value)}/></span></label>
              <label className="sh-field">Postal Code <small>(optional)</small><span className="sh-input"><input autoComplete="billing postal-code" value={bill.zip} onChange={e=>setB('zip',e.target.value)}/></span></label>
            </div>}
          </Section>

          <Section n={4} title="Shipping Method" sub="Choose a shipping option for your order.">
            {methods.data?<div className="sh-methods" role="radiogroup" aria-label="Shipping method">{methods.data.map(x=><label key={x.code} className={'sh-method'+(form.shippingMethod===x.code?' on':'')}>
              <input type="radio" name="shipping-method" checked={form.shippingMethod===x.code} onChange={()=>update('shippingMethod',x.code)}/>
              <Truck aria-hidden="true"/>
              <span className="sh-method-text"><b>{x.name}</b><small>Arrives in {x.min_days}–{x.max_days} business days after printing{x.free_over!==null&&' · Free over '+money(x.free_over)}</small></span>
              <b className="sh-method-price">{form.shippingMethod===x.code&&q?Number(q.shipping_amount)===0?'FREE':money(q.shipping_amount):money(x.price)}</b>
            </label>)}</div>:methods.error?<div className="sh-inline-err"><p className="error">{methods.error}</p><button type="button" className="sh-link" onClick={methods.retry}>Retry</button></div>:<p className="sh-muted">Loading…</p>}
          </Section>

          <Section n={5} title="Payment Method" sub="Pay cash when your order arrives, or send the amount first and enter the transaction ID.">
            <div className="sh-methods sh-pay" role="radiogroup" aria-label="Payment method">
              {PAY_OPTIONS.filter(o=>o.show(acc)).map(o=><label key={o.code} className={'sh-method'+(payMethod===o.code?' on':'')}>
                <input type="radio" name="payment" checked={payMethod===o.code} onChange={()=>{setPayMethod(o.code);setError('')}}/><o.Icon aria-hidden="true"/>
                <span className="sh-method-text"><b>{o.name}</b><small>{o.text}</small></span></label>)}
            </div>
            {payMethod!=='cod'&&<div className="sh-paybox">
              <p><b>Send {q?money(q.total):'the order total'} to:</b></p>
              <ul>{payDetails(payMethod,acc).map(([k,v])=><li key={k}><span>{k}</span><b>{v}</b></li>)}</ul>
              <label className="sh-field">Transaction ID <i aria-hidden="true">*</i><span className="sh-input"><input value={payRef} maxLength={80} onChange={e=>{setPayRef(e.target.value);setError('')}} placeholder="e.g. 0123456789"/></span></label>
              <p className="sh-tiny">Your order is confirmed once we see the payment in our account.</p>
            </div>}
          </Section>

          {error&&<div className="error" role="alert">{error}</div>}
          <div className="sh-co-actions">
            <Link className="sh-back" href="/cart"><ArrowLeft size={16} aria-hidden="true"/> Return to Cart</Link>
          </div>
        </form>

        <aside className="sh-col-side">
          <section className="sh-card sh-summary" aria-labelledby="sh-cosum-title">
            <h2 id="sh-cosum-title">Order Summary</h2>
            <p className="sh-muted">{count} {count===1?'item':'items'} designed by the Abbasi Optics team</p>
            {cart?<SummaryItems items={items}/>:<p className="sh-muted">Loading…</p>}
            <PromoBox token={token} method={form.shippingMethod} code={promo.code} setCode={promo.set} promoError={quote.data?.promoError} promoMessage={q?.promo_message}/>
            <div className="sh-row"><span>Subtotal ({count} {count===1?'item':'items'})</span><b>{money(q?q.subtotal:cart?.subtotal||0)}</b></div>
            {q&&Number(q.discount_total)>0&&<div className="sh-row disc"><span>{q.discount_name||'Discount'}</span><b>−{money(q.discount_total)}</b></div>}
            <div className="sh-row"><span>Shipping ({methods.data?.find(m=>m.code===form.shippingMethod)?.name.replace(' Shipping','')||'Standard'})</span><b>{q?Number(q.shipping_amount)===0?'FREE':money(q.shipping_amount):'…'}</b></div>
            <div className="sh-row"><span>Sales Tax</span><b>{q?q.tax_mode==='flat'&&!form.state?'Choose a state':money(q.tax_total):'…'}</b></div>
            <div className="sh-row total"><span>Total</span><b>{q?money(q.total):'…'}</b></div>
            {quote.error&&<p className="error" role="alert">{quote.error}</p>}
            <button type="submit" form="sh-checkout-form" className="ps-btn ps-btn-orange sh-place" disabled={busy||!methods.data}><Lock size={18} aria-hidden="true"/> {busy?'Placing order…':'Place Order'+(q?' – '+money(q.total):'')}</button>
            <p className="sh-secure"><Lock size={14} aria-hidden="true"/> {payMethod==='cod'?'Pay in cash when your order arrives':'We confirm your order after checking the payment'}</p>
            <p className="sh-tiny">The final total is confirmed by the server when you place the order.</p>
          </section>
          <Confidence/>
        </aside>
      </div>}
    </div>
  </main>;
}

function Confidence(){
  return <section className="sh-card sh-confidence" aria-labelledby="sh-coconf-title">
    <h2 id="sh-coconf-title">Shop with Confidence</h2>
    <ul>
      <li><ShieldCheck aria-hidden="true"/><div><b>Designed In-House</b><small>Every design is an original by the Abbasi Optics team.</small></div></li>
      <li><Truck aria-hidden="true"/><div><b>Delivery All Over Pakistan</b><small>Cash on Delivery available.</small></div></li>
      <li><Package aria-hidden="true"/><div><b>Easy Returns</b><small>{RETURN_DAYS}-day returns for misprints and defects.</small></div></li>
      <li><Mail aria-hidden="true"/><div><b>Friendly Support</b><small>Questions? <Link href="/contact">Contact us</Link>.</small></div></li>
    </ul>
  </section>;
}

// The old Review & Pay URL: checkout is one page now, so send people there
// Payment options at checkout. Bank / JazzCash / Easypaisa show only when their account is filled in admin > Settings.
const PAY_OPTIONS:{code:PaymentMethod;name:string;text:string;Icon:typeof Wallet;show:(a:Record<string,string>)=>boolean}[]=[
  {code:'cod',name:'Cash on Delivery',text:'Pay the rider in cash when your order arrives.',Icon:Wallet,show:()=>true},
  {code:'bank_transfer',name:'Bank Transfer',text:'Transfer to our bank account, then enter the transaction ID.',Icon:CreditCard,show:a=>!!(a.account_number||a.iban)},
  {code:'jazzcash',name:'JazzCash',text:'Send to our JazzCash number, then enter the transaction ID.',Icon:Smartphone,show:a=>!!a.jazzcash_number},
  {code:'easypaisa',name:'Easypaisa',text:'Send to our Easypaisa number, then enter the transaction ID.',Icon:Smartphone,show:a=>!!a.easypaisa_number},
];
function payDetails(m:PaymentMethod,a:Record<string,string>):[string,string][]{
  const rows:[string,string|undefined][]=m==='bank_transfer'?[['Bank',a.bank_name],['Account title',a.account_title],['Account number',a.account_number],['IBAN',a.iban]]
    :m==='jazzcash'?[['JazzCash number',a.jazzcash_number],['Account name',a.jazzcash_title]]
    :[['Easypaisa number',a.easypaisa_number],['Account name',a.easypaisa_title]];
  return rows.filter((r):r is [string,string]=>!!r[1]);
}

export function CheckoutPaymentPage(){
  const router=useRouter();
  useEffect(()=>{router.replace('/checkout/shipping')},[router]);
  return <main className="sh-page sh-co"><div className="sh-wrap"><p className="sh-muted" aria-busy="true">Loading…</p></div></main>;
}
// ---------- Step 4: order complete ----------
export function CheckoutConfirmationPage(){
  const [order,setOrder]=useState<{code:string;total:number;email:string}|null>(null),[ready,setReady]=useState(false);
  useEffect(()=>{setOrder(readSession(LAST_ORDER_KEY));setReady(true)},[]);
  if(!ready)return <main className="sh-page sh-co"><div className="sh-wrap"><p className="sh-muted" aria-busy="true">Loading…</p></div></main>;
  if(!order)return <main className="sh-page sh-co"><div className="sh-wrap"><div className="sh-empty"><Package size={46} strokeWidth={1.5} aria-hidden="true"/><h1>No recent order found</h1><p>If you placed an order, use your order number to track it.</p><Link className="ps-btn ps-btn-purple" href="/track-order">Track an order <ArrowRight size={16}/></Link></div></div></main>;
  return <main className="sh-page sh-co">
    <CheckoutHero/>
    <div className="sh-wrap">
      <CheckoutSteps active={3}/>
      <section className="sh-card sh-done" aria-labelledby="sh-done-title">
        <span className="sh-done-icon" aria-hidden="true"><Check size={34} strokeWidth={3}/></span>
        <h1 id="sh-done-title">Order placed!</h1>
        <p>Thanks for shopping with Abbasi Optics. Save your order number to track your order.</p>
        <div className="sh-done-ref"><div><small>Order Number</small><b>{order.code}</b></div><div><small>Order Total</small><b>{money(order.total)}</b></div></div>
        <div className="sh-done-actions">
          <Link className="ps-btn ps-btn-purple" href={'/track-order?code='+encodeURIComponent(order.code)+'&email='+encodeURIComponent(order.email)}>Track this order <ArrowRight size={16}/></Link>
          <Link className="sh-outline-btn" href="/designs">Continue shopping</Link>
        </div>
      </section>
    </div>
  </main>;
}
