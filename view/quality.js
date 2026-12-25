// Phones and iPads (little memory for pictures) and narrow windows get the light files. Touch tables are
// computers with a large touch screen: they get everything in full.
export const light=matchMedia('(max-width:780px)').matches||/Android|iPhone|iPad|iPod/.test(navigator.userAgent)||/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1

// Sharpness that follows the device: when the view keeps moving slower than about 38 pictures a second the
// next steps are drawn a little coarser, and as soon as it rests the picture is drawn once at full
// sharpness. A device that keeps up never sees a change.
// renderer; resized(): called after a change; redraw(): asks for one more picture.
export function quality(renderer,resized,redraw){
 const full=renderer.getPixelRatio(),steps=[1,.8,.64,.52].map(k=>Math.max(full*k,Math.min(full,.8))).filter((r,i,all)=>!i||r<all[i-1])
 let step=0,seen=[],smooth=0,rest=0,tries=2,idle=true
 const use=r=>{if(Math.abs(renderer.getPixelRatio()-r)>.001){renderer.setPixelRatio(r);resized();return true}}
 return {
  // Before each picture of a movement; ms: since the one before.
  moving(ms){
   clearTimeout(rest);rest=setTimeout(()=>{seen=[];smooth=0;idle=true;if(use(full))redraw()},Math.max(300,Math.min(ms*2,1500)))
   if(idle)idle=false              // the first picture after a rest: no time to compare with
   else{
    seen.push(ms);if(seen.length>24)seen.shift()
    smooth=ms<18?smooth+1:0
    // Sixteen slow ones in the last 24, or six very slow ones in a row.
    const slow=seen.length===24&&seen.filter(t=>t>26).length>15||seen.length>5&&seen.slice(-6).every(t=>t>60)
    if(slow&&step<steps.length-1){step++;seen=[];smooth=0}
    else if(smooth>150&&step&&tries){step--;tries--;seen=[];smooth=0}
   }
   use(steps[step])
  },
  get ratio(){return renderer.getPixelRatio()}
 }
}
