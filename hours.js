/* TAFRIVO restaurant opening hours — local time in Asia/Jerusalem. */
(() => {
  'use strict';
  const TZ='Asia/Jerusalem';
  const weekdays=[
    ['الأحد','יום ראשון','Sunday'],
    ['الاثنين','יום שני','Monday'],
    ['الثلاثاء','יום שלישי','Tuesday'],
    ['الأربعاء','יום רביעי','Wednesday'],
    ['الخميس','יום חמישי','Thursday'],
    ['الجمعة','יום שישי','Friday'],
    ['السبت','שבת','Saturday']
  ];
  const shortWeek=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const validTime=v=>typeof v==='string'&&/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(v);
  const minutes=v=>Number(v.slice(0,2))*60+Number(v.slice(3,5));
  const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
  const language=()=>document.documentElement.lang==='he'?'he':document.documentElement.lang==='en'?'en':'ar';
  const tr=(ar,he,en)=>language()==='he'?he:language()==='en'?en:ar;
  const dayName=index=>weekdays[index][language()==='he'?1:language()==='en'?2:0];
  function getDayTime(date=new Date()){
    const parts=new Intl.DateTimeFormat('en-US',{timeZone:TZ,weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date);
    const f=k=>parts.find(v=>v.type===k)?.value||'';
    return {day:shortWeek.indexOf(f('weekday')),minute:Number(f('hour'))*60+Number(f('minute'))};
  }
  function isValid(schedule){
    return Array.isArray(schedule)&&schedule.length===7&&schedule.every(day=>
      day&&typeof day==='object'&&typeof day.closed==='boolean'&&
      (day.closed||(validTime(day.open)&&validTime(day.close)&&day.open!==day.close))
    );
  }
  function evaluate(schedule,date=new Date()){
    if(!isValid(schedule))return {configured:false,open:true};
    const {day,minute}=getDayTime(date);
    if(day<0)return {configured:true,open:false};
    const current=schedule[day],prev=schedule[(day+6)%7];
    const overnight=prev&&!prev.closed&&minutes(prev.close)<minutes(prev.open)&&minute<minutes(prev.close);
    if(overnight)return {configured:true,open:true,overnight:true,day,minute,closes:prev.close};
    const sameDay=current&&!current.closed&&minute>=minutes(current.open)&&
      (minutes(current.close)<minutes(current.open)||minute<minutes(current.close));
    if(sameDay)return {configured:true,open:true,overnight:false,day,minute,closes:current.close};
    let nextOpen=null;
    for(let offset=0;offset<=7;offset++){
      const d=(day+offset)%7,shift=schedule[d];
      if(shift.closed)continue;
      if(offset===0&&minute>=minutes(shift.open))continue;
      nextOpen={day:d,time:shift.open};
      break;
    }
    return {configured:true,open:false,day,minute,nextOpen};
  }
  function banner(schedule,date=new Date()){
    const s=evaluate(schedule,date);
    if(!s.configured)return '';
    const msg=s.open?tr('🟢 مفتوح الآن','🟢 פתוח עכשיו','🟢 Open now'):tr('🔴 مغلق الآن — الطلبات متوقفة','🔴 סגור כעת — אין הזמנות','🔴 Closed — ordering paused');
    const sub=s.open?tr('حتى ','עד ','Until ')+escapeHTML(s.closes||''):
      s.nextOpen?tr('يفتح ','פתיחה: ','Opens ')+escapeHTML(dayName(s.nextOpen.day))+' '+escapeHTML(s.nextOpen.time):'';
    const times=schedule.map((row,i)=>'<div class="hours-day"><span>'+escapeHTML(dayName(i))+'</span><b>'+(
      row.closed?tr('عطلة','סגור','Closed'):escapeHTML(row.open)+' – '+escapeHTML(row.close)+(minutes(row.close)<minutes(row.open)?' '+tr('(بعد منتصف الليل)','(למחרת)','(next day)'):'')
    )+'</b></div>').join('');
    return '<section class="restaurant-hours-banner '+(s.open?'is-open':'is-closed')+'"><div><strong>'+msg+'</strong><span class="small">'+sub+'</span></div>'+
      '<details><summary>'+tr('مواعيد العمل','שעות פתיחה','Opening hours')+'</summary><div class="hours-schedule">'+times+'</div></details></section>';
  }
  function editor(restaurant){
    const active=isValid(restaurant?.opening_hours);
    const sched=active?restaurant.opening_hours:Array.from({length:7},()=>({closed:false,open:'10:00',close:'22:00'}));
    return '<section class="hours-owner-editor"><h3>🕒 '+tr('ساعات العمل والطلبات','שעות פתיחה והזמנות','Opening hours & orders')+'</h3>'+
      '<p class="muted small">'+tr('حدّد ساعات كل يوم. إذا فعّلت الجدول، الزبون بشوف إذا المطعم مفتوح، وإرسال طلب واتساب بيتوقف خارج الساعات. الوقت حسب توقيت إسرائيل.','בחרו שעות לכל יום. כאשר הלוח פעיל, הזמנות WhatsApp נעצרות מחוץ לשעות.','Set hours for every day. When enabled, WhatsApp checkout is paused outside these hours. Times are in Israel local time.')+'</p>'+
      '<label class="hours-toggle"><input type="checkbox" name="hours_enabled" '+(active?'checked':'')+'> '+tr('تفعيل ساعات العمل وتنظيم استقبال الطلبات','הפעלת שעות הפעילות','Enable opening hours & order scheduling')+'</label>'+
      '<div class="hours-owner-days">'+sched.map((d,i)=>
        '<div class="hours-owner-day"><strong>'+escapeHTML(dayName(i))+'</strong>'+
        '<label><input type="checkbox" name="hours_closed_'+i+'" '+(d.closed?'checked':'')+'> '+tr('عطلة','סגור','Closed')+'</label>'+
        '<label>'+tr('من','מ-','From')+' <input type="time" name="hours_open_'+i+'" value="'+escapeHTML(d.open||'10:00')+'" /></label>'+
        '<label>'+tr('إلى','עד','To')+' <input type="time" name="hours_close_'+i+'" value="'+escapeHTML(d.close||'22:00')+'" /></label></div>'
      ).join('')+'</div>'+
      '<p class="hint">'+tr('إذا الإغلاق 00:30 والفتح 10:00، بتظل الوردية مفتوحة لغاية 12:30 بعد منتصف الليل. اليوم المعطّل ما بتبلّش فيه وردية جديدة.','סיום ב-00:30 פירושו אחרי חצות, ביום הבא.','A closing time of 00:30 means half past midnight the next day. A closed day starts no new shift.')+'</p></section>';
  }
  function fromForm(formData){
    if(!formData.has('hours_enabled'))return null;
    const out=weekdays.map((_,i)=>{
      if(formData.has('hours_closed_'+i))return {closed:true};
      const open=String(formData.get('hours_open_'+i)||'').trim();
      const close=String(formData.get('hours_close_'+i)||'').trim();
      if(!validTime(open)||!validTime(close)||open===close)
        throw Error(tr('ساعات غير صحيحة ليوم '+dayName(i)+' — لازم وقت البداية والنهاية يكونوا مختلفين.','שעות לא תקינות: '+dayName(i),'Invalid opening/closing times for '+dayName(i)));
      return {closed:false,open,close};
    });
    if(out.every(v=>v.closed))return out; // An intentionally closed entire week is allowed.
    if(!isValid(out))throw Error('Invalid opening hours');
    return out;
  }
  window.TAFRIVO_HOURS={evaluate,isValid,getDayTime,banner,editor,fromForm};
})();