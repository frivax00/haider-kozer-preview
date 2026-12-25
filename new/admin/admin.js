// The control panel in the browser. draft: the data as the owner is changing it; every change is one step of
// undo. Nothing reaches the file before "save" (admin.mjs), and the rules are those of the build (catalog.mjs).
// Opened from a web address instead of admin.mjs (products.json beside it) it is a trial: saving hands over a file.
import {LIMITS,TYPED,check,contactRows,groupSizes,isCeramic,key,readContact,sizesOf,write} from './catalog.mjs'
import {stone,photo} from './stone.js'

const $=s=>document.querySelector(s),{t}=hcLang,page=$('#page'),detail=$('#detail')
const safe=s=>String(s??'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')
const copy=o=>JSON.parse(JSON.stringify(o))
const digits=s=>String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).trim()
const sizeText=s=>'<bdi>'+s[0]+' × '+s[1]+'</bdi>'
const named=x=>t(x.name||x.en,x.en||x.name)||t('بلا اسم','No name')
const post=(at,body)=>fetch(at,{method:'POST',headers:{'x-hc':'1'},body})

let draft=null,saved='',version='',trial=false,past=[],next=[],errors=[],tab='sizes',type=0,size=null,colour=null,busy=false,adding=false
const pictures=new Map(),dirty=()=>draft&&JSON.stringify(draft)!==saved
const hasPicture=()=>true      // uploaded by this page or already in the data; the server looks for the file itself

// ---- Changes
const STAND_IN=Object.fromEntries(TYPED.map(c=>[c.id,'TEST']))
function tidy(d){
 d.contact??={...STAND_IN}      // a version from before the contact place
 for(const c of d.categories){
  c.surfaces=['wall','floor'].filter(s=>c.surfaces.includes(s))
  const sizes=sizesOf(c);c.groups=groupSizes(sizes,c.surfaces)
  // A use that no longer fits the type, or a size that is gone.
  for(const k of Object.keys(c.only||{}))if(!sizes.some(s=>key(s)===k)||c.surfaces.length<2)delete c.only[k]
  if(c.only&&!Object.keys(c.only).length)delete c.only
  if(c.surfaces.length<2)for(const p of d.products)if(p.category===c.id)delete p.only
 }
 return d
}
function change(fn,again=true){
 const before=JSON.stringify(draft);fn(draft);tidy(draft)
 if(JSON.stringify(draft)===before)return false
 past.push(before);if(past.length>200)past.shift();next=[]
 settle(again);return true
}
function step(from,to){if(!from.length)return;to.push(JSON.stringify(draft));draft=JSON.parse(from.pop());settle()}
function settle(again=true){
 errors=check(draft,hasPicture)
 type=Math.min(type,Math.max(0,draft.categories.length-1))
 if(size&&!sizesOf(draft.categories[type]||{}).some(s=>key(s)===size))size=null
 if(colour!==null&&!draft.products[colour])colour=null
 try{dirty()?localStorage.setItem('hc-admin-draft',JSON.stringify({version,draft})):localStorage.removeItem('hc-admin-draft')}catch{}
 if(again)render();else bar()
}

// ---- Pictures of the stones
const textures=new Map()
function texture(p){
 const img=p.image&&pictures.get(p.image)
 if(p.image&&!img&&!pictures.has(p.image)){
  pictures.set(p.image,null);const i=new Image();i.src='stones/'+p.image;i.decode().then(()=>{pictures.set(p.image,i);paint()},()=>{})
 }
 const k=img?p.image+p.imageWidth:p.rgb.join()+'/'+p.seed
 if(!textures.has(k)){if(textures.size>40)textures.clear();textures.set(k,img?photo(img,p.imageWidth||120,1024):stone(p.rgb,p.seed,512))}
 return textures.get(k)
}
// A wall or a floor seen straight on: wide cm of it, every tile with its own part of the stone and a joint.
function drawWall(c,p,[l,w],wide){
 const pen=c.getContext('2d'),W=c.width,H=c.height,k=W/wide,tex=texture(p),n=tex.width
 const tone=p.rgb[0]>110?.62:1.7;pen.fillStyle='rgb('+p.rgb.map(v=>Math.min(255,v*tone))+')';pen.fillRect(0,0,W,H)
 let ux=l*1.7/512,uy=w*1.8/512;const fit=Math.min(1,.999/Math.max(ux,uy));ux*=fit;uy*=fit
 const gap=Math.max(1,.25*k),chance=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)}
 for(let y=0,j=0;y<H;y+=w*k,j++)for(let x=0,i=0;x<W;x+=l*k,i++)
  pen.drawImage(tex,chance(i,j)*(1-ux)*n,chance(j+7,i+3)*(1-uy)*n,ux*n,uy*n,x+gap/2,y+gap/2,l*k-gap,w*k-gap)
 // One metre, to judge the size by.
 const m=100*k,x=W-m-16*W/800,y=H-18*W/800;pen.fillStyle='#102b29d9';pen.fillRect(x-10*W/800,y-26*W/800,m+20*W/800,38*W/800)
 pen.fillStyle='#fff';pen.fillRect(x,y,m,3*W/800);pen.fillRect(x,y-7*W/800,3*W/800,10*W/800);pen.fillRect(x+m-3*W/800,y-7*W/800,3*W/800,10*W/800)
 pen.font=16*W/800+'px "Segoe UI",sans-serif';pen.textAlign='center';pen.fillText(t('1 م','1 m'),x+m/2,y-7*W/800)
}
function paint(){
 for(const c of document.querySelectorAll('canvas[data-p]')){const p=draft.products[c.dataset.p];if(p){const x=texture(p),n=x.width;c.getContext('2d').drawImage(x,0,0,n,n*c.height/c.width,0,0,c.width,c.height)}}
 const c=$('.wall canvas');if(!c)return
 const [p,s]=shown();if(p&&s)drawWall(c,p,s,Math.max(330,s[0]*1.6))
}
// What the drawing shows: the chosen colour with a middle size, or the chosen size with the first colour.
function shown(){
 if(tab==='colours'){const p=draft.products[colour],all=sizesOf(draft.categories.find(c=>c.id===p?.category)||{});return [p,all.find(s=>key(s)===size)||all[Math.floor(all.length/2)]]}
 const c=draft.categories[type];return [draft.products.find(p=>p.category===c?.id)||{rgb:[205,196,178],seed:31},size&&size.split('x').map(Number)]
}

// ---- What is on the page
const use=(value,at,both)=>'<div class="choice" role="group" aria-label="'+t('الاستعمال','Use')+'">'+[['wall','جدران','Walls'],['floor','أرضيات','Floors'],['both','كلاهما','Both']].map(([v,ar,en])=>'<button type="button" data-do="'+at+'" data-v="'+v+'" aria-pressed="'+(v===value)+'"'+(both&&v!=='wall'?' disabled':'')+'>'+t(ar,en)+'</button>').join('')+'</div>'
const field=(id,label,value,more='',hint='')=>'<div class="field"><label for="'+id+'">'+label+'</label><input id="'+id+'" value="'+safe(value)+'" autocomplete="off" '+more+'>'+(hint?'<small>'+hint+'</small>':'')+'</div>'
const wrong=at=>errors.some(e=>e.at===at)
const kinds=()=>'<div class="kinds">'+draft.categories.map((c,i)=>'<button type="button" data-do="type" data-v="'+i+'" aria-pressed="'+(i===type&&!adding)+'">'+safe(named(c))+' <small>'+(tab==='sizes'?sizesOf(c).length:draft.products.filter(p=>p.category===c.id).length)+'</small></button>').join('')
 +(tab==='sizes'&&draft.categories.length<LIMITS.types?'<button type="button" class="add" data-do="newType" aria-pressed="'+adding+'">+ '+t('نوع جديد','New type')+'</button>':'')+'</div>'
const usesOf=c=>c.surfaces.length>1?'both':c.surfaces[0]

function sizesPage(){
 if(adding)return kinds()+'<form id="typeForm"><div class="head"><h2>'+t('نوع جديد','New type')+'</h2></div><div class="fields">'
  +field('newName',t('الاسم بالعربي','Name in Arabic'),'','required maxlength="'+LIMITS.name+'" placeholder="'+t('مثلًا: موزاييك','e.g. موزاييك')+'"')+field('newEn',t('الاسم بالإنكليزي','Name in English'),'','required dir="ltr" maxlength="'+LIMITS.name+'" placeholder="Mosaic"')
  +'</div><p class="error" id="typeError" role="alert"></p><div class="pair" style="justify-content:start"><button class="main" style="flex:none">'+t('أضف النوع','Add the type')+'</button><button type="button" style="flex:none" data-do="cancelType">'+t('إلغاء','Cancel')+'</button></div></form>'
 const c=draft.categories[type];if(!c)return kinds()
 const ceramic=isCeramic(c),biggest=Math.max(60,...sizesOf(c).map(s=>s[0]))
 return kinds()+'<div class="fields">'+field('typeName',t('الاسم بالعربي','Name in Arabic'),c.name,'data-type="name" maxlength="'+LIMITS.name+'"')+field('typeEn',t('الاسم بالإنكليزي','Name in English'),c.en,'data-type="en" dir="ltr" maxlength="'+LIMITS.name+'"')
  +'<fieldset class="field"><legend>'+t('وين يُستعمل','Where it goes')+'</legend>'+use(usesOf(c),'typeUse',ceramic)+(ceramic?'<small>'+t('السيراميك للجدران فقط.','Ceramic is for walls only.')+'</small>':'')+'</fieldset></div>'
  +'<div class="head"><h2>'+t('المقاسات','Sizes')+'</h2><p>'+t('الطول × العرض بالسنتيمتر. اضغط مقاسًا لتعديله.','Length × width in centimetres. Press a size to change it.')+'</p></div>'
  +(c.groups.length?c.groups.map(g=>'<h3 class="row">'+safe(t(g.label,g.en))+'</h3><div class="sizes">'+g.sizes.map(s=>{const k=key(s),only=c.only?.[k];return '<button type="button" data-do="size" data-v="'+k+'" aria-pressed="'+(k===size)+'"'+(wrong('size:'+c.id+':'+k)?' class="wrong"':'')+'><i style="width:'+Math.max(5,s[1]/biggest*88).toFixed(0)+'px;height:'+Math.max(5,s[0]/biggest*88).toFixed(0)+'px"></i><span><b>'+sizeText(s)+'</b>'+(only?'<small>'+(only==='wall'?t('جدران فقط','walls only'):t('أرضيات فقط','floors only'))+'</small>':'')+'</span></button>'}).join('')+'</div>').join('')
   :'<p class="empty">'+t('ما بيه مقاسات بعد. اكتب أول مقاس هنا.','No sizes yet. Type the first one here.')+'</p>')
  +'<form class="addSize" id="sizeForm">'+field('newL',t('الطول','Length'),'','inputmode="numeric" maxlength="3" dir="ltr" required')+'<span aria-hidden="true">×</span>'+field('newW',t('العرض','Width'),'','inputmode="numeric" maxlength="3" dir="ltr" required')+'<button>'+t('أضف المقاس','Add the size')+'</button><p class="error" id="sizeError" role="alert"></p></form>'
  +'<div class="end" style="margin-top:20px"><button type="button" class="danger" data-do="dropType"'+(draft.categories.length<2?' disabled':'')+'>'+t('احذف النوع','Delete this type')+'</button></div>'
}
function sizeDetail(){
 const c=draft.categories[type];if(!c||!size||adding)return ''
 const s=size.split('x').map(Number),only=c.only?.[size]
 return top(sizeText(s)+' '+t('سم','cm'))+'<div class="wall"><canvas width="800" height="520"></canvas></div>'
  +'<fieldset class="field"><legend>'+t('استعمال هذا المقاس','Where this size goes')+'</legend>'+(c.surfaces.length>1?use(only||'both','sizeUse'):'<small>'+(c.surfaces[0]==='wall'?t('مثل النوع: جدران فقط.','Like its type: walls only.'):t('مثل النوع: أرضيات فقط.','Like its type: floors only.'))+'</small>')+'</fieldset>'
  +'<form id="editSize" class="addSize" style="margin:0">'+field('editL',t('الطول','Length'),s[0],'inputmode="numeric" maxlength="3" dir="ltr" required')+'<span aria-hidden="true">×</span>'+field('editW',t('العرض','Width'),s[1],'inputmode="numeric" maxlength="3" dir="ltr" required')+'<button>'+t('غيّر','Change')+'</button><p class="error" id="editError" role="alert"></p></form>'
  +'<div class="end"><button type="button" class="danger" data-do="dropSize">'+t('احذف المقاس','Delete this size')+'</button></div>'
}
const top=title=>'<div class="top"><h2>'+title+'</h2><button type="button" class="icon" data-do="close" aria-label="'+t('إغلاق','Close')+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>'
function coloursPage(){
 const c=draft.categories[type];if(!c)return kinds()
 return kinds()+'<div class="colours">'+draft.products.map((p,i)=>p.category!==c.id?'':'<button type="button" data-do="colour" data-v="'+i+'" aria-pressed="'+(i===colour)+'"'+(wrong('product:'+i)?' class="wrong"':'')+'><canvas width="300" height="208" data-p="'+i+'"></canvas><b>'+safe(named(p))+'</b><small><bdi>'+safe(p.code)+'</bdi>'+(p.only?' · '+(p.only==='wall'?t('جدران فقط','walls only'):t('أرضيات فقط','floors only')):'')+'</small></button>').join('')
  +'<button type="button" class="add" data-do="newColour">+ '+t('لون جديد','New colour')+'</button></div>'
}
function colourDetail(){
 const p=draft.products[colour];if(!p)return ''
 const c=draft.categories.find(c=>c.id===p.category),all=sizesOf(c||{}),now=shown()[1],hex='#'+p.rgb.map(n=>n.toString(16).padStart(2,'0')).join('')
 return top(safe(named(p)))+(now?'<div class="wall"><canvas width="800" height="520"></canvas></div><div class="field"><label for="tryOn">'+t('شوفه بمقاس','See it in')+'</label><select id="tryOn" dir="ltr">'+all.map(s=>'<option value="'+key(s)+'"'+(key(s)===key(now)?' selected':'')+'>'+s[0]+' × '+s[1]+'</option>').join('')+'</select></div>':'')
  +field('pName',t('الاسم بالعربي','Name in Arabic'),p.name,'data-product="name" maxlength="'+LIMITS.name+'"')+field('pEn',t('الاسم بالإنكليزي','Name in English'),p.en,'data-product="en" dir="ltr" maxlength="'+LIMITS.name+'"')
  +field('pCode',t('الرمز','Code'),p.code,'data-product="code" dir="ltr" maxlength="24" spellcheck="false"',/^TEST-/i.test(p.code)?t('الرمز اللي يبدأ بـ TEST يعني لون تجريبي.','A code that starts with TEST marks a sample.'):'')
  +(c?.surfaces.length>1?'<fieldset class="field"><legend>'+t('وين يُستعمل','Where it goes')+'</legend>'+use(p.only||'both','colourUse')+'</fieldset>':'')
  +'<fieldset class="field"><legend>'+t('شكل الخامة','How it looks')+'</legend>'+(p.image
   ?'<div class="pair"><label class="file">'+t('غيّر الصورة','Change the picture')+'<input type="file" id="picture" accept="image/*"></label><button type="button" data-do="noPicture">'+t('ارجع للون','Back to a colour')+'</button></div>'+field('pWidth',t('عرض الصورة بالحقيقة (سم)','Real width of the picture (cm)'),p.imageWidth,'data-product="imageWidth" inputmode="numeric" maxlength="3" dir="ltr"',t('إذا الصورة لبلاطة عرضها 60 سم، اكتب 60.','If the picture shows a tile 60 cm wide, type 60.'))
   :'<div class="paint"><input type="color" id="pColour" value="'+hex+'" aria-label="'+t('اللون','Colour')+'"><button type="button" data-do="veins">'+t('غيّر العروق','Other veins')+'</button><label class="file">'+t('صورة خامة','Picture')+'<input type="file" id="picture" accept="image/*"></label></div>')+'</fieldset>'
  +'<div class="pair">'+draft.categories.filter(x=>x.id!==p.category).map(x=>'<button type="button" data-do="copyColour" data-v="'+x.id+'">'+t('انسخه إلى ','Copy to ')+safe(named(x))+'</button>').join('')+'</div>'
  +'<div class="end"><button type="button" class="danger" data-do="dropColour">'+t('احذف اللون','Delete this colour')+'</button></div>'
}
// The phone and the accounts of the "Contact" place, each with the address it will open.
const HINTS={phone:['مثلًا: 0770 123 4567','e.g. 0770 123 4567'],instagram:['اسم الحساب أو رابطه','Account name or its address'],facebook:['اسم الصفحة أو رابطها','Page name or its address'],tiktok:['اسم الحساب أو رابطه','Account name or its address'],address:['المحافظة - المدينة','City and governorate, in Arabic'],addressEn:['نفس العنوان بالإنكليزي','City and governorate, in English']}
function contactPage(){
 const rows=contactRows(draft.contact)
 return '<div class="head"><h2>'+t('تواصل معنا','Contact')+'</h2><p>'+t('تظهر بمكان الجلوس بعد «من نحن». الخانة الفارغة ما تظهر، وكلمة TEST تعني مؤقت.','Shown at the sofa, after “About us”. An empty box is not shown; TEST means a stand-in.')+'</p></div><div class="contacts">'
  +TYPED.map(c=>{const place=c.id.startsWith('address'),r=rows.find(r=>r.id===c.id.replace('En','')&&draft.contact[c.id]),bad=wrong('contact:'+c.id);return '<div class="field"><label for="c-'+c.id+'">'+t(c.ar,c.en)+'</label><input id="c-'+c.id+'" data-contact="'+c.id+'" value="'+safe(draft.contact?.[c.id])+'" dir="'+(c.id==='address'?'rtl':'ltr')+'" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="200" inputmode="'+(c.id==='phone'?'tel':'text')+'" placeholder="'+t(...HINTS[c.id])+'" aria-describedby="w-'+c.id+'"'+(bad?' aria-invalid="true"':'')+'><small id="w-'+c.id+'">'
   +(bad?t('يحتاج تصليح.','Needs a fix.'):!r?t('فارغ: ما يظهر بالموقع.','Empty: not shown on the site.'):place&&r.text!=='TEST'?t('يظهر مثل ما مكتوب.','Shown as written.'):!r.href?t('مؤقت: يظهر TEST بدون رابط.','Stand-in: shows TEST, opens nothing.'):t('يفتح: ','Opens: ')+(c.id==='phone'?'<bdi>'+safe(r.href.slice(4))+'</bdi>':'<a href="'+safe(r.href)+'" target="_blank" rel="noopener noreferrer"><bdi>'+safe(r.href.replace('https://www.',''))+'</bdi></a>'))+'</small></div>'}).join('')+'</div>'
}
let list=null
function backupsPage(){
 if(trial)return '<p class="empty">'+t('النسخ السابقة تشتغل لمّا تفتح اللوحة من حاسبتك: كل حفظ ياخذ نسخة تلقائيًا.','Earlier versions work when the panel is opened on your computer: every save keeps one.')+'</p>'
 if(!list)return '<p class="empty">'+t('جارٍ التحميل…','Loading…')+'</p>'
 if(!list.length)return '<p class="empty">'+t('ما بيه نسخ بعد. مع كل حفظ نحتفظ بالنسخة اللي قبله، وترجعها من هنا.','None yet. Every save keeps the version before it, and you can bring it back from here.')+'</p>'
 const when=n=>new Date(+n.slice(0,4),n.slice(4,6)-1,+n.slice(6,8),+n.slice(9,11),+n.slice(11,13),+n.slice(13,15)).toLocaleString(t('ar-IQ-u-nu-latn','en-GB'),{dateStyle:'full',timeStyle:'short'})
 return '<div class="head"><p>'+t('كل سطر هو النسخة قبل حفظ ذاك الوقت.','Each line is the version before the save of that time.')+'</p></div><ul class="versions">'+list.map(b=>'<li><span>'+when(b.name)+'<small>'+t(b.sizes+' مقاس · '+b.colours+' لون · '+b.types+' نوع',b.sizes+' sizes · '+b.colours+' colours · '+b.types+' types')+'</small></span><button type="button" data-do="restore" data-v="'+b.name+'">'+t('افتح هذه النسخة','Open this version')+'</button></li>').join('')+'</ul>'
}
function bar(){
 const open=dirty(),s=$('#state');s.classList.toggle('open',open)
 s.textContent=busy||(trial?t('نسخة تجربة: جرّب براحتك','Trial copy: try anything'):open?t('عندك تغييرات ما انحفظت','You have unsaved changes'):t('كلشي محفوظ','Everything is saved'))
 $('#undo').disabled=!past.length;$('#redo').disabled=!next.length;$('#save').disabled=!!busy||!open;$('#try').disabled=!!busy;$('#try').hidden=trial
 $('#notes').innerHTML=errors.length?'<div class="note wrong"><h2>'+t('قبل الحفظ يحتاج تصليح','To fix before saving')+'</h2><ul>'+errors.slice(0,6).map((e,i)=>'<li><button type="button" data-do="goto" data-v="'+i+'">'+safe(t(e.ar,e.en))+'</button></li>').join('')+(errors.length>6?'<li>'+t('و'+(errors.length-6)+' غيرها','and '+(errors.length-6)+' more')+'</li>':'')+'</ul></div>':notice
}
let notice=''
function render(){
 const f=document.activeElement?.id,at=document.activeElement?.dataset?.do&&[document.activeElement.dataset.do,document.activeElement.dataset.v],scroll=detail.scrollTop
 document.querySelectorAll('nav button').forEach(b=>{const on=b.dataset.tab===tab;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1})
 page.setAttribute('aria-labelledby','tab-'+tab)
 page.innerHTML=tab==='sizes'?sizesPage():tab==='colours'?coloursPage():tab==='contact'?contactPage():backupsPage()
 const d=tab==='sizes'?sizeDetail():tab==='colours'&&colour!==null?colourDetail():'';detail.innerHTML=d;detail.hidden=!d;detail.scrollTop=scroll
 bar();paint()
 const back=f&&document.getElementById(f)||at&&[...document.querySelectorAll('[data-do="'+at[0]+'"]')].find(b=>b.dataset.v===at[1]);back?.focus({preventScroll:true})
}
let hiding=0
function toast(text,undo){
 const e=$('#toast');clearTimeout(hiding);e.innerHTML='<span>'+safe(text)+'</span>'+(undo?'<button type="button" data-do="undo">'+t('تراجع','Undo')+'</button>':'');e.hidden=true;void e.offsetWidth;e.hidden=false
 hiding=setTimeout(()=>e.hidden=true,undo?7000:4000)
}

// ---- Sizes typed in: Arabic digits too; the longer side first; a clear word for each mistake.
function readSize(l,w,cat,except){
 const a=[l,w].map(v=>digits(v));if(!a.every(v=>/^\d+$/.test(v)))return {error:t('اكتب أرقامًا صحيحة بالسنتيمتر.','Use whole numbers in centimetres.')}
 let s=a.map(Number);const swapped=s[0]<s[1];if(swapped)s=s.reverse()
 if(s.some(n=>n<LIMITS.min||n>LIMITS.max))return {error:t('المقاس من '+LIMITS.min+' إلى '+LIMITS.max+' سم.','Sizes go from '+LIMITS.min+' to '+LIMITS.max+' cm.')}
 if(key(s)!==except&&sizesOf(cat).some(x=>key(x)===key(s)))return {error:t('المقاس '+s.join(' × ')+' موجود أصلًا.','The size '+s.join(' × ')+' is there already.')}
 return {s,swapped}
}
const swappedNote=()=>t('رتّبناه: الطول أولًا ثم العرض.','Put in order: length first, then width.')
function nextCode(d,id){
 const last=[...d.products].reverse().find(p=>p.category===id)?.code||id.slice(0,3).toUpperCase()+'-00',m=/^(.*?)(\d+)$/.exec(last)||[0,last+'-','00']
 for(let n=+m[2]+1;;n++){const c=m[1]+String(n).padStart(m[2].length,'0');if(!d.products.some(p=>p.code.toLowerCase()===c.toLowerCase()))return c}
}

const DO={
 type(v){type=+v;size=colour=null;adding=false;render()},
 newType(){adding=true;size=null;render();$('#newName').focus()},cancelType(){adding=false;render()},
 typeUse(v){change(d=>{d.categories[type].surfaces=v==='both'?['wall','floor']:[v]})},
 dropType(){const c=draft.categories[type],n=named(c);change(d=>{d.products=d.products.filter(p=>p.category!==c.id);d.categories.splice(type,1)});toast(t('انحذف '+n+' مع ألوانه','Deleted '+n+' and its colours'),true)},
 size(v){size=size===v?null:v;render()},
 sizeUse(v){change(d=>{const c=d.categories[type];c.only??={};if(v==='both')delete c.only[size];else c.only[size]=v})},
 dropSize(){const k=size;size=null;change(d=>{for(const g of d.categories[type].groups)g.sizes=g.sizes.filter(s=>key(s)!==k)});toast(t('انحذف المقاس '+k.replace('x',' × '),'Deleted the size '+k.replace('x',' × ')),true)},
 colour(v){colour=colour===+v?null:+v;render()},
 newColour(){change(d=>{const c=d.categories[type],n=d.products.filter(p=>p.category===c.id).length+1;d.products.push({code:nextCode(d,c.id),name:'لون جديد '+n,en:'New colour '+n,category:c.id,rgb:[205,196,178],seed:Math.floor(Math.random()*99999)});colour=d.products.length-1});$('#pName')?.select()},
 colourUse(v){change(d=>{const p=d.products[colour];if(v==='both')delete p.only;else p.only=v})},
 veins(){change(d=>{d.products[colour].seed=Math.floor(Math.random()*99999)})},
 noPicture(){change(d=>{delete d.products[colour].image;delete d.products[colour].imageWidth})},
 copyColour(v){const n=named(draft.categories.find(c=>c.id===v));change(d=>{const p={...d.products[colour],category:v,code:nextCode(d,v)};delete p.only;d.products.push(p)});toast(t('نسخناه إلى '+n,'Copied to '+n),true)},
 dropColour(){const n=named(draft.products[colour]),i=colour;colour=null;change(d=>{d.products.splice(i,1)});toast(t('انحذف اللون '+n,'Deleted the colour '+n),true)},
 close(){size=colour=null;render()},undo(){$('#toast').hidden=true;step(past,next)},
 goto(v){
  const [what,id,k]=errors[v].at.split(':');adding=false
  if(what==='product'){tab='colours';colour=+id;type=Math.max(0,draft.categories.findIndex(c=>c.id===draft.products[id]?.category))}
  else if(what==='contact'){tab='contact';render();$('#c-'+id)?.focus();return}
  else{tab='sizes';if(id)type=Math.max(0,draft.categories.findIndex(c=>c.id===id));size=what==='size'?k:null}
  render()
 },
 async restore(v){
  const r=await fetch('backup?name='+encodeURIComponent(v)).catch(()=>null);if(!r?.ok)return toast(t('ما كدرنا نفتح هذه النسخة.','This version could not be opened.'))
  const old=await r.json();size=colour=null;change(d=>{for(const k of Object.keys(d))delete d[k];Object.assign(d,old)});tab='sizes';render();toast(t('فتحنا النسخة. اضغط احفظ حتى تعتمدها.','The version is open. Press Save to keep it.'),true)
 },
 dropDraft(){draft=JSON.parse(saved);past=[];next=[];notice='';size=colour=null;settle()},
 async reload(){notice='';const mine=draft;await load();past.push(saved);draft=mine;settle()}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b&&!b.disabled&&DO[b.dataset.do])DO[b.dataset.do](b.dataset.v)})
document.querySelectorAll('nav button').forEach((b,i,all)=>{
 b.onclick=()=>{tab=b.dataset.tab;size=colour=null;adding=false;render();if(tab==='backups')versions()}
 b.onkeydown=e=>{const way=(e.key==='ArrowRight')-(e.key==='ArrowLeft');if(way){const n=all[(i+way*(document.documentElement.dir==='rtl'?-1:1)+all.length)%all.length];n.focus();n.click()}}
})
document.addEventListener('submit',e=>{
 e.preventDefault();const v=id=>$('#'+id).value
 if(e.target.id==='sizeForm'){
  const r=readSize(v('newL'),v('newW'),draft.categories[type]);if(r.error){$('#sizeError').textContent=r.error;return}
  change(d=>{const c=d.categories[type];c.groups.push({label:'',en:'',sizes:[r.s]});size=key(r.s)});if(r.swapped)toast(swappedNote())
 }
 if(e.target.id==='editSize'){
  const r=readSize(v('editL'),v('editW'),draft.categories[type],size);if(r.error){$('#editError').textContent=r.error;return}
  const old=size;size=key(r.s)
  change(d=>{const c=d.categories[type];for(const g of c.groups)g.sizes=g.sizes.map(s=>key(s)===old?r.s:s);if(c.only?.[old]&&old!==size){c.only[size]=c.only[old];delete c.only[old]}});if(r.swapped)toast(swappedNote())
 }
 if(e.target.id==='typeForm'){
  const name=v('newName').trim(),en=v('newEn').trim(),bad=!name||!en?t('اكتب الاسمين.','Type both names.'):!LIMITS.text.test(name+en)?t('الاسم يحتوي رمزًا ممنوعًا.','The name has a character that is not allowed.'):draft.categories.some(c=>c.name===name||c.en.toLowerCase()===en.toLowerCase())?t('هذا النوع موجود أصلًا.','This type is there already.'):''
  if(bad){$('#typeError').textContent=bad;return}
  let id=en.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^[^a-z]+|-+$/g,'').slice(0,24)||'type';while(draft.categories.some(c=>c.id===id))id+='-2'
  adding=false;change(d=>{d.categories.push({id,name,en,surfaces:isCeramic({id,name,en})?['wall']:['wall','floor'],groups:[]});type=d.categories.length-1});$('#newL')?.focus()
 }
})
// Fields: one step of undo when the field is left, the drawing at once while a colour is being picked.
document.addEventListener('change',async e=>{
 const f=e.target,v=typeof f.value==='string'?f.value.trim():''
 if(f.dataset.type)change(d=>{d.categories[type][f.dataset.type]=v})
 else if(f.dataset.product)change(d=>{const k=f.dataset.product;d.products[colour][k]=k==='imageWidth'?Number(digits(v)):v})
 else if(f.dataset.contact)change(d=>{d.contact[f.dataset.contact]=readContact(f.dataset.contact,v)})||(f.value=draft.contact[f.dataset.contact])
 else if(f.id==='tryOn'){size=v;paint()}
 else if(f.id==='pColour'){const p=draft.products[colour];if(live){p.rgb=live;live=null}change(d=>{d.products[colour].rgb=[1,3,5].map(i=>parseInt(v.slice(i,i+2),16))})}
 else if(f.id==='picture'&&f.files[0])picture(f.files[0])
})
let live=null
document.addEventListener('input',e=>{
 if(e.target.id!=='pColour')return
 const p=draft.products[colour];live??=p.rgb;p.rgb=[1,3,5].map(i=>parseInt(e.target.value.slice(i,i+2),16));cancelAnimationFrame(soon);soon=requestAnimationFrame(paint)
})
let soon=0
// A photo from a phone or a camera: made smaller here, its average colour kept for the joints and small marks.
async function picture(file){
 if(trial){toast(t('الصور تنضاف لمّا تفتح اللوحة من حاسبتك.','Pictures can be added when the panel is opened on your computer.'));return}
 const mine=colour;busy=t('نجهّز الصورة…','Preparing the picture…');bar()
 try{
  const img=await createImageBitmap(file,{imageOrientation:'from-image'}),k=Math.min(1,2048/Math.max(img.width,img.height)),c=document.createElement('canvas')
  c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));c.getContext('2d').drawImage(img,0,0,c.width,c.height)
  if(Math.min(c.width,c.height)<200)throw Object.assign(new Error('small'),{say:t('الصورة صغيرة. نحتاج 200 بكسل على الأقل.','The picture is too small: at least 200 pixels.')})
  const dot=document.createElement('canvas');dot.width=dot.height=16;const pen=dot.getContext('2d');pen.drawImage(c,0,0,16,16)
  const px=pen.getImageData(0,0,16,16).data,rgb=[0,1,2].map(i=>{let n=0;for(let j=i;j<px.length;j+=4)n+=px[j];return Math.round(n/256)})
  const as=q=>new Promise(go=>c.toBlob(go,q,.9));let blob=await as('image/webp');if(blob?.type!=='image/webp')blob=await as('image/jpeg')
  const r=await post('picture',blob);if(!r.ok)throw new Error(r.status)
  const {name}=await r.json();busy=false
  change(d=>{const p=d.products[mine];p.image=name;p.imageWidth??=c.width>c.height?120:60;p.rgb=rgb})
 }catch(err){busy=false;bar();toast(err.say||t('ما كدرنا نفتح هذه الصورة. جرّب صورة JPG أو PNG.','This picture could not be opened. Try a JPG or PNG.'))}
}

// ---- The file
async function save(){
 document.activeElement?.blur?.()
 if(busy||!dirty())return
 if(errors.length){$('#notes').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});toast(t('صلّح الملاحظات أولًا.','Fix the notes first.'));return}
 if(trial){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([write(draft)],{type:'application/json'}));a.download='products.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  toast(t('نزل ملف products.json بتغييراتك.','A products.json file with your changes was downloaded.'));return
 }
 busy=t('جارٍ الحفظ…','Saving…');bar()
 let said
 try{
  const r=await post('save',JSON.stringify({data:draft,version})),d=await r.json()
  if(r.ok){version=d.version;saved=JSON.stringify(draft);list=null;said=t('انحفظ على حاسبتك. حتى يطلع بالرابط لازم ننشره.','Saved on your computer. It shows on the link after the next publish.')}
  else if(r.status===409)notice='<div class="note"><p>'+t('الملف تغيّر من مكان ثاني بعد ما فتحت اللوحة.','The file was changed somewhere else after you opened the panel.')+'</p><button type="button" data-do="reload">'+t('كمّل بتغييراتي','Go on with mine')+'</button></div>'
  else if(r.status===400&&d.errors){errors=d.errors;busy=false;bar();return}
  else throw new Error(r.status)
 }catch{said=t('ما انحفظ. تأكد أن نافذة البرنامج مفتوحة، وجرّب مرة ثانية.','Not saved. Check that the window of the program is open and try again.')}
 busy=false;settle();if(said)toast(said)
}
async function tryIt(){
 document.activeElement?.blur?.();if(busy)return
 if(errors.length){toast(t('صلّح الملاحظات أولًا.','Fix the notes first.'));return}
 const w=open('about:blank');if(w){w.document.title='Haider Kozer';w.document.body.style.cssText='background:#102b29;color:#f3d59a;font:20px Segoe UI,Tahoma,sans-serif;display:grid;place-items:center;height:100vh;margin:0';w.document.body.textContent=t('نجهّز الموقع بتغييراتك…','Preparing the site with your changes…')}
 busy=t('نجهّز المعاينة…','Preparing the trial…');bar()
 try{const r=await post('try',JSON.stringify(draft)),d=await r.json();if(!r.ok)throw 0;const url=location.protocol+'//'+location.hostname+':'+d.port+(tab==='contact'?'/#contact':'/#product');if(w)w.location=url;else location.assign(url)}
 catch{w?.close();toast(t('ما كدرنا نجهّز المعاينة.','The trial could not be prepared.'))}
 busy=false;bar()
}
async function versions(){try{const r=await fetch('backups');list=r.ok?await r.json():[]}catch{list=[]}if(tab==='backups')render()}
$('#save').onclick=save;$('#try').onclick=tryIt;$('#undo').onclick=()=>step(past,next);$('#redo').onclick=()=>step(next,past)
$('#globe').onclick=()=>hcLang.set(hcLang.now==='en'?'ar':'en')
hcLang.on(()=>draft&&render())
addEventListener('keydown',e=>{
 const k=e.key.toLowerCase(),typing=e.target.matches?.('input:not([type=color]),select')
 if((e.ctrlKey||e.metaKey)&&k==='s'){e.preventDefault();save()}
 else if((e.ctrlKey||e.metaKey)&&!typing&&(k==='z'||k==='y')){e.preventDefault();k==='y'||e.shiftKey?step(next,past):step(past,next)}
 else if(e.key==='Escape'&&!detail.hidden)DO.close()
})
addEventListener('beforeunload',e=>{if(dirty()&&!trial)e.preventDefault()})

async function load(){
 let r=await fetch('data',{cache:'no-store'}).catch(()=>null),d=r?.ok&&/json/.test(r.headers.get('content-type')||'')?await r.json():null
 if(!d){const text=await(await fetch('products.json',{cache:'no-store'})).text();trial=true;d={data:JSON.parse(text),version:'trial'}}
 draft=d.data;draft.contact??={...STAND_IN};version=d.version;saved=JSON.stringify(draft)
}
hcLang.dress()
load().then(()=>{
 if(trial)notice='<div class="note"><p>'+t('هذه نسخة تجربة من لوحة التحكم: جرّب كلشي براحتك. «احفظ» ينزّل ملفًا بتغييراتك وما يغيّر الموقع.','This is a trial copy of the control panel: try anything. “Save” downloads a file with your changes and does not change the site.')+'</p></div>'
 // What was not saved last time comes back, if the file is still the same.
 try{const old=JSON.parse(localStorage.getItem('hc-admin-draft')||'null');if(old?.version===version&&JSON.stringify(old.draft)!==saved){past=[saved];draft=old.draft;if(!trial)notice='<div class="note"><p>'+t('رجّعنا تغييراتك اللي ما انحفظت المرة السابقة.','Your unsaved changes from last time are back.')+'</p><button type="button" data-do="dropDraft">'+t('اتركها','Drop them')+'</button></div>'}}catch{}
 settle()
}).catch(err=>{console.error(err);page.innerHTML='<p class="empty">'+t('ما كدرنا نفتح البيانات. تأكد أن نافذة البرنامج مفتوحة وأعد تحميل الصفحة.','The data could not be opened. Check that the window of the program is open and reload the page.')+'</p>'})
