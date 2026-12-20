// Each state is a complete image. The two photographs share a projection.
(()=>{
 const sim=one('.sim');
 if(!sim)return;
 const stage=one('.simulation',sim), buttons=all('.lamp button',sim);
 const frames=['drawing','day','night'].map(k=>one('.'+k,stage)), caption=one('.phase-note',sim);
 const ready=frames.map(frame=>frame.decode().catch(()=>{}));
 let selected=0,revision=0;
 async function show(n,automatic=false){
   const ticket=++revision;
   await ready[n];
   if(ticket!==revision||!frames[n].naturalWidth||(automatic&&!timer.canRun()))return;
   selected=n;
   pressed(buttons,n);
   // Reveal the next layer over an opaque base. Never fade both images out.
   stage.dataset.view=frames[n].className;
   stage.setAttribute('aria-label',frames[n].dataset.label);
   caption.textContent=frames[n].dataset.note;
 }
 const timer=slideshow(stage,one('[data-loop="sign"]',sim),()=>show((selected+1)%3,true),3650);
 buttons.forEach((btn,n)=>btn.onclick=()=>{timer.linger();show(n)});
})();
