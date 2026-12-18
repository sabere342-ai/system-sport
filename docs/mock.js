// Preview only: simulates the real server in the browser so the store and dashboard can be tried without hosting.
(function(){
const K='ss-demo-v1',DEF={storeName:'System Sport',ship:60,free:1500,ret:14,phone:'01000000000',wa:'',email:'info@systemsport.com',addr:'',annAr:'',annEn:'',heroAr:'كل أدوات الرياضة في مكان واحد',heroEn:'Every sport, one store',heroSubAr:'سباحة، كورة، تنس، بادل، جيم وجري وأكتر — بأحسن الأسعار، بتوصيل لكل مصر والدفع عند الاستلام.',heroSubEn:'Swimming, football, tennis, padel, gym, running and more — great prices, delivered across Egypt.',heroImg:'',stores:'',instagram:'',facebook:'',tiktok:'',pay:{cod:true,instapay:true,vcash:true,bank:false,card:true,mwallet:true,valu:false},notes:{},payInfo:{instapay:'systemsport@instapay',vcash:'01000000000',bank:''}};
let D;try{D=JSON.parse(localStorage.getItem(K))}catch(e){}
if(!D)D={cats:SEED.cats,products:SEED.products,orders:[],customers:[],settings:DEF,me:null,admin:false,oid:0,cid:0,otp:{},coupons:[{code:'SUMMER10',type:'pct',value:10,min:500,max_uses:null,used:0,expires:null,active:1,created:Date.now()}]};D.coupons=D.coupons||[];if(!D.v2){D.cats=SEED.cats;D.settings.heroAr=DEF.heroAr;D.settings.heroEn=DEF.heroEn;D.settings.heroSubAr=DEF.heroSubAr;D.settings.heroSubEn=DEF.heroSubEn;D.v2=1}D.settings.shipGov=D.settings.shipGov||{};
const mem={};const save=()=>{try{localStorage.setItem(K,JSON.stringify(D))}catch(e){try{const x=JSON.parse(JSON.stringify(D));x.products.forEach(p=>p.imgs=p.imgs.filter(u=>!u.startsWith('data:')));x.orders.forEach(o=>{if(o.receipt&&o.receipt.startsWith('data:'))o.receipt=''});localStorage.setItem(K,JSON.stringify(x))}catch(e2){}}};
const online={card:1,mwallet:1,valu:1},avail=m=>!!D.settings.pay[m]&&!online[m];
const ok=(b,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{'Content-Type':'application/json'}});
const err=(s,m)=>ok({error:m},s);
const phone=p=>{p=String(p||'').replace(/\D/g,'').replace(/^20/,'0');if(p.length==10)p='0'+p;return /^01[0125]\d{8}$/.test(p)?p:''};
const tok=()=>Math.random().toString(36).slice(2,14);
const cu=()=>D.customers.find(c=>c.id==D.me);
const pub=c=>c&&{id:c.id,name:c.name,email:c.email,phone:c.phone,gov:c.gov,address:c.address};
const myOrders=()=>D.orders.filter(o=>o.customer_id==D.me).map(o=>({no:o.no,items:o.items,total:o.total,status:o.status,created:o.created,pay:o.pay}));
const cpCalc=(code,sub)=>{const c=D.coupons.find(x=>x.code==String(code||'').toUpperCase().trim());if(!c||!c.active)return{error:'invalid'};if(c.expires&&c.expires<Date.now())return{error:'expired'};if(c.max_uses!=null&&c.used>=c.max_uses)return{error:'used up'};if(sub<c.min)return{error:'min',min:c.min};
 return{code:c.code,type:c.type,value:c.value,discount:c.type=='pct'?Math.round(sub*c.value/100):c.type=='fixed'?Math.min(sub,c.value):0,freeShip:c.type=='ship'}};
const R=[];const on=(m,re,f,admin)=>R.push({m,re,f,admin});
on('GET',/^\/api\/catalog$/,()=>ok({cats:D.cats.slice().sort((a,b)=>a.sort-b.sort),products:D.products.filter(p=>p.active).sort((a,b)=>a.sort-b.sort),settings:{...D.settings,pay:Object.fromEntries(Object.keys(D.settings.pay).map(m=>[m,avail(m)]))}}));
on('POST',/^\/api\/coupon$/,b=>{const r=cpCalc(b.code,+b.subtotal||0);return r.error?ok(r,400):ok(r)});
on('POST',/^\/api\/orders$/,b=>{const ph=phone(b.phone);if(!b.name||!ph||!b.address||!b.gov)return err(400,'missing');if(!avail(b.pay))return err(400,'payment method not available');
 const items=[];for(const it of b.items||[]){const p=D.products.find(x=>x.id==it.id&&x.active);if(!p)return err(400,'unavailable');const q=Math.max(1,Math.min(50,+it.qty||1));if(p.stock!==null&&p.stock<q)return err(409,'stock');items.push({id:p.id,ar:p.ar,en:p.en,price:p.price,qty:q,size:it.size||'',img:p.imgs[0]||''})}
 if(!items.length)return err(400,'empty');items.forEach(i=>{const p=D.products.find(x=>x.id==i.id);if(p.stock!==null)p.stock-=i.qty});
 const sub=items.reduce((a,i)=>a+i.price*i.qty,0);let disc=0,cp='',fs=false;if(b.coupon){const r=cpCalc(b.coupon,sub);if(r.error)return err(400,'coupon');disc=r.discount;cp=r.code;fs=r.freeShip;D.coupons.find(x=>x.code==cp).used++}
 const base=sub-disc,ship=fs||base>=D.settings.free?0:+(D.settings.shipGov[b.gov]??D.settings.ship),d=new Date(),no='SS'+String(d.getFullYear()).slice(2)+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')+Math.floor(1000+Math.random()*9000);
 const o={id:++D.oid,no,customer_id:D.me,name:b.name,phone:ph,email:b.email||'',gov:b.gov,address:b.address,notes:b.notes||'',pay:b.pay,items,subtotal:sub,ship,total:base+ship,discount:disc,coupon:cp,status:'new',created:Date.now(),updated:Date.now(),pay_status:b.pay=='cod'?'cod':'unpaid',pay_ref:'',receipt:'',token:tok(),paymob_tx:''};
 D.orders.unshift(o);const c=cu();if(c){c.gov=c.gov||b.gov;c.address=c.address||b.address}save();return ok({no,token:o.token,total:o.total,ship,checkout:null,payInfo:D.settings.payInfo[b.pay]||''})});
on('GET',/^\/api\/orders\/(\w+)$/,(b,m,q)=>{const o=D.orders.find(x=>x.no==m[1]&&x.token==q.get('t'));return o?ok({no:o.no,status:o.status,pay:o.pay,pay_status:o.pay_status,total:o.total,items:o.items}):err(404,'not found')});
on('POST',/^\/api\/orders\/(\w+)\/receipt$/,(b,m)=>{const o=D.orders.find(x=>x.no==m[1]&&x.token==b.t);if(!o)return err(404,'not found');if(b.data)o.receipt=b.data;o.pay_ref=String(b.ref||'').slice(0,60);o.pay_status='review';save();return ok({ok:true})});
on('POST',/^\/api\/auth\/register$/,b=>{const ph=b.phone?phone(b.phone):'';if(!b.name||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email||'')||String(b.password||'').length<8||(b.phone&&!ph))return err(400,'bad');
 if(D.customers.some(c=>c.email==b.email.toLowerCase()||(ph&&c.phone==ph)))return err(409,'exists');const c={id:++D.cid,name:b.name,email:b.email.toLowerCase(),phone:ph,pass:b.password,gov:'',address:'',created:Date.now()};D.customers.push(c);D.me=c.id;save();return ok({ok:true})});
on('POST',/^\/api\/auth\/login$/,b=>{const e=String(b.email||'').toLowerCase(),ph=phone(e),c=D.customers.find(c=>(c.email&&c.email==e)||(ph&&c.phone==ph));if(!c||c.pass!=b.password)return err(401,'wrong');D.me=c.id;save();return ok({ok:true})});
on('POST',/^\/api\/auth\/otp\/send$/,b=>{const ph=phone(b.phone);if(!ph)return err(400,'bad');D.otp[ph]='123456';save();setTimeout(()=>alertish('كود التجربة: 123456 — في الموقع الحقيقي بيوصل في رسالة SMS'),300);return ok({ok:true})});
on('POST',/^\/api\/auth\/otp\/verify$/,b=>{const ph=phone(b.phone);if(!ph||D.otp[ph]!=b.code)return err(400,'bad');delete D.otp[ph];let c=D.customers.find(c=>c.phone==ph);if(!c){c={id:++D.cid,name:b.name||'',email:'',phone:ph,pass:'',gov:'',address:'',created:Date.now()};D.customers.push(c)}D.me=c.id;save();return ok({ok:true})});
on('POST',/^\/api\/auth\/logout$/,()=>{D.me=null;save();return ok({ok:true})});
on('GET',/^\/api\/me$/,()=>cu()?ok({user:pub(cu()),orders:myOrders()}):err(401,'auth'));
on('PATCH',/^\/api\/me$/,b=>{const c=cu();if(!c)return err(401,'auth');['name','gov','address'].forEach(k=>{if(b[k]!==undefined)c[k]=String(b[k]).slice(0,300)});save();return ok({user:pub(c)})});
// admin
on('POST',/^\/api\/admin\/login$/,b=>{if(b.email!='demo@systemsport.com'||b.password!='demo1234')return err(401,'wrong');D.admin=true;save();return ok({ok:true})});
on('POST',/^\/api\/admin\/logout$/,()=>{D.admin=false;save();return ok({ok:true})},1);
on('GET',/^\/api\/admin\/me$/,()=>ok({email:'demo@systemsport.com'}),1);
on('POST',/^\/api\/admin\/password$/,b=>String(b.next||'').length<8?err(400,'short'):b.current!='demo1234'?err(401,'wrong'):ok({ok:true}),1);
on('GET',/^\/api\/admin\/stats$/,()=>{const now=Date.now(),day=86400000,live=D.orders.filter(o=>o.status!='cancelled'),t0=new Date().setHours(0,0,0,0);
 const sum=L=>({n:L.length,t:L.reduce((a,o)=>a+o.total,0)}),status={};D.orders.forEach(o=>status[o.status]=(status[o.status]||0)+1);
 const dm={};live.filter(o=>o.created>now-30*day).forEach(o=>{const d=new Date(o.created).toISOString().slice(0,10);dm[d]=dm[d]||{d,n:0,t:0};dm[d].n++;dm[d].t+=o.total});
 const tm={};live.forEach(o=>o.items.forEach(i=>{tm[i.ar]=(tm[i.ar]||0)+i.qty}));
 return ok({today:sum(live.filter(o=>o.created>=t0)),month:sum(live.filter(o=>o.created>now-30*day)),status,days:Object.values(dm).sort((a,b)=>a.d<b.d?-1:1),products:D.products.length,noPhoto:D.products.filter(p=>!p.imgs.length).length,lowStock:D.products.filter(p=>p.stock!==null&&p.stock<=5).map(p=>({ar:p.ar,stock:p.stock})),customers:D.customers.length,top:Object.entries(tm).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([ar,qty])=>({ar,qty}))})},1);
on('GET',/^\/api\/admin\/orders$/,()=>ok(D.orders),1);
on('PATCH',/^\/api\/admin\/orders\/(\d+)$/,(b,m)=>{const o=D.orders.find(x=>x.id==+m[1]);if(!o)return err(404,'nf');if(b.status){if(b.status=='cancelled'&&o.status!='cancelled')o.items.forEach(i=>{const p=D.products.find(x=>x.id==i.id);if(p&&p.stock!==null)p.stock+=i.qty});o.status=b.status}if(b.pay_status)o.pay_status=b.pay_status;o.updated=Date.now();save();return ok({ok:true})},1);
on('GET',/^\/api\/admin\/products$/,()=>ok(D.products.slice().sort((a,b)=>a.sort-b.sort)),1);
const pf=(b,p)=>{const o={};['ar','en','dAr','dEn','cat','g','c','sec','szl'].forEach(k=>{if(b[k]!==undefined)o[k]=String(b[k])});['price','old'].forEach(k=>{if(b[k]!==undefined)o[k]=Math.max(0,+b[k]||0)});if(b.stock!==undefined)o.stock=b.stock===null||b.stock===''?null:Math.max(0,+b.stock|0);if(b.active!==undefined)o.active=!!b.active;if(b.sizes)o.sizes=b.sizes;if(b.imgs)o.imgs=b.imgs;return o};
on('POST',/^\/api\/admin\/products$/,b=>{if(!b.ar)return err(400,'name');const p={id:'p'+tok().slice(0,8),ar:'',en:'',dAr:'',dEn:'',cat:D.cats[0].id,g:'unisex',c:'',sec:'',szl:'',sizes:[],imgs:[],stock:null,active:true,price:0,old:0,sort:Math.max(0,...D.products.map(p=>p.sort))+1,created:Date.now(),...pf(b)};D.products.push(p);save();return ok(p)},1);
on('POST',/^\/api\/admin\/products\/bulk-price$/,b=>{const k=1+(+b.pct||0)/100;D.products.filter(p=>(b.ids||[]).includes(p.id)).forEach(p=>p.price=Math.max(1,Math.round(p.price*k)));save();return ok({ok:true})},1);
on('PATCH',/^\/api\/admin\/products\/([\w-]+)$/,(b,m)=>{const p=D.products.find(x=>x.id==m[1]);if(!p)return err(404,'nf');Object.assign(p,pf(b));save();return ok(p)},1);
on('DELETE',/^\/api\/admin\/products\/([\w-]+)$/,(b,m)=>{D.products=D.products.filter(x=>x.id!=m[1]);save();return ok({ok:true})},1);
on('POST',/^\/api\/admin\/categories$/,b=>{const c={id:'c'+tok().slice(0,6),grp:b.grp||'ess',ar:b.ar,en:b.en||'',img:b.img||'',sort:+b.sort||99};D.cats.push(c);save();return ok(c)},1);
on('PATCH',/^\/api\/admin\/categories\/([\w-]+)$/,(b,m)=>{const c=D.cats.find(x=>x.id==m[1]);if(!c)return err(404,'nf');Object.assign(c,{ar:b.ar??c.ar,en:b.en??c.en,grp:b.grp??c.grp,img:b.img??c.img,sort:b.sort!==undefined?+b.sort:c.sort});save();return ok(c)},1);
on('DELETE',/^\/api\/admin\/categories\/([\w-]+)$/,(b,m)=>{if(D.products.some(p=>p.cat==m[1]))return err(409,'has products');D.cats=D.cats.filter(x=>x.id!=m[1]);save();return ok({ok:true})},1);
on('POST',/^\/api\/admin\/upload$/,b=>/^data:image\//.test(b.data||'')?ok({url:b.data}):err(400,'bad'),1);
on('GET',/^\/api\/admin\/settings$/,()=>ok({...D.settings,paymob:{card:false,mwallet:false,valu:false}}),1);
on('PUT',/^\/api\/admin\/settings$/,b=>{['ship','free','ret'].forEach(k=>{if(b[k]!==undefined)b[k]=+b[k]||0});D.settings={...D.settings,...b};save();return ok(D.settings)},1);
on('GET',/^\/api\/admin\/coupons$/,()=>ok(D.coupons),1);
on('POST',/^\/api\/admin\/coupons$/,b=>{const code=String(b.code||'').toUpperCase().replace(/\s/g,'');if(!/^[A-Z0-9_-]{3,30}$/.test(code))return err(400,'code');if(D.coupons.some(c=>c.code==code))return err(409,'exists');const type=['pct','fixed','ship'].includes(b.type)?b.type:'pct';if(type=='pct'&&!(+b.value>0&&+b.value<=100))return err(400,'percent');
 const c={code,type,value:type=='ship'?0:+b.value||0,min:+b.min||0,max_uses:b.max_uses===''||b.max_uses==null?null:+b.max_uses,used:0,expires:b.expires?Date.parse(b.expires)+86399e3:null,active:1,created:Date.now()};D.coupons.unshift(c);save();return ok(c)},1);
on('PATCH',/^\/api\/admin\/coupons\/([\w-]+)$/,(b,m)=>{const c=D.coupons.find(x=>x.code==m[1]);if(!c)return err(404,'nf');if('active' in b)c.active=b.active?1:0;save();return ok(c)},1);
on('DELETE',/^\/api\/admin\/coupons\/([\w-]+)$/,(b,m)=>{D.coupons=D.coupons.filter(x=>x.code!=m[1]);save();return ok({ok:true})},1);
on('GET',/^\/api\/admin\/customers$/,()=>ok(D.customers.map(c=>{const L=D.orders.filter(o=>o.customer_id==c.id&&o.status!='cancelled');return{...pub(c),created:c.created,orders:L.length,spent:L.reduce((a,o)=>a+o.total,0)}})),1);
function alertish(m){const e=document.getElementById('toast');if(e){e.textContent=m;e.classList.add('on');setTimeout(()=>e.classList.remove('on'),6000)}}
const real=window.fetch.bind(window);window.SS_HASH=1;
window.fetch=async(u,o={})=>{const url=new URL(u,location.href);if(!url.pathname.includes('/api/'))return real(u,o);const path=url.pathname.slice(url.pathname.indexOf('/api/'));const m=(o.method||'GET').toUpperCase();let b={};try{b=o.body?JSON.parse(o.body):{}}catch(e){}
 await new Promise(r=>setTimeout(r,120));for(const r of R){const mm=r.m==m&&path.match(r.re);if(mm){if(r.admin&&!D.admin)return err(401,'auth');return r.f(b,mm,url.searchParams)}}return err(404,'not found')};
window.SS_DEMO_RESET=()=>{localStorage.removeItem(K);location.reload()};
})();
