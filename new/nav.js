(()=>{
const head=document.querySelector('header'),foot=document.querySelector('footer'),main=document.querySelector('main')
const image=document.querySelector('link[rel=icon]').href
const brand='<a class="hcBrand" href="/" dir="ltr"><img src="'+image+'" alt="">Haider Kozer</a>'
const current=HC_PATH.replace(/\/$/,'')||'/'
const items=[['/','Home'],['/product/','Product'],['/360-Export','VR 360°']]
// Agency waits for a new place (the owner's request): its page stays at /agency/, with no link to it.
// /3d is reached from VR 360°, so that section stays highlighted there.
// Opened inside the home page (home/onepage.js): that page's own menu stays on top.
const framed=(()=>{try{return parent!==window&&parent.document.documentElement.classList.contains('onepage')}catch{return false}})()
if(framed)document.documentElement.classList.add('framed')
const section=current==='/3d'?'/360-Export':current
const links=items.map(([path,name])=>'<a href="'+path+'" '+((path.replace(/\/$/,'')||'/')===section?'aria-current="page"':'')+'>'+name+'</a>').join('')
head.id='hcTop'
head.innerHTML='<div class="hcInner">'+brand+'<nav id="hcLinks" aria-label="Main">'+links+'</nav><a href="/download" class="hcDownload" aria-label="Downloads"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg><span>Downloads</span></a><button class="hcMenu" aria-label="Menu" aria-expanded="false" aria-controls="hcLinks">☰</button></div>'
const toggle=head.querySelector('button')
function open(v){head.classList.toggle('expanded',v);toggle.setAttribute('aria-expanded',String(v));toggle.textContent=v?'×':'☰'}
toggle.onclick=()=>open(!head.classList.contains('expanded'))
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&head.classList.contains('expanded')){open(false);toggle.focus()}})
document.addEventListener('click',e=>{if(!head.contains(e.target))open(false)})
if(current==='/product'){
 const tabs=document.createElement('nav')
 tabs.id='hcTabs'
 tabs.innerHTML='<a href="#porcelain">بورسلين</a><a href="#ceramic">سيراميك</a>'
 main.prepend(tabs)
 window.dispatchEvent(new Event('scroll'))
}
if(current==='/agency'){
 const form=main.querySelector('form')
 const fields=['Full name','Email','Phone number','City','Showroom address','Previous business partners']
 form.querySelectorAll('label').forEach((label,i)=>{
 const field=label.querySelector('input,textarea')
 field.placeholder=''
 field.id='field'+i
 label.replaceChildren(fields[i],field)
 })
 form.className='hcForm'
 form.setAttribute('aria-label','Agency application')
 form.querySelector('button').textContent='Check application'
 const note=document.createElement('small')
 note.textContent='Local preview only. Your details will not be sent.'
 note.setAttribute('role','status')
 form.append(note)
 form.onsubmit=e=>{e.preventDefault();note.textContent='All required fields are complete. No details were sent.'}
 main.id='hcAgency'
 main.innerHTML='<aside><div><small>HAIDER KOZER</small><h1>Become a partner</h1><p>Tell us about your showroom and the brands you work with.</p></div></aside><section><h2>Agency application</h2></section>'
 main.querySelector('section').append(form)
}
// No footer (the owner's request); the earlier one is in _archive/footer.
foot.remove()
})()
