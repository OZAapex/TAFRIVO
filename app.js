/* TAFRIVO: static GitHub Pages UI + Supabase Auth, RLS-protected data API and Storage.
   Security decisions are enforced by database policies, NEVER by this browser code. */
(() => {
  'use strict';
  const root = document.getElementById('app');
  if (!window.supabase || !window.TAFRIVO_CONFIG) {
    root.innerHTML = '<main class="wrap section"><div class="banner error">تعذر تحميل مكتبة Supabase. تحقق من اتصال الإنترنت أو إعدادات الموقع.</div></main>';
    return;
  }
  const sb = window.supabase.createClient(window.TAFRIVO_CONFIG.SUPABASE_URL, window.TAFRIVO_CONFIG.SUPABASE_PUBLISHABLE_KEY);
  const state = { user:null, recoveryReady:false, role:'owner', restaurant:null, restaurants:[], applications:[], categories:[], items:[], tab:'items', lang:(()=>{try{const v=localStorage.getItem('tafrivo-lang');return ['ar','he','en'].includes(v)?v:'ar';}catch{return 'ar';}})(), cart:{}, menuCategoryId:null, breadChoiceItem:null,saladDialogItem:null,saladDialogBread:'',saladPicked:[], cartEditKey:null,cartEditBread:'',cartEditSalads:[], orderKind:'', orderTable:'', orderNote:'', readyConsent:false, readyPhone:'', notice:null, itemEdit:null, menu:null, billingSubscriptions:[], billingPlans:[], billingPayments:[], contactMessages:[], registrationOpen:false, catEdit:null, marketingSubscribers:[], marketingCampaigns:[], restaurantLeads:[], leadsPage:0, leadsCount:0, leadsPageSize:60, newLeadsCount:0, leadsFilter:'all', leadsSearch:'' };
  const e = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const url = v => /^https:\/\//i.test(v || '') ? e(v) : '';
  const money = v => `${Number(v || 0).toLocaleString('he-IL',{minimumFractionDigits:0,maximumFractionDigits:2})} ₪`;
  const cls = s => ['approved','pending','rejected','suspended'].includes(s)?s:'pending';
  const status = s => ({pending:'قيد المراجعة',approved:'موافق عليه',rejected:'مرفوض',suspended:'موقوف'})[s] || s;
  const brand = () => `<a class="logo" href="#"><img src="assets/favicon.png" alt="TAFRIVO logo" width="48" height="48"><span>TAFRIVO</span></a>`;
  const languageSwitch=()=>`<div class="site-language-switch" role="group" aria-label="Language">${['ar','he','en'].map(l=>`<button type="button" data-act="ui-lang" data-id="${l}" aria-pressed="${state.lang===l}" class="${state.lang===l?'active':''}">${l.toUpperCase()}</button>`).join('')}</div>`;
  const nav = (right='') => `<header class="topbar"><div class="topin wrap">${brand()}<div class="navlinks"><a href="#">الرئيسية</a><a href="#" data-act="show-features">المميزات</a><a href="#app">لوحة التحكم</a><a href="join.html">سجّل مطعمك</a><a href="contact.html">تواصل معنا</a></div><div class="actions">${languageSwitch()}${right}</div></div></header>`;
  const footer = () => `<footer class="footer"><div class="wrap"><span>© TAFRIVO · Digital Menus, Beautifully Simple</span><span><a href="privacy.html">الخصوصية</a> · <a href="terms.html">الشروط</a> · <a href="join.html">انضم للمطاعم</a> · <a href="contact.html">تواصل معنا</a></span></div></footer>`;
  const errBox = () => state.notice ? `<div class="banner ${state.notice.type || ''}" role="status">${e(state.notice.text)}</div>`:'';
  function flash(text,type='') {state.notice={text,type}; const el=document.getElementById('message'); if(el){el.innerHTML=errBox();window.TAFRIVO_PUBLIC_LANG?.apply(el);el.scrollIntoView({block:'nearest',behavior:'smooth'});} }
  function clearNotice(){state.notice=null;}
  function loading(){root.innerHTML=`${nav()}<div class="center-loader"><span class="spin"></span><p>جاري تحميل البيانات من Supabase…</p></div>`;}
  function errText(err){return err?.message || String(err || 'حدث خطأ، حاول مرة ثانية.');}
  function need(result){if(result?.error) throw result.error;return result.data;}
  const go=hash=>{if(location.hash===hash) route(); else location.hash=hash;};
  const userId=()=>state.user?.id||'';
  async function refreshPublicSettings(){
    const res=await sb.from('site_settings').select('registration_open').eq('id',1).maybeSingle();
    if(res.error){console.warn('site settings unavailable');state.registrationOpen=false;return;}
    state.registrationOpen=Boolean(res.data?.registration_open);
  }
  function closedSignupPage(){Promise.resolve().then(()=>window.TAFRIVO_PUBLIC_LANG?.apply(root));
    document.title='TAFRIVO | الانضمام التجريبي';
    root.innerHTML=`${nav('<a class="btn outline" href="#">الرئيسية</a>')}<main class="wrap section" style="max-width:660px"><section class="panel empty-panel"><div class="pending-icon">✉️</div><h2>التسجيل التجريبي بالموافقة</h2><p class="muted">عم نستقبل طلبات المطاعم عبر التواصل حاليًا حتى تكتمل إعدادات البريد وتأكيد الحساب.</p><a href="join.html" class="btn gold">سجّل مطعمك الآن</a> <a href="#login" class="btn outline">عندي حساب</a></section></main>${footer()}`;
  }
  function invalidRecoveryPage(){Promise.resolve().then(()=>window.TAFRIVO_PUBLIC_LANG?.apply(root));root.innerHTML=`${nav()}<main class="wrap section"><section class="panel empty-panel" style="max-width:560px;margin:auto"><h2>رابط استعادة كلمة المرور غير صالح أو منتهي</h2><p class="muted">اطلب رابطًا جديدًا وافتح آخر رسالة فقط.</p><a class="btn gold" href="#forgot-password">إرسال رابط جديد</a></section></main>${footer()}`;}
  function recoveryPage(kind){Promise.resolve().then(()=>window.TAFRIVO_PUBLIC_LANG?.apply(root));
    const reset=kind==='reset-password';
    document.title='TAFRIVO | '+(reset?'تغيير كلمة المرور':'استعادة كلمة المرور');
    root.innerHTML=`${nav('<a class="btn outline" href="#login">تسجيل الدخول</a>')}<main class="wrap section" style="max-width:550px"><section class="panel"><h2>${reset?'اختيار كلمة مرور جديدة':'استعادة كلمة المرور'}</h2><p class="muted">${reset?'اختار كلمة مرور قوية جديدة لحسابك.':'بنرسل رابط إعادة تعيين كلمة المرور إلى إيميلك.'}</p><div id="message">${errBox()}</div><form data-form="${reset?'reset-password':'forgot-password'}"><div class="field"><label>${reset?'كلمة المرور الجديدة':'البريد الإلكتروني'}</label><input name="${reset?'password':'email'}" type="${reset?'password':'email'}" ${reset?'minlength="12" autocomplete="new-password"':'autocomplete="email"'} required></div><button class="btn gold block">${reset?'حفظ كلمة المرور':'إرسال رابط الاستعادة'}</button></form><p class="small muted" style="margin-top:17px">إذا كان الإيميل مسجّلًا، رح يصلك رابط الاستعادة عليه.</p></section></main>${footer()}`;
  }
  function heroPhone(){return `<div class="demo-phone"><div class="phone-cover"></div><div class="phone-title">منيو مطعمك ✨</div><div class="food-pills"><span>الأكثر طلبًا</span><span>المقبلات</span><span>الوجبات</span></div><div class="food-row"><b>وجبة مشاوي مشكلة</b><em>79 ₪</em></div><div class="food-row"><b>برغر كلاسيك</b><em>49 ₪</em></div><div class="food-row"><b>بيتزا مارغريتا</b><em>59 ₪</em></div><div class="food-row"><b>ليمون نعناع</b><em>17 ₪</em></div><div class="banner" style="margin:12px 0 0;text-align:center;font-size:11px">منيو حي يتحدث مع الأسعار فورًا</div></div>`;}
  function home(){Promise.resolve().then(()=>window.TAFRIVO_PUBLIC_LANG?.apply(root));document.title='TAFRIVO | منيو إلكتروني يليق بمطعمك';root.innerHTML=`${nav(state.user?`<span class="signed-in-user">${e(state.user.email||'')}</span><a class="btn gold" href="#app">حسابي</a><button class="btn outline" data-act="signout">خروج</button>`:`<a class="btn outline" href="#login">دخول</a><a class="btn gold" href="${state.registrationOpen?'#signup':'join.html'}">سجّل مطعمك</a>`)}<main><section class="hero"><div class="wrap hero-inner"><div><div class="eyebrow">✦ منصة رقمية للمطاعم والمقاهي</div><h1>منيو مطعمك <strong>أفخم، أسرع، وأذكى.</strong></h1><p>اعرض أكلاتك بصور وأسعار احترافية، وامنح زبائنك منيو مباشر عبر QR. إنت بتدير التفاصيل، وإحنا نهتم بالتجربة.</p><div class="actions"><a class="btn gold" href="${state.registrationOpen?'#signup':'join.html'}">ابدأ تسجيل مطعمك ←</a><a class="btn outline" href="#menu/tafrivo-demo">جرّب المنيو بنفسك</a></div><div style="color:#9abaaa;font-size:12px;margin-top:20px">${state.registrationOpen?'التسجيل يحتاج موافقة إدارة TAFRIVO قبل النشر':'طلب الانضمام مفتوح الآن بدون إنشاء حساب · الموافقة بعد مراجعة الإدارة'}</div></div>${heroPhone()}</div></section><section class="section" id="features"><div class="wrap"><div class="section-title"><h2>كل اللي يحتاجه منيو مطعمك</h2><p>لوحة بسيطة، صور واضحة، وتجربة مريحة على الموبايل</p></div><div class="features"><article class="feature"><div class="emoji">📱</div><h3>منيو متجاوب</h3><p>قائمة أكلات مرتبة لكل الأجهزة مع صور، وصف وأسعار.</p></article><article class="feature"><div class="emoji">🔐</div><h3>حساب خاص وآمن</h3><p>كل صاحب مطعم يعدّل بيانات مطعمه فقط، بعد الموافقة.</p></article><article class="feature"><div class="emoji">📷</div><h3>رمز QR ثابت</h3><p>شارك رابط منيو مطعمك واطبعه على الطاولات.</p></article></div></div></section><section class="dark-cta"><div class="wrap"><div><h2>جاهز تطلع منيو مطعمك للعالم؟</h2><p style="color:#b8d2c5;margin:0">عبّي طلب انضمام بسيط، وإدارة TAFRIVO بتتواصل معك لتفعيل منيو مطعمك.</p></div><a href="${state.registrationOpen?'#signup':'join.html'}" class="btn gold">سجّل مطعمك الآن</a></div></section></main>${footer()}`;}
  function authPage(kind){Promise.resolve().then(()=>window.TAFRIVO_PUBLIC_LANG?.apply(root));const signup=kind==='signup';document.title=`TAFRIVO | ${signup?'تسجيل حساب':'تسجيل الدخول'}`;root.innerHTML=`${nav(`<a class="btn outline" href="#">الرئيسية</a>`)}<div class="wrap"><section class="authwrap panel"><div class="auth-top">${brand()}<h2>${signup?'إنشاء حساب جديد':'أهلًا برجعتك'}</h2><p class="muted">${signup?'بعد تسجيل الحساب بتقدم طلب مطعمك للمراجعة':'ادخل بحسابك لإدارة مطعمك أو المنصة'}</p></div><div id="message">${errBox()}</div><form data-form="${signup?'signup':'login'}"><div class="field"><label>البريد الإلكتروني</label><input name="email" type="email" required autocomplete="email" placeholder="name@example.com"></div><div class="field"><label>كلمة المرور</label><input name="password" type="password" minlength="${signup?12:8}" required autocomplete="${signup?'new-password':'current-password'}" placeholder="${signup?'12 حرفًا أو أكثر':'كلمة المرور'}"></div>${signup?`<label class="small consent"><input type="checkbox" required name="privacy_ok"> أوافق على <a href="terms.html" target="_blank" rel="noopener">شروط الاستخدام</a> واطلعت على <a href="privacy.html" target="_blank" rel="noopener">سياسة الخصوصية</a>.</label>`:""}<button class="btn gold block" type="submit">${signup?'إنشاء الحساب':'تسجيل الدخول'}</button>${signup?'':'<p class="small" style="text-align:center;margin-top:14px"><a href="#forgot-password"><u>نسيت كلمة المرور؟</u></a></p>'}</form><p style="text-align:center;margin-top:22px" class="small">${signup?'عندك حساب؟ <a href="#login"><b>سجل دخول</b></a>':'أول مرة؟ <a href="' + (state.registrationOpen?'#signup':'join.html') + '"><b>'+(state.registrationOpen?'أنشئ حساب':'اطلب الانضمام التجريبي')+'</b></a>'}</p></section></div>${footer()}`;}
  async function authUser(){const {data,error}=await sb.auth.getUser();if(error && !/Auth session missing/i.test(error.message))console.warn('getUser',error.message);return data?.user||null;}
  async function route(){
    const hash=decodeURIComponent(location.hash.replace(/^#/,''));

    if(hash.startsWith('stop-offers/')){
      const token=hash.slice('stop-offers/'.length);
      const valid=/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(token);
      root.innerHTML=`${nav()}<main class="wrap section" style="max-width:660px"><section class="panel"><h2>إلغاء عروض واتساب</h2><p>إذا ما عدت ترغب برسائل عروض المطعم، اضغط الزر لإيقاف اشتراك هذا الرقم.</p><div id="message"></div><button type="button" class="btn gold" data-act="stop-whatsapp-offers" data-id="${e(valid?token:'')}">${valid?'تأكيد إلغاء الاشتراك':'الرابط غير صالح'}</button></section></main>${footer()}`;
      return;
    }
    if(hash.startsWith('loyalty/join/')){
      loading();await window.TAFRIVO_LOYALTY?.showJoin(hash.slice('loyalty/join/'.length));return;
    }
    if(hash.startsWith('loyalty/card/')){
      const parts=hash.slice('loyalty/card/'.length).split('/');
      loading();if(parts.length===2)await window.TAFRIVO_LOYALTY?.showCard(parts[0],parts[1]);
      else root.innerHTML='<div class="banner error">رابط البطاقة غير صالح</div>';
      return;
    }
    if(hash.startsWith('pager/track/')){
      const parts=hash.slice('pager/track/'.length).split('/');
      loading();
      if(parts.length===2)await window.TAFRIVO_PAGER?.showTracking(parts[0],parts[1]);
      else root.innerHTML='<div class="banner error">رابط متابعة غير صالح</div>';
      return;
    }
    if(hash.startsWith('pager/confirm/')){
      loading();await window.TAFRIVO_PAGER?.showConfirm(hash.slice('pager/confirm/'.length));return;
    }
    if(hash.startsWith('pager/import/')){
      loading();await window.TAFRIVO_PAGER?.showImport(hash.slice('pager/import/'.length));return;
    }
    if(hash.startsWith('menu/')){loading(); await openMenu(hash.slice(5));return;}
    if(hash.startsWith('error=')||(hash==='reset-password'&&!state.recoveryReady)){clearNotice();invalidRecoveryPage();return;}
    if(hash==='forgot-password'||hash==='reset-password'){clearNotice();recoveryPage(hash);return;}
    if(hash==='login'||hash==='signup'){clearNotice();if(hash==='login'&&state.user){go(window.TAFRIVO_PAGER?.resumeAfterLogin?.()||'#app');return;}if(hash==='signup'&&!state.registrationOpen)closedSignupPage();else authPage(hash);return;}
    if(hash.startsWith('manage/')){
      loading();
      try{
        state.user=await authUser();if(!state.user){go('#login');return;}
        const profile=need(await sb.from('account_profiles').select('role').eq('user_id',userId()).maybeSingle());
        state.role=profile?.role||'owner';
        if(state.role!=='super_admin'){
          const wanted=hash.slice('manage/'.length);
          if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(wanted)){
            try{sessionStorage.setItem('tafrivo-admin-intended-menu',JSON.stringify({id:wanted,at:Date.now()}));}catch{}
          }
          root.innerHTML=`${nav()}<main class="wrap section" style="max-width:680px"><section class="panel">
            <h2>🔐 الدخول بحساب مدير TAFRIVO</h2>
            <p>إنت مسجّل الدخول بحساب <strong>${e(state.user?.email||'')}</strong> وصلاحيته <strong>صاحب مطعم</strong>، مش مدير الموقع العام.</p>
            <p>عشان تدير The Steak House أو تبدّل بين المطاعم، ادخل بحساب <strong>Super Admin</strong>.</p>
            <div class="actions"><button class="btn gold" type="button" data-act="switch-admin-account">تسجيل خروج والدخول بحساب المدير</button><a class="btn outline" href="#app">الرجوع لحساب المطعم</a></div>
            </section></main>${footer()}`;
          return;
        }
        const id=hash.slice('manage/'.length);
        if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)){go('#app');return;}
        state.restaurant={id};state.tab='items';state.itemEdit=null;
        await loadAdminRestaurant();
      }catch(err){root.innerHTML=`${nav()}<main class="wrap section"><div class="banner error">تعذر فتح المنيو: ${e(errText(err))}</div><a class="btn outline" href="#app">عودة للمدير</a></main>`;}
      return;
    }
    if(hash==='app'){
      loading();try{state.user=await authUser();if(!state.user){go('#login');return;} const profiles=need(await sb.from('account_profiles').select('role').eq('user_id',userId()).maybeSingle());state.role=profiles?.role||'owner'; if(state.role==='super_admin'){state.restaurant=null;await loadAdmin();}else{await loadOwner();}}catch(err){root.innerHTML=`${nav()}<div class="wrap section"><div class="banner error">تعذر تحميل حسابك: ${e(errText(err))}</div><a class="btn" href="#app">أعد المحاولة</a></div>`;}return;
    }
    home();
  }
  function shell(title,subtitle,actions=''){return `${nav(`<a class="btn outline" href="#app">لوحة التحكم</a><button class="btn gold" data-act="signout">خروج</button>`)}<div class="pagehead"><div class="wrap"><div><h1>${title}</h1><p>${subtitle}</p></div>${actions}</div></div>`;}
  function jerusalemBillingMonth(){
 const fields=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Jerusalem',year:'numeric',month:'numeric'}).formatToParts(new Date());
 const y=Number(fields.find(x=>x.type==='year').value), m=Number(fields.find(x=>x.type==='month').value);
 return {year:y,month:m,firstISO:new Date(Date.UTC(y,m-1,1)-2*86400000).toISOString(),endISO:new Date(Date.UTC(y,m,1)+2*86400000).toISOString(),label:new Intl.DateTimeFormat('ar-IL',{month:'long',year:'numeric',timeZone:'Asia/Jerusalem'}).format(new Date())};
}
  async function loadAdmin(){
 const mon=jerusalemBillingMonth();
 const leadStart=state.leadsPage*state.leadsPageSize;
 const leadQuery=sb.from('restaurant_leads')
  .select('id,restaurant_name,city,contact_name,contact_phone,contact_email,menu_url,notes,status,created_at,reviewed_at,restaurant_id',{count:'exact'})
  .order('created_at',{ascending:false})
  .range(leadStart,leadStart+state.leadsPageSize-1);
 if(state.leadsFilter!=='all')leadQuery.eq('status',state.leadsFilter);
 if(state.leadsSearch.trim())leadQuery.ilike('restaurant_name','%'+state.leadsSearch.trim()+'%');
 const [r,a,subs,plans,payments,contacts,site,leads,newLeads]=await Promise.all([
  sb.from('restaurants').select('*').order('created_at',{ascending:false}),
  sb.from('restaurant_applications').select('*'),
  sb.from('restaurant_subscriptions').select('id,restaurant_id,plan_code,status,current_period_start,current_period_end,grace_until,last_paid_at,next_payment_at,cancel_at_period_end').order('created_at',{ascending:false}),
  sb.from('billing_plans').select('code,name_ar,amount_ils,status,sort_order').order('sort_order'),
  sb.from('billing_payments').select('restaurant_id,amount_ils,paid_at,status').eq('status','paid').gte('paid_at',mon.firstISO).lt('paid_at',mon.endISO),
  sb.from('contact_messages').select('id,sender_name,sender_email,topic,body,status,created_at').order('created_at',{ascending:false}).limit(40),
  sb.from('site_settings').select('registration_open').eq('id',1).single(),
  leadQuery,
  sb.from('restaurant_leads').select('id',{count:'exact',head:true}).eq('status','new')
 ]);
 state.restaurants=need(r)||[];
 state.applications=need(a)||[];
 state.billingSubscriptions=need(subs)||[];
 state.billingPlans=need(plans)||[];
 state.billingPayments=need(payments)||[];
 state.contactMessages=need(contacts)||[];
 state.registrationOpen=Boolean(need(site)?.registration_open);
 state.restaurantLeads=need(leads)||[];
 state.leadsCount=Number(leads.count??state.restaurantLeads.length);
 state.newLeadsCount=Number(newLeads.count??state.restaurantLeads.filter(x=>x.status==='new').length);
 renderAdmin();
}
  function renderAdminBilling(){
 const mon=jerusalemBillingMonth();
 const formatMonth=d=>{const ps=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Jerusalem',year:'numeric',month:'numeric'}).formatToParts(new Date(d));return [Number(ps.find(x=>x.type==='year').value),Number(ps.find(x=>x.type==='month').value)];};
 const payments=state.billingPayments.filter(p=>p.status==='paid'&&p.paid_at&&(()=>{const [y,m]=formatMonth(p.paid_at);return y===mon.year&&m===mon.month;})());
 const revenue=payments.reduce((sum,p)=>sum+Number(p.amount_ils||0),0);
 const sub=state.billingSubscriptions,planByCode=new Map(state.billingPlans.map(p=>[p.code,p]));
 const active=sub.filter(s=>s.status==='active');
 const recurring=active.reduce((sum,s)=>sum+Number(planByCode.get(s.plan_code)?.amount_ils||0),0);
 const label=s=>({pending:'بانتظار الدفع',trialing:'تجربة',active:'فعّال',past_due:'دفعة متأخرة',paused:'موقوف',canceled:'ملغي',expired:'منتهي'})[s]||s;
 const date=v=>v?new Intl.DateTimeFormat('ar-IL',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(v)):'—';
 const statusTag=s=>s==='active'?'approved':s==='past_due'?'suspended':'pending';
 const paidList=sub.length?`<div class="tablewrap"><table class="table"><thead><tr><th>المطعم</th><th>الباقة</th><th>حالة الاشتراك</th><th>قيمة الباقة الشهرية</th><th>التجديد القادم</th><th>آخر دفع مؤكد</th></tr></thead><tbody>${sub.map(s=>{const r=state.restaurants.find(x=>x.id===s.restaurant_id),p=planByCode.get(s.plan_code);return `<tr><td><b>${e(r?.name||'مطعم غير متاح')}</b></td><td>${e(p?.name_ar||s.plan_code)}</td><td><span class="tag ${statusTag(s.status)}">${e(label(s.status))}</span></td><td>${p?money(p.amount_ils):'—'}</td><td>${date(s.next_payment_at||s.current_period_end)}</td><td>${date(s.last_paid_at)}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="empty">لا توجد اشتراكات مدفوعة مسجّلة حتى الآن.</div>';
 const drafts=state.billingPlans.filter(p=>p.status==='draft').map(p=>`${e(p.name_ar)} (${money(p.amount_ils)})`).join(' · ');
 return `<section class="panel" id="billing-overview" style="margin-top:22px"><div class="flexbetween"><h2>الاشتراكات والإيرادات</h2><span class="tag pending">بوابة الدفع قيد الربط</span></div><p class="muted small">إيرادات ${e(mon.label)} محسوبة من الدفعات المؤكدة المسجلة في Supabase فقط. موافقة المطعم أو نشر المنيو لا تعني أنه اشترك أو دفع.</p><div class="stats"><div class="stat"><strong>${active.length}</strong><span>اشتراكات فعّالة</span></div><div class="stat"><strong>${money(revenue)}</strong><span>المحصّل هذا الشهر</span></div><div class="stat"><strong>${money(recurring)}</strong><span>قيمة الاشتراكات النشطة شهريًا (متوقعة)</span></div><div class="stat"><strong>${sub.filter(x=>x.status==='past_due').length}</strong><span>اشتراكات بدفعات متأخرة</span></div></div><h3>المطاعم المشتركة</h3>${paidList}<p class="muted small" style="margin-top:18px">التجديد الآلي غير مُفعّل بعد. لا تُدخل أي أرقام بطاقات أو مفاتيح SUMIT في ملفات GitHub.${drafts?' الباقات المقترحة (مسودات غير منشورة): '+drafts:''}</p></section>`;
}
  function renderAdminContacts(){
 const list=state.contactMessages||[],unread=list.filter(x=>x.status==='new');
 const topics={general:'استفسار عام',restaurant:'طلب انضمام مطعم',technical:'مساعدة تقنية',privacy:'خصوصية وبيانات'};
 const messages=list.length?list.map(m=>{
   const email=encodeURIComponent(m.sender_email);
   return `<article class="support-message"><div class="flexbetween"><div><b>${e(m.sender_name)}</b> · <a href="mailto:${email}" class="support-email">${e(m.sender_email)}</a><div class="small muted">${e(topics[m.topic]||m.topic)} · ${e(new Date(m.created_at).toLocaleString('ar-IL',{timeZone:'Asia/Jerusalem'}))}</div></div><span class="tag ${m.status==='new'?'pending':'approved'}">${m.status==='new'?'جديدة':'تمت المتابعة'}</span></div><p class="support-body">${e(m.body)}</p><div class="actions"><a class="btn soft small" href="mailto:${email}?subject=${encodeURIComponent('TAFRIVO — متابعة رسالتك')}">رد عبر الإيميل</a>${m.status==='new'?`<button class="btn outline small" data-act="contact-handled" data-id="${e(m.id)}">تمت المتابعة</button>`:''}</div></article>`;
 }).join(''):'<div class="empty">ما وصلتنا رسائل تواصل لسه.</div>';
 return `<section class="panel" id="contact-inbox" style="margin-top:22px"><div class="flexbetween"><h2>رسائل التواصل (${unread.length} جديدة)</h2><span class="small muted">آخر 40 رسالة</span></div>${messages}</section>`;
}
  function renderSignupControl(){return `<section class="panel" style="margin-bottom:22px"><div class="flexbetween"><h2>فتح التسجيل للمطاعم</h2><span class="tag ${state.registrationOpen?'approved':'pending'}">${state.registrationOpen?'التسجيل مفتوح':'التسجيل مغلق مؤقتًا'}</span></div><p class="muted small">لما تكون مغلقة، المطاعم بتتواصل معنا عبر نموذج التواصل. فعّل التسجيل بعد ضبط SMTP والتحقق من رسالة التأكيد وتجربة حساب مستقل. لا يشمل هذا الخيار الدفع.</p><button class="btn ${state.registrationOpen?'outline':'gold'}" data-act="toggle-registration">${state.registrationOpen?'إيقاف التسجيل المباشر':'فتح التسجيل المباشر'}</button></section>`;}
function renderAdminLeads(){
    const leads=state.restaurantLeads||[], pending=state.newLeadsCount;
    const statuses={new:'طلب جديد',contacted:'تم التواصل',onboarding:'جاري التجهيز',completed:'انضم',declined:'اعتذر'};
    const buttons=x=>[['contacted','تم التواصل'],['onboarding','جاري التجهيز'],['completed','انضم'],['declined','اعتذر']]
      .filter(([id])=>x.status!==id)
      .map(([id,label])=>`<button class="btn outline small" data-act="lead-status" data-id="${e(x.id)}" data-next="${id}">${label}</button>`).join('');
    const cards=leads.length?leads.map(x=>{
      const phone=safePhone(x.contact_phone),wa=phone.length>=10&&phone.length<=15
        ?`<a class="btn soft small" target="_blank" rel="noopener noreferrer" href="https://wa.me/${phone}?text=${encodeURIComponent('مرحبًا، معك فريق TAFRIVO بخصوص تسجيل '+x.restaurant_name+' في المنيو الإلكتروني.')}">واتساب</a>`:'';
      const mail=x.contact_email?`<a class="support-email" href="mailto:${e(x.contact_email)}">${e(x.contact_email)}</a>`:'—';
      const activeRestaurant=state.restaurants.find(r=>r.id===x.restaurant_id);
      const build=activeRestaurant
        ?`<a href="#manage/${e(activeRestaurant.id)}" class="btn gold small">إدارة المنيو</a><span class="small muted">${activeRestaurant.is_published?'المنيو منشور':'المنيو بحاجة لنشر'}</span>`
        :x.status==='declined'?'':`<button class="btn gold small" data-act="lead-create-menu" data-id="${e(x.id)}">إنشاء منيو للمطعم</button>`;
      const link=x.menu_url&&/^https:\/\//i.test(x.menu_url)?`<p class="small"><a target="_blank" rel="noopener noreferrer" href="${e(x.menu_url)}"><u>المنيو أو صفحة المطعم</u></a></p>`:'';
      return `<article class="support-message"><div class="flexbetween"><div><h3 style="margin:0 0 3px">${e(x.restaurant_name)}</h3><p class="small muted" style="margin:0">${e(x.city)} · ${e(x.contact_name)} · ${e(new Date(x.created_at).toLocaleString('ar-IL',{timeZone:'Asia/Jerusalem'}))}</p></div><span class="tag ${x.status==='completed'?'approved':'pending'}">${statuses[x.status]||'قيد المراجعة'}</span></div><p class="small">📞 <b class="phone-ltr">${e(x.contact_phone)}</b> · ${mail}</p>${link}${x.notes?`<p class="support-body small">${e(x.notes)}</p>`:''}<div class="actions">${wa}${build}${buttons(x)}</div></article>`;
    }).join(''):'<div class="empty">ما وصل أي طلب انضمام حتى الآن.</div>';
    const filters=[['all','الكل'],['new','جديدة'],['contacted','تم التواصل'],['onboarding','تحت التجهيز'],['completed','انضمت'],['declined','اعتذرت']];
    const filterButtons=filters.map(([id,name])=>`<button class="btn ${state.leadsFilter===id?'gold':'outline'} small" data-act="lead-filter" data-id="${id}">${name}</button>`).join('');
    const pages=Math.max(1,Math.ceil(state.leadsCount/state.leadsPageSize));
    const current=Math.min(state.leadsPage+1,pages);
    const pager=`<div class="flexbetween" style="margin-top:15px"><p class="muted small" style="margin:0">صفحة ${current} من ${pages} · ${state.leadsCount} طلب مطابق</p><div class="actions"><button type="button" class="btn outline small" data-act="leads-prev" ${state.leadsPage===0?'disabled':''}>السابق</button><button type="button" class="btn outline small" data-act="leads-next" ${current>=pages?'disabled':''}>التالي</button></div></div>`;
    return `<section class="panel" id="leads-inbox" style="margin-bottom:22px"><div class="flexbetween"><h2>طلبات انضمام المطاعم</h2><span class="tag pending">${pending} جديد</span></div><p class="muted small">اضغط «إنشاء منيو للمطعم» لتجهيز القائمة بدون انتظار بريد تسجيل الحساب. أبقِ النشر مغلقًا حتى تراجع الصور والواتساب، ثم سلّم الحساب لصاحبه بعد تأكيد إيميله.</p><div class="actions" style="margin:8px 0 14px;flex-wrap:wrap">${filterButtons}</div><form data-form="lead-search" class="actions" style="margin-bottom:14px"><input name="lead_name" aria-label="ابحث باسم المطعم" maxlength="100" placeholder="ابحث باسم المطعم…" value="${e(state.leadsSearch)}" style="flex:1;min-width:150px"><button type="submit" class="btn soft small">بحث</button><button type="button" class="btn outline small" data-act="lead-clear-search">مسح</button><button type="button" class="btn outline small" data-act="leads-export">تنزيل CSV للصفحة</button></form>${cards}${pager}</section>`;
  }
    function adminRestaurantSwitcher(selectedId=''){
    if(state.role!=='super_admin')return '';
    const accessible=(state.restaurants||[]).filter(r=>r.status==='approved');
    return '<section class="panel tafrivo-admin-switcher" aria-label="التبديل بين المطاعم" id="tafrivo-admin-switcher">'+
      '<div class="flexbetween"><div><h2>🏪 التبديل بين المطاعم</h2><p class="muted small">إدارة جميع مطاعم TAFRIVO من حساب المدير العام فقط. صاحب المطعم ما بشوف هاي القائمة.</p></div><span class="tag approved">Super Admin فقط</span></div>'+
      '<div class="tafrivo-admin-switch-controls"><label for="admin-restaurant-select">اختار المطعم اللي بدك تديره</label>'+
      '<select id="admin-restaurant-select" aria-label="اختيار المطعم للإدارة">'+
      '<option value="">لوحة إدارة كل المطاعم</option>'+
      accessible.map(r=>'<option value="'+e(r.id)+'" '+(selectedId===r.id?'selected':'')+'>'+e(r.name)+(r.is_published?'':' · غير منشور')+'</option>').join('')+
      '</select><a class="btn outline small" href="#app">كل المطاعم</a></div>'+
      '</section>';
  }
    function renderAdmin(){const rests=state.restaurants, apps=state.applications;
    const count=s=>rests.filter(r=>r.status===s).length;
    root.innerHTML=`${shell('لوحة المدير العام','Super Admin · أنت تدير كل المطاعم والطلبات')}<main class="wrap dash"><div id="message">${errBox()}</div><div class="stats"><div class="stat"><strong>${rests.length}</strong><span>كل المطاعم</span></div><div class="stat"><strong>${count('pending')}</strong><span>طلبات قيد المراجعة</span></div><div class="stat"><strong>${count('approved')}</strong><span>مطاعم موافق عليها</span></div><div class="stat"><strong>${count('suspended')}</strong><span>حسابات موقوفة</span></div></div>${adminRestaurantSwitcher()}${renderAdminLeads()}${renderSignupControl()}<div id="pager-admin-controls" style="margin-top:20px"></div><div class="actions" style="margin:16px 0 22px"><button class="btn gold" data-act="leadsjump">🏪 طلبات انضمام المطاعم (${state.newLeadsCount})</button><button class="btn outline" data-act="billingjump">💳 الاشتراكات والإيرادات</button><button class="btn outline" data-act="contactjump">✉️ رسائل التواصل</button><a class="btn soft" href="pitch.html" target="_blank" rel="noopener">🪧 بطاقة عرض المحلات</a></div><section class="panel"><div class="flexbetween"><h2>طلبات المطاعم وإدارتها</h2><button data-act="reload" class="btn outline small">تحديث</button></div>${rests.length?`<div class="tablewrap"><table class="table"><thead><tr><th>المطعم</th><th>مقدم الطلب</th><th>التاريخ</th><th>الحالة</th><th>الإجراءات</th></tr></thead><tbody>${rests.map(r=>{const a=apps.find(x=>x.restaurant_id===r.id);return `<tr><td><b>${e(r.name)}</b><div class="small muted">${e(r.city||'—')} · ${e(r.slug)}</div></td><td>${e(a?.contact_name||'—')}<div class="small muted">${e(a?.contact_email||'')}</div></td><td>${e(new Date(r.created_at).toLocaleDateString('ar'))}</td><td><span class="tag ${cls(r.status)}">${status(r.status)}</span></td><td><div class="actions">${r.status==='approved'?`<a class="btn soft small" href="#manage/${e(r.id)}">إدارة المنيو</a>`:''}${r.status!=='approved'?`<button class="btn soft small" data-act="approve" data-id="${e(r.id)}">موافقة</button>`:''}${r.status!=='rejected'?`<button class="btn danger small" data-act="reject" data-id="${e(r.id)}">رفض</button>`:''}${r.status==='approved'?`<button class="btn outline small" data-act="suspend" data-id="${e(r.id)}">إيقاف</button>`:''}</div></td></tr>`}).join('')}</tbody></table></div>`:`<div class="empty">ما في طلبات تسجيل مطاعم حتى الآن.</div>`}</section>${renderAdminBilling()}${renderAdminContacts()}<div class="panel" style="margin-top:22px"><h3>صلاحيات الإدارة</h3><p class="muted small">هذه اللوحة مخصصة لمدير TAFRIVO. عمليات الموافقة تُنفَّذ على قاعدة البيانات المحمية، مش مجرد إخفاء أزرار.</p><div class="small">User ID: <code class="display-url">${e(userId())}</code></div></div></main>${footer()}`;
    const pagerAdminPanel=document.getElementById('pager-admin-controls');
    if(pagerAdminPanel&&state.role==='super_admin'){
      Promise.resolve().then(()=>window.TAFRIVO_PAGER?.renderAdminSettings(pagerAdminPanel,rests))
        .catch(err=>{pagerAdminPanel.textContent=err?.message||'تعذر تحميل صلاحيات Smart Pager';});
    }
  }
  async function changeStatus(id,newStatus){
    const r=state.restaurants.find(x=>x.id===id);if(!r)return;
    if(!confirm(`تأكيد تغيير حالة ${r.name} إلى «${status(newStatus)}»؟`))return;
    const values={status:newStatus};if(newStatus!=='approved')values.is_published=false;
    try{need(await sb.from('restaurants').update(values).eq('id',id).select('id').single());const app=state.applications.find(x=>x.restaurant_id===id);if(app){const note=newStatus==='approved'?'تمت الموافقة':newStatus==='rejected'?'تم الرفض':'تم إيقاف الحساب';need(await sb.from('restaurant_applications').update({reviewed_at:new Date().toISOString(),reviewer_notes:note}).eq('id',app.id));}flash(`تم تغيير حالة المطعم: ${status(newStatus)}`);await loadAdmin();}catch(err){flash(errText(err),'error');}
  }
  async function loadAdminRestaurant(){
    const id=state.restaurant?.id;
    const [restaurantResult,allRestaurantsResult]=await Promise.all([
      sb.from('restaurants').select('*').eq('id',id).single(),
      sb.from('restaurants').select('id,name,slug,status,is_published').order('name',{ascending:true})
    ]);
    const r=need(restaurantResult);
    if(r.status!=='approved'){go('#app');return;}
    // Server-side RLS grants this cross-restaurant list only to platform administrators.
    state.restaurants=need(allRestaurantsResult)||[];
    state.restaurant=r;
    const [c,i]=await Promise.all([
      sb.from('menu_categories').select('*').eq('restaurant_id',id).order('sort_order',{ascending:true}),
      sb.from('menu_items').select('*').eq('restaurant_id',id).order('sort_order',{ascending:true})
    ]);
    state.categories=need(c)||[];state.items=need(i)||[];if(state.tab==='marketing')await loadMarketingSubscribers();renderOwner();
  }
  async function loadOwner(){if(state.role==='super_admin' && state.restaurant?.id){await loadAdminRestaurant();return;}state.restaurants=need(await sb.from('restaurants').select('*').eq('owner_id',userId()).order('created_at',{ascending:false}))||[];
    if(!state.restaurants.length){renderOnboarding();return;}
    const current=state.restaurants.find(x=>x.id===state.restaurant?.id);
    state.restaurant=current || state.restaurants.find(x=>x.status==='approved') || state.restaurants[0];
    if(state.restaurant.status!=='approved'){renderPending();return;}
    const [c,i]=await Promise.all([sb.from('menu_categories').select('*').eq('restaurant_id',state.restaurant.id).order('sort_order',{ascending:true}),sb.from('menu_items').select('*').eq('restaurant_id',state.restaurant.id).order('sort_order',{ascending:true})]);
    state.categories=need(c)||[];state.items=need(i)||[];if(state.tab==='marketing')await loadMarketingSubscribers();renderOwner();
  }
  function ownerRestaurantPicker(){
    if(state.role==='super_admin'||state.restaurants.length<2)return '';
    const sorted=[...state.restaurants].sort((a,b)=>Number(b.status==='approved')-Number(a.status==='approved') || new Date(b.created_at)-new Date(a.created_at));
    return `<section class="panel" style="margin-bottom:18px"><div class="flexbetween"><h3>مطاعمي</h3><span class="small muted">اختار المطعم اللي بدك تديره</span></div><div class="actions" style="flex-wrap:wrap;gap:8px;margin-top:12px">${sorted.map(r=>{const active=r.id===state.restaurant?.id;return `<button type="button" class="btn ${active?'gold':'outline'} small" data-act="owner-switch-restaurant" data-id="${e(r.id)}" aria-pressed="${active}">${e(r.name)} · ${status(r.status)}</button>`}).join('')}</div></section>`;
  }
  function renderOnboarding(){root.innerHTML=`${shell('تسجيل مطعمك','قدّم الطلب، وإدارة TAFRIVO بتراجعه قبل التفعيل')}<main class="wrap dash"><div id="message">${errBox()}</div><div class="two"><section class="panel"><h2>بيانات المطعم</h2><form data-form="restaurant-register"><div class="field"><label>اسم المطعم *</label><input name="name" required maxlength="160" placeholder="مثل: مطعم الزيتون"></div><div class="formgrid"><div class="field"><label>رابط المنيو (بالإنجليزية) *</label><input name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" minlength="3" maxlength="60" required placeholder="al-zaytoon"></div><div class="field"><label>المدينة</label><input name="city" placeholder="عرابة"></div><div class="field"><label>اسم المسؤول *</label><input name="contact_name" required minlength="2" maxlength="100" placeholder="الاسم الكامل"></div><div class="field"><label>رقم هاتف المسؤول *</label><input name="contact_phone" required type="tel" minlength="9" maxlength="20" placeholder="05xxxxxxxx"></div><div class="field span2"><label>رقم واتساب للطلبات (اختياري)</label><input name="public_phone" type="tel" placeholder="9725xxxxxxxx"></div></div><button class="btn gold block">إرسال طلب التسجيل</button></form></section><aside class="panel"><div class="pending-icon">🛡️</div><h3>الاشتراك بموافقة المدير</h3><p class="muted">بعد تقديم طلبك، بتشوف حالته هون. ما بتقدر تعدّل المنيو أو تنشره قبل موافقة الإدارة.</p><hr style="border:0;border-top:1px solid var(--border);margin:20px 0"><h3>خصوصية الحساب</h3><p class="small muted">معلومات حسابك ومطعمك محمية بصلاحيات منفصلة، ولا يمكن للمطاعم الثانية تعديل قائمة طعامك.</p></aside></div></main>${footer()}`;}
  function renderPending(){const r=state.restaurant;root.innerHTML=`${shell('حساب مطعمك','حالة طلب التسجيل')}<main class="wrap dash"><div id="message">${errBox()}</div>${ownerRestaurantPicker()}<section class="panel empty-panel" style="max-width:650px;margin:auto"><div class="pending-icon">${r.status==='pending'?'⏳':r.status==='rejected'?'📝':'⛔'}</div><h2>${e(r.name)}</h2><span class="tag ${cls(r.status)}">${status(r.status)}</span><p style="margin-top:20px" class="muted">${r.status==='pending'?'طلبك وصل وبانتظار مراجعة الإدارة.':r.status==='rejected'?'تم رفض الطلب. تواصل مع إدارة TAFRIVO لمزيد من التفاصيل.':'الحساب موقوف مؤقتًا، تواصل مع إدارة المنصة.'}</p><button data-act="reload" class="btn outline">تحديث الحالة</button><div class="small muted display-url" style="margin-top:19px">User ID: ${e(userId())}</div></section></main>${footer()}`;}
  function tabs(){return `<div class="page-tabs">${[['items','الأكلات والأسعار'],['categories','أقسام المنيو'],['settings','إعدادات المطعم'],['qr','الرابط و QR'],['marketing','عروض واتساب'],['loyalty','⭐ نادي الزبائن'],['salads','🥗 السلاطات'],['pager','📟 Smart Pager']].map(([id,label])=>`<button data-act="tab" data-id="${id}" class="${state.tab===id?'active':''}">${label}</button>`).join('')}</div>`;}

  async function loadMarketingSubscribers(){
    const [people,campaigns]=await Promise.all([
      sb.from('whatsapp_marketing_subscribers')
        .select('id,phone_e164,status,consented_at,verified_at,unsubscribe_token')
        .eq('restaurant_id',state.restaurant.id).order('created_at',{ascending:false}).limit(250),
      sb.from('whatsapp_broadcast_campaigns')
        .select('id,template_key,template_language,offer_details,audience_eligible_at_creation,status,created_at')
        .eq('restaurant_id',state.restaurant.id).order('created_at',{ascending:false}).limit(20)
    ]);
    state.marketingSubscribers=need(people)||[];
    state.marketingCampaigns=need(campaigns)||[];
  }
  const campaignNames={special_offer:'عرض خاص',new_dish:'صنف جديد',weekend_offer:'عرض نهاية الأسبوع'};
  function campaignPreview(kind,details,lang){
    const name=state.restaurant?.name||'مطعمنا',text=String(details||'').trim();
    if(lang==='he')return kind==='new_dish'
      ? `חדש ב-${name}! 🍔 ${text}. פתחו את התפריט שלנו לפרטים. להסרה: קישור ביטול ההרשמה.`
      : `מבצע מ-${name}! 🎉 ${text}. לפרטים פתחו את התפריט. להסרה: קישור ביטול ההרשמה.`;
    if(lang==='en')return kind==='new_dish'
      ? `New at ${name}! 🍔 ${text}. See our digital menu for details. To opt out, use the unsubscribe link.`
      : `An offer from ${name}! 🎉 ${text}. See our menu for details. To opt out, use the unsubscribe link.`;
    return kind==='new_dish'
      ? `جديد من ${name}! 🍔 ${text}. افتح المنيو وشوف التفاصيل. لإلغاء العروض استخدم رابط إلغاء الاشتراك.`
      : `عرض من ${name}! 🎉 ${text}. افتح المنيو وشوف التفاصيل. لإلغاء العروض استخدم رابط إلغاء الاشتراك.`;
  }
  function ownerMarketing(){
    const subs=state.marketingSubscribers||[],active=subs.filter(x=>x.status==='active'&&x.verified_at),pending=subs.filter(x=>x.status==='pending'),campaigns=state.marketingCampaigns||[];
    return `<section class="panel">
      <h2>💚 نادي الزبائن — عروض واتساب</h2>
      <p class="muted">الزبون يختار الاشتراك من المنيو، ثم يرسل رسالة تأكيد من رقمه على واتساب المطعم. فعّل الاشتراك فقط بعد مراجعة رقم المُرسل والتأكد أنه نفس الرقم المسجّل.</p>
      <div class="stats"><div class="stat"><strong>${active.length}</strong><span>مشترك مؤكد</span></div><div class="stat"><strong>${pending.length}</strong><span>بانتظار تأكيد واتساب</span></div></div>
      <div class="banner warn" style="margin:18px 0">الإرسال التلقائي والجماعي مش مفعّل. بعد التأكيد، زر «فتح واتساب» بجهّز رسالة لرقم واحد، وإنت بتضغط إرسال داخل واتساب. ما ترسل إلا للي وافقوا، وأوقف أي رقم بطلب الإلغاء.</div>
      <section class="panel" style="margin:20px 0;border-color:var(--border)">
        <h3>📣 حملة لكل المشتركين</h3>
        <p class="small muted">حضّر رسالة واحدة، وبالمستقبل بيصير زر «إرسال للجميع» يرسل لكل المشتركين المؤكدين بواسطة WhatsApp Business Platform بعد ربط الرقم واعتماد قالب MARKETING من Meta. الإرسال الجماعي غير فعّال حاليًا.</p>
        <form data-form="campaign-draft">
          <div class="formgrid">
            <div class="field"><label>نوع القالب الإعلاني</label><select name="campaign_template" required>
              <option value="special_offer">🎁 عرض خاص</option><option value="new_dish">🍔 صنف جديد</option><option value="weekend_offer">🎉 عرض نهاية الأسبوع</option>
            </select></div>
            <div class="field"><label>لغة القالب</label><select name="campaign_language" required>
              <option value="ar">العربية</option><option value="he">עברית</option><option value="en">English</option>
            </select></div>
            <div class="field span2"><label>تفاصيل العرض</label><textarea name="campaign_details" rows="3" required minlength="4" maxlength="180" placeholder="مثال: خصم 15% على وجبات مختارة حتى الخميس"></textarea></div>
          </div>
          <div class="actions" style="flex-wrap:wrap">
            <button class="btn outline" type="button" data-act="preview-whatsapp-campaign">معاينة الحملة</button>
            <button class="btn soft" type="submit">حفظ مسودة للجميع</button>
            <button class="btn gold" type="button" disabled title="يتطلب ربط WhatsApp Business Platform وقالب MARKETING معتمد">إرسال للجميع — بعد ربط Meta</button>
          </div>
        </form>
        <div id="campaign-preview" class="banner" style="margin-top:14px;white-space:pre-wrap">اختار قالبًا واكتب تفاصيل العرض ثم اضغط «معاينة الحملة».</div>
        <p class="small muted">عدد المؤكدين الظاهرين: ${active.length} من آخر 250 سجل. وقت الإرسال الفعلي رح نفحص الموافقين الموجودين وقتها ونستبعد أي شخص ألغى اشتراكه. ما في أي إرسال أو خصم مالي بمجرد حفظ المسودة.</p>
        <h4 style="margin-top:20px">مسودات الحملات الأخيرة</h4>
        ${campaigns.length?'<div class="listcards">'+campaigns.map(c=>`<div class="listcard"><div><b>${e(campaignNames[c.template_key]||c.template_key)}</b><div class="small muted">${e(c.offer_details)} · ${e(c.template_language.toUpperCase())} · ${e(new Date(c.created_at).toLocaleDateString('ar'))}</div><div class="small muted">مستلمون مؤكدون وقت التحضير: ${Number(c.audience_eligible_at_creation)} · مسودة غير مرسلة</div></div><span class="tag pending">مسودة</span></div>`).join('')+'</div>':'<div class="empty">ما في حملات محفوظة حتى الآن.</div>'}
      </section>
      <div class="field"><label for="marketing-draft">رسالة يدوية لزبون واحد</label><textarea id="marketing-draft" maxlength="800" rows="4" placeholder="مثلاً: عرض الخميس! خصم 10% على طلبك القادم."></textarea></div>
      <h3 style="margin-top:22px">المشتركون (آخر 250)</h3>
      ${subs.length?'<div class="listcards">'+subs.filter(x=>x.status!=='unsubscribed').map(x=>`<div class="listcard"><div><b dir="ltr">${e('+'+x.phone_e164)}</b><div class="small muted">${x.status==='active'?'✅ مؤكد':'⏳ ينتظر التأكيد'} · ${e(new Date(x.consented_at).toLocaleDateString('ar'))}</div></div><div class="actions">${x.status==='pending'?'<button type="button" class="btn soft small" data-act="verify-wa-subscriber" data-id="'+e(x.id)+'">تأكيد بعد مراجعة واتساب</button>':''}${x.status==='active'?'<button type="button" class="btn gold small" data-act="whatsapp-send-offer" data-id="'+e(x.id)+'">فتح واتساب</button>':''}<button type="button" class="btn outline small" data-act="optout-wa-subscriber" data-id="${e(x.id)}">إلغاء الاشتراك</button></div></div>`).join('')+'</div>':'<div class="empty">ما في مشتركين حتى الآن.</div>'}
      <p class="small muted">للتأكيد اليدوي: افتح محادثات واتساب المطعم وشوف رسالة الموافقة اللي أرسلها الزبون بنفس رقم الهاتف. ما في أي رسائل بتنرسل أوتوماتيكيًا.</p>
    </section>`;
  }
  function menuOffersCard(r){
    const wa=safePhone(r.public_phone);
    if(wa.length<10 || wa.length>15)return '';
    return `<section class="panel" style="margin:26px auto 18px;max-width:690px;padding:22px">
      <h2>🎁 ${textLang('عروض المطعم على واتساب','מבצעים מהמסעדה בוואטסאפ','Restaurant offers on WhatsApp')}</h2>
      <p class="small muted">${textLang('الاشتراك اختياري، والمنيو بيضل مفتوح بدون تسجيل.','ההרשמה היא לבחירתכם. התפריט זמין גם בלעדיה.','Subscribing is optional; browse the menu without signing up.')}</p>
      <div id="message"></div>
      <form data-form="whatsapp-optin">
        <div class="field"><label>${textLang('رقم واتساب الخاص فيك','מספר הוואטסאפ שלך','Your WhatsApp number')}</label><input name="customer_whatsapp_phone" type="tel" required maxlength="24" inputmode="tel" autocomplete="tel" placeholder="0501234567 / +972501234567" dir="ltr"></div>
        <label class="small consent" style="display:flex;align-items:start;gap:9px"><input name="marketing_consent" type="checkbox" required style="margin-top:5px"><span>${textLang('أوافق على تلقي عروض وإعلانات من هذا المطعم عبر واتساب. أستطيع إلغاء الاشتراك متى أشاء.','אני מסכים/ה לקבל הצעות ופרסומות מהמסעדה בוואטסאפ. אפשר להסיר את ההרשמה בכל עת.','I agree to receive WhatsApp promotions from this restaurant. I can unsubscribe anytime.')}</span></label>
        <p class="small muted"><a href="privacy.html" target="_blank" rel="noopener">${textLang('سياسة الخصوصية','מדיניות פרטיות','Privacy policy')}</a></p>
        <button type="submit" class="btn gold block">${textLang('اشتراك — ثم تأكيد على واتساب','הרשמה ואישור בוואטסאפ','Join and confirm on WhatsApp')}</button>
      </form>
    </section>`;
  }
  function ownerItems(){const r=state.restaurant,its=state.items,cat=state.categories;const editing=its.find(x=>x.id===state.itemEdit);
    return `<div class="two"><section class="panel"><h2>${editing?'تعديل أكلة':'أضف أكلة جديدة'}</h2><form data-form="item-save"><div class="formgrid"><div class="field"><label>الاسم بالعربي *</label><input name="name_ar" value="${e(editing?.name_ar||'')}" required></div><div class="field"><label>الاسم بالعبري</label><input name="name_he" value="${e(editing?.name_he||'')}"></div><div class="field"><label>الاسم بالإنجليزي</label><input name="name_en" value="${e(editing?.name_en||'')}"></div><div class="field"><label>القسم *</label><select name="category_id" required><option value="">اختار القسم</option>${cat.map(c=>`<option value="${e(c.id)}" ${editing?.category_id===c.id?'selected':''}>${e(c.name_ar||c.name_he||c.name_en)}</option>`).join('')}</select></div><div class="field"><label>السعر (₪) *</label><input name="price_ils" type="number" min="0" step="0.01" required value="${e(editing?.price_ils??'')}"></div><div class="field"><label>صورة الأكلة ${editing?'(اختياري للتغيير)':''}</label><input class="upload" type="file" name="image_file" accept="image/jpeg,image/png,image/webp"></div><div class="field span2"><label>وصف بالعربي</label><textarea name="description_ar">${e(editing?.description_ar||'')}</textarea></div><div class="field span2"><label>وصف بالعبري</label><textarea name="description_he">${e(editing?.description_he||'')}</textarea></div><div class="field span2"><label>وصف بالإنجليزي</label><textarea name="description_en">${e(editing?.description_en||'')}</textarea></div><div class="field"><label><input name="is_available" type="checkbox" ${!editing||editing.is_available?'checked':''}> متوفرة</label></div><div class="field"><label><input name="is_visible" type="checkbox" ${!editing||editing.is_visible?'checked':''}> ظاهرة بالمنيو</label></div><div class="field span2"><label><input name="bread_choices_enabled" type="checkbox" ${editing?.bread_choices_enabled?'checked':''}> الوجبة بتتوفر لفة أو بجيت (الزبون بختار قبل الطلب)</label></div><div class="field span2"><label><input name="salad_choices_enabled" type="checkbox" ${editing?.salad_choices_enabled?'checked':''}> 🥗 السماح باختيار السلاطات والإضافات لهاي الوجبة</label></div></div><button class="btn gold" ${cat.length?'':'disabled'}>${editing?'حفظ التغييرات':'إضافة الأكلة'}</button>${editing?` <button type="button" class="btn outline" data-act="cancel-edit">إلغاء</button>`:''}</form>${!cat.length?'<div class="banner warn">أضف قسم من تبويب الأقسام أولًا.</div>':''}</section><section class="panel"><h2>الأكلات (${its.length})</h2>${its.length?`<div class="listcards">${its.map(it=>`<div class="listcard"><div style="display:flex;gap:12px;align-items:center">${url(it.image_url)?`<img src="${url(it.image_url)}" alt="" style="width:65px;height:65px;border-radius:11px;object-fit:cover">`:''}<div><h3>${e(it.name_ar||it.name_he||it.name_en)}</h3><p>${money(it.price_ils)} · ${it.is_available?'متوفرة':'نفدت'} · ${it.is_visible?'ظاهرة':'مخفية'}</p></div></div><div class="actions"><button class="btn outline small" data-act="edit-item" data-id="${e(it.id)}">تعديل</button><button class="btn danger small" data-act="delete-item" data-id="${e(it.id)}">حذف</button></div></div>`).join('')}</div>`:'<div class="empty">لسه ما أضفت أكلات.</div>'}</section></div>`;}
  function ownerCategories(){const edit=state.categories.find(x=>x.id===state.catEdit);
    const sorted=[...state.categories].sort((a,b)=>a.sort_order-b.sort_order);
    return `<div class="two"><section class="panel"><h2>${edit?'تعديل القسم':'إضافة قسم جديد'}</h2><form data-form="category-save"><div class="field"><label>اسم القسم بالعربي *</label><input name="name_ar" required maxlength="120" value="${e(edit?.name_ar||'')}" placeholder="مثل: مشاوي"></div><div class="field"><label>اسم القسم بالعبري</label><input name="name_he" maxlength="120" value="${e(edit?.name_he||'')}" placeholder="גריל"></div><div class="field"><label>اسم القسم بالإنجليزي</label><input name="name_en" maxlength="120" value="${e(edit?.name_en||'')}" placeholder="Grill"></div><div class="field"><label>صورة القسم (JPG / PNG / WEBP)</label>${edit?`<div class="category-owner-preview">${categoryPhoto(edit,state.items)}</div>`:''}<input type="file" name="category_image_file" accept="image/jpeg,image/png,image/webp"><p class="hint">حتى 5MB. إذا ما اخترت صورة، بنعرض صورة تلقائية مناسبة للقسم.</p>${url(edit?.image_url)?'<label class="small"><input type="checkbox" name="remove_category_image"> الرجوع للصورة التلقائية</label>':''}</div><div class="field"><label><input type="checkbox" name="is_visible" ${!edit||edit.is_visible?'checked':''}> القسم ظاهر للزبائن</label></div><button class="btn gold">${edit?'حفظ تعديل القسم':'إضافة القسم'}</button>${edit?'<button class="btn outline" type="button" data-act="cancel-category">إلغاء</button>':''}</form></section><section class="panel"><h2>الأقسام (${state.categories.length})</h2>${sorted.length?`<div class="listcards">${sorted.map((ct,i)=>`<div class="listcard category-owner-row"><div class="category-owner-info"><div class="category-owner-thumb">${categoryPhoto(ct,state.items)}</div><div><h3>${e(ct.name_ar||ct.name_he||ct.name_en)}</h3><p>${e(ct.name_he||'')} ${ct.name_en?' · '+e(ct.name_en):''} · ${ct.is_visible?'ظاهر':'مخفي'} · ${state.items.filter(it=>it.category_id===ct.id).length} أكلات</p></div></div><div class="actions"><button type="button" data-act="category-up" data-id="${e(ct.id)}" class="btn outline small" ${i===0?'disabled':''} title="انقل للأعلى">↑</button><button type="button" data-act="category-down" data-id="${e(ct.id)}" class="btn outline small" ${i===sorted.length-1?'disabled':''} title="انقل للأسفل">↓</button><button type="button" data-act="category-edit" data-id="${e(ct.id)}" class="btn outline small">تعديل</button><button type="button" data-act="category-delete" data-id="${e(ct.id)}" class="btn danger small">حذف</button></div></div>`).join('')}</div>`:'<div class="empty">لا توجد أقسام بعد.</div>'}</section></div>`;
  }
  function ownerSettings(){const r=state.restaurant;return `<section class="panel" style="max-width:760px"><h2>إعدادات المطعم</h2><form data-form="restaurant-settings"><div class="field"><label>اسم المطعم</label><input name="name" maxlength="160" value="${e(r.name)}" required></div><div class="field"><label>المدينة</label><input name="city" maxlength="120" value="${e(r.city||'')}"></div><div class="field"><label>وصف المطعم</label><textarea name="description" maxlength="1000">${e(r.description||'')}</textarea></div><div class="field"><label>رقم واتساب للطلبات</label><input name="public_phone" type="tel" maxlength="24" placeholder="05xxxxxxxx" value="${e(r.public_phone||'')}"></div><div class="formgrid"><div class="field"><label>شعار المطعم (JPG / PNG / WEBP)</label>${url(r.logo_url)?`<img class="settings-photo settings-logo" src="${url(r.logo_url)}" alt="شعار المطعم الحالي">`:''}<input type="file" name="logo_file" accept="image/jpeg,image/png,image/webp"></div><div class="field"><label>صورة غلاف المنيو (JPG / PNG / WEBP)</label>${url(r.cover_url)?`<img class="settings-photo settings-cover" src="${url(r.cover_url)}" alt="الغلاف الحالي">`:''}<input type="file" name="cover_file" accept="image/jpeg,image/png,image/webp"></div></div><p class="small muted">حجم كل صورة 5MB كحد أقصى. يُفضّل صور واضحة وأصلية للمطعم.</p><div class="field"><label><input type="checkbox" name="is_published" ${r.is_published?'checked':''}> نشر المنيو للزبائن</label></div>${window.TAFRIVO_HOURS?.editor(r)||''}<button class="btn gold">حفظ إعدادات المطعم</button></form></section>`;}
    function ownerQR(){const r=state.restaurant,link=`${location.origin}${location.pathname}#menu/${encodeURIComponent(r.slug)}`;return `<section class="panel"><h2>رابط المنيو ورمز QR</h2><p class="muted">هذا الرابط ثابت. أي تغيير على المنيو بيظهر على نفس الرابط.</p><div class="qrbox"><div><div id="qr-target"></div></div><div style="flex:1;min-width:220px"><div class="banner ${r.is_published?'':'warn'}">${r.is_published?'المنيو منشور للزبائن':'المنيو غير منشور. فعّله من الإعدادات حتى يفتح للزبائن.'}</div><p class="display-url">${e(link)}</p><div class="actions"><button class="btn soft" data-act="copy" data-value="${e(link)}">نسخ الرابط</button>${r.is_published?`<a class="btn outline" href="#menu/${encodeURIComponent(r.slug)}" target="_blank" rel="noopener">فتح المنيو</a>`:'<span class="small muted">انشر المنيو أولًا عشان يفتح للزبائن</span>'}<button class="btn outline" data-act="download-qr">تنزيل QR</button></div></div></div></section>`;}
  function renderOwner(){const r=state.restaurant;root.innerHTML=`${shell(state.role==='super_admin'?'إدارة منيو المطعم':'لوحة مطعمك',`أهلًا في ${e(r.name)} · حسابك مُفعّل`,r.is_published?'<span class="tag approved">المنيو منشور</span>':'<span class="tag pending">المنيو غير منشور</span>')}${state.role==='super_admin'?`<div class="wrap" style="padding-top:18px">${adminRestaurantSwitcher(r.id)}<div class="actions"><a class="btn outline small" href="#app">← العودة للوحة المدير</a><button class="btn soft small" data-act="transfer-owner">تسليم إدارة المطعم لصاحبه</button></div><p class="small muted" style="margin-top:9px">هذه الخطوة تحتاج حسابًا مؤكدًا بإيميل صاحب المطعم. لا تُشارك كلمة مرور حساب المدير معه.</p></div>`:''}<main class="wrap dash"><div id="message">${errBox()}</div>${ownerRestaurantPicker()}<div class="stats"><div class="stat"><strong>${state.categories.length}</strong><span>الأقسام</span></div><div class="stat"><strong>${state.items.length}</strong><span>الأكلات</span></div><div class="stat"><strong>${state.items.filter(x=>x.is_available).length}</strong><span>الأكلات المتوفرة</span></div><div class="stat"><strong>${r.is_published?'✓':'—'}</strong><span>حالة النشر</span></div></div>${tabs()}${state.tab==='categories'?ownerCategories():state.tab==='settings'?ownerSettings():state.tab==='qr'?ownerQR():state.tab==='marketing'?ownerMarketing():state.tab==='salads'?'<div id="salad-owner-panel"></div>':state.tab==='loyalty'?'<div id="loyalty-owner-panel"></div>':state.tab==='pager'?'<div id="pager-owner-panel"></div>':ownerItems()}</main>${footer()}`;
    if(state.tab==='qr')drawQR();
    if(state.tab==='salads'){
      const panel=document.getElementById('salad-owner-panel');
      if(panel)Promise.resolve().then(()=>window.TAFRIVO_SALADS?.renderOwner(panel,r))
        .catch(err=>{panel.textContent=err?.message||'تعذر تحميل السلاطات';});
    }
    if(state.tab==='loyalty'){
      const panel=document.getElementById('loyalty-owner-panel');
      if(panel)Promise.resolve().then(()=>window.TAFRIVO_LOYALTY?.renderOwner(panel,r)).catch(err=>{panel.textContent=err?.message||'تعذر تحميل النادي';});
    }
    if(state.tab==='pager'){
      const panel=document.getElementById('pager-owner-panel');
      if(panel)Promise.resolve().then(()=>window.TAFRIVO_PAGER?.renderOwner(panel,r,state.role==='super_admin')).catch(err=>{panel.textContent=err?.message||'تعذر تحميل الطلبات';});
    }
  }
  function drawQR(){const target=document.getElementById('qr-target');if(!target)return;const r=state.restaurant,link=`${location.origin}${location.pathname}#menu/${encodeURIComponent(r.slug)}`;if(window.QRCode?.toCanvas){const canvas=document.createElement('canvas');target.append(canvas);window.QRCode.toCanvas(canvas,link,{width:218,margin:2,color:{dark:'#103c2c',light:'#ffffff'}}).catch(()=>{target.textContent='تعذر رسم QR';});}else target.innerHTML='<div class="banner warn">مكتبة QR غير متاحة. انسخ الرابط لحين تشغيلها.</div>';}
  function foodLang(obj,key){const lang=state.lang;return obj[`${key}_${lang}`]||obj[`${key}_ar`]||obj[`${key}_he`]||obj[`${key}_en`]||'';}
  const textLang = (ar,he,en)=>state.lang==='he'?he:state.lang==='en'?en:ar;
  async function openMenu(slug){if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)){menuUnavailable();return;}
    try{const r=need(await sb.from('restaurants').select('id,name,description,slug,public_phone,logo_url,cover_url,opening_hours').eq('slug',slug).eq('status','approved').eq('is_published',true).maybeSingle());if(!r){menuUnavailable();return;}const [c,i,p,pager,salads]=await Promise.all([sb.from('menu_categories').select('*').eq('restaurant_id',r.id).eq('is_visible',true).order('sort_order'),sb.from('menu_items').select('*').eq('restaurant_id',r.id).eq('is_visible',true).order('sort_order'),sb.from('loyalty_programs').select('enabled').eq('restaurant_id',r.id).maybeSingle(),sb.from('pager_settings').select('enabled').eq('restaurant_id',r.id).maybeSingle(),sb.from('restaurant_salad_options').select('id,name_ar,name_he,name_en,is_available').eq('restaurant_id',r.id).eq('is_available',true).order('sort_order')]);if(state.menu?.restaurant?.id!==r.id){state.cart={};state.menuCategoryId=null;}state.menu={restaurant:r,cats:need(c)||[],items:need(i)||[],loyaltyEnabled:!!(p.data?.enabled),pagerEnabled:!!(pager.data?.enabled),salads:need(salads)||[]};renderMenu('enter');}catch(err){root.innerHTML=`${nav()}<main class="wrap section"><div class="banner error">تعذر تحميل المنيو: ${e(errText(err))}</div></main>`;}
  }
  function menuUnavailable(){root.innerHTML=`${nav()}<section class="wrap section"><div class="panel empty-panel"><h2>المنيو غير متاح حاليًا</h2><p class="muted">قد يكون المطعم بانتظار الموافقة أو لم ينشر المنيو بعد.</p><a class="btn" href="#">الصفحة الرئيسية</a></div></section>${footer()}`;}
  function menuDescription(r){
    const steakHouseDescription="نكهة النار… وفخامة المذاق 🔥 | جميع الوجبات تُقدّم بلفّات فقط، بدون بجيت.";
    if(r.slug==='the-steak-house'&&r.description===steakHouseDescription){return textLang(steakHouseDescription,"טעם האש, חוויית בשר ברמה אחרת. 🔥 | כל המנות מוגשות בלאפה בלבד, ללא בגט.","Forged in Fire. Defined by Flavor. 🔥 | All meals are served in laffa wraps only — no baguettes.");}
    return r.description||textLang('تصفح القائمة واختر ما تحب','בחרו מנות מהתפריט','Browse the menu and choose your favorites');
  }
  function categoryKind(c){
    const names=[c.name_ar,c.name_he,c.name_en].filter(Boolean).join(' ').toLowerCase();
    if(/ستيك|סטייק|\bsteak/.test(names))return 'steak';
    if(/سلط|סלט|salad/.test(names))return 'salad';
    if(/حلوي|كعك|קינוח|dessert|sweet/.test(names))return 'dessert';
    if(/ساخن|قهو|كاف|חמה|קפה|hot drink|coffee|espresso/.test(names))return 'coffee';
    if(/مشروب|عصير|שתייה|שתיה|משקא|drink|juice|smoothie/.test(names))return 'drinks';
    if(/بر[غج]ر|همبرغر|בורגר|burger/.test(names))return 'burger';
    if(/رول|لف[ةّ]|לאפה|רול|wrap|roll/.test(names))return 'wrap';
    if(/إضاف|اضاف|نقرش|תוספ|נשנוש|side|snack/.test(names))return 'sides';
    if(/مشاو|شواء|שיפוד|גריל|grill|skewer|kebab/.test(names))return 'grill';
    return 'general';
  }
  function categoryPhoto(c,items=[]){
    const custom=url(c.image_url),item=url(items.find(i=>i.category_id===c.id&&i.is_visible!==false&&url(i.image_url))?.image_url);
    const image=custom||item;
    const kind=categoryKind(c);
    return `<span class="category-photo category-photo--${kind}">${image?`<img src="${image}" alt="" loading="lazy" decoding="async">`:''}</span>`;
  }
  function menuCategoryCards(d){
    if(!d.cats.length)return `<div class="empty">${textLang('المنيو لسه ما فيه أكلات','התפריט עדיין ריק','Menu is empty for now')}</div>`;
    return `<section id="menu-category-top" class="menu-categories" tabindex="-1"><h2 class="category-section-title">${textLang('أقسام المنيو','קטגוריות התפריט','Menu categories')}</h2><div class="category-grid">${d.cats.map(c=>`<button type="button" class="category-card" data-act="open-menu-category" data-id="${e(c.id)}">${categoryPhoto(c,d.items)}<span class="category-card-shade"></span><span class="category-card-arrow" aria-hidden="true">${state.lang==='en'?'↗':'↖'}</span><span class="category-card-name">${e(foodLang(c,'name'))}</span></button>`).join('')}</div></section>`;
  }
  function menuCategoryItems(d,c,addedId=''){
    const items=d.items.filter(i=>i.category_id===c.id);
    return `<section id="menu-category-top" class="menu-category-detail" tabindex="-1"><div class="category-detail-head"><button type="button" class="category-back" data-act="menu-categories"><span aria-hidden="true">${state.lang==='en'?'←':'→'}</span> ${textLang('كل الأقسام','כל הקטגוריות','All categories')}</button><h2 class="menu-cat">${e(foodLang(c,'name'))}</h2></div>${items.length?items.map(it=>`<article class="itemcard${it.id===addedId?' itemcard--added':''}"><div class="item-right">${url(it.image_url)?`<img src="${url(it.image_url)}" alt="">`:''}<div><h3>${e(foodLang(it,'name'))}</h3><p>${e(foodLang(it,'description'))}</p><div class="item-price">${money(it.price_ils)}</div></div></div><div><button class="btn ${it.is_available?'gold':'outline'} small" ${it.is_available?'':'disabled'} data-act="cartadd" data-id="${e(it.id)}">${it.is_available?textLang('إضافة','הוסף','Add'):textLang('نفدت','אזל','Sold out')}</button></div></article>`).join(''):`<p class="muted">${textLang('لا توجد أصناف بهذا القسم','אין מנות בקטגוריה','No items in this category')}</p>`}</section>`;
  }
  function revealMenuCategory(){
    const target=document.getElementById('menu-category-top');
    target?.focus?.({preventScroll:true});target?.scrollIntoView?.({behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'auto':'smooth',block:'start'});
  }
  function renderMenu(motion='',addedId=''){const d=state.menu;if(!d)return;const r=d.restaurant,lang=state.lang,previousPager=d.pagerEnabled?window.TAFRIVO_PAGER?.lastTracking(r.id):null;const selected=d.cats.find(c=>c.id===state.menuCategoryId);if(!selected)state.menuCategoryId=null;document.title=`${r.name} | TAFRIVO`;
    root.innerHTML=`<div class="menu-page" dir="${lang==='en'?'ltr':'rtl'}"><div class="menu-hero">${url(r.cover_url)?`<img class="restaurant-menu-cover" src="${url(r.cover_url)}" alt="">`:''}<div class="wrap"><div class="menu-nav">${brand()}<div class="lang-switch">${['ar','he','en'].map(x=>`<button data-act="lang" data-id="${x}" class="${lang===x?'active':''}">${x.toUpperCase()}</button>`).join('')}</div></div>${url(r.logo_url)?`<img class="restaurant-menu-logo" src="${url(r.logo_url)}" alt="شعار ${e(r.name)}">`:''}<h1>${e(r.name)}</h1><p>${e(menuDescription(r))}</p></div></div><main class="menu-main category-menu-main${motion==='enter'?' menu-motion-enter':''}">${window.TAFRIVO_HOURS?.banner(r.opening_hours)||''}${selected?menuCategoryItems(d,selected,addedId):menuCategoryCards(d)}${d.loyaltyEnabled?`<section class="loyalty-menu-callout"><span class="loyalty-star">⭐</span><div><h3>${textLang('نادي زبائن المطعم','מועדון הלקוחות','Restaurant Loyalty Club')}</h3><p>${textLang('اجمع أختام واستبدلها بمكافآت!','צברו חותמות וקבלו הטבות!','Collect stamps and earn rewards!')}</p></div><a class="btn gold" href="#loyalty/join/${encodeURIComponent(r.slug)}">${textLang('انضم للنادي','הצטרפו','Join')}</a></section>`:''}${previousPager?`<section class="pager-tracking-link" style="margin:20px auto"><b>📟 ${textLang('آخر طلب واتساب','הזמנת WhatsApp אחרונה','Last WhatsApp order')}</b><p>${textLang('راقب حالة طلبك بعد قبول المطعم','עקבו אחרי אישור המסעדה','Track after restaurant approval')}</p><a class="btn gold" href="${e(previousPager.tracking)}">${textLang('متابعة الطلب','מעקב הזמנה','Track order')} #${e(previousPager.reference)}</a></section>`:''}${menuOffersCard(r)}<div style="text-align:center;margin-top:40px;color:var(--muted);font-size:11px">Powered by TAFRIVO</div></main>${cartView(motion)}${breadChoiceDialog()}${saladChoiceDialog()}</div>`;
    if(motion==='dialog')animateChoiceDialog();
  }
  function animateChoiceDialog(){root.querySelector?.('.choice-overlay')?.classList?.add('choice-overlay--enter');}

  // Cart keys are dish IDs or dishId|wrap / dishId|baguette when bread selection is enabled.
  function cartLines(){
    const items=state.menu?.items||[];
    return Object.entries(state.cart).filter(([,qty])=>Number(qty)>0).map(([key,q])=>{
      const [itemId,rawOption,rawSalads='']=key.split('|');
      const item=items.find(x=>x.id===itemId);
      const saladIds=rawSalads.split(',').filter(Boolean);
      const salads=saladIds.map(id=>(state.menu?.salads||[]).find(x=>x.id===id)).filter(Boolean);
      return {key,item,q:Number(q),option:['wrap','baguette'].includes(rawOption)?rawOption:'',saladIds,salads};
    }).filter(x=>x.item);
  }
  function breadLabel(option){
    return option==='wrap'?textLang('لفة','לאפה','Wrap'):
      option==='baguette'?textLang('بجيت','בגט','Baguette'):'';
  }
  function breadChoiceDialog(){
    const it=state.menu?.items.find(x=>x.id===state.breadChoiceItem&&x.bread_choices_enabled&&x.is_available);
    if(!it)return '';
    return `<div class="choice-overlay"><section class="choice-modal" role="dialog" aria-modal="true" aria-labelledby="bread-choice-heading"><button class="choice-close" type="button" data-act="cancel-bread" aria-label="Close">×</button><div class="choice-emblem">🥖</div><h2 id="bread-choice-heading">${textLang('كيف بتحب وجبتك؟','איך תרצו את המנה?','Choose your bread')}</h2><p class="muted">${e(foodLang(it,'name'))}</p><div class="bread-choice-buttons"><button class="bread-choice-button" type="button" data-act="choose-bread" data-id="${e(it.id)}" data-option="wrap"><span class="bread-icon">🌯</span><strong>${textLang('لفة','לאפה','Wrap')}</strong></button><button class="bread-choice-button" type="button" data-act="choose-bread" data-id="${e(it.id)}" data-option="baguette"><span class="bread-icon">🥖</span><strong>${textLang('بجيت','בגט','Baguette')}</strong></button></div><p class="hint">${textLang('اختار النوع حتى نضيف الوجبة للسلة','יש לבחור סוג לחם לפני הוספה לסל','Pick a bread type before adding to cart')}</p></section></div>`;
  }
  function saladNames(line){return (line.salads||[]).map(x=>foodLang(x,'name')).join('، ');}
  function saladChoiceDialog(){
    const dish=state.menu?.items.find(x=>x.id===state.saladDialogItem);
    if(!dish||!dish.salad_choices_enabled)return '';
    return window.TAFRIVO_SALADS?.picker(dish,state.saladDialogBread,state.menu?.salads||[],state.saladPicked)||'';
  }
  function addConfiguredItem(id,bread='',saladIds=[]){
    const safe=[...new Set(saladIds)].sort();
    const key=safe.length?id+'|'+bread+'|'+safe.join(','):bread?id+'|'+bread:id;
    const firstAdd=!Object.values(state.cart).some(q=>Number(q)>0);
    state.cart[key]=(state.cart[key]||0)+1;
    state.saladDialogItem=null;state.saladDialogBread='';state.saladPicked=[];state.breadChoiceItem=null;
    renderMenu(firstAdd?'cart-enter':'cart-updated',id);
  }
  function cartVariantKey(itemId,bread='',saladIds=[]){
    const selected=[...new Set(saladIds)].sort();
    return selected.length?itemId+'|'+bread+'|'+selected.join(','):bread?itemId+'|'+bread:itemId;
  }
  function cartEditDialog(){
    if(!state.cartEditKey)return '';
    const current=cartLines().find(x=>x.key===state.cartEditKey);
    if(!current)return '';
    const it=current.item,available=state.menu?.salads||[],selected=new Set(state.cartEditSalads);
    const bread=it.bread_choices_enabled?'<div class="cart-edit-group"><h3>'+textLang('نوع الخبز','סוג לחם','Bread choice')+'</h3><div class="cart-edit-options">'+
      [['wrap',textLang('🌯 لفة','🌯 לאפה','🌯 Wrap')],['baguette',textLang('🥖 بجيت','🥖 בגט','🥖 Baguette')]].map(([value,label])=>
        '<button type="button" class="btn '+(state.cartEditBread===value?'gold':'outline')+'" aria-pressed="'+(state.cartEditBread===value)+'" data-act="editcart-bread" data-option="'+value+'">'+label+'</button>'
      ).join('')+'</div></div>':'';
    const salads=it.salad_choices_enabled?'<div class="cart-edit-group"><h3>🥗 '+textLang('السلاطات والإضافات','סלטים ותוספות','Salads and toppings')+'</h3>'+
      '<p class="small muted">'+textLang('حدد اللي بدك إياه، لحد 8 اختيارات','עד 8 אפשרויות','Choose up to 8 toppings')+'</p>'+
      '<div class="salad-choices">'+available.filter(o=>o.is_available).map(o=>{
        const selectedOption=selected.has(o.id);
        return '<button type="button" class="salad-choice '+(selectedOption?'selected':'')+'" data-act="editcart-salad" data-id="'+e(o.id)+'" aria-pressed="'+selectedOption+'"><span>'+(selectedOption?'✓':'＋')+'</span><b>'+e(foodLang(o,'name'))+'</b></button>';
      }).join('')+'</div>'+
      '<button type="button" class="btn outline small" data-act="editcart-none">'+textLang('بدون سلاطات','ללא סלטים','No salads')+'</button></div>':'';
    return '<div class="choice-overlay"><section class="choice-modal cart-edit-modal" role="dialog" aria-modal="true" aria-labelledby="cart-edit-title">'+
      '<button class="choice-close" type="button" data-act="cancelcart" aria-label="Close">×</button>'+
      '<div class="choice-emblem">✏️</div><h2 id="cart-edit-title">'+textLang('عدّل وجبتك','עריכת המנה','Edit your meal')+'</h2>'+
      '<p class="muted">'+e(foodLang(it,'name'))+'</p>'+bread+salads+
      '<p class="small muted">'+textLang('الكمية بتضل زي ما هي. بتقدر تغيّرها من السلة.','הכמות נשארת ללא שינוי.','Quantity stays the same; change it in your cart.')+'</p>'+
      '<button class="btn gold block" type="button" data-act="savecart">'+textLang('حفظ التعديل','שמירת שינויים','Save changes')+'</button>'+
      '<button class="btn outline block" type="button" data-act="cancelcart">'+textLang('إلغاء','ביטול','Cancel')+'</button></section></div>';
  }
  function cartView(motion=''){
    if(!state.menu)return '';
    const entries=cartLines();
    if(!entries.length)return '';
    const total=entries.reduce((s,x)=>s+Number(x.item.price_ils)*x.q,0);
    return `<div class="cartbar${motion==='cart-enter'?' cartbar--enter':motion==='cart-updated'?' cartbar--updated':''}"><div role="status" aria-live="polite" aria-atomic="true"><b>${textLang('طلبك','ההזמנה שלך','Your order')} (${entries.reduce((s,x)=>s+x.q,0)})</b><div class="small">${money(total)}</div></div><div class="actions"><button data-act="cartview">${textLang('مراجعة الطلب','צפה בהזמנה','Review')}</button></div></div>`;
  }
  function renderCart(motion=''){
    const d=state.menu;
    if(!d)return;
    const entries=cartLines(),total=entries.reduce((s,x)=>s+Number(x.item.price_ils)*x.q,0);
    const onTable=state.orderKind==='table';
    const accepting=window.TAFRIVO_HOURS?.evaluate(d.restaurant.opening_hours).open!==false;
    root.innerHTML=`${nav(`<button class="btn outline" data-act="backtomenu">${textLang('رجوع للمنيو','חזרה לתפריט','Back to menu')}</button>`)}<main class="wrap section" style="max-width:760px"><section id="cart-summary" class="panel${motion==='enter'?' cart-summary--enter':''}"><h2>${textLang('مراجعة الطلب','סיכום הזמנה','Order summary')}</h2>${entries.length?entries.map(x=>`<div class="listcard"><div><h3>${e(foodLang(x.item,'name'))}${x.option?' — '+e(breadLabel(x.option)):''}</h3>${x.item.salad_choices_enabled?`<p class="small muted">🥗 ${x.salads.length?e(saladNames(x)):textLang('بدون سلاطات','בלי סלטים','No salads')}</p>`:''}<p>${money(x.item.price_ils)} × ${x.q}</p></div><div class="actions">${(x.item.bread_choices_enabled||x.item.salad_choices_enabled)?`<button class="btn outline small" data-act="editcart" data-key="${e(x.key)}">${textLang('✏️ تعديل','✏️ עריכה','✏️ Edit')}</button>`:''}<button class="btn outline small" data-act="cartminus" data-key="${e(x.key)}">−</button><b>${x.q}</b><button class="btn outline small" data-act="cartplus" data-key="${e(x.key)}">+</button></div></div>`).join(''):'<div class="empty">السلة فارغة</div>'}<h2 style="margin-top:20px">${textLang('المجموع','סה״כ','Total')}: ${money(total)}</h2>${window.TAFRIVO_HOURS?.banner(d.restaurant.opening_hours)||''}<div class="order-method"><h3>${textLang('وين بدك تاكل؟','איפה תאכלו?','Order type')} <span aria-hidden="true">*</span></h3><div class="order-type-options"><label class="order-option"><input type="radio" name="order_kind" value="table" ${onTable?'checked':''}><span>🍽️ ${textLang('على الطاولة','ישיבה במסעדה','Dine in')}</span></label><label class="order-option"><input type="radio" name="order_kind" value="takeaway" ${state.orderKind==='takeaway'?'checked':''}><span>🥡 ${textLang('تيك أواي – استلام من المطعم','טייק אוויי – איסוף עצמי','Takeaway – pickup')}</span></label></div></div>${onTable?`<div class="field"><label for="order-table">${textLang('رقم الطاولة *','מספר שולחן *','Table number *')}</label><input id="order-table" maxlength="32" required placeholder="${textLang('مثلاً 4','לדוגמה 4','e.g. 4')}" value="${e(state.orderTable)}"></div>`:''}<div class="field"><label for="cart-note">${textLang('ملاحظات على الطلب (اختياري)','הערות להזמנה (לא חובה)','Order notes (optional)')}</label><input id="cart-note" maxlength="240" value="${e(state.orderNote)}" placeholder="${textLang('مثلاً بدون بصل','למשל בלי בצל','e.g. no onions')}"></div>${d.pagerEnabled?`<div class="pager-ready-optin"><label class="pager-ready-consent"><input type="checkbox" id="pager-ready-consent" ${state.readyConsent?'checked':''}> ${textLang('📲 ابعثولي رسالة واتساب لما طلبي يصير جاهز (اختياري)','📲 שלחו לי WhatsApp כשההזמנה מוכנה (לא חובה)','📲 WhatsApp me when my order is ready (optional)')}</label>${state.readyConsent?`<div class="field"><label for="pager-ready-phone">${textLang('رقم واتساب لتبليغ الجهوزية','מספר WhatsApp לקבלת הודעת מוכנות','WhatsApp number for ready notification')}</label><input id="pager-ready-phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="22" placeholder="05xxxxxxxx" value="${e(state.readyPhone)}"><p class="hint">${textLang('المطعم بيستخدم الرقم لهالطلب فقط. لما الطلب يجهز بيفتح واتساب برسالة جاهزة وصاحب المطعم بضغط إرسال.','המסעדה תשתמש במספר לעדכון הזמנה זו בלבד. שליחת ההודעה מתבצעת ידנית ב-WhatsApp.','Only for this order. Staff sends a prepared message manually in WhatsApp when ready.')}</p></div>`:''}</div>`:''}<button ${entries.length&&accepting?'':'disabled'} data-act="sendorder" class="btn gold block">${textLang('إرسال الطلب عبر واتساب','שלח הזמנה בוואטסאפ','Send via WhatsApp')}</button>${d.pagerEnabled?'<div id="pager-track-area"></div>':''}<p class="hint" style="margin-top:13px">${textLang('بعد الضغط، افتح واتساب واضغط إرسال حتى يوصل الطلب للمطعم.','אחרי פתיחת וואטסאפ יש ללחוץ שליחה כדי שהמסעדה תקבל את ההזמנה.','After WhatsApp opens, press Send to deliver the message to the restaurant.')}</p></section></main>${footer()}${cartEditDialog()}`;
    if(motion==='dialog')animateChoiceDialog();
    if(motion==='enter')window.scrollTo?.({top:0,behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'auto':'smooth'});
  }
  function safePhone(v){let p=String(v||'').replace(/[^\d]/g,'');if(p.startsWith('00'))p=p.slice(2);if(p.startsWith('0'))p='972'+p.slice(1);return p;}
  async function uploadRestaurantImage(file){
    if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('نوع الصورة غير مدعوم. استخدم JPG أو PNG أو WEBP.');
    if(file.size>5*1024*1024)throw Error('الصورة أكبر من 5MB.');
    const ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'})[file.type];
    const path=`${state.restaurant.id}/${crypto.randomUUID()}.${ext}`;
    need(await sb.storage.from('menu-images').upload(path,file,{contentType:file.type,upsert:false}));
    return sb.storage.from('menu-images').getPublicUrl(path).data.publicUrl;
  }
  async function submitForm(form){const type=form.dataset.form,F=new FormData(form),g=k=>String(F.get(k)||'').trim();const button=form.querySelector('[type=submit],button:not([type])');if(button)button.disabled=true;try{
    if(type==='lead-search'){
      state.leadsSearch=g('lead_name').slice(0,100);
      state.leadsPage=0;clearNotice();await loadAdmin();return;
    }

     if(type==='campaign-draft'){
       const r=state.restaurant;
       if(!r||r.status!=='approved'||state.tab!=='marketing')throw Error('افتح قسم عروض واتساب للمطعم أولًا.');
       const template=g('campaign_template'),lang=g('campaign_language'),details=g('campaign_details');
       if(!Object.hasOwn(campaignNames,template)||!['ar','he','en'].includes(lang)||details.length<4||details.length>180){
         throw Error('اختار قالبًا صحيحًا واكتب تفاصيل بين 4 و180 حرفًا.');
       }
       if(!confirm('حفظ مسودة عرض لكل المشتركين المؤكدين؟ لن يتم إرسال أي رسالة الآن.'))return;
       need(await sb.rpc('prepare_whatsapp_broadcast',{
         p_restaurant_id:r.id,p_template_key:template,p_offer_details:details,p_template_language:lang
       }));
       await loadMarketingSubscribers();renderOwner();flash('تم حفظ الحملة كمسودة، بدون إرسال. زر الإرسال الجماعي يحتاج ربط Meta وقالبًا معتمدًا.');
       return;
     }
     if(type==='whatsapp-optin'){
       const r=state.menu?.restaurant,phone=safePhone(g('customer_whatsapp_phone'));
       if(!r)throw Error('افتح منيو المطعم أولًا.');
       if(!F.has('marketing_consent'))throw Error('الموافقة الصريحة على استقبال العروض إلزامية.');
       if(!/^[1-9][0-9]{8,14}$/.test(phone))throw Error('اكتب رقم واتساب صحيحًا مع رمز الدولة.');
       need(await sb.rpc('subscribe_whatsapp_offers',{p_restaurant_id:r.id,p_phone:phone,p_consent:true,p_lang:state.lang}));
       const restaurantWa=safePhone(r.public_phone);
       const message=textLang(
         'مرحبًا، أوافق على الاشتراك بعروض مطعم '+r.name+' عبر واتساب. رقمي هو +'+phone+'. أرجو تأكيد اشتراكي.',
         'שלום, אני מסכים/ה לקבל מבצעים ממסעדת '+r.name+' בוואטסאפ. המספר שלי הוא +'+phone+'. נא לאשר את ההרשמה.',
         'Hello, I opt in to WhatsApp offers from '+r.name+'. My number is +'+phone+'. Please confirm my subscription.'
       );
       const link='https://wa.me/'+restaurantWa+'?text='+encodeURIComponent(message);
       const target=document.getElementById('message');
       if(target)target.innerHTML='<div class="banner">✅ '+e(textLang('تم تسجيل الطلب. لتأكيده اضغط الزر وأرسل الرسالة من نفس رقمك على واتساب المطعم.','בקשת ההרשמה נקלטה. שלחו הודעת אישור ממספרכם בוואטסאפ של המסעדה.','Request saved. Confirm by sending a message from your own number to the restaurant on WhatsApp.'))+'</div><a class="btn gold" href="'+e(link)+'" target="_blank" rel="noopener noreferrer" style="margin:8px 0">'+e(textLang('فتح واتساب لتأكيد الاشتراك','פתיחת וואטסאפ לאישור','Open WhatsApp to confirm'))+'</a>';
       form.reset();return;
     }
    if(type==='login'){
  need(await sb.auth.signInWithPassword({email:g('email'),password:g('password')}));
  clearNotice();
  let intended=null;
  try{
    const saved=JSON.parse(sessionStorage.getItem('tafrivo-admin-intended-menu')||'null');
    sessionStorage.removeItem('tafrivo-admin-intended-menu');
    if(saved?.id&&/^[0-9a-f-]{36}$/i.test(saved.id)&&Date.now()-saved.at<600000)intended=saved.id;
  }catch{}
  go(window.TAFRIVO_PAGER?.resumeAfterLogin?.()||(intended?'#manage/'+intended:'#app'));return;
}
    if(type==='forgot-password'){need(await sb.auth.resetPasswordForEmail(g('email'),{redirectTo:location.origin+location.pathname}));flash('إذا البريد مسجّل، رح يصلك رابط الاستعادة على الإيميل.');return;}
    if(type==='reset-password'){if(!state.recoveryReady)throw Error('افتح رابط الاستعادة الجديد من إيميلك أولًا.');if(g('password').length<12)throw Error('كلمة المرور الجديدة لازم تكون 12 حرفًا أو أكثر.');need(await sb.auth.updateUser({password:g('password')}));state.recoveryReady=false;await sb.auth.signOut();alert('تم تغيير كلمة المرور. سجّل دخولك بكلمة المرور الجديدة.');go('#login');return;}
    if(type==='signup'){
      if(!state.registrationOpen)throw Error('التسجيل التجريبي عن طريق نموذج التواصل حاليًا.');
      if(g('password').length<12)throw Error('اختار كلمة مرور من 12 حرفًا على الأقل.');
      const options={};if(location.protocol==='http:'||location.protocol==='https:')options.emailRedirectTo=location.origin+location.pathname;
      need(await sb.auth.signUp({email:g('email'),password:g('password'),options}));flash('تم تقديم التسجيل. افحص بريدك الإلكتروني لتأكيد الحساب، ثم سجل الدخول.','');return;
    }
    if(type==='restaurant-register'){
      const args={p_name:g('name'),p_slug:g('slug').toLowerCase(),p_city:g('city'),p_public_phone:g('public_phone'),p_contact_name:g('contact_name'),p_contact_phone:g('contact_phone'),p_contact_email:state.user?.email||''};
      need(await sb.rpc('submit_restaurant_application',args));
      clearNotice();await loadOwner();return;
    }
    if(type==='category-save'){
      const row={name_ar:g('name_ar'),name_he:g('name_he'),name_en:g('name_en'),is_visible:F.has('is_visible')};
      const categoryImage=F.get('category_image_file');
      if(categoryImage instanceof File&&categoryImage.size)row.image_url=await uploadRestaurantImage(categoryImage);
      else if(F.has('remove_category_image'))row.image_url=null;
      if(state.catEdit){need(await sb.from('menu_categories').update(row).eq('id',state.catEdit).eq('restaurant_id',state.restaurant.id).select('id').single());flash('تم تعديل القسم');state.catEdit=null;}
      else{need(await sb.from('menu_categories').insert({...row,restaurant_id:state.restaurant.id,sort_order:state.categories.length}).select('id').single());flash('تمت إضافة القسم');}
      await loadOwner();return;
    }
    if(type==='restaurant-settings'){
      const row={name:g('name'),city:g('city'),description:g('description'),public_phone:g('public_phone'),is_published:F.has('is_published'),opening_hours:window.TAFRIVO_HOURS?.fromForm(F)??null};
      const logo=F.get('logo_file'),cover=F.get('cover_file');
      if(logo instanceof File&&logo.size)row.logo_url=await uploadRestaurantImage(logo);
      if(cover instanceof File&&cover.size)row.cover_url=await uploadRestaurantImage(cover);
      need(await sb.from('restaurants').update(row).eq('id',state.restaurant.id).select('id').single());
      flash('تم حفظ إعدادات المطعم');await loadOwner();return;
    }
    if(type==='item-save'){
      const row={restaurant_id:state.restaurant.id,category_id:g('category_id'),name_ar:g('name_ar'),name_he:g('name_he'),name_en:g('name_en'),description_ar:g('description_ar'),description_he:g('description_he'),description_en:g('description_en'),price_ils:Number(g('price_ils')),is_available:F.has('is_available'),is_visible:F.has('is_visible'),bread_choices_enabled:F.has('bread_choices_enabled'),salad_choices_enabled:F.has('salad_choices_enabled')};
      const file=F.get('image_file');if(file instanceof File&&file.size>0)row.image_url=await uploadRestaurantImage(file);
      if(state.itemEdit){const id=state.itemEdit;need(await sb.from('menu_items').update(row).eq('id',id).select('id').single());state.itemEdit=null;flash('تم تعديل الأكلة');}else{row.sort_order=state.items.length;need(await sb.from('menu_items').insert(row).select('id').single());flash('تم إضافة الأكلة');}
      await loadOwner();return;
    }
  }catch(err){flash(errText(err),'error');}finally{if(button)button.disabled=false;}}
  async function handleClick(el){const act=el.dataset.act,id=el.dataset.id;
    if(act==='ui-lang'){if(!['ar','he','en'].includes(id))return;state.lang=id;try{localStorage.setItem('tafrivo-lang',id)}catch{}document.documentElement.lang=id;document.documentElement.dir=id==='en'?'ltr':'rtl';clearNotice();route();return;}
    if(act==='show-features'){if(location.hash!==''&&location.hash!=='#')go('#');setTimeout(()=>document.getElementById('features')?.scrollIntoView({behavior:'smooth'}),90);return;}
    if(act==='signout'){await sb.auth.signOut();state.user=null;state.restaurant=null;state.menu=null;state.cart={};go('#');return;}
    if(act==='switch-admin-account'){
      try{await sb.auth.signOut();state.user=null;state.restaurant=null;state.role='owner';go('#login');}
      catch(err){alert('تعذر تبديل الحساب: '+errText(err));}
      return;
    }

    if(act==='preview-whatsapp-campaign'){
      if(state.tab!=='marketing'||!state.restaurant)return;
      const form=document.querySelector('form[data-form="campaign-draft"]');
      if(!form)return;
      const F=new FormData(form),kind=String(F.get('campaign_template')||''),lang=String(F.get('campaign_language')||''),details=String(F.get('campaign_details')||'').trim();
      const preview=document.getElementById('campaign-preview');
      if(!preview)return;
      if(!Object.hasOwn(campaignNames,kind)||!['ar','he','en'].includes(lang)||details.length<4){
        preview.textContent='اختار قالبًا واكتب تفاصيل العرض أولًا.';return;
      }
      preview.textContent='معاينة تقريبية (القالب الرسمي لم يُعتمد من Meta بعد):\n\n'+campaignPreview(kind,details,lang);
      return;
    }
    if(act==='stop-whatsapp-offers'){
      if(!/^[0-9a-f-]{36}$/i.test(id))return;
      try{
        const removed=need(await sb.rpc('unsubscribe_whatsapp_offers',{p_token:id}));
        root.innerHTML=`${nav()}<main class="wrap section"><section class="panel"><h2>${removed?'تم إلغاء الاشتراك ✅':'رابط الإلغاء غير صالح'}</h2><p>${removed?'لن تظهر رسائل جديدة لهذا الرقم ضمن قائمة المشتركين المؤكدين.':'تواصل مع المطعم لإيقاف العروض.'}</p><a class="btn outline" href="#">الرئيسية</a></section></main>${footer()}`;
      }catch(err){flash(errText(err),'error');}
      return;
    }
    if(['verify-wa-subscriber','optout-wa-subscriber','whatsapp-send-offer'].includes(act)){
      const x=(state.marketingSubscribers||[]).find(t=>t.id===id);
      if(!x||state.tab!=='marketing'||!state.restaurant)return;
      if(act==='whatsapp-send-offer'){
        if(x.status!=='active'||!x.verified_at)return;
        const offer=String(document.getElementById('marketing-draft')?.value||'').trim();
        if(offer.length<3||offer.length>800){flash('اكتب نص عرض من 3 إلى 800 حرف.','error');return;}
        const stopLink=location.origin+location.pathname+'#stop-offers/'+x.unsubscribe_token;
        const msg='إعلان من '+state.restaurant.name+'\n'+offer+'\n\nلإيقاف عروض واتساب: '+stopLink+'\nأو أرسل كلمة إلغاء إلى المطعم.';
        window.open('https://wa.me/'+x.phone_e164+'?text='+encodeURIComponent(msg),'_blank','noopener,noreferrer');
        return;
      }
      if(act==='verify-wa-subscriber' && x.status!=='pending')return;
      if(act==='verify-wa-subscriber' && !confirm('هل استلمت رسالة اشتراك عبر واتساب من نفس الرقم +'+x.phone_e164+' وتأكدت من الموافقة؟'))return;
      if(act==='optout-wa-subscriber' && !confirm('إيقاف إرسال عروض واتساب إلى +'+x.phone_e164+'؟'))return;
      try{
        const rpc=act==='verify-wa-subscriber'?'verify_whatsapp_subscriber':'owner_unsubscribe_whatsapp_subscriber';
        need(await sb.rpc(rpc,{p_subscriber_id:id}));
        await loadMarketingSubscribers();renderOwner();
        flash(act==='verify-wa-subscriber'?'تم تأكيد اشتراك الرقم بعد التحقق.':'تم إيقاف الاشتراك.');
      }catch(err){flash(errText(err),'error');}
      return;
    }
    if(act==='reload'){clearNotice();route();return;}
    if(act==='owner-switch-restaurant'){
      if(state.role==='super_admin')return;
      const selected=state.restaurants.find(r=>r.id===id);
      if(!selected)return;
      state.restaurant=selected;state.tab='items';state.itemEdit=null;state.catEdit=null;
      clearNotice();await loadOwner();return;
    }
    if(act==='toggle-registration'){const target=!state.registrationOpen;if(target&&!confirm('هل ضبطت SMTP واختبرت إرسال الإيميلات وتسجيل مطعم مستقل؟'))return;try{need(await sb.from('site_settings').update({registration_open:target}).eq('id',1).select('id').single());state.registrationOpen=target;await loadAdmin();}catch(err){flash(errText(err),'error');}return;}
    if(act==='leadsjump'){document.getElementById('leads-inbox')?.scrollIntoView({behavior:'smooth',block:'start'});return;}
    if(act==='lead-filter'){
      const allowed=['all','new','contacted','onboarding','completed','declined'];
      if(!allowed.includes(id))return;
      state.leadsFilter=id;state.leadsPage=0;clearNotice();await loadAdmin();return;
    }
    if(act==='lead-clear-search'){state.leadsSearch='';state.leadsPage=0;clearNotice();await loadAdmin();return;}
    if(act==='leads-prev'||act==='leads-next'){
      const next=state.leadsPage+(act==='leads-next'?1:-1);
      if(next<0||next*state.leadsPageSize>=state.leadsCount)return;
      state.leadsPage=next;clearNotice();await loadAdmin();return;
    }
    if(act==='leads-export'){
      if(!state.restaurantLeads.length){flash('ما في بيانات لتصديرها في الصفحة الحالية.','error');return;}
      const keys=['restaurant_name','city','contact_name','contact_phone','contact_email','menu_url','notes','status','created_at'];
      const quote=v=>{let s=String(v??'');if(['=','+','@','-'].includes(s.trimStart().charAt(0)))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
      const csv=String.fromCharCode(0xfeff)+[keys.join(','),...state.restaurantLeads.map(lead=>keys.map(k=>quote(lead[k])).join(','))].join(String.fromCharCode(13,10));
      const objectUrl=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
      const a=document.createElement('a');a.href=objectUrl;a.download='TAFRIVO-leads-page-'+(state.leadsPage+1)+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(objectUrl),2000);
      return;
    }
    if(act==='lead-create-menu'){
      if(state.role!=='super_admin')return;
      const lead=state.restaurantLeads.find(x=>x.id===id);
      if(!lead)return;
      if(lead.restaurant_id){go('#manage/'+lead.restaurant_id);return;}
      const proposed=String(lead.restaurant_name||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
      const slug=prompt('اكتب رابط المنيو باللغة الإنجليزية (مثال: al-zaytoon). من الأفضل يكون اسم المطعم واضحًا:',proposed.length>=3?proposed:'restaurant-'+Math.random().toString(36).slice(2,7));
      if(slug===null)return;
      const normalized=slug.trim().toLowerCase();
      if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalized)||normalized.length<3||normalized.length>60){flash('استخدم 3–60 حرفًا إنجليزيًا صغيرًا أو رقمًا مع شرطات بين الكلمات فقط.','error');return;}
      if(!confirm('إنشاء منيو لـ«'+lead.restaurant_name+'»؟ سيظل المنيو غير منشور حتى تُكمل بياناته.'))return;
      try{
        const newId=need(await sb.rpc('create_restaurant_from_lead',{p_lead_id:id,p_slug:normalized}));
        if(!newId)throw Error('لم يتم إرجاع معرّف المطعم الجديد');
        clearNotice();go('#manage/'+newId);
      }catch(err){flash('تعذر إنشاء المنيو: '+errText(err),'error');}
      return;
    }
    if(act==='transfer-owner'){
      if(state.role!=='super_admin'||!state.restaurant?.id)return;
      const email=prompt('أدخل إيميل حساب TAFRIVO المؤكّد لصاحب المطعم. سيتمكن بعدها من إدارة مطعمه:');
      if(email===null)return;
      const cleaned=email.trim().toLowerCase();
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)){flash('اكتب إيميلًا صحيحًا.','error');return;}
      if(!confirm('هل تؤكد نقل إدارة «'+state.restaurant.name+'» إلى '+cleaned+'؟'))return;
      try{
        need(await sb.rpc('transfer_restaurant_owner',{p_restaurant_id:state.restaurant.id,p_owner_email:cleaned}));
        flash('تم نقل الإدارة إلى صاحب الحساب المؤكّد.','');
        await loadAdminRestaurant();
      }catch(err){flash('تعذر نقل الإدارة: '+errText(err),'error');}
      return;
    }
    if(act==='lead-status'){
      const allowed=['new','contacted','onboarding','completed','declined'],next=el.dataset.next;
      if(!allowed.includes(next))return;
      try{need(await sb.from('restaurant_leads').update({status:next,reviewed_at:next==='new'?null:new Date().toISOString()}).eq('id',id).select('id').single());await loadAdmin();}
      catch(err){flash(errText(err),'error');}
      return;
    }
    if(act==='billingjump'){document.getElementById('billing-overview')?.scrollIntoView({behavior:'smooth',block:'start'});return;}
    if(act==='contactjump'){document.getElementById('contact-inbox')?.scrollIntoView({behavior:'smooth',block:'start'});return;}
    if(act==='contact-handled'){try{need(await sb.from('contact_messages').update({status:'handled',handled_at:new Date().toISOString()}).eq('id',id).select('id').single());await loadAdmin();}catch(err){flash(errText(err),'error');}return;}
    if(['approve','reject','suspend'].includes(act)){await changeStatus(id,({approve:'approved',reject:'rejected',suspend:'suspended'})[act]);return;}
    if(act==='tab'){state.tab=id;state.itemEdit=null;state.catEdit=null;clearNotice();if(id==='marketing'){try{await loadMarketingSubscribers();}catch(err){flash(errText(err),'error');return;}}renderOwner();return;}
    if(act==='cancel-edit'){state.itemEdit=null;renderOwner();return;}
    if(act==='cancel-category'){state.catEdit=null;renderOwner();return;}
    if(act==='category-edit'){state.catEdit=id;renderOwner();return;}
    if(act==='category-delete'){
      const ct=state.categories.find(x=>x.id===id);if(!ct)return;
      if(state.items.some(x=>x.category_id===id)){flash('لازم تنقل أو تحذف أكلات هذا القسم قبل حذفه.','error');return;}
      if(!confirm(`حذف قسم «${ct.name_ar||ct.name_he}» نهائيًا؟`))return;
      try{need(await sb.from('menu_categories').delete().eq('id',id).eq('restaurant_id',state.restaurant.id));state.catEdit=null;await loadOwner();}catch(err){flash(errText(err),'error');}
      return;
    }
    if(act==='category-up'||act==='category-down'){
      const sorted=[...state.categories].sort((a,b)=>a.sort_order-b.sort_order);
      const ix=sorted.findIndex(x=>x.id===id),other=act==='category-up'?ix-1:ix+1;
      if(ix<0||other<0||other>=sorted.length)return;
      try{
        const updates=[[sorted[ix].id,sorted[other].sort_order],[sorted[other].id,sorted[ix].sort_order]];
        for(const [cid,order] of updates)need(await sb.from('menu_categories').update({sort_order:order}).eq('id',cid).eq('restaurant_id',state.restaurant.id).select('id').single());
        await loadOwner();
      }catch(err){flash(errText(err),'error');}
      return;
    }
    if(act==='edit-item'){state.itemEdit=id;renderOwner();window.scrollTo({top:240,behavior:'smooth'});return;}
    if(act==='delete-item'){const item=state.items.find(x=>x.id===id);if(!item||!confirm(`حذف «${item.name_ar||item.name_he}»؟`))return;try{need(await sb.from('menu_items').delete().eq('id',id));flash('تم حذف الأكلة');await loadOwner();}catch(err){flash(errText(err),'error');}return;}
    if(act==='copy'){try{await navigator.clipboard.writeText(el.dataset.value||'');flash('تم نسخ الرابط / المعرّف');}catch{prompt('انسخ النص:',el.dataset.value||'');}return;}
    if(act==='download-qr'){const canvas=document.querySelector('#qr-target canvas');if(!canvas){flash('رمز QR مش جاهز','error');return;}const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download=`TAFRIVO-${state.restaurant.slug}-QR.png`;a.click();return;}
    if(act==='lang'){state.lang=id;try{localStorage.setItem('tafrivo-lang',id)}catch{}renderMenu();return;}
    if(act==='open-menu-category'){if(!state.menu?.cats.some(c=>c.id===id))return;state.menuCategoryId=id;renderMenu('enter');revealMenuCategory();return;}
    if(act==='menu-categories'){state.menuCategoryId=null;renderMenu('enter');revealMenuCategory();return;}
    if(act==='cartadd'){
      const item=state.menu?.items.find(x=>x.id===id);
      if(!item||!item.is_available)return;
      if(item.bread_choices_enabled){state.breadChoiceItem=id;renderMenu('dialog');return;}
      if(item.salad_choices_enabled&&(state.menu?.salads||[]).length){
        state.saladDialogItem=id;state.saladDialogBread='';state.saladPicked=[];renderMenu('dialog');return;
      }
      addConfiguredItem(id);return;
    }
    if(act==='choose-bread'){
      const choice=el.dataset.option;
      const item=state.menu?.items.find(x=>x.id===id);
      if(!item||!item.is_available||!item.bread_choices_enabled||!['wrap','baguette'].includes(choice))return;
      state.breadChoiceItem=null;
      if(item.salad_choices_enabled&&(state.menu?.salads||[]).length){
        state.saladDialogItem=id;state.saladDialogBread=choice;state.saladPicked=[];renderMenu('dialog');return;
      }
      addConfiguredItem(id,choice);return;
    }
    if(act==='toggle-salad'){
      const available=(state.menu?.salads||[]).find(x=>x.id===id&&x.is_available);
      if(!state.saladDialogItem||!available)return;
      if(state.saladPicked.includes(id))state.saladPicked=state.saladPicked.filter(x=>x!==id);
      else{
        if(state.saladPicked.length>=8){alert(textLang('الحد الأقصى 8 اختيارات','מקסימום 8 תוספות','Maximum 8 toppings'));return;}
        state.saladPicked=[...state.saladPicked,id];
      }
      renderMenu();return;
    }
    if(act==='confirm-salads'||act==='no-salads'){
      const item=state.menu?.items.find(x=>x.id===state.saladDialogItem);
      if(!item||!item.salad_choices_enabled||!item.is_available)return;
      const ids=act==='no-salads'?[]:state.saladPicked.filter(sid=>(state.menu?.salads||[]).some(x=>x.id===sid));
      addConfiguredItem(item.id,state.saladDialogBread,ids);return;
    }
    if(act==='cancel-salads'){state.saladDialogItem=null;state.saladDialogBread='';state.saladPicked=[];renderMenu();return;}
    if(act==='cancel-bread'){state.breadChoiceItem=null;renderMenu();return;}
    if(act==='editcart'){
      const key=el.dataset.key||'';
      const line=cartLines().find(x=>x.key===key);
      if(!line)return;
      state.cartEditKey=key;
      state.cartEditBread=line.option;
      state.cartEditSalads=line.saladIds.filter(sid=>(state.menu.salads||[]).some(o=>o.id===sid&&o.is_available));
      renderCart('dialog');return;
    }
    if(act==='editcart-bread'){
      if(!state.cartEditKey||!['wrap','baguette'].includes(el.dataset.option))return;
      const it=cartLines().find(x=>x.key===state.cartEditKey)?.item;
      if(!it?.bread_choices_enabled)return;
      state.cartEditBread=el.dataset.option;renderCart();return;
    }
    if(act==='editcart-salad'){
      if(!state.cartEditKey)return;
      const it=cartLines().find(x=>x.key===state.cartEditKey)?.item;
      const salad=(state.menu?.salads||[]).find(x=>x.id===id&&x.is_available);
      if(!it?.salad_choices_enabled||!salad)return;
      if(state.cartEditSalads.includes(id))state.cartEditSalads=state.cartEditSalads.filter(x=>x!==id);
      else{
        if(state.cartEditSalads.length>=8){alert(textLang('الحد الأقصى 8 سلاطات','עד 8 סלטים','Maximum 8 toppings'));return;}
        state.cartEditSalads=[...state.cartEditSalads,id];
      }
      renderCart();return;
    }
    if(act==='editcart-none'){if(!state.cartEditKey)return;state.cartEditSalads=[];renderCart();return;}
    if(act==='cancelcart'){
      state.cartEditKey=null;state.cartEditBread='';state.cartEditSalads=[];renderCart();return;
    }
    if(act==='savecart'){
      const line=cartLines().find(x=>x.key===state.cartEditKey);
      if(!line)return;
      if(line.item.bread_choices_enabled&&!['wrap','baguette'].includes(state.cartEditBread)){
        alert(textLang('اختار نوع الخبز','יש לבחור סוג לחם','Choose a bread type'));return;
      }
      const selected=line.item.salad_choices_enabled?state.cartEditSalads.filter(sid=>(state.menu.salads||[]).some(o=>o.id===sid&&o.is_available)):[];
      const nextKey=cartVariantKey(line.item.id,line.item.bread_choices_enabled?state.cartEditBread:'',selected);
      if(nextKey!==line.key){
        const count=Number(state.cart[line.key]||0);
        delete state.cart[line.key];
        state.cart[nextKey]=Number(state.cart[nextKey]||0)+count;
      }
      state.cartEditKey=null;state.cartEditBread='';state.cartEditSalads=[];
      renderCart();return;
    }
    if(act==='cartplus'||act==='cartminus'){
      const key=el.dataset.key||id;
      if(!cartLines().some(x=>x.key===key))return;
      state.cart[key]=act==='cartplus'?(state.cart[key]||0)+1:Math.max(0,(state.cart[key]||0)-1);
      renderCart();return;
    }
    if(act==='cartview'){renderCart('enter');return;}
    if(act==='backtomenu'){renderMenu('enter');revealMenuCategory();return;}
    if(act==='sendorder'){
      if(window.TAFRIVO_HOURS?.evaluate(state.menu?.restaurant?.opening_hours).open===false){alert(textLang('المطعم مغلق حاليًا. جرّب خلال ساعات العمل.','המסעדה סגורה כרגע, ניתן להזמין בשעות הפעילות.','The restaurant is currently closed. Please order during opening hours.'));renderCart();return;}
      const entries=cartLines();
      if(!entries.length)return;
      if(!['table','takeaway'].includes(state.orderKind)){
        alert(textLang('اختار أولاً: على الطاولة أو تيك أواي.','יש לבחור ישיבה במקום או איסוף עצמי.','Choose dine-in or takeaway first.'));
        return;
      }
      const table=String(state.orderTable||'').trim().slice(0,32);
      if(state.orderKind==='table'&&!table){
        alert(textLang('اكتب رقم الطاولة قبل إرسال الطلب.','יש להזין מספר שולחן.','Enter your table number.'));
        document.getElementById('order-table')?.focus();return;
      }
      const total=entries.reduce((s,x)=>s+Number(x.item.price_ils)*x.q,0);
      const note=String(state.orderNote||'').trim().slice(0,240);
      const method=state.orderKind==='table'?
        textLang('نوع الطلب: على الطاولة — رقم الطاولة: ','סוג הזמנה: ישיבה במסעדה — שולחן: ','Order type: Dine in — table: ')+table:
        textLang('نوع الطلب: تيك أواي — استلام من المطعم','סוג הזמנה: טייק אוויי — איסוף עצמי','Order type: Takeaway — pickup at restaurant');
      let msg=[`طلب جديد من منيو ${state.menu.restaurant.name}`,'',method,'',
        ...entries.map(x=>`${x.q} × ${foodLang(x.item,'name')}${x.option?' ('+breadLabel(x.option)+')':''} — ${money(Number(x.item.price_ils)*x.q)}${x.item.salad_choices_enabled?'\n   🥗 '+(x.salads.length?saladNames(x):textLang('بدون سلاطات','בלי סלטים','No salads')):''}`),
        '',`المجموع: ${money(total)}`,note?`ملاحظات: ${note}`:''].filter(Boolean).join('\n');
      const phone=safePhone(state.menu.restaurant.public_phone);
      if(phone.length<10||phone.length>15){
        try{await navigator.clipboard.writeText(msg);alert('المطعم ما حدّد رقم واتساب. نسخنا نص الطلب، ممكن تشاركه مع المطعم.');}
        catch{prompt('انسخ الطلب:',msg);}
        return;
      }
      // Reserve a browser tab on the click before waiting for the database request.
      const pagerActive=!!(state.menu?.pagerEnabled&&window.TAFRIVO_PAGER);
      const popup=pagerActive?window.open('about:blank','_blank'):null;
      if(popup){try{popup.document.body.textContent=textLang('جاري تجهيز واتساب…','מכין WhatsApp…','Preparing WhatsApp…');}catch{}}
      let readyWhatsApp='';
      if(pagerActive&&state.readyConsent){
        readyWhatsApp=safePhone(state.readyPhone);
        if(!/^[1-9][0-9]{9,14}$/.test(readyWhatsApp)){
          if(popup&&!popup.closed)popup.close();
          alert(textLang('اكتب رقم واتساب صحيح حتى نقدر نبلغك لما الطلب يجهز.','יש להזין מספר WhatsApp תקין.','Enter a valid WhatsApp number for the ready message.'));
          document.getElementById('pager-ready-phone')?.focus();return;
        }
      }
      let pagerDetails=null;
      if(pagerActive){
        try{
          pagerDetails=await window.TAFRIVO_PAGER.prepareQuickCheckout({
            restaurant:state.menu.restaurant,
            entries,kind:state.orderKind,table,note,lang:state.lang,readyWhatsApp,readyConsent:state.readyConsent
          });
          if(readyWhatsApp)msg+='\nرقم واتساب لإبلاغ الجهوزية: +'+readyWhatsApp+' (بموافقة الزبون)';
          msg+=pagerDetails.suffix;
        }catch(err){
          console.warn('Smart Pager preparation unavailable:',err?.message||err);
          alert(textLang('تعذّر إنشاء رابط التأكيد. رح نفتح واتساب عادي، بدون متابعة لهذا الطلب.','לא ניתן ליצור קישור אישור. WhatsApp ייפתח בלי מעקב.','Could not prepare the confirmation link. WhatsApp will open without tracking.'));
        }
      }
      const waTarget='https://wa.me/'+phone+'?text='+encodeURIComponent(msg);
      if(popup&&!popup.closed){try{popup.location.replace(waTarget);}catch{popup.location.href=waTarget;}}
      else if(pagerActive)window.location.href=waTarget;
      else window.open(waTarget,'_blank','noopener,noreferrer');
      if(pagerDetails)window.TAFRIVO_PAGER.showTrackingLink(document.getElementById('pager-track-area'),pagerDetails);
      return;
    }
  }
  root.addEventListener('input',ev=>{
    const t=ev.target;
    if(t.id==='cart-note')state.orderNote=t.value.slice(0,240);
    if(t.id==='order-table')state.orderTable=t.value.slice(0,32);
    if(t.id==='pager-ready-phone')state.readyPhone=t.value.slice(0,22);
  });
  root.addEventListener('change',ev=>{
    const t=ev.target;
    if(t.id==='admin-restaurant-select'){
      if(state.role!=='super_admin')return;
      const id=String(t.value||'');
      if(!id){go('#app');return;}
      if(!state.restaurants.some(r=>r.id===id&&r.status==='approved'))return;
      state.tab='items';state.itemEdit=null;state.catEdit=null;
      go('#manage/'+id);return;
    }
    if(t.name==='order_kind'&&['table','takeaway'].includes(t.value)){state.orderKind=t.value;renderCart();}
    if(t.id==='pager-ready-consent'){state.readyConsent=!!t.checked; if(!state.readyConsent)state.readyPhone='';renderCart();}
  });
  root.addEventListener('submit',ev=>{const form=ev.target.closest('form[data-form]');if(form){ev.preventDefault();submitForm(form);}});
  document.addEventListener('click',ev=>{const el=ev.target.closest('[data-act]');if(!el)return;ev.preventDefault();handleClick(el);});
  window.addEventListener('hashchange',()=>{clearNotice();route();});
  sb.auth.onAuthStateChange((event,session)=>{
    if(['INITIAL_SESSION','SIGNED_IN','SIGNED_OUT','PASSWORD_RECOVERY','TOKEN_REFRESHED'].includes(event))state.user=session?.user||null;
    if(event==='PASSWORD_RECOVERY'){state.recoveryReady=true;setTimeout(()=>go('#reset-password'),0);return;}
    if(event==='SIGNED_OUT'){state.recoveryReady=false;setTimeout(()=>{if(location.hash==='#app')go('#login');else if(!location.hash||location.hash==='#')route();},0);return;}
    if(event==='SIGNED_IN'||event==='INITIAL_SESSION')setTimeout(()=>{if(!location.hash||location.hash==='#')route();},0);
  });
  (async()=>{loading();if(document.documentElement){document.documentElement.lang=state.lang;document.documentElement.dir=state.lang==='en'?'ltr':'rtl';}await refreshPublicSettings();try{const {data}=await sb.auth.getSession();state.user=data?.session?.user||state.user;}catch(err){console.warn('Session restore:',err?.message||err);}route();})();
})();
