// Arabic and English. Loaded in the head of every page, before anything is drawn: it sets the language and
// the direction; nav.js then puts the words in (dress), and the globe in the menu changes them at once,
// without loading the page again, also inside the sections opened over the showroom.
// In the pages: <a data-en="Home">الرئيسية</a>, and data-en-label beside an aria-label. In the scripts:
// t(ar,en) the words now; text(ar,en) the end of a tag with its words, label(ar,en) an aria-label, both
// changing later by themselves; put(element,ar,en); on(fn) after each change.
// Browsers before 2022 do not know inert: the attribute is set all the same (nav.css keeps fingers off).
if(!('inert' in HTMLElement.prototype))Object.defineProperty(HTMLElement.prototype,'inert',{get(){return this.hasAttribute('inert')},set(v){this.toggleAttribute('inert',!!v)}})
window.hcLang=(()=>{
 const root=document.documentElement,heard=[]
 let now='ar'
 try{now=parent!==window&&parent.hcLang?.now||localStorage.getItem('hc-lang')||'ar'}catch{}
 if(now!=='en')now='ar'
 const safe=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')
 const face=()=>{root.lang=now;root.dir=now==='en'?'ltr':'rtl'}
 const t=(ar,en)=>now==='en'?en:ar
 function dress(){
  for(const e of document.querySelectorAll('[data-en]')){e.dataset.ar??=e.textContent;e.textContent=e.dataset[now]}
  for(const e of document.querySelectorAll('[data-en-label]')){
   if(!e.hasAttribute('data-ar-label'))e.setAttribute('data-ar-label',e.getAttribute('aria-label')||'')
   e.setAttribute('aria-label',e.getAttribute('data-'+now+'-label'))
  }
  root.classList.add('worded')
 }
 function set(to){
  if(to===now)return
  now=to;try{localStorage.setItem('hc-lang',to)}catch{}
  face();dress();for(const f of heard)f(now)
  for(const f of document.querySelectorAll('iframe'))try{f.contentWindow.hcLang?.set(to)}catch{}
 }
 face()
 return {get now(){return now},t,dress,set,on:f=>{heard.push(f)},
  text:(ar,en)=>' data-ar="'+safe(ar)+'" data-en="'+safe(en)+'">'+safe(t(ar,en)),
  label:(ar,en)=>' data-ar-label="'+safe(ar)+'" data-en-label="'+safe(en)+'" aria-label="'+safe(t(ar,en))+'"',
  put(e,ar,en){e.dataset.ar=ar;e.dataset.en=en;e.textContent=t(ar,en)},
  name(e,ar,en){e.setAttribute('data-ar-label',ar);e.setAttribute('data-en-label',en);e.setAttribute('aria-label',t(ar,en))}}
})()
