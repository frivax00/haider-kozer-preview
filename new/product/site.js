const sections=[...document.querySelectorAll('main section')]
for(const section of sections){
 const buttons=section.querySelectorAll('button')
 function choose(btn){
  for(const other of buttons)other.setAttribute('aria-pressed',String(other===btn))
  const {l,w}=btn.dataset
  section.querySelector('output').innerHTML='<bdi dir="ltr">'+l+' × '+w+'</bdi> سم'
  section.querySelector('.shape').style.aspectRatio=l+'/'+w
 }
 buttons.forEach(b=>b.onclick=()=>choose(b))
 choose(buttons[0])
}
function highlight(){
 const bottom=window.innerHeight+scrollY>=document.documentElement.scrollHeight-2
 const active=bottom||sections[1].getBoundingClientRect().top<innerHeight*.48?1:0
 document.querySelectorAll('nav a[href^="#"]').forEach((a,i)=>a.setAttribute('aria-current',i===active?'location':'false'))
}
addEventListener('scroll',highlight,{passive:true})
addEventListener('resize',highlight)
highlight()
