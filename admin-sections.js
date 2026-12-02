/* أبو هاشم — المرحلة 2: بيع يدوي + حسابات الأقسام (مطعم / جزارة / مشترك) */
(function(){try{
if(window.__ahSections)return;window.__ahSections=1;

const SECS=[['kababgy','🍢 المطعم (الكبابجي)'],['butcher','🥩 الجزارة'],['shared','🤝 مشترك']];
const SECN={kababgy:'المطعم',butcher:'الجزارة',shared:'مشترك'};
const SECC={kababgy:'var(--gold)',butcher:'#ff8a4c',shared:'#8fb3ff'};
const UN={kg:'كيلو',piece:'قطعة',pcs:'قطعة',l:'لتر'};
const f0=x=>(Math.round((+x||0))).toLocaleString('en-US');
const f2=x=>(Math.round((+x||0)*100)/100).toLocaleString('en-US',{maximumFractionDigits:2});
const fq=x=>{x=+x||0;return (Math.round(x*1000)/1000).toLocaleString('en-US',{maximumFractionDigits:3})};
const unitOf=p=>UN[p&&p.unit]||'كيلو';
const sell=p=>Math.round((+p.price_per_kg||0)*(1-(+p.discount_percent||0)/100)*100)/100;
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'});

let CAT=[],PR=[],COST={},LOADED=0,STORE=null;
const pmap={},cmap={},n2sec={},n2cost={};
async function base(force){
  if(LOADED&&!force)return;
  const[a,b,d]=await Promise.all([
    sb.from('categories').select('id,name,section,sort_order,is_visible').order('sort_order'),
    sb.from('products').select('id,name,category_id,price_per_kg,unit,min_kg,discount_percent,is_active,is_available,excel_code').order('sort_order'),
    sb.from('store_settings').select('payment_methods,whatsapp,address,tagline,brand_name_ar').eq('id',1).maybeSingle()
  ]);
  let c;
  try{c=await sb.from('product_costs').select('product_id,cost_per_kg')}catch(e1){c={data:[],error:null}}
  if(!c||c.error){try{c=await sb.from('product_cost_calc').select('product_id,cost_per_kg')}catch(e2){c={data:[],error:null}}}
  CAT=ok(a);PR=ok(b);
  COST={};ok(c).forEach(x=>COST[x.product_id]=+x.cost_per_kg||0);
  STORE=(d&&d.data)||{};
  CAT.forEach(c=>cmap[c.id]=c);
  PR.forEach(p=>{pmap[p.id]=p;const s=(cmap[p.category_id]||{}).section||'shared';n2sec[p.name]=s;if(COST[p.id]!=null)n2cost[p.name]=COST[p.id]});
  LOADED=1;
}
const secOf=p=>{if(!p)return 'shared';const c=cmap[p.category_id];return (c&&c.section)||'shared'};
const secByPid=id=>{const p=pmap[id];return p?secOf(p):'shared'};
const secByName=nm=>n2sec[nm]||'shared';
const costByItem=i=>{
  if(i.product_id!=null&&COST[i.product_id]!=null)return COST[i.product_id]||0;
  return n2cost[i.product_name]||0;
};

/* ===================== بيع يدوي ===================== */
let MSEC='kababgy',MQ='',MCART={},MPAY='',MNAME='',MPHONE='',MNOTE='',MLAST=null,MBUSY=false;
function mproducts(){const q=MQ.trim().toLowerCase();return PR.filter(p=>p.is_active&&p.is_available!==false&&secOf(p)==MSEC&&(!q||String(p.name).toLowerCase().includes(q)))}
function mtotal(){return Object.entries(MCART).reduce((s,[id,c])=>{const p=pmap[id];return s+(p?sell(p)*c.q:0)},0)}
function mstep(p){return p&&p.unit&&p.unit!='kg'?1:0.25}
function madd(id,delta){
  const p=pmap[id];if(!p)return;const st=mstep(p);
  const c=MCART[id]||(MCART[id]={q:0});
  c.q=Math.round((c.q+(delta==null?st:delta))*1000)/1000;
  if(c.q<st)c.q=st;
  msale();
}
function mset(id,v){
  const p=pmap[id];if(!p)return;const st=mstep(p);
  let q=Math.round((+v||0)*1000)/1000;if(q<st)q=st;
  (MCART[id]||(MCART[id]={q:0})).q=q;msale();
}
function mdel(id){delete MCART[id];msale()}
function mclear(){MCART={};msale()}

async function msale(){
  await base();
  if(!MPAY)MPAY=(STORE.payment_methods&&STORE.payment_methods[0])||'كاش عند الاستلام';
  const L=mproducts();
  const pay=(STORE.payment_methods&&STORE.payment_methods.length?STORE.payment_methods:['كاش عند الاستلام','إنستا باي','محفظة إلكترونية']);
  const cart=Object.entries(MCART).map(([id,c])=>{const p=pmap[id];if(!p)return '';const t=sell(p)*c.q;
    return`<div class="c" style="padding:10px;gap:6px" data-cid="${id}"><div class="r" style="gap:6px"><b style="flex:1">${esc(p.name)}</b><button class="b d" data-x="mdel" data-id="${id}" style="padding:4px 10px">×</button></div>
<div class="r"><button class="b" data-x="mminus" data-id="${id}" style="padding:4px 12px">−</button><input data-mq="${id}" type="number" min="0" step="${mstep(p)}" value="${c.q}" style="width:90px;text-align:center"><button class="b" data-x="mplus" data-id="${id}" style="padding:4px 12px">+</button><span class="m">${unitOf(p)}</span><b class="g" style="margin-inline-start:auto">${f2(t)} ج</b></div></div>`}).join('');
  V.innerHTML=`<div class="c"><div class="r">${SECS.map(([k,l])=>`<button class="pb${MSEC==k?' on':''}" data-x="msec" data-k="${k}">${l}</button>`).join('')}</div>
<label>ابحث في ${SECN[MSEC]}<input id="mq" value="${esc(MQ)}" placeholder="اسم الصنف..."></label>
<p class="m" style="margin:0">سعر البيع من المنيو. الكمية بالكيلو أو بالقطعة حسب الصنف. البيع بيتسجل كطلب «تم التسليم» ويظهر في حسابات القسم.</p></div>
<div style="display:grid;grid-template-columns:1.4fr .9fr;gap:12px;align-items:start" id="mgrid">
<div style="display:grid;gap:8px">${L.length?L.map(p=>`<div class="c" style="padding:10px"><div class="r"><b style="flex:1">${esc(p.name)}</b><span class="m">${f2(sell(p))} ج / ${unitOf(p)}</span><button class="b" data-x="madd" data-id="${p.id}">+ إضافة</button></div><div class="m" style="font-size:13px">التكلفة ${f2(COST[p.id]||0)} ج · الربح ${f2(sell(p)-(COST[p.id]||0))} ج</div></div>`).join(''):'<p class="m">مفيش أصناف مطابقة.</p>'}</div>
<div class="c" style="position:sticky;top:70px"><b class="g">السلة</b>${cart||'<p class="m">اختار أصناف من الشمال.</p>'}
<div class="l" style="border:0;font-size:20px;font-weight:700"><span>الإجمالي</span><span class="g">${f2(mtotal())} ج</span></div>
<div class="g2"><label>اسم العميل (اختياري)<input id="mn" value="${esc(MNAME)}" placeholder="بيع يدوي"></label><label>الموبايل (اختياري)<input id="mph" value="${esc(MPHONE)}" dir="ltr" placeholder="01xxxxxxxxx"></label></div>
<label>طريقة الدفع<select id="mpay">${pay.map(x=>`<option${x==MPAY?' selected':''}>${esc(x)}</option>`).join('')}</select></label>
<label>ملاحظة<input id="mnt" value="${esc(MNOTE)}" placeholder="اختياري"></label>
<div class="r"><button class="b" data-x="msave"${Object.keys(MCART).length&&!MBUSY?'':' disabled style="opacity:.5"'}>✅ تسجيل البيع</button><button class="b d" data-x="mclear">تفريغ</button></div>
${MLAST?`<div class="c" style="padding:10px;background:#0e2412;border-color:#2e6b3a"><b class="g">تم تسجيل ${esc(MLAST.order_number)}</b><div class="m">الإجمالي ${f2(MLAST.total)} ج</div><div class="r"><button class="b" data-x="mprint">🧾 طباعة الإيصال</button></div></div>`:''}
</div></div>`;
  const q=$('mq');if(q)q.oninput=()=>{MQ=q.value;const pos=q.selectionStart;msale();const q2=$('mq');if(q2){q2.focus();q2.setSelectionRange(pos,pos)}};
}
function mread(){
  MNAME=($('mn')&&$('mn').value||'').trim();
  MPHONE=($('mph')&&$('mph').value||'').trim();
  MPAY=($('mpay')&&$('mpay').value)||MPAY;
  MNOTE=($('mnt')&&$('mnt').value||'').trim();
}
async function msave(){
  if(MBUSY)return;
  mread();
  const items=Object.entries(MCART).map(([id,c])=>({product_id:id,kg:c.q}));
  if(!items.length)return toast('ضيف صنف واحد على الأقل',1);
  if(MPHONE&&!/^01\d{9}$/.test(MPHONE))return toast('رقم الموبايل لازم 11 رقم ويبدأ بـ 01',1);
  MBUSY=true;
  try{
    const r=ok(await sb.rpc('place_order',{payload:{customer:{name:MNAME||'بيع يدوي',phone:MPHONE||'01000000000',address:'المحل',area:''},payment_method:MPAY,notes:'📣 بيع يدوي - '+SECN[MSEC]+(MNOTE?'\n'+MNOTE:''),coupon_code:null,items}}));
    let oid=r&&r.id;
    if(!oid&&r&&r.order_number)oid=ok(await sb.from('orders').select('id').eq('order_number',r.order_number).single()).id;
    if(oid)ok(await sb.from('orders').update({status:'delivered'}).eq('id',oid));
    MLAST=Object.assign({},r||{},{total:r&&r.total!=null?r.total:mtotal(),items:r&&r.items?r.items:items.map(i=>{const p=pmap[i.product_id];return{name:p?p.name:'',kg:i.kg,line_total:(p?sell(p):0)*i.kg}})}, {at:new Date()});
    MCART={};MNAME='';MPHONE='';MNOTE='';MBUSY=false;
    toast('تم تسجيل البيع');
    await msale();
  }catch(e){MBUSY=false;fail(e)}
}
function mreceipt(){
  if(!MLAST)return;
  const L=(MLAST.items||[]).map(i=>`<tr><td>${esc(i.name||i.product_name||'')}</td><td>${fq(i.kg??i.quantity_kg)}</td><td>${f2(i.line_total)}</td></tr>`).join('');
  const h=`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>إيصال ${esc(MLAST.order_number||'')}</title><style>@page{size:80mm auto;margin:0}body{font-family:Tahoma,Arial,sans-serif;direction:rtl;color:#000;margin:0;padding:4mm;font-size:12px}h3{margin:0;text-align:center}hr{border:0;border-top:1px dashed #000;margin:4px 0}table{width:100%;border-collapse:collapse}th,td{padding:2px 3px;text-align:right}th{border-bottom:1px solid #000}.t{display:flex;justify-content:space-between;font-weight:700;font-size:15px;border-top:2px solid #000;margin-top:4px;padding-top:4px}.c{text-align:center;font-size:10px}</style></head><body>
<h3>${esc(STORE.brand_name_ar||'جزارة ومطعم أبوهاشم')}</h3><div class="c">${esc(STORE.address||'')}</div><div class="c">واتساب: ${esc(STORE.whatsapp||'')}</div><hr>
<div>إيصال بيع يدوي — ${esc(SECN[MLAST.sec||MSEC])}</div><div>رقم: <b>${esc(MLAST.order_number||'')}</b></div><div>${new Date(MLAST.at||Date.now()).toLocaleString('en-GB',{timeZone:'Africa/Cairo'})}</div><hr>
<table><thead><tr><th>الصنف</th><th>الكمية</th><th>القيمة</th></tr></thead><tbody>${L}</tbody></table>
<div class="t"><span>الإجمالي</span><span>${f2(MLAST.total)} ج</span></div><div>الدفع: ${esc(MPAY)}</div><hr><div class="c">شكراً لتعاملكم معنا</div></body></html>`;
  const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);
  const d=f.contentWindow.document;d.open();d.write(h);d.close();
  setTimeout(()=>{f.contentWindow.focus();f.contentWindow.print();setTimeout(()=>f.remove(),3000)},350);
}

/* ===================== حسابات الأقسام ===================== */
let RK='month',RF='',RT='',RLAST=null,RBUSY=false;
const PD={today:'النهاردة',yesterday:'إمبارح',week:'آخر 7 أيام',month:'الشهر ده',year:'السنة دي',custom:'فترة محددة'};
function rrange(){
  const sod=(x=0)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+x);return d};
  if(RK=='today')return[sod(0),sod(1)];
  if(RK=='yesterday')return[sod(-1),sod(0)];
  if(RK=='week')return[sod(-6),sod(1)];
  if(RK=='year'){const d=sod(0);return[new Date(d.getFullYear(),0,1),new Date(d.getFullYear()+1,0,1)]}
  if(RK=='custom'&&RF&&RT){const f=new Date(RF+'T00:00:00'),t=new Date(RT+'T00:00:00');t.setDate(t.getDate()+1);return[f,t]}
  const d=sod(0);return[new Date(d.getFullYear(),d.getMonth(),1),new Date(d.getFullYear(),d.getMonth()+1,1)];
}
const rlabel=()=>{const[a,b]=rrange();const e=new Date(b);e.setDate(e.getDate()-1);const fd=x=>x.toLocaleDateString('en-CA');return fd(a)==fd(e)?fd(a):fd(a)+' → '+fd(e)};

async function sections(){
  await base();
  const[a,b]=rrange();
  const[a1,b1]=[a.toISOString(),b.toISOString()];
  const[o,pu,ex,ms,mt]=await Promise.all([
    sb.from('orders').select('id,order_number,created_at,status,subtotal,discount,delivery_fee,total,payment_method,order_items(product_id,product_name,quantity_kg,line_total)').gte('created_at',a1).lt('created_at',b1).order('created_at').limit(1000),
    sb.from('purchases').select('id,purchase_date,quantity,total_price,notes,materials(name,section)').gte('purchase_date',a.toLocaleDateString('en-CA')).lt('purchase_date',b.toLocaleDateString('en-CA')),
    sb.from('expenses').select('id,expense_date,section,category,description,amount').gte('expense_date',a.toLocaleDateString('en-CA')).lt('expense_date',b.toLocaleDateString('en-CA')),
    sb.from('material_stock').select('id,name,unit,kind,balance,avg_cost,is_active'),
    sb.from('materials').select('id,name,section,unit,is_active')
  ]);
  const ord=ok(o),P=ok(pu),X=ok(ex),MS=ok(ms),M=ok(mt);
  const msec={};M.forEach(m=>msec[m.id]=m.section||'shared');
  const R={};SECS.forEach(([k])=>{R[k]={sales:0,cost:0,items:0,orders:new Set(),purchases:0,expenses:0,stock:0,expList:[]}});
  const dv=ord.filter(x=>x.status=='delivered');
  dv.forEach(od=>{
    const its=od.order_items||[];const sum=its.reduce((s,i)=>s+(+i.line_total||0),0);const disc=+od.discount||0;
    its.forEach(i=>{
      const sec=secByPid(i.product_id)||secByName(i.product_name);
      const rev=(+i.line_total||0)-(sum>0?disc*(+i.line_total||0)/sum:0);
      R[sec].sales+=rev;R[sec].cost+=(+i.quantity_kg||0)*costByItem(i);R[sec].items++;R[sec].orders.add(od.id);
    });
  });
  P.forEach(r=>{const m=r.materials||{};const sec=m.section||'shared';(R[sec]||R.shared).purchases+=+r.total_price||0});
  X.forEach(r=>{const sec=r.section||'shared';(R[sec]||R.shared).expenses+=+r.amount||0;(R[sec]||R.shared).expList.push(r)});
  MS.forEach(r=>{if(r.is_active===false)return;const sec=msec[r.id]||'shared';(R[sec]||R.shared).stock+=Math.max(0,+r.balance||0)*(+r.avg_cost||0)});
  RLAST={R,dv:dv.length,at:new Date(),a,b,P,X,ord};

  const card=(k)=>{const r=R[k],profit=r.sales-r.cost,mg=r.sales?profit/r.sales*100:0,net=profit-r.expenses;
    return`<div class="c" style="border-top:3px solid ${SECC[k]}"><div class="r"><b style="font-size:18px;color:${SECC[k]}">${SECN[k]}</b><span class="m">${r.orders.size?r.orders.size+' طلب':''}${r.items?' · '+r.items+' صنف':''}</span></div>
<div class="kp">${kpi('المبيعات',f0(r.sales)+' ج')}${kpi('تكلفة الأصناف',f0(r.cost)+' ج')}${kpi('الربح الإجمالي',f0(profit)+' ج')}${kpi('الهامش',f2(mg)+'%') }</div>
<div class="kp">${kpi('المشتريات',f0(r.purchases)+' ج')}${kpi('المصروفات',f0(r.expenses)+' ج')}${kpi('صافي القسم',f0(net)+' ج')}${kpi('قيمة المخزون',f0(r.stock)+' ج')}</div></div>`};

  const kpi=(l,v)=>`<div><span class="m">${l}</span><b>${v}</b></div>`;
  const all=SECS.reduce((s,[k])=>{const r=R[k];s.sales+=r.sales;s.cost+=r.cost;s.purchases+=r.purchases;s.expenses+=r.expenses;s.stock+=r.stock;return s},{sales:0,cost:0,purchases:0,expenses:0,stock:0});
  const tprof=all.sales-all.cost;
  V.innerHTML=`<div class="c"><div class="r">${Object.entries(PD).map(([k,v])=>`<button class="pb${RK==k?' on':''}" data-x="rk" data-k="${k}">${v}</button>`).join('')}</div>
<div class="r"><label>من<input type="date" id="rsf" value="${RF}"></label><label>إلى<input type="date" id="rst" value="${RT}"></label><button class="b" data-x="rgo">عرض</button><button class="b" data-x="rxls">⬇️ Excel للمحاسب</button><button class="b" data-x="rprint">🖨️ تقرير A4</button></div>
<p class="m" style="margin:0">الفترة: ${rlabel()} · ${dv.length} طلب مسلّم${ord.length>=1000?' (أول 1000 طلب بس، قصّر الفترة)':''}. المصروفات والمشتريات من تاريخ العملية. «مشترك» بند منفصل مش متوزّع على القسمين.</p></div>
<div class="c"><div class="kp">${kpi('إجمالي المبيعات',f0(all.sales)+' ج')}${kpi('إجمالي التكلفة',f0(all.cost)+' ج')}${kpi('إجمالي الربح',f0(tprof)+' ج')}${kpi('الهامش',f2(all.sales?tprof/all.sales*100:0)+'%')}${kpi('المشتريات',f0(all.purchases)+' ج')}${kpi('المصروفات',f0(all.expenses)+' ج')}${kpi('صافي الكل',f0(tprof-all.expenses)+' ج')}${kpi('المخزون',f0(all.stock)+' ج')}</div></div>
${SECS.map(([k])=>card(k)).join('')}`;
}

function kpi(l,v){return`<div><span class="m">${l}</span><b>${v}</b></div>`}

function rprint(){
  if(!RLAST)return toast('اعرض التقرير الأول',1);
  const {R,dv,a,b}=RLAST;const per=rlabel();
  const rows=SECS.map(([k])=>{const r=R[k],p=r.sales-r.cost;
    return`<tr><td>${SECN[k]}</td><td>${f0(r.sales)}</td><td>${f0(r.cost)}</td><td>${f0(p)}</td><td>${f2(r.sales?p/r.sales*100:0)}%</td><td>${f0(r.purchases)}</td><td>${f0(r.expenses)}</td><td>${f0(p-r.expenses)}</td><td>${f0(r.stock)}</td></tr>`}).join('');
  const all=SECS.reduce((s,[k])=>{const r=R[k];s.s+=r.sales;s.c+=r.cost;s.p+=r.purchases;s.x+=r.expenses;s.k+=r.stock;return s},{s:0,c:0,p:0,x:0,k:0});
  const tp=all.s-all.c;
  const exp=[].concat(...SECS.map(([k])=>R[k].expList.map(e=>({...e,sec:k}))));
  const exrows=exp.map(e=>`<tr><td>${new Date(e.expense_date).toLocaleDateString('en-CA')}</td><td>${SECN[e.sec]}</td><td>${esc(e.category||'')}</td><td>${esc(e.description||'')}</td><td>${f0(e.amount)}</td></tr>`).join('');
  const h=`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>حسابات الأقسام ${per}</title><style>@page{size:A4;margin:12mm}body{font-family:Tahoma,Arial,sans-serif;direction:rtl;color:#000;font-size:12px}h2{margin:0 0 2px}.s{color:#555;margin-bottom:8px}h3{margin:14px 0 4px;border-right:4px solid #000;padding-right:6px}table{width:100%;border-collapse:collapse;margin-bottom:8px}th,td{border:1px solid #555;padding:5px 6px;text-align:right}th{background:#eee}tfoot td{font-weight:700;background:#f7f7f7}.f{margin-top:12px;border-top:2px solid #000;padding-top:5px;text-align:center;font-size:10px}</style></head><body>
<h2>جزارة ومطعم أبوهاشم — حسابات الأقسام</h2><div class="s">الفترة: ${per} · ${dv} طلب مسلّم · تاريخ التقرير: ${new Date().toLocaleString('en-GB',{timeZone:'Africa/Cairo'})}</div>
<table><thead><tr><th>القسم</th><th>المبيعات</th><th>التكلفة</th><th>الربح الإجمالي</th><th>الهامش</th><th>المشتريات</th><th>المصروفات</th><th>صافي القسم</th><th>قيمة المخزون</th></tr></thead><tbody>${rows}</tbody>
<tfoot><tr><td>الإجمالي</td><td>${f0(all.s)}</td><td>${f0(all.c)}</td><td>${f0(tp)}</td><td>${f2(all.s?tp/all.s*100:0)}%</td><td>${f0(all.p)}</td><td>${f0(all.x)}</td><td>${f0(tp-all.x)}</td><td>${f0(all.k)}</td></tr></tfoot></table>
<p>الربح الإجمالي = المبيعات − تكلفة الأصناف (من غير التوصيل). صافي القسم = الربح الإجمالي − مصروفات القسم. المشتريات بتظهر بشكل منفصل لأنها بتتحول لمخزون.</p>
${ex.length?'<h3>تفاصيل المصروفات</h3><table><thead><tr><th>التاريخ</th><th>القسم</th><th>النوع</th><th>التفاصيل</th><th>المبلغ</th></tr></thead><tbody>'+exrows+'</tbody></table>':''}
<div class="f">جزارة ومطعم أبوهاشم — تقرير داخلي</div></body></html>`;
  const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);
  const d=f.contentWindow.document;d.open();d.write(h);d.close();
  setTimeout(()=>{f.contentWindow.focus();f.contentWindow.print();setTimeout(()=>f.remove(),3000)},350);
}

function rcsv(){
  if(!RLAST)return toast('اعرض التقرير الأول',1);
  const {R}=RLAST;
  const rows=[['القسم','المبيعات','تكلفة الأصناف','الربح الإجمالي','الهامش %','المشتريات','المصروفات','صافي القسم','قيمة المخزون']];
  SECS.forEach(([k])=>{const r=R[k],p=r.sales-r.cost;rows.push([SECN[k],Math.round(r.sales),Math.round(r.cost),Math.round(p),(r.sales?p/r.sales*100:0).toFixed(1),Math.round(r.purchases),Math.round(r.expenses),Math.round(p-r.expenses),Math.round(r.stock)])});
  const csv='\ufeff'+rows.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='حسابات_الأقسام_'+rlabel().replace(/[: ]/g,'_')+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  toast('تم تنزيل الملف');
}

/* ===================== أحداث ===================== */
V.addEventListener('input',e=>{
  const el=e.target;
  if(el.id=='mq'){MQ=el.value;const pos=el.selectionStart;msale().then(()=>{const q=$('mq');if(q){q.focus();q.setSelectionRange(pos,pos)}})}
  else if(el.dataset.mq!=null){mset(el.dataset.mq,el.value)}
  else if(el.id=='mn')MNAME=el.value;
  else if(el.id=='mph')MPHONE=el.value;
  else if(el.id=='mnt')MNOTE=el.value;
});
V.addEventListener('change',e=>{
  if(e.target.id=='mpay')MPAY=e.target.value;
  else if(e.target.dataset.mq!=null)mset(e.target.dataset.mq,e.target.value);
});
V.addEventListener('click',async e=>{
  const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x;
  try{
    if(x=='msec'){MSEC=b.dataset.k;MQ='';MCART={};await msale()}
    else if(x=='madd')madd(b.dataset.id);
    else if(x=='mplus')madd(b.dataset.id,1*mstep(pmap[b.dataset.id]));
    else if(x=='mminus')madd(b.dataset.id,-1*mstep(pmap[b.dataset.id]));
    else if(x=='mdel')mdel(b.dataset.id);
    else if(x=='mclear'){if(Object.keys(MCART).length&&!confirm('تفريغ السلة؟'))return;mclear()}
    else if(x=='msave')await msave();
    else if(x=='mprint')mreceipt();
    else if(x=='rk'){RK=b.dataset.k;if(RK=='custom'&&!RF){RF=RT=today()}await sections()}
    else if(x=='rgo'){const f=$('rsf').value,t=$('rst').value;if(!f||!t||t<f)return toast('اختار تاريخ البداية والنهاية صح',1);RF=f;RT=t;RK='custom';await sections()}
    else if(x=='rprint')rprint();
    else if(x=='rxls')rcsv();
  }catch(err){fail(err)}
});

TABS.msale=['🧾 بيع يدوي',msale];
TABS.sections=['📊 حسابات الأقسام',sections];
if($('nav'))$('nav').innerHTML=Object.entries(TABS).map(([k,v])=>`<button data-k="${k}">${v[0]}</button>`).join('');
}catch(e){console.error('admin-sections:',e)}})();

