(()=>{'use strict';
const screen=document.querySelector('.intro-screen');
if(!screen)return;
const body=document.body;
const skip=screen.querySelector('.intro-skip');
const stage=screen.querySelector('.intro-logo-stage');
const target=document.querySelector('.hero-logo');
const started=performance.now();
const sequenceReadyTime=1350;
const logoRatio=1168/491;
let finished=false;
let queued=false;

function containedRect(element,ratio){
  const box=element.getBoundingClientRect();
  const boxRatio=box.width/box.height;
  if(boxRatio>ratio){
    const width=box.height*ratio;
    return {left:box.left+(box.width-width)/2,top:box.top,width,height:box.height};
  }
  const height=box.width/ratio;
  return {left:box.left,top:box.top+(box.height-height)/2,width:box.width,height};
}

function finish(){
  if(finished)return;
  const remaining=sequenceReadyTime-(performance.now()-started);
  if(remaining>0){
    if(!queued){
      queued=true;
      window.setTimeout(()=>{queued=false;finish()},remaining);
    }
    return;
  }
  finished=true;
  // Rects are in screen pixels; on large screens the page is zoomed, so convert to CSS pixels.
  const z=parseFloat(getComputedStyle(document.documentElement).zoom)||1;
  const scale=r=>({left:r.left/z,top:r.top/z,width:r.width/z,height:r.height/z});
  const from=scale(stage.getBoundingClientRect());
  const to=scale(containedRect(target,logoRatio));
  Object.assign(stage.style,{position:'fixed',left:from.left+'px',top:from.top+'px',width:from.width+'px',height:from.height+'px',margin:'0'});
  screen.style.setProperty('--intro-target-left',to.left+'px');
  screen.style.setProperty('--intro-target-top',to.top+'px');
  screen.style.setProperty('--intro-target-width',to.width+'px');
  screen.style.setProperty('--intro-target-height',to.height+'px');
  requestAnimationFrame(()=>requestAnimationFrame(()=>body.classList.add('intro-leaving')));
  window.setTimeout(()=>{
    screen.remove();
    body.classList.remove('intro-pending','intro-leaving');
  },1450);
}

skip.addEventListener('click',finish);
window.addEventListener('keydown',event=>{
  if(event.key==='Enter'||event.key==='Escape'||event.key===' '){
    event.preventDefault();
    finish();
  }
},{once:true});
window.setTimeout(finish,sequenceReadyTime);
})();
