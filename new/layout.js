// Social links: put the full URL (https://...) for each network the site should show.
// Empty values are hidden. If every value is empty, the FOLLOW US block does not appear.
const SOCIAL_LINKS={Youtube:'',Pinterest:'',Facebook:'',Linkedin:'',Telegram:'',Whatsapp:'',Instagram:''}
const SOCIAL_ICONS={Youtube:'â–¶',Pinterest:'P',Facebook:'f',Linkedin:'in',Telegram:'âž¤',Whatsapp:'â˜',Instagram:'â—Ž'}
function art(w,h,body,alt=''){
 const xml='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>'
 return '<img alt="'+alt+'" src="data:image/svg+xml,'+encodeURIComponent(xml).replaceAll("'","%27")+'">'
}
const glyph=(s,label)=>art(32,32,'<text x="16" y="24" fill="white" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="24">'+s+'</text>',label)
{
 main.id='content'
 header.insertAdjacentHTML('beforebegin','<a class="skip" href="#content">Skip to content</a>')
 document.querySelectorAll('.bar').forEach(bar=>{
 const top=bar.querySelector('section'),nav=bar.querySelector('nav')
 const tools=bar.querySelector('aside')
 tools.outerHTML='<div class="tools">'+link('Agency',glyph('âš²','Search-location'))+link('Downloads',glyph('â­³','Download'))+'</div>'
 top.outerHTML='<section class="top"><div class="wrap">'+top.innerHTML+'</div></section>'
 nav.outerHTML='<section class="navigation"><div class="wrap"><section class="choices"><div>'+Array.from(nav.children).map((a,i)=>link(['Agency','VR 360','Product'][i],glyph(['â™™','âˆž','â–¥'][i],'')+['Agency','VR 360','Product'][i])).join('')+'</div></section></div></section>'
 })
 header.querySelectorAll('.open').forEach(b=>b.onclick=()=>pop.showModal())
 const networks=Object.entries(SOCIAL_LINKS).filter(([,url])=>url)
 const social=footer.querySelector('.consult div')
 social.innerHTML=networks.length?'<h2>FOLLOW US</h2><div class="social">'+networks.map(([name,url])=>'<a href="'+url+'" data-network="'+name+'">'+glyph(SOCIAL_ICONS[name],name)+'</a>').join('')+'</div>':''
 const list=footer.querySelector('.links div')
 list.outerHTML='<nav aria-label="Footer"><ul>'+Array.from(list.children).map(a=>'<li>'+a.outerHTML+'</li>').join('')+'</ul></nav>'
 const credit=footer.querySelector('.credit')
 credit.outerHTML='<section class="credit"><div class="wrap"><strong><span>â—ˆ</span>Haider Kozer</strong><h2>Â© 2020 - '+new Date().getFullYear()+' Haider Kozer</h2><h2>Website designed by Studio</h2></div></section>'
 for(const section of footer.querySelectorAll('.consult,.links')){
 const inside=document.createElement('div')
 inside.className='wrap'
 inside.append(...section.childNodes)
 section.append(inside)
 }
 footer.firstElementChild.className='footerBody'
 for(const inner of document.querySelectorAll('.agencyForm')){
 const outer=document.createElement('section')
 inner.before(outer)
 outer.append(inner)
 if(inner.tagName==='SECTION'){const box=document.createElement('div');box.className=inner.className;box.append(...inner.childNodes);inner.replaceWith(box)}
 }
}

for(const icon of document.querySelectorAll('.tools img,.social img')){
 const label=document.createElement('span')
 label.className='readerLabel'
 label.textContent=icon.alt
 icon.alt=''
 icon.after(label)
}
if(route==='home'){
 const article=main.querySelector('article')
 const desc=article.firstElementChild
 const copy=Array.from(desc.childNodes).find(n=>n.nodeType===3)
 copy.textContent='Large porcelain slabs bring a continuous surface to a building, from the entrance floor to the walls above it. Among the most popular finishes on the market, a polished glaze has a bright reflection that opens up a room. A matt surface keeps the grain visible in direct light. Compare the color of the tile body with the edge of the slab to find a desirable match for exposed corners.'
 const arch=main.querySelector('.hero div')
 arch.innerHTML=art(200,480,'<defs><filter id="rock"><feTurbulence type="fractalNoise" baseFrequency=".065 .018" numOctaves="5"/></filter></defs><rect width="200" height="480" filter="url(#rock)"/>','Stone finish')
 const sample=main.querySelector('.feature')
 sample.insertAdjacentHTML('beforeend','<div class="panel">'+art(200,300,'<path fill="#e9e2d5" d="M0 0h200v300H0z"/><path fill="#bfa889" d="M0 0h200v20H0zm8 25h3v260H8zm12 0h3v260h-3zm12 0h3v260h-3zm12 0h3v260h-3z"/><rect x="75" y="45" width="105" height="230" fill="#9c8d77"/>','Interior sample')+'</div>')
}


{
 for(const bar of document.querySelectorAll('.bar')){
 const shell=document.createElement('section')
 shell.className=bar.className
 if(bar.getAttribute('role')) shell.setAttribute('role','banner')
 shell.append(...bar.childNodes)
 bar.replaceWith(shell)
 }
 const links=footer.querySelector('.links')
 for(const where of ['beforebegin','afterend'])links.insertAdjacentHTML(where,'<section class="divider"><div class="wrap"><hr></div></section>')
}
if(route==='home'){
 const product=main.querySelector('article>div')
 const wrap=document.createElement('section')
 wrap.className='collection'
 product.parentNode.insertBefore(wrap,product)
 wrap.append(product)
 product.className='wrap'
 const sizeRow=main.querySelector('.sizes')
 const line=document.createElement('section')
 line.className='sizeRow'
 sizeRow.before(line)
 line.append(sizeRow)
 main.querySelector('.feature p').innerHTML='A new size for the facade and interior. We use this polished finish to bring out the color of Amazonite.<br><br>01'
}




{
 for(const bar of header.querySelectorAll('.bar')){
 const top=bar.querySelector('.top')
 const middle=top.querySelector('.wrap>a')
 middle.className='identity'
 const icon=middle.querySelector('b')
 icon.innerHTML='<span>â—ˆ</span>Haider Kozer'
 const media=matchMedia('(max-width:1024px)')
 function switchHeader(){
 const el=document.createElement(media.matches?'div':'section')
 const current=top.parentElement
 el.className='bar'
 if(current.hasAttribute('role'))el.setAttribute('role','banner')
 el.append(...current.childNodes)
 current.replaceWith(el)
 }
 switchHeader()
 media.addEventListener('change',switchHeader)
 }
}
if(route==='home'){
 const sizes=main.querySelector('.sizes')
 const sizeSection=main.querySelector('.sizeRow')
 sizeSection.className='formatRow'
 sizes.classList.add('wrap')
 const feature=main.querySelector('.feature')
 const section=document.createElement('section')
 section.className='feature'
 section.append(...feature.childNodes)
 feature.replaceWith(section)
 section.querySelector('p').innerHTML='The blue and green tones of Amazonite bring out the beauty of polished porcelain. Compare sizes and choose a place for each finish.<br><br>01'
}


if(route==='home'){
 const intro=main.querySelector('.headline')
 const strip=document.createElement('section')
 strip.className='introStrip'
 intro.before(strip)
 strip.append(intro)
 intro.classList.add('wrap')
 const product=main.querySelector('.collection .wrap')
 const copy=Array.from(product.childNodes).find(n=>n.nodeType===3)
 copy.textContent='The 160 Ã— 80 porcelain slab is a popular size for large rooms. We use this format to carry a pattern across a wall or floor with fewer joints. Its dense body also makes it a practical choice for the facade of a building. The new collection takes its colors from natural stone. Green Amazonite, blue onyx and pale marble are among the finishes in the range. Place the samples beside each other to compare the veins and the way each polished surface reflects light. You can also explore the available sizes in the catalog.'
 for(const panel of main.querySelectorAll('.gold,.stone,.black')){
 const inside=document.createElement('div')
 inside.className='wrap showcase'
 panel.append(inside)
 }
 const panel=main.querySelector('.hero div')
 const ribs=Array.from({length:70},(_,i)=>{
 const x=i*16-60,dx=x-500
 return '<path d="M'+x+' 0 Q'+(500+dx*.6)+' 175 '+(500+dx*.6)+' 410V900" fill="none" stroke="'+(i%2?'#b8a994':'#7d7061')+'" stroke-width="4"/>'
 }).join('')
 const side='M-30 315Q150 315 150 460V844H-30Z'
 const decor=art(1000,1000,'<defs><linearGradient id="light"><stop stop-color="#80766c"/><stop offset=".65" stop-color="#eee8e0"/><stop offset="1" stop-color="white"/></linearGradient><linearGradient id="ground" x2="0" y2="1"><stop stop-color="#c4b8ab"/><stop offset="1" stop-color="#faf6ec"/></linearGradient></defs><rect width="1000" height="1000" fill="#14100e"/>'+ribs+'<path d="'+side+'" fill="url(#light)" stroke="#fff" stroke-width="10"/><path d="'+side+'" transform="translate(1000) scale(-1 1)" fill="url(#light)" stroke="#fff" stroke-width="10"/><path d="M0 809L240 864H760L1000 809V1000H0Z" fill="url(#ground)"/><path d="M0 815L230 864 60 1000M1000 815L770 864 940 1000" fill="none" stroke="#a89a87" stroke-width="3"/>')
 panel.insertAdjacentHTML('beforebegin',decor.replace('<img','<img class="surround"'))
 panel.innerHTML=art(220,520,'<defs><filter id="mineral"><feTurbulence type="fractalNoise" baseFrequency=".085 .035" numOctaves="5" seed="21"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="2.4" intercept="-.7"/><feFuncG type="linear" slope="2.4" intercept="-.7"/><feFuncB type="linear" slope="2.4" intercept="-.7"/></feComponentTransfer></filter></defs><rect width="220" height="520" fill="#e4d8c4"/><rect width="220" height="520" filter="url(#mineral)" opacity=".78"/>','Polished stone sample')
 const details=art(260,220,'<defs><linearGradient id="base"><stop stop-color="#ede5d6"/><stop offset=".47" stop-color="#b1a490"/><stop offset=".8" stop-color="#f4ece0"/><stop offset="1" stop-color="#d2c4af"/></linearGradient></defs><ellipse cx="130" cy="201" rx="112" ry="16" fill="#a99a88"/><path d="M110 130H150L158 177L188 198H72L104 177Z" fill="url(#base)"/><path d="M5 92Q22 168 130 162Q232 168 255 92Z" fill="url(#base)"/><ellipse cx="130" cy="92" rx="125" ry="27" fill="#faf7ef"/><ellipse cx="130" cy="92" rx="108" ry="18" fill="#4b4034"/>'+[34,59,90,72,45,65,36].map((h,i)=>'<rect x="'+(48+i*24)+'" y="'+(95-h)+'" width="18" height="'+h+'" rx="4" fill="'+['#51301b','#ae854f','#291f19'][i%3]+'"/>').join(''))
 panel.insertAdjacentHTML('afterend',details.replace('<img','<img class="vessel"'))
 const stage=main.querySelector('article')
 const sample=art(720,630,'<defs><linearGradient id="wall"><stop stop-color="#574335"/><stop offset=".5" stop-color="#100d0b"/><stop offset="1" stop-color="#58483e"/></linearGradient><pattern id="floor" width="190" height="125" patternUnits="userSpaceOnUse" patternTransform="skewX(-40)"><rect width="190" height="125" fill="#645e57" stroke="#363433" stroke-width="3"/></pattern></defs><rect width="720" height="630" fill="#797570"/><path d="M0 430H720V630H0Z" fill="url(#floor)"/><path d="M100 0H590L550 474H60Z" fill="url(#wall)"/><path d="M285 0V55L220 92H350L289 55Z" fill="#a59072"/><path d="M96 322H464L404 350H56Z" fill="#9b7756"/><path d="M80 350H100L86 538H72ZM396 350H418L439 533H421Z" fill="#775c48"/>'+[120,245,370].map(x=>'<path d="M'+x+' 400l24 150m41 -150l-10 150" stroke="#946f4c" stroke-width="9"/><rect x="'+x+'" y="339" width="93" height="88" rx="21" fill="#655043"/>').join(''))
 stage.insertAdjacentHTML('afterbegin',sample.replace('<img','<img class="room"'))
}


{
 const contact=footer.querySelector('.consult input')
 contact.type='text'
 contact.removeAttribute('pattern')
 contact.removeAttribute('required')
 contact.placeholder='Place your mail or phone number'
 contact.setAttribute('aria-label','Email or phone number')
 const icons=['\uf689','\uf019','\uf05a']
 header.querySelectorAll('.tools a').forEach((a,i)=>{
 const icon=document.createElement('i')
 icon.className='symbol'
 icon.textContent=icons[i%2]
 icon.setAttribute('aria-hidden','true')
 a.querySelector('img').replaceWith(icon)
 })
 header.querySelectorAll('.choices a').forEach((a,i)=>{
 const icon=document.createElement('i')
 icon.className='symbol'
 icon.textContent=['\uf500','\uf729','\uf518','\uf49e','\uf144','\uf05a'][i%6]
 icon.setAttribute('aria-hidden','true')
 a.querySelector('img').replaceWith(icon)
 })
 if(route==='agency') main.querySelector('form button').innerHTML='<i class="symbol" aria-hidden="true">&#xf2b5;</i> Start Cooperation'
 footer.querySelectorAll('.social a').forEach(a=>{
 a.title=a.textContent
 a.querySelector('img').outerHTML='<span class="network" aria-hidden="true">'+SOCIAL_ICONS[a.dataset.network]+'</span>'
 })
}





if(route==='home'){
 const surround=main.querySelector('.surround')
 surround.src=surround.src.replace(encodeURIComponent('viewBox='),encodeURIComponent('preserveAspectRatio="none" viewBox='))
 const arch=main.querySelector('.hero div')
 arch.insertAdjacentHTML('afterend','<a class="scrollHint" href="#products" aria-label="View collection"></a>')
 const formats=Array.from(main.querySelectorAll('.sizes button'))
 const headings=main.querySelector('.headline')
 const description=Array.from(main.querySelector('.collection .wrap').childNodes).find(n=>n.nodeType===3)
 const copies=[description.textContent,'The square format places the focus on the stone pattern. Use it to carry a continuous finish from the entrance into the living space.','Soft light brings out the veins in dark porcelain. The polished surface reflects the shapes of the room, from the dining table to the light above it.','Choose the matt finish for subtle color and a softer reflection. Look at the surface in both daylight and evening light to compare its tones.']
 formats.forEach((button,i)=>{
 button.setAttribute('aria-label',button.textContent+' '+(i===3?'Matt':'Nano Polished'))
 button.addEventListener('click',()=>{
 description.textContent=copies[i]
 main.querySelector('.room').style.filter=['brightness(1.2)','sepia(.35)','none','saturate(.35)'][i]
 formats.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
 })
 })
 const compact=matchMedia('(max-width:1024px)')
 const phone=matchMedia('(max-width:767px)')
 const refresh=()=>{
 // The final home layout (below) replaces #products, so these buttons leave the page.
 // Once they are detached, a breakpoint change has nothing left to update.
 if(!formats[0]||!formats[0].isConnected)return
 headings.innerHTML='Haider Kozer, Manufacturer of <span>'+(phone.matches?'Slab':compact.matches?'Luxury':'')+'</span> Porcelain tile'
 formats[compact.matches?2:0].click()
 }
 compact.addEventListener('change',refresh)
 phone.addEventListener('change',refresh)
 refresh()
}


{
 const symbols=[
 '<circle cx="8" cy="6" r="3"/><path d="M2 15q0-6 6-6t6 6M1 6v5m14-5v5"/>',
 '<path d="M1 4h14v8h-4L8 9l-3 3H1z"/><circle cx="5" cy="7" r="1"/><circle cx="11" cy="7" r="1"/>',
 '<path d="M1 2l7 2 7-2v11l-7 2-7-2zM8 4v11M4 3v11M12 3v11"/>',
 '<path d="M1 5l7-4 7 4v7l-7 4-7-4zM1 5l7 4 7-4M8 9v7M5 3l7 4"/>',
 '<rect x="1" y="2" width="14" height="12" rx="2"/><path d="M6 5v6l5-3z" fill="white"/>',
 '<circle cx="8" cy="8" r="7" fill="white"/><path stroke="#333" stroke-width="2.5" d="M8 4v2m0 1v6"/>'
 ]

 const wordmark='<img class="hc-logo" src="haider-kozer.svg" alt="">Haider Kozer'
 header.querySelectorAll('.bar').forEach(bar=>{
 const identity=bar.querySelector('.identity')
 identity.innerHTML=wordmark
 const row=bar.querySelector('.top .wrap')
 for(const control of Array.from(row.children)){
 const cell=document.createElement('div')
 cell.className='topCell'
 control.before(cell)
 cell.append(control)
 }
 bar.querySelectorAll('.choices a').forEach((el,i)=>{
 const label=['Agency','VR 360Â°','Product'][i]
 const width=[58,61,61][i]
 const offset=(90-width-(i===1?0:15))/2
 const icon=i===1?'':'<g transform="translate('+offset+' 13) scale(.79)" stroke="white" stroke-width="1.6" fill="none">'+symbols[i===2?3:i]+'</g>'
 el.innerHTML=art(90,40,icon+'<text x="'+(offset+(i===1?0:15))+'" y="25" font-family="Segoe UI,sans-serif" font-size="16" font-weight="600" fill="white" textLength="'+width+'" lengthAdjust="spacingAndGlyphs">'+label+'</text>',label)
 })
 })
 const emblem=footer.querySelector('.credit strong span')
 emblem.innerHTML='<img class="hc-logo" src="haider-kozer.svg" alt="">'
}


if(route==='agency'){
 const boundary=document.createElement('section')
 boundary.className='footerGap'
 boundary.innerHTML='<div class="wrap"></div>'
 main.append(boundary)
 const section=main.querySelector('.agencyForm').parentElement
 section.className='application'
}


document.title='Haider Kozer | '+({home:'Porcelain Tile',agency:'Agency',download:'Downloads'}[route]||'Collections')
header.querySelectorAll('.bar + .bar').forEach(el=>el.remove())
if(route==='home'){
 const hero=main.querySelector('.hero')
 // The page is a walk through the showroom: scrolling moves from place to place (home/entrance.js).
 const places=[
  ['Product','/product/','بورسلين للجدران والأرضيات، وسيراميك للجدران.','شوف المقاسات'],
  ['Agency','/agency/','قدّم طلب وكالة Haider Kozer.','قدّم طلبك'],
  ['3D','/3d','تجوّل في الصالة وبدّل بلاط الجدران والأرضية.','ادخل الصالة'],
  ['VR 360°','/360-Export','جرّب البلاط داخل الغرف.','افتح المعرض']
 ]
 const journey=document.createElement('div')
 journey.className='journey walk'
 journey.style.setProperty('--stops',places.length+1)
 // Own tag names: old rules in style.css style every div and article on this page.
 const chapters=document.createElement('hc-places')
 chapters.className='chapters'
 chapters.lang='ar'
 chapters.innerHTML='<h1>Haider Kozer</h1>'+places.map(([name,href,text,action])=>'<hc-place><h2>'+name+'</h2><p>'+text+'</p><a href="'+href+'">'+action+'</a></hc-place>').join('')
 main.replaceChildren(journey)
 journey.append(hero)
 // The flat panorama: shown when the browser has no WebGL or the 3D entrance fails to load.
 function flatPanorama(){
  const canvas=document.createElement('canvas')
  canvas.setAttribute('aria-label','Haider Kozer panoramic showroom')
  hero.replaceChildren(canvas)
  hero.classList.remove('entrance','live')
  journey.classList.remove('walk')
  journey.append(chapters)
  const photo=new Image()
  let yaw=0, start=null
  canvas.tabIndex=0
  canvas.style.touchAction='pan-y'
  photo.onload=()=>{
   const ctx=canvas.getContext('2d')
   let width,height,span,frame
   function paint(){
    frame=0
    const x=(width-span)/2 + yaw*span, y=(height-span/2)/2
    ctx.imageSmoothingQuality='high'
    const left=x-Math.floor((x+span)/span)*span
    for(let i=left;i<width;i+=span)ctx.drawImage(photo,Math.round(i),Math.round(y),Math.ceil(span)+1,Math.ceil(span/2)+1)
   }
   function resize(){
    const ratio=Math.min(devicePixelRatio,2)
    if(!hero.clientWidth||!hero.clientHeight)return
    if(hero.clientHeight>hero.clientWidth*1.58)hero.style.setProperty('height',Math.round(hero.clientWidth*1.58)+'px','important')
    width=canvas.width=Math.round(hero.clientWidth*ratio)
    height=canvas.height=Math.round(hero.clientHeight*ratio)
    span=Math.max(height*2,width*1.14)
    paint()
   }
   function turn(dx){
    yaw=(yaw+dx)%1
    if(!frame)frame=requestAnimationFrame(paint)
   }
   new ResizeObserver(resize).observe(hero)
   resize()
   canvas.onpointerdown=e=>{start=e.clientX;canvas.setPointerCapture(e.pointerId)}
   canvas.onpointermove=e=>{if(start===null)return;turn((e.clientX-start)*width/(span*hero.clientWidth));start=e.clientX}
   canvas.onlostpointercapture=()=>start=null
   canvas.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){turn(e.key==='ArrowLeft'?.06:-.06);e.preventDefault()}if(e.key==='Home'){yaw=0;paint()}}
   canvas.ondblclick=()=>{yaw=0;paint()}
  }
  photo.src='haider-showroom.webp'
 }
 function hasWebGL(){
  try{return !!document.createElement('canvas').getContext('webgl2')}catch{return false}
 }
 if(!hasWebGL())flatPanorama()
 else{
  // A still of the 3D view first, then the live scene fades in over it (home/entrance.js).
  hero.classList.add('entrance')
  const poster=new Image()
  poster.className='poster'
  poster.alt='Haider Kozer showroom entrance'
  poster.fetchPriority='high'
  poster.src=hero.clientWidth<hero.clientHeight?'home/poster-tall.webp?v=0ddddcb614':'home/poster.webp?v=0362a956d4'
  hero.replaceChildren(poster,chapters)
  const start=()=>import('./home/entrance.js?v=85dd747ab0').then(m=>m.default(hero)).catch(err=>{console.warn('3D entrance unavailable, showing the flat panorama',err);flatPanorama()})
  if(document.readyState==='complete')start()
  else addEventListener('load',start,{once:true})
 }
 import('./home/onepage.js?v=85dd747ab0').then(m=>m.default(hero,places)).catch(err=>console.warn('Sections open as separate pages',err))

}
