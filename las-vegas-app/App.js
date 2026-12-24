import React,{useState,useEffect,useMemo,useRef,memo} from 'react';
import {View,Text,Image,TextInput,Pressable,ScrollView,StyleSheet,ActivityIndicator,Alert,Linking,StatusBar,Modal,AppState,Platform,BackHandler,useWindowDimensions} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {createMenuCache} from './menu-cache.mjs';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import {menu,rpc,food,money,phone,SITE,SLUG} from './api';
import {categoryKind,categoryImage} from './menu-presentation.mjs';
import {MAX_SALADS,MAX_QUANTITY,cartKey,cartRows,reconcileCart,fitsPager,mergeCartVariant,openingStatus,validWeek} from './order-utils.mjs';

const copy={
ar:{menu:'المنيو',fav:'المفضلة',cart:'السلة',club:'نادي الزبائن',search:'ابحث عن وجبتك',all:'الكل',add:'إضافة',sold:'نفدت',empty:'لا توجد أصناف',total:'المجموع',table:'على الطاولة',takeaway:'استلام من المطعم',number:'رقم الطاولة',note:'ملاحظات الطلب',send:'إرسال عبر واتساب',hint:'اضغط إرسال في واتساب حتى يصل الطلب للمطعم.',bread:'اختار نوع الخبز',wrap:'لفة',baguette:'بجيت',retry:'إعادة المحاولة',error:'تعذر تحميل البيانات أو إتمام العملية. حاول مرة ثانية.',track:'متابعة آخر طلب',choose:'اختار طريقة الطلب ورقم الطاولة إذا لزم.',changed:'تغيّر المنيو. راجع السلة والأسعار قبل الإرسال.',emptyCart:'سلتك فارغة',waiting:'بانتظار تأكيد المطعم',accepted:'تم قبول الطلب',preparing:'جاري التحضير',ready:'طلبك جاهز',collected:'تم التسليم',cancelled:'تم الإلغاء',unknown:'الحالة غير معروفة',refresh:'تحديث',clear:'مسح السلة',customize:'تعديل الوجبة',salads:'السلاطات والإضافات',saladQuestion:'شو بتحب نحطلك؟',noSalads:'بدون سلاطات',selected:'المحدد',save:'حفظ التعديل',confirm:'إضافة للسلة',cancel:'إلغاء',edit:'✏️ تعديل',openNow:'🟢 مفتوح الآن',closedNow:'🔴 المطعم مغلق حاليًا — الطلبات متوقفة',openingHours:'ساعات العمل',closes:'لغاية',opens:'بفتح',closedDay:'عطلة',nextDay:'اليوم التالي',closedCheckout:'المطعم مسكّر حاليًا. تقدر تتصفح المنيو وتطلب لما يفتح.',maxSalads:'الحد الأقصى 8 اختيارات',cartEdited:'تم تحديث الوجبة',none:'بدون إضافات'},
he:{menu:'תפריט',fav:'מועדפים',cart:'סל',club:'מועדון לקוחות',search:'חיפוש מנה',all:'הכל',add:'הוספה',sold:'אזל',empty:'אין מנות',total:'סה״כ',table:'ישיבה במסעדה',takeaway:'איסוף עצמי',number:'מספר שולחן',note:'הערות להזמנה',send:'שליחה בוואטסאפ',hint:'יש ללחוץ על שליחה בוואטסאפ כדי להעביר את ההזמנה למסעדה.',bread:'בחרו סוג לחם',wrap:'לאפה',baguette:'בגט',retry:'נסו שוב',error:'לא ניתן להשלים את הפעולה. נסו שוב.',track:'מעקב הזמנה אחרונה',choose:'בחרו סוג הזמנה ומספר שולחן לפי הצורך.',changed:'התפריט השתנה. בדקו את הסל והמחירים.',emptyCart:'הסל ריק',waiting:'ממתין לאישור',accepted:'התקבלה',preparing:'בהכנה',ready:'מוכנה',collected:'נמסרה',cancelled:'בוטלה',unknown:'מצב לא ידוע',refresh:'רענון',clear:'ריקון סל',customize:'עריכת המנה',salads:'סלטים ותוספות',saladQuestion:'מה תרצו להוסיף?',noSalads:'ללא סלטים',selected:'נבחרו',save:'שמירת שינויים',confirm:'הוספה לסל',cancel:'ביטול',edit:'✏️ עריכה',openNow:'🟢 פתוח עכשיו',closedNow:'🔴 המסעדה סגורה — הזמנות מושהות',openingHours:'שעות פתיחה',closes:'עד',opens:'נפתח',closedDay:'סגור',nextDay:'למחרת',closedCheckout:'המסעדה סגורה כרגע. אפשר לעיין בתפריט ולהזמין בשעות הפעילות.',maxSalads:'מקסימום 8 תוספות',cartEdited:'המנה עודכנה',none:'ללא תוספות'},
en:{menu:'Menu',fav:'Favorites',cart:'Cart',club:'Loyalty club',search:'Find your favorite dish',all:'All',add:'Add',sold:'Sold out',empty:'No items',total:'Total',table:'Dine in',takeaway:'Pickup',number:'Table number',note:'Order notes',send:'Send via WhatsApp',hint:'Press Send in WhatsApp to deliver your order to the restaurant.',bread:'Choose bread',wrap:'Wrap',baguette:'Baguette',retry:'Try again',error:'Could not complete the request. Try again.',track:'Track last order',choose:'Choose an order type and enter a table number if needed.',changed:'The menu changed. Review your cart and prices before sending.',emptyCart:'Your cart is empty',waiting:'Awaiting confirmation',accepted:'Accepted',preparing:'Preparing',ready:'Ready',collected:'Collected',cancelled:'Cancelled',unknown:'Unknown status',refresh:'Refresh',clear:'Clear cart',customize:'Customize meal',salads:'Salads & toppings',saladQuestion:'What would you like inside?',noSalads:'No salads',selected:'Selected',save:'Save changes',confirm:'Add to cart',cancel:'Cancel',edit:'✏️ Edit',openNow:'🟢 Open now',closedNow:'🔴 Closed — ordering paused',openingHours:'Opening hours',closes:'Until',opens:'Opens',closedDay:'Closed',nextDay:'next day',closedCheckout:'The restaurant is currently closed. You can browse and order when it opens.',maxSalads:'Maximum 8 toppings',cartEdited:'Meal updated',none:'No toppings'}
};
Object.assign(copy.ar,{privacy:'الخصوصية',support:'تواصل معنا',readyOpt:'أخبرني على واتساب عندما يجهز الطلب (اختياري)',readyNumber:'رقم واتساب الخاص بك',readyPrivacy:'يُستخدم رقمك فقط لإبلاغك بجاهزية هذا الطلب، وليس للتسويق. الإرسال يتم بواسطة المطعم.',invalidNumber:'أدخل رقم واتساب صالحاً أو ألغِ اختيار الإشعار.',pagerLimit:'الطلب كبير لنظام المتابعة: حتى 12 صنفاً مختلفاً، 20 من كل صنف، 40 قطعة و₪3000 إجمالاً.',quantityLimit:'الحد الأقصى 99 للوجبة الواحدة.',draftWaiting:'إذا لم ترسل الرسالة بعد، أرسلها على واتساب ثم انتظر تأكيد المطعم.'});
Object.assign(copy.he,{privacy:'פרטיות',support:'יצירת קשר',readyOpt:'עדכנו אותי בוואטסאפ כשההזמנה מוכנה (רשות)',readyNumber:'מספר הוואטסאפ שלכם',readyPrivacy:'המספר משמש רק לעדכון על מוכנות ההזמנה, ולא לשיווק. ההודעה נשלחת על ידי המסעדה.',invalidNumber:'הזינו מספר וואטסאפ תקין או בטלו את העדכון.',pagerLimit:'ההזמנה גדולה מדי למעקב: עד 12 סוגי פריטים, 20 מכל סוג, 40 פריטים ו-₪3000 בסך הכול.',quantityLimit:'עד 99 יחידות למנה.',draftWaiting:'אם עדיין לא שלחתם את ההודעה, שלחו אותה בוואטסאפ והמתינו לאישור המסעדה.'});
Object.assign(copy.en,{privacy:'Privacy',support:'Contact us',readyOpt:'Notify me via WhatsApp when ready (optional)',readyNumber:'Your WhatsApp number',readyPrivacy:'Your number is used only for this order’s ready update, not marketing. The restaurant sends the message.',invalidNumber:'Enter a valid WhatsApp number or turn off the notification.',pagerLimit:'Order exceeds tracking limits: 12 variants, 20 per variant, 40 items and ₪3000 total.',quantityLimit:'Maximum 99 per meal.',draftWaiting:'If you have not sent your message yet, send it in WhatsApp and wait for the restaurant to confirm.'});
Object.assign(copy.ar,{settings:'الإعدادات',clearLocal:'مسح البيانات المحفوظة',clearLocalTitle:'حذف البيانات المحلية؟',clearLocalMessage:'سيتم حذف المفضلة واللغة والسلة ومرجع التتبع من جهازك فقط. لن يتم حذف طلبات سبق إرسالها للمطعم.',clearLocalDone:'تم حذف البيانات المحلية',remove:'حذف'});
Object.assign(copy.he,{settings:'הגדרות',clearLocal:'מחיקת נתונים שמורים',clearLocalTitle:'למחוק נתונים מקומיים?',clearLocalMessage:'המועדפים, השפה, הסל ומזהה המעקב יימחקו מהמכשיר בלבד. הזמנות שנשלחו למסעדה לא יימחקו.',clearLocalDone:'הנתונים המקומיים נמחקו',remove:'מחיקה'});
Object.assign(copy.en,{settings:'Settings',clearLocal:'Clear saved data',clearLocalTitle:'Clear local data?',clearLocalMessage:'Favorites, language, cart and tracking details will be removed from this device only. Orders already sent to the restaurant will not be deleted.',clearLocalDone:'Local data cleared',remove:'Delete'});
Object.assign(copy.ar,{previewOrder:'معاينة فقط — إرسال الطلب من التطبيق',categories:'أقسام المنيو',backCategories:'كل الأقسام',results:'نتائج البحث',viewCart:'عرض السلة',clearSearch:'مسح البحث',favoriteAdd:'إضافة للمفضلة',favoriteRemove:'إزالة من المفضلة'});
Object.assign(copy.he,{previewOrder:'תצוגה מקדימה — הזמנה באפליקציה',categories:'קטגוריות התפריט',backCategories:'כל הקטגוריות',results:'תוצאות חיפוש',viewCart:'לצפייה בסל',clearSearch:'ניקוי חיפוש',favoriteAdd:'הוספה למועדפים',favoriteRemove:'הסרה ממועדפים'});
Object.assign(copy.en,{previewOrder:'Preview only — order in the app',categories:'Menu categories',backCategories:'All categories',results:'Search results',viewCart:'View cart',clearSearch:'Clear search',favoriteAdd:'Add to favorites',favoriteRemove:'Remove from favorites'});
const gold='#dbb66e', bg='#f7f5ee', panel='#ffffff', muted='#6e776f', ink='#173e30';
const menuCache=createMenuCache(AsyncStorage);
const CategoryPhoto=memo(function CategoryPhoto({category,items}){
 const uri=categoryImage(category,items),[failed,setFailed]=useState(false),[size,setSize]=useState({width:0,height:0});
 useEffect(()=>setFailed(false),[uri]);
 const positions={grill:[0,0],salad:[1,0],sides:[2,0],steak:[0,1],drinks:[1,1],coffee:[2,1],dessert:[0,2],burger:[1,2],wrap:[2,2]},pos=positions[categoryKind(category)];
 return <View pointerEvents="none" style={s.categoryPhoto} onLayout={e=>setSize(e.nativeEvent.layout)}>
 {(!uri||failed)&&pos&&size.width>0&&<Image source={require('./assets/category-photos.webp')} style={{position:'absolute',width:size.width*3,height:size.height*3,left:-pos[0]*size.width,top:-pos[1]*size.height}} resizeMode="stretch"/>}
 {uri&&!failed&&<Image source={{uri}} onError={()=>setFailed(true)} resizeMode="cover" style={s.cover}/>}
 </View>;
});
const MealPhoto=memo(function MealPhoto({uri}){const [failed,setFailed]=useState(false);useEffect(()=>setFailed(false),[uri]);return uri&&!failed?<Image source={{uri}} onError={()=>setFailed(true)} style={s.foodImage}/>:null;});

function Btn({label,onPress,active=false,disabled=false,testID}){return <Pressable testID={testID} accessibilityRole="button" accessibilityState={{selected:active,disabled}} disabled={disabled} onPress={onPress} style={[s.btn,active&&s.gold,disabled&&{opacity:.45}]}><Text style={[s.btnText,active&&{color:ink}]}>{label}</Text></Pressable>}
function Screen(){
 const [lang,setLang]=useState('ar'),[data,setData]=useState(null),[error,setError]=useState(false),[loading,setLoading]=useState(true),[page,setPage]=useState('menu'),[cat,setCat]=useState('all'),[query,setQuery]=useState(''),[favorites,setFavorites]=useState([]),[cart,setCart]=useState({}),[kind,setKind]=useState(''),[table,setTable]=useState(''),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[track,setTrack]=useState(null),[status,setStatus]=useState('unknown'),[customize,setCustomize]=useState(null),[showHours,setShowHours]=useState(false),[clock,setClock]=useState(new Date()),[readyConsent,setReadyConsent]=useState(false),[readyNumber,setReadyNumber]=useState('');
 const [syncing,setSyncing]=useState(false),[refreshError,setRefreshError]=useState(false),[visibleCount,setVisibleCount]=useState(12);
 const dataRef=useRef(data),cartRef=useRef(cart),loadLock=useRef(false);dataRef.current=data;cartRef.current=cart;
 const requestLock=useRef(false), draft=useRef(null), scrollRef=useRef(null);
 const t=copy[lang],rtl=lang!=='en',align={textAlign:rtl?'right':'left'},flow={flexDirection:rtl?'row-reverse':'row'};
 const {width,fontScale}=useWindowDimensions(),columns=width<350||fontScale>1.35?1:width>=760?3:2;
 const tileWidth=(Math.min(width,960)-32-12*(columns-1))/columns;
 const load=async()=>{
  if(requestLock.current||loadLock.current)return;loadLock.current=true;
  setSyncing(true);setRefreshError(false);if(!dataRef.current)setLoading(true);setError(false);
  try{const fresh=await menu(),checked=reconcileCart(cartRef.current,dataRef.current,fresh);setData(fresh);setCart(checked.cart);menuCache.write(fresh).catch(()=>{});if(checked.changed){draft.current=null;Alert.alert(t.changed)}}
  catch(e){if(e.unavailable){setData(null);dataRef.current=null;menuCache.clear().catch(()=>{});setError(true)}else if(dataRef.current)setRefreshError(true);else setError(true)}
  finally{loadLock.current=false;setSyncing(false);setLoading(false)}
 };
 useEffect(()=>{let active=true;menuCache.read().then(cached=>{if(!active)return;if(cached){dataRef.current=cached;setData(cached);setLoading(false)}load()});
 SecureStore.getItemAsync('lv-lang').then(x=>{if(copy[x])setLang(x)}).catch(()=>{}); SecureStore.getItemAsync('lv-favorites').then(x=>{if(x){try{const v=JSON.parse(x);if(Array.isArray(v))setFavorites(v)}catch{}}}).catch(()=>{});SecureStore.getItemAsync('lv-tracking').then(x=>{if(x){try{const v=JSON.parse(x);if(v?.ref&&v?.token)setTrack(v)}catch{}}}).catch(()=>{});return()=>{active=false};},[]);
 const refreshTrack=async()=>{if(!track)return;try{const v=await rpc('pager_get_tracking',{p_client_ref:track.ref,p_token:track.token});setStatus(v?.found?v.status:'waiting')}catch{setStatus('unknown')}};
 useEffect(()=>{if(!track||page!=='track')return;refreshTrack();const timer=setInterval(refreshTrack,12000);return()=>clearInterval(timer)},[track,page]);
 useEffect(()=>{
   const timer=setInterval(()=>setClock(new Date()),30000);
   const sub=AppState.addEventListener('change',status=>{if(status==='active')setClock(new Date())});
   return()=>{clearInterval(timer);sub?.remove()};
 },[]);
 const items=data?.items||[];
 const lines=cartRows(cart,items,data?.salads||[]);
 const hours=openingStatus(data?.restaurant?.opening_hours,clock);
 const currentCustomItem=items.find(x=>x.id===customize?.itemId);
 const total=lines.reduce((a,x)=>a+Number(x.item.price_ils)*x.q,0), count=lines.reduce((a,x)=>a+x.q,0);
 const filtered=useMemo(()=>items.filter(x=>(page!=='fav'||favorites.includes(x.id))&&(page==='fav'||cat==='all'||x.category_id===cat)&&(!query||[food(x,'name',lang),x.name_ar,x.name_he,x.name_en,...['name_ar','name_he','name_en'].map(k=>data?.categories?.find(c=>c.id===x.category_id)?.[k])].some(v=>String(v||'').toLowerCase().includes(query.trim().toLowerCase())))),[data,page,favorites,cat,query,lang]);
 useEffect(()=>setVisibleCount(12),[page,cat,query]);
 const selectedCategory=data?.categories?.find(x=>x.id===cat);
 const showCategories=page==='menu'&&cat==='all'&&!query.trim();
 const chooseCategory=id=>{setCat(id);setQuery('');scrollRef.current?.scrollTo({y:0,animated:false})};
 useEffect(()=>{if(data&&cat!=='all'&&!data.categories.some(x=>x.id===cat))setCat('all')},[data,cat]);
 useEffect(()=>{const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(customize){setCustomize(null);return true}if(page!=='menu'){setPage('menu');return true}if(cat!=='all'||query){chooseCategory('all');return true}return false});return()=>sub.remove()},[page,cat,query,customize]);
 const toggleFav=id=>{const next=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];setFavorites(next);SecureStore.setItemAsync('lv-favorites',JSON.stringify(next)).catch(()=>{})};
 const change=(key,delta)=>setCart(prev=>{const next={...prev},v=Math.max(0,Math.min(MAX_QUANTITY,(next[key]||0)+delta));if(v)next[key]=v;else delete next[key];return next});
 const openCustomizer=(item,row=null)=>{
   if(!item?.is_available)return;
   setCustomize({itemId:item.id,editKey:row?.key||null,bread:row?.option||'',saladIds:(row?.saladIds||[]).filter(id=>(data?.salads||[]).some(x=>x.id===id&&x.is_available))});
 };
 const add=item=>{
   if(!item?.is_available)return;
   if(item.bread_choices_enabled||item.salad_choices_enabled)openCustomizer(item);
   else change(item.id,1);
 };
 const toggleSalad=id=>setCustomize(previous=>{
   if(!previous)return previous;
   const before=previous.saladIds||[];
   if(before.includes(id))return {...previous,saladIds:before.filter(x=>x!==id)};
   if(before.length>=MAX_SALADS){Alert.alert(t.maxSalads);return previous;}
   return {...previous,saladIds:[...before,id]};
 });
 const saveCustomization=()=>{
   if(!customize||!currentCustomItem?.is_available||requestLock.current)return;
   if(currentCustomItem.bread_choices_enabled&&!['wrap','baguette'].includes(customize.bread)){
     Alert.alert(t.bread);return;
   }
   const saladIds=currentCustomItem.salad_choices_enabled?customize.saladIds.filter(id=>(data?.salads||[]).some(x=>x.id===id&&x.is_available)):[];
   const newKey=cartKey(currentCustomItem.id,currentCustomItem.bread_choices_enabled?customize.bread:'',saladIds);
   if(customize.editKey){if(customize.editKey!==newKey&&(cart[customize.editKey]||0)+(cart[newKey]||0)>MAX_QUANTITY){Alert.alert(t.quantityLimit);return}setCart(previous=>mergeCartVariant(previous,customize.editKey,newKey));}
   else change(newKey,1);
   setCustomize(null);
 };
 const dayNames={ar:['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'],he:['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'],en:['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']};
 const saladText=row=>(row.salads||[]).length?row.salads.map(x=>food(x,'name',lang)).join('، '):t.noSalads;
 const hoursView=()=>{
   if(!hours.configured)return null;
   return <View style={[s.hoursCard,!hours.open&&s.hoursClosed]}>
     <Pressable accessibilityRole="button" accessibilityState={{expanded:showHours}} onPress={()=>setShowHours(x=>!x)} style={[s.hoursToggle,flow]}>
       <View style={{flex:1,gap:3}}><Text style={[s.hoursHeadline,align]}>{hours.open?t.openNow:t.closedNow}</Text>
       {hours.open&&<Text style={[s.body,align]}>{t.closes} {hours.closes}</Text>}
       {!hours.open&&hours.next&&<Text style={[s.body,align]}>{t.opens} {dayNames[lang][hours.next.day]} {hours.next.open}</Text>}</View>
       <Text style={s.hoursLink}>{t.openingHours} {showHours?'−':'＋'}</Text>
     </Pressable>
     {showHours&&validWeek(data?.restaurant?.opening_hours)&&data.restaurant.opening_hours.map((d,i)=>
       <View style={[s.hoursLine,flow]} key={i}><Text style={s.body}>{dayNames[lang][i]}</Text><Text style={s.body}>{d.closed?t.closedDay:d.open+' – '+d.close+(d.close<d.open?' ('+t.nextDay+')':'')}</Text></View>
     )}
   </View>;
 };
 const external=async url=>{try{await Linking.openURL(url)}catch{Alert.alert(t.error)}};
 const clearLocal=()=>{
  if(requestLock.current)return;
  Alert.alert(t.clearLocalTitle,t.clearLocalMessage,[{text:t.cancel,style:'cancel'},{text:t.remove,style:'destructive',onPress:async()=>{
   try{
    await menuCache.clear();
    await Promise.all(['lv-lang','lv-favorites','lv-tracking'].map(key=>SecureStore.deleteItemAsync(key)));
    setFavorites([]);setTrack(null);setStatus('unknown');setCart({});setKind('');setTable('');setNote('');setReadyConsent(false);setReadyNumber('');setCustomize(null);draft.current=null;setLang('ar');setPage('menu');setQuery('');setCat('all');
    Alert.alert(t.clearLocalDone);
   }catch{Alert.alert(t.error)}
  }}]);
 };
 const checkout=async()=>{
  if(requestLock.current||!lines.length)return;
  if(!openingStatus(data?.restaurant?.opening_hours,new Date()).open){Alert.alert(t.closedCheckout);setClock(new Date());return;}
  if(!['table','takeaway'].includes(kind)||(kind==='table'&&!table.trim())){Alert.alert(t.choose);return}
  requestLock.current=true;setBusy(true);
  try{
   const fresh=await menu(),checked=reconcileCart(cart,data,fresh);setData(fresh);setCart(checked.cart);setClock(new Date());
   if(checked.changed){draft.current=null;Alert.alert(t.changed);return;}
   if(!openingStatus(fresh.restaurant.opening_hours,new Date()).open){Alert.alert(t.closedCheckout);return;}
   if(data.pager!==fresh.pager){draft.current=null;Alert.alert(t.changed);return;}
   const p=phone(fresh.restaurant.public_phone);if(!p)throw new Error('Invalid phone');
   const body=['طلب جديد من LAS VEGAS',kind==='table'?'على الطاولة — '+table.trim():'تيك أواي — استلام من المطعم',...lines.flatMap(x=>[x.q+' × '+food(x.item,'name',lang)+(x.option?' ('+t[x.option]+')':'')+' — '+money(Number(x.item.price_ils)*x.q),...(x.item.salad_choices_enabled?['🥗 '+(x.salads.length?saladText(x):t.noSalads)]:[])]),'المجموع: '+money(total),note.trim()?'ملاحظات: '+note.trim():''].filter(Boolean);
   if(fresh.pager){
    if(!fitsPager(lines)){Alert.alert(t.pagerLimit);return}
    const readyPhone=readyConsent?phone(readyNumber):null;
    if(readyConsent&&!readyPhone){Alert.alert(t.invalidNumber);return;}
    const fields={restaurant_id:fresh.restaurant.id,kind,table:kind==='table'?table.trim():'',note:note.trim(),lang,...(readyConsent?{ready_whatsapp_consent:true,ready_whatsapp:readyPhone}:{}),lines:lines.map(x=>({id:x.item.id,qty:x.q,option:x.option,salads:x.saladIds}))};
    const fingerprint=JSON.stringify(fields);let pending=draft.current;
    if(!pending||pending.fingerprint!==fingerprint||Date.now()-pending.payload.issued_at>8*60*1000){pending={fingerprint,payload:{...fields,client_ref:Crypto.randomUUID(),issued_at:Date.now()},token:Array.from(await Crypto.getRandomBytesAsync(32),b=>b.toString(16).padStart(2,'0')).join('')};draft.current=pending}
    const result=await rpc('pager_prepare_short_order',{p_payload:pending.payload,p_token:pending.token});
    if(!/^[0-9A-F]{16}$/.test(String(result?.code||'')))throw new Error('Invalid order code');
    const record={ref:pending.payload.client_ref,token:pending.token};setTrack(record);await SecureStore.setItemAsync('lv-tracking',JSON.stringify(record)).catch(()=>{});
    body.push('TAFRIVO SMART PAGER','كود التأكيد: '+result.code,'لصاحب المطعم فقط — بعد وصول الطلب والتحقق منه:',SITE+'pager/confirm/'+result.code);
   }
   await Linking.openURL('https://wa.me/'+p+'?text='+encodeURIComponent(body.join('\n')));
  }catch{Alert.alert(t.error)}finally{requestLock.current=false;setBusy(false)}
 };
 const switchPage=x=>{if(requestLock.current)return;setPage(x);setQuery('');if(x==='menu')setCat('all');scrollRef.current?.scrollTo({y:0,animated:false})};
 return <SafeAreaView style={s.safe}><StatusBar barStyle="dark-content"/><View style={s.header}><Text style={s.wordmark}>LAS VEGAS</Text><View style={s.row}>{['ar','he','en'].map(x=><Pressable key={x} testID={'lang-'+x} accessibilityRole="button" accessibilityState={{selected:lang===x,disabled:busy}} disabled={busy} onPress={()=>{setLang(x);SecureStore.setItemAsync('lv-lang',x).catch(()=>{})}}><Text style={[s.language,lang===x&&{color:gold}]}>{x.toUpperCase()}</Text></Pressable>)}</View></View>
 {loading?<View style={s.center}><ActivityIndicator color={gold} size="large"/></View>:error||!data?<View style={s.center}><Text style={s.body}>{t.error}</Text><Btn label={t.retry} onPress={load}/></View>:<ScrollView ref={scrollRef} style={s.main} contentContainerStyle={{paddingBottom:28}} keyboardShouldPersistTaps="handled">
 {refreshError&&<Text style={[s.body,align,{paddingVertical:10}]}>{lang==='ar'?'تعذر التحديث؛ نعرض آخر منيو محفوظ. أعد المحاولة قبل الطلب.':lang==='he'?'לא ניתן לרענן; מוצג התפריט השמור. נסו שוב לפני ההזמנה.':'Could not refresh; showing the saved menu. Retry before ordering.'}</Text>}
 {(page==='menu'||page==='fav')&&<>
 {showCategories&&<><View style={s.hero} testID="restaurant-hero">{data.restaurant.cover_url&&<Image source={{uri:data.restaurant.cover_url}} style={s.cover}/>}<View style={s.overlay}/><View style={[s.heroContent,{alignItems:rtl?'flex-end':'flex-start'}]}>{data.restaurant.logo_url&&<Image source={{uri:data.restaurant.logo_url}} style={s.logo}/>}<Text style={s.heroTitle}>{data.restaurant.name}</Text><Text style={[s.heroDescription,align]}>{data.restaurant.description||''}</Text></View></View>{hoursView()}
 {(data.loyalty||track)&&<View style={[s.row,flow]}>{data.loyalty&&<Btn label={t.club} onPress={()=>external(SITE+'loyalty/join/'+SLUG)}/>}{track&&<Btn label={t.track} onPress={()=>switchPage('track')}/>}</View>}</>}
 {page==='menu'&&cat!=='all'&&<Pressable testID="back-categories" accessibilityRole="button" onPress={()=>chooseCategory('all')} style={[s.backLink,flow]}><Text style={s.backArrow}>{rtl?'→':'←'}</Text><Text style={s.backText}>{t.backCategories}</Text></Pressable>}
 <View style={[s.searchBar,flow]}><TextInput testID="menu-search" value={query} onChangeText={setQuery} placeholder={t.search} placeholderTextColor={muted} style={[s.searchInput,align]}/>{!!query&&<Pressable testID="clear-search" accessibilityRole="button" accessibilityLabel={t.clearSearch} onPress={()=>setQuery('')} style={s.searchClear}><Text style={s.backArrow}>×</Text></Pressable>}</View>
 <View style={[s.sectionHeading,flow]}><Text style={[s.sectionTitle,align]}>{page==='fav'?t.fav:showCategories?t.categories:query.trim()?t.results:food(selectedCategory,'name',lang)}</Text>{showCategories&&<Pressable accessibilityRole="button" accessibilityLabel={t.refresh} onPress={load} style={s.refreshButton}>{syncing?<ActivityIndicator color={ink}/>:<Text style={s.refreshText}>↻</Text>}</Pressable>}</View>
 {showCategories?<View testID="category-grid" style={[s.categoryGrid,flow]}>{data.categories.map(c=><Pressable key={c.id} testID={'category-'+c.id} accessibilityRole="button" accessibilityLabel={food(c,'name',lang)} onPress={()=>chooseCategory(c.id)} style={({pressed})=>[s.categoryTile,{width:tileWidth,minHeight:tileWidth,opacity:pressed?.85:1,transform:[{scale:pressed?.98:1}]}]}>
 <CategoryPhoto category={c} items={items}/><View style={s.categoryShade}/><View style={[s.categoryArrow,rtl?{left:12}:{right:12}]}><Text style={s.categoryArrowText}>{rtl?'‹':'›'}</Text></View><View style={s.categoryCaption}><Text style={[s.categoryName,align]}>{food(c,'name',lang)}</Text></View>
 </Pressable>)}{!data.categories.length&&<Text style={s.body}>{t.empty}</Text>}</View>:<>
 {!filtered.length&&<View style={s.emptyState}><Text style={[s.body,align]}>{t.empty}</Text></View>}
 <View style={[s.mealGrid,flow]}>{filtered.slice(0,visibleCount).map(x=><View key={x.id} style={[s.item,{width:tileWidth}]}><MealPhoto uri={x.image_url}/><View style={s.mealBody}><Text style={[s.itemTitle,align]}>{food(x,'name',lang)}</Text>{!!food(x,'description',lang)&&<Text style={[s.body,align]} numberOfLines={3}>{food(x,'description',lang)}</Text>}<View style={{flex:1}}/><View style={[s.mealPriceRow,flow]}><Text style={s.price}>{money(x.price_ils)}</Text><Pressable testID={'favorite-'+x.id} accessibilityRole="button" accessibilityLabel={favorites.includes(x.id)?t.favoriteRemove:t.favoriteAdd} accessibilityState={{selected:favorites.includes(x.id)}} onPress={()=>toggleFav(x.id)} style={s.favoriteButton}><Text style={[s.heart,favorites.includes(x.id)&&{color:'#b84c49'}]}>{favorites.includes(x.id)?'♥':'♡'}</Text></Pressable></View><Btn testID={'add-'+x.id} label={x.is_available?'＋ '+t.add:t.sold} active disabled={!x.is_available} onPress={()=>add(x)}/></View></View>)}</View>{filtered.length>visibleCount&&<View style={{marginTop:16}}><Btn label={lang==='ar'?'عرض المزيد':lang==='he'?'הצגת עוד':'Show more'} onPress={()=>setVisibleCount(n=>n+12)}/></View>}
 </>}
 </>}
 {page==='cart'&&<><Text style={[s.heading,align]}>{t.cart}</Text>{hoursView()}{!lines.length?<Text style={s.body}>{t.emptyCart}</Text>:<>
 {lines.map(x=><View key={x.key} style={s.cartLine}><Text style={[s.itemTitle,align]}>{food(x.item,'name',lang)} {x.option?' • '+t[x.option]:''}</Text>{x.item.salad_choices_enabled&&<Text style={[s.body,align]}>🥗 {saladText(x)}</Text>}<Text style={s.price}>{money(x.q*Number(x.item.price_ils))}</Text><View style={s.row}>{(x.item.bread_choices_enabled||x.item.salad_choices_enabled)&&<Btn label={t.edit} disabled={busy} onPress={()=>openCustomizer(x.item,x)}/>}<Btn label="−" disabled={busy} onPress={()=>change(x.key,-1)}/><Text style={s.body}>{x.q}</Text><Btn label="+" disabled={busy||x.q>=MAX_QUANTITY} onPress={()=>change(x.key,1)}/></View></View>)}
 <Text style={s.heading}>{t.total}: {money(total)}</Text><View style={s.row}><Btn label={t.table} disabled={busy} active={kind==='table'} onPress={()=>setKind('table')}/><Btn testID="order-pickup" label={t.takeaway} disabled={busy} active={kind==='takeaway'} onPress={()=>setKind('takeaway')}/></View>
 {kind==='table'&&<TextInput editable={!busy} maxLength={32} value={table} onChangeText={setTable} placeholder={t.number} placeholderTextColor={muted} style={[s.input,align]}/>}
 <TextInput editable={!busy} maxLength={240} value={note} onChangeText={setNote} placeholder={t.note} placeholderTextColor={muted} style={[s.input,align]}/>
 {data.pager&&<View style={s.hoursCard}><Btn label={(readyConsent?'✓ ':'○ ')+t.readyOpt} disabled={busy} active={readyConsent} onPress={()=>{setReadyConsent(v=>!v);setReadyNumber('')}}/>{readyConsent&&<><TextInput editable={!busy} keyboardType="phone-pad" maxLength={22} value={readyNumber} onChangeText={setReadyNumber} placeholder={t.readyNumber} placeholderTextColor={muted} style={[s.input,align]}/><Text style={s.body}>{t.readyPrivacy}</Text></>}</View>}
 <Btn label={Platform.OS==='web'?t.previewOrder:busy?'…':t.send} active disabled={Platform.OS==='web'||busy||!hours.open} onPress={checkout}/>{!hours.open&&<Text style={s.body}>{t.closedCheckout}</Text>}{Platform.OS!=='web'&&<Text style={s.body}>{t.hint}</Text>}<Btn label={t.clear} disabled={busy} onPress={()=>{setCart({});setReadyConsent(false);setReadyNumber('');draft.current=null}}/>
 </>}</>}
 {page==='track'&&<View style={s.center}><Text style={s.heading}>{t.track}</Text><Text style={s.price}>{t[status]||t.unknown}</Text>{status==='waiting'&&<Text style={s.body}>{t.draftWaiting}</Text>}<Btn label={t.refresh} onPress={refreshTrack}/></View>}
 {page==='settings'&&<View testID="settings-screen" style={{gap:16,paddingTop:16}}><Text style={[s.heading,align]}>{t.settings}</Text><View style={s.cartLine}><Text style={[s.itemTitle,align]}>{t.clearLocal}</Text><Text style={[s.body,align]}>{t.clearLocalMessage}</Text><Btn testID="clear-saved-data" label={t.clearLocal} disabled={busy||syncing} onPress={clearLocal}/></View><Btn testID="settings-back" label={t.menu} onPress={()=>switchPage('menu')}/></View>}
 <View style={s.footer}><Pressable accessibilityRole="link" onPress={()=>external('https://ozaapex.github.io/TAFRIVO/las-vegas-app-store/privacy.html')}><Text style={s.footerLink}>{t.privacy}</Text></Pressable><Pressable accessibilityRole="link" onPress={()=>external('https://ozaapex.github.io/TAFRIVO/las-vegas-app-store/')}><Text style={s.footerLink}>{t.support}</Text></Pressable>{page!=='settings'&&<Pressable testID="open-settings" accessibilityRole="button" disabled={busy} onPress={()=>switchPage('settings')}><Text style={s.footerLink}>{t.settings}</Text></Pressable>}<Text style={s.body}>Powered by TAFRIVO</Text></View>
 </ScrollView>}
 <Modal visible={!!customize} transparent animationType="slide" onRequestClose={()=>setCustomize(null)}>
   <SafeAreaView style={s.modalBackground}>
     <View style={s.modalPanel}>
       <Text style={[s.heading,align]}>{customize?.editKey?t.customize:t.saladQuestion}</Text>
       <Text style={[s.body,align]}>{currentCustomItem?food(currentCustomItem,'name',lang):''}</Text>
       <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingBottom:12}}>
         {currentCustomItem?.bread_choices_enabled&&<>
           <Text style={[s.itemTitle,align]}>{t.bread}</Text>
           <View style={s.row}>
             {['wrap','baguette'].map(option=><Btn key={option} testID={'bread-'+option} label={t[option]} active={customize?.bread===option} onPress={()=>setCustomize(v=>({...v,bread:option}))}/>)}
           </View>
         </>}
         {currentCustomItem?.salad_choices_enabled&&<>
           <Text style={[s.itemTitle,align]}>🥗 {t.salads}</Text>
           <Text style={s.body}>{t.saladQuestion} • {t.selected}: {customize?.saladIds?.length||0}/{MAX_SALADS}</Text>
           <View style={s.saladGrid}>
             {(data?.salads||[]).filter(x=>x.is_available).map(opt=>{
               const selected=customize?.saladIds?.includes(opt.id);
               return <Pressable key={opt.id} testID={'salad-'+opt.id} onPress={()=>toggleSalad(opt.id)} accessibilityRole="checkbox" accessibilityState={{checked:!!selected}} style={[s.saladOption,selected&&s.saladSelected]}>
                 <Text style={s.body}>{selected?'✓':'＋'} {food(opt,'name',lang)}</Text>
               </Pressable>;
             })}
           </View>
           <Btn label={t.noSalads} onPress={()=>setCustomize(v=>({...v,saladIds:[]}))}/>
         </>}
       </ScrollView>
       <Btn testID="confirm-customization" label={customize?.editKey?t.save:t.confirm} active onPress={saveCustomization}/>
       <Btn label={t.cancel} onPress={()=>setCustomize(null)}/>
     </View>
   </SafeAreaView>
 </Modal>
 {count>0&&page!=='cart'&&<Pressable testID="floating-cart" accessibilityRole="button" onPress={()=>switchPage('cart')} style={[s.floatingCart,flow]}><View style={s.cartCount}><Text style={s.cartCountText}>{count}</Text></View><Text style={[s.floatingCartLabel,align]}>{t.viewCart}</Text><Text style={s.floatingCartPrice}>{money(total)}</Text></Pressable>}
 <View style={[s.tabs,flow]}>{[['menu',t.menu],['fav',t.fav],['cart',t.cart+' ('+count+')']].map(([x,label])=><Pressable key={x} testID={'tab-'+x} accessibilityRole="button" accessibilityState={{selected:page===x,disabled:busy}} style={s.tab} disabled={busy} onPress={()=>switchPage(x)}><Text style={[s.tabSymbol,page===x&&{color:ink}]}>{x==='menu'?'▦':x==='fav'?'♡':'▤'}</Text><Text style={[s.tabText,page===x&&{color:ink}]}>{label}</Text></Pressable>)}</View></SafeAreaView>
}
export default function App(){return <SafeAreaProvider><Screen/></SafeAreaProvider>}
const s=StyleSheet.create({
 categoryGrid:{flexWrap:'wrap',gap:12},categoryTile:{borderRadius:22,overflow:'hidden',backgroundColor:ink,borderWidth:1,borderColor:'#cbb783',justifyContent:'flex-end'},categoryPhoto:{...StyleSheet.absoluteFillObject,overflow:'hidden',backgroundColor:'#234e3c'},categoryShade:{...StyleSheet.absoluteFillObject,backgroundColor:'rgba(7,25,17,.16)'},categoryCaption:{padding:14,paddingTop:18,backgroundColor:'rgba(8,29,19,.70)'},categoryName:{fontSize:20,lineHeight:27,fontWeight:'800',color:'#fff'},categoryArrow:{position:'absolute',top:12,width:33,height:33,borderRadius:17,backgroundColor:gold,alignItems:'center',justifyContent:'center'},categoryArrowText:{color:ink,fontWeight:'700',fontSize:22},
 heroDescription:{color:'#f2eee4',fontSize:14,lineHeight:22},sectionHeading:{alignItems:'center',gap:12,marginTop:12,marginBottom:16},sectionTitle:{flex:1,color:ink,fontSize:24,fontWeight:'800'},refreshButton:{width:44,height:44,alignItems:'center',justifyContent:'center'},refreshText:{fontSize:27,color:ink},searchBar:{alignItems:'center',borderWidth:1,borderColor:'#dde3d7',borderRadius:18,backgroundColor:panel,marginTop:12},searchInput:{flex:1,padding:15,color:ink,fontSize:16,minHeight:50},searchClear:{padding:10,minWidth:44,alignItems:'center'},backLink:{alignItems:'center',gap:10,marginTop:20,marginBottom:6,minHeight:44},backArrow:{fontSize:25,color:ink},backText:{fontSize:15,fontWeight:'700',color:ink},
 mealGrid:{flexWrap:'wrap',gap:12,alignItems:'stretch'},mealBody:{padding:13,gap:8,flex:1},mealPriceRow:{alignItems:'center',justifyContent:'space-between',gap:4},favoriteButton:{width:44,height:44,alignItems:'center',justifyContent:'center'},heart:{fontSize:27,color:ink},emptyState:{padding:24,alignItems:'center'},hoursToggle:{alignItems:'center',gap:8},hoursLink:{color:ink,fontSize:12,fontWeight:'600'},floatingCart:{marginHorizontal:16,marginBottom:10,marginTop:6,borderRadius:18,backgroundColor:ink,padding:14,alignItems:'center',gap:12},cartCount:{minWidth:30,height:30,borderRadius:10,backgroundColor:gold,alignItems:'center',justifyContent:'center'},cartCountText:{color:ink,fontWeight:'800'},floatingCartLabel:{flex:1,color:'#fff',fontSize:16,fontWeight:'700'},floatingCartPrice:{color:'#fff',fontSize:17,fontWeight:'800'},tabSymbol:{fontSize:23,color:muted,marginBottom:3},
safe:{flex:1,backgroundColor:bg},header:{paddingHorizontal:18,paddingVertical:12,borderBottomWidth:1,borderColor:'#e3e6dc',flexDirection:'row',justifyContent:'space-between',alignItems:'center'},wordmark:{color:ink,fontWeight:'900',fontSize:21,letterSpacing:2},language:{color:muted,fontWeight:'700',padding:4},main:{flex:1,width:'100%',maxWidth:960,alignSelf:'center',paddingHorizontal:16},center:{flex:1,alignItems:'center',justifyContent:'center',padding:24,gap:16},row:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8,marginVertical:5},hero:{minHeight:235,borderRadius:24,overflow:'hidden',backgroundColor:panel,marginTop:14,marginBottom:10,justifyContent:'flex-end'},cover:{...StyleSheet.absoluteFillObject,width:'100%',height:'100%'},overlay:{...StyleSheet.absoluteFillObject,backgroundColor:'rgba(6,27,18,.56)'},heroContent:{padding:18,gap:6},logo:{width:72,height:72,borderRadius:36,backgroundColor:bg},heroTitle:{color:'#fff',fontSize:30,fontWeight:'900'},heading:{color:ink,fontSize:23,fontWeight:'800',marginVertical:15},body:{color:muted,fontSize:14,lineHeight:20},input:{backgroundColor:panel,borderColor:'#dce2d7',borderWidth:1,borderRadius:15,padding:15,color:ink,fontSize:16,marginVertical:10},categories:{gap:8,paddingVertical:8},btn:{paddingVertical:11,paddingHorizontal:14,borderRadius:13,borderWidth:1,borderColor:'#d9d8c9',backgroundColor:panel,alignItems:'center'},gold:{backgroundColor:gold,borderColor:gold},btnText:{color:ink,fontWeight:'700',fontSize:14},item:{backgroundColor:panel,borderRadius:22,overflow:'hidden',borderWidth:1,borderColor:'#e4e5da'},foodImage:{width:'100%',aspectRatio:1.18,backgroundColor:'#e8ecdf'},itemTitle:{fontSize:17,color:ink,fontWeight:'700'},price:{fontSize:17,color:ink,fontWeight:'800'},cartLine:{backgroundColor:panel,padding:15,borderRadius:15,marginBottom:10,gap:7},tabs:{flexDirection:'row',borderTopWidth:1,borderColor:'#e2e5d9',backgroundColor:panel},tab:{flex:1,alignItems:'center',paddingVertical:11},tabText:{fontSize:15,fontWeight:'700',color:muted},
hoursCard:{backgroundColor:'#edf2e7',borderColor:'#dce7d4',borderWidth:1,borderRadius:16,padding:14,marginTop:12,marginBottom:12,gap:8},
hoursClosed:{backgroundColor:'#f8eee0',borderColor:'#e8d6b6'},
hoursHeadline:{fontSize:14,fontWeight:'700',color:ink},
hoursLine:{flexDirection:'row',justifyContent:'space-between',gap:12,borderBottomWidth:1,borderColor:'#5553',paddingVertical:6},
footer:{alignItems:'center',gap:12,paddingVertical:24},footerLink:{color:muted,fontSize:14,textDecorationLine:'underline'},
modalBackground:{flex:1,backgroundColor:'rgba(0,0,0,.77)',justifyContent:'flex-end'},
modalPanel:{maxHeight:'87%',backgroundColor:panel,padding:18,paddingBottom:28,borderTopLeftRadius:26,borderTopRightRadius:26,gap:12},
saladGrid:{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:12,marginBottom:14},
saladOption:{borderColor:'#d3d9cc',borderWidth:1,borderRadius:12,paddingHorizontal:12,paddingVertical:11,minWidth:'44%',flexGrow:1},
saladSelected:{borderColor:gold,backgroundColor:'#f5ebd5'}});
