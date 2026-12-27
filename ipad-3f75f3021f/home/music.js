// Quiet music (home/music.mp3: a piano piece made for this site, tools/music.py). Browsers allow sound only after
// the visitor touched the page, so it begins, very softly, with the first touch or key; the button in the menu
// stops it, and that choice is remembered. Nothing is fetched before the first touch.
import {generous} from './../stone.js?v=b572e8c8b1'
const FILE='home/music.mp3?v=3aecedcec6',LOUD=.42
// The piece goes round without a seam: the file holds it and a second and a half of its beginning once more, so any
// stretch of exactly this length can repeat (what a decoder adds at the start does not matter).
const FROM=.25,ROUND=16*4*60/56
export default function(){
 const button=document.querySelector('.hcMusic'),Sound=window.AudioContext||window.webkitAudioContext
 if(!button||!Sound)return
 const KEY='hc-music',saved=()=>{try{return localStorage.getItem(KEY)}catch{return null}},save=v=>{try{localStorage.setItem(KEY,v)}catch{}}
 // On a phone the bar is full: the button is a line of the open menu.
 const narrow=matchMedia('(max-width:560px)'),tools=document.querySelector('.hcTools'),links=document.querySelector('#hcLinks')
 const place=()=>narrow.matches?links.append(button):tools.insertBefore(button,tools.querySelector('.hcGlobe'))
 place();narrow.addEventListener('change',place);button.hidden=false
 let wanted=saved()?saved()==='on':generous(),sound=null,gain,making=null,resting=0
 function show(){
  const on=!!sound&&wanted&&!failed
  button.setAttribute('aria-pressed',String(on));hcLang.name(button,...(on?['إيقاف الموسيقى','Stop the music']:['تشغيل الموسيقى','Play the music']))
 }
 let failed=false
 const fade=(to,s)=>{const t=sound.currentTime;gain.gain.cancelScheduledValues(t);gain.gain.setValueAtTime(gain.gain.value,t);gain.gain.linearRampToValueAtTime(to,t+s)}
 // Must be called while the browser knows of a touch.
 function play(){
  clearTimeout(resting);failed=false
  if(!sound){
   // On iPhone and iPad: quiet company, silent when the device is, and never in place of the visitor's own music.
   try{if(navigator.audioSession)navigator.audioSession.type='ambient'}catch{}
   sound=new Sound();gain=sound.createGain();gain.gain.value=0;gain.connect(sound.destination)
  }
  sound.resume().catch(()=>{})
  making??=(async()=>{
   const r=await fetch(FILE,{priority:'low'});if(!r.ok)throw new Error(r.status+' music')
   const data=await r.arrayBuffer(),piece=await new Promise((go,no)=>sound.decodeAudioData(data,go,no))
   const s=sound.createBufferSource();s.buffer=piece;s.loop=true;s.loopStart=FROM;s.loopEnd=FROM+ROUND;s.connect(gain);s.start(0,FROM)
  })()
  making.then(()=>{if(wanted&&!document.hidden)fade(LOUD,3.5)},err=>{making=null;failed=true;console.warn('music not loaded',err);show()})
  show()
 }
 function rest(s){
  if(!sound)return
  fade(0,s);clearTimeout(resting);resting=setTimeout(()=>sound.suspend().catch(()=>{}),s*1000+80)
 }
 button.onclick=()=>{
  if(sound&&wanted&&!failed){wanted=false;save('off');rest(.5)}else{wanted=true;save('on');play()}
  show()
 }
 // The first touch; also the next one after the device had taken the sound away (a call, another app).
 const touched=e=>{
  if(!wanted||failed||document.hidden||button.contains(e.target)||sound?.state==='running')return
  if(navigator.userActivation&&!navigator.userActivation.isActive)return
  play()
 }
 for(const k of ['pointerup','touchend','click','keydown'])addEventListener(k,touched,{capture:true,passive:true})
 // Nobody listens to a page that is not seen.
 document.addEventListener('visibilitychange',()=>{if(!sound||!wanted)return;if(document.hidden)rest(.3);else{clearTimeout(resting);sound.resume().then(()=>making).then(()=>{if(wanted&&!document.hidden)fade(LOUD,1.5)},()=>{})}})
 show()
 window.__hcMusic={get state(){return {on:!!sound&&wanted&&!failed,sound:sound?.state,loud:gain?.gain.value}},get gain(){return gain},get context(){return sound}}      // for the tests
}
