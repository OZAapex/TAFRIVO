/* TAFRIVO salads: configurable per-restaurant toppings for selected dishes. */
(() => {
  'use strict';
  if(!window.supabase||!window.TAFRIVO_CONFIG)return;
  const c=window.TAFRIVO_CONFIG;
  const db=window.supabase.createClient(c.SUPABASE_URL,c.SUPABASE_PUBLISHABLE_KEY);
  const esc=x=>String(x??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[ch]));
  const lang=()=>{try{return localStorage.getItem('tafrivo-lang')||document.documentElement.lang||'ar'}catch{return 'ar'}};
  const t=(ar,he,en)=>lang()==='he'?he:lang()==='en'?en:ar;
  const pickLabel=o=>o['name_'+lang()]||o.name_ar||o.name_he||o.name_en||'';
  const need=r=>{if(r.error)throw r.error;return r.data};
  let owner={restaurant:null,container:null,editing:null};
  async function renderOwner(container,restaurant){
    if(!container||!restaurant?.id)return;
    owner={restaurant,container,editing:owner.restaurant?.id===restaurant.id?owner.editing:null};
    container.innerHTML='<section class="panel">جاري تحميل السلاطات…</section>';
    try{
      const list=need(await db.from('restaurant_salad_options').select('*').eq('restaurant_id',restaurant.id).order('sort_order'))||[];
      const edit=list.find(x=>x.id===owner.editing);
      container.innerHTML='<div class="two"><section class="panel"><h2>🥗 '+(edit?'تعديل خيار':'إضافة سلطة / صوص')+'</h2>'+
        '<p class="muted small">هون بتحدد السلاطات الموجودة فعليًا بالمطعم. كل الاختيارات بدون رسوم إضافية حاليًا. بتقدر تطفي أي خيار غير متوفر.</p>'+
        '<form data-tafrivo-salad-form>'+
        '<div class="field"><label>الاسم بالعربي *</label><input name="name_ar" required minlength="2" maxlength="70" placeholder="مثلاً: مخلل" value="'+esc(edit?.name_ar||'')+'"></div>'+
        '<div class="field"><label>الاسم بالعبري (עברית)</label><input name="name_he" maxlength="70" value="'+esc(edit?.name_he||'')+'"></div>'+
        '<div class="field"><label>بالإنجليزي</label><input name="name_en" maxlength="70" value="'+esc(edit?.name_en||'')+'"></div>'+
        '<label class="salad-owner-check"><input type="checkbox" name="is_available" '+(!edit||edit.is_available?'checked':'')+'> متوفر للزبائن</label>'+
        '<div class="actions"><button class="btn gold" type="submit">'+(edit?'حفظ التعديل':'إضافة الخيار')+'</button>'+
        (edit?'<button class="btn outline" data-salad-action="cancel" type="button">إلغاء</button>':'')+'</div></form></section>'+
        '<section class="panel"><h2>السلاطات والإضافات ('+list.length+')</h2>'+
        '<p class="muted small">تأكد من الخيارات النموذجية اللي أضفناها لـ LAS VEGAS، واحذف أو عطّل أي إشي مش موجود.</p>'+
        (list.length?list.map(item=>'<div class="listcard"><div><b>'+esc(item.name_ar)+'</b><p class="small muted">'+esc(item.name_he||'')+' · '+(item.is_available?'✅ متوفر':'⛔ غير متوفر')+'</p></div><div class="actions"><button type="button" class="btn outline small" data-salad-action="edit" data-id="'+esc(item.id)+'">تعديل</button><button type="button" class="btn danger small" data-salad-action="delete" data-id="'+esc(item.id)+'">حذف</button></div></div>').join(''):'<div class="empty">أضف أول سلطة أو صوص</div>')+
        '</section></div><div id="salad-feedback"></div>';
      owner.list=list;
    }catch(err){container.innerHTML='<div class="banner error">تعذّر تحميل السلاطات: '+esc(err.message||err)+'</div>';}
  }
  function picker(item,bread,available,selected){
    if(!item||!Array.isArray(available))return '';
    const chosen=new Set(selected||[]);
    const displayName=pickLabel(item);
    return '<div class="choice-overlay" role="presentation"><section class="choice-modal salad-choice-modal" role="dialog" aria-modal="true" aria-labelledby="salad-choice-heading">'+
      '<button class="choice-close" type="button" data-act="cancel-salads" aria-label="Close">×</button>'+
      '<div class="choice-emblem">🥗</div><h2 id="salad-choice-heading">'+t('شو بتحب نحطلك؟','מה תרצו להוסיף?','What would you like inside?')+'</h2>'+
      '<p class="muted">'+esc(displayName)+(bread?' · '+esc(bread==='wrap'?t('لفة','לאפה','Wrap'):t('بجيت','בגט','Baguette')):'')+'</p>'+
      '<p class="small muted">'+t('اختار السلاطات اللي بتحبها، أو كمّل بدون سلاطات. لحد 8 اختيارات.','בחרו עד 8 תוספות, או המשיכו ללא תוספות.','Choose up to 8 toppings, or continue with none.')+'</p>'+
      '<div class="salad-choices">'+available.filter(o=>o.is_available).map(o=>'<button type="button" class="salad-choice '+(chosen.has(o.id)?'selected':'')+'" aria-pressed="'+chosen.has(o.id)+'" data-act="toggle-salad" data-id="'+esc(o.id)+'"><span>'+(chosen.has(o.id)?'✓':'＋')+'</span><b>'+esc(pickLabel(o))+'</b></button>').join('')+'</div>'+
      '<p class="small muted">'+t('المحدد: ','נבחרו: ','Selected: ')+chosen.size+'</p>'+
      '<button class="btn gold block" type="button" data-act="confirm-salads">'+t('أضف الوجبة للسلة','הוספה לסל','Add to cart')+'</button>'+
      '<button class="btn outline block" type="button" data-act="no-salads">'+t('بدون سلاطات','בלי סלטים','Without salads')+'</button>'+
      '</section></div>';
  }
  document.addEventListener('submit',async event=>{
    const form=event.target.closest('form[data-tafrivo-salad-form]');if(!form)return;
    event.preventDefault();
    if(!owner.restaurant?.id)return;
    const F=new FormData(form),g=k=>String(F.get(k)||'').trim();
    const button=form.querySelector('[type=submit]');if(button)button.disabled=true;
    try{
      const row={restaurant_id:owner.restaurant.id,name_ar:g('name_ar'),name_he:g('name_he'),name_en:g('name_en'),is_available:F.has('is_available')};
      if(owner.editing)need(await db.from('restaurant_salad_options').update(row).eq('id',owner.editing).eq('restaurant_id',owner.restaurant.id).select('id').single());
      else need(await db.from('restaurant_salad_options').insert({...row,sort_order:owner.list?.length||0}).select('id').single());
      owner.editing=null;
      await renderOwner(owner.container,owner.restaurant);
    }catch(e){alert(e.message||e);}finally{if(button)button.disabled=false;}
  });
  document.addEventListener('click',async event=>{
    const button=event.target.closest('[data-salad-action]');if(!button||!owner.restaurant||!owner.container)return;
    event.preventDefault();
    const action=button.dataset.saladAction;
    if(action==='cancel'){owner.editing=null;await renderOwner(owner.container,owner.restaurant);return;}
    if(action==='edit'){owner.editing=button.dataset.id;await renderOwner(owner.container,owner.restaurant);return;}
    if(action==='delete'){
      const row=owner.list?.find(x=>x.id===button.dataset.id);
      if(!row||!confirm('حذف «'+row.name_ar+'» من قائمة السلاطات؟'))return;
      button.disabled=true;
      try{
        need(await db.from('restaurant_salad_options').delete().eq('id',row.id).eq('restaurant_id',owner.restaurant.id));
        owner.editing=null;await renderOwner(owner.container,owner.restaurant);
      }catch(e){button.disabled=false;alert(e.message||e);}
    }
  });
  window.TAFRIVO_SALADS={renderOwner,picker,pickLabel};
})();