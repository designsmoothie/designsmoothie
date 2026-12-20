// Keep mockup labels and initial photo ratios in sync across the cover and the reader.
const isLandscapePrint=(group,d)=>d?.orientation!=='portrait'&&!['menus','posters','banners','stickers'].includes(group);
const printLabel=group=>({
  air:'매장 전경',flyers:'전단지 목업',cards:'인쇄물 목업',
  foamex:'포맥스 목업',headers:'포장 목업',bunting:'현수막 목업',invitations:'접지 목업',thanks:'인쇄물 목업',
  banners:'배너 목업',posters:'포스터 목업'
}[group]||'매장 목업');
function newPrintImage(group,d){
 const img=isLandscapePrint(group,d)?new Image(1536,1024):/edition(?:8|12)\//.test(d.scene)?new Image(1024,1536):new Image(768,1024);
 img.alt=d.brand+' '+d.print+' '+printLabel(group);
 img.decoding='async';
 img.src=d.scene;
 return img;
}
function makeViewer(getGroup,entries,onSelect,onClose){
 let prints=[],group,side=0,dispose;
 const faces=one("#print-faces"), faceButtons=all("button",faces);
 let item=0,enlarged=false,fullWidth=0,fullHeight=0,inStore=true;
 const two=n=>String(n).padStart(2,'0');
 const dialog=one('#print-reader'),viewport=one('.print-viewport');
 const frame=one('#print-image'),zoom=one('#print-zoom'),fit=one('#print-fit');
 const changeMode=one('#print-mode');
 const wrap=n=>(n+prints.length)%prints.length;
 function swipe(node,fn){
   let start;
   node.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
   node.addEventListener('touchcancel',()=>start=null,{passive:true});
   node.addEventListener('touchend',e=>{
     if(!start||!e.changedTouches.length||enlarged&&dialog.open)return;
     const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
     start=null;
     if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5){
       if(e.cancelable)e.preventDefault();
       fn(item+(dx<0?1:-1));
     }
   },{passive:false});
 }

 function size(){
   const narrow=matchMedia('(max-width:720px)').matches;
   const pad=narrow?24:48;
   const w=viewport.clientWidth,h=viewport.clientHeight;
   const factor=Math.min((w-pad)/fullWidth,(h-pad)/fullHeight);
   const fitW=Math.max(1,Math.floor(factor*fullWidth));
   const tall=fullHeight/fullWidth>1.8;
   // Fit tall menu boards to the phone's width. Allow horizontal panning for landscape posters.
   const zoomW=tall?Math.max(fitW*1.28,Math.min(w,Math.max(620,fullWidth))):Math.max(fitW*1.35,Math.min(fullWidth,w*2));
   viewport.style.setProperty('--fit',fitW+'px');
   viewport.style.setProperty('--zoom',Math.round(zoomW)+'px');
 }
 function setZoom(state,focus){
   enlarged=state;
   const old=frame.getBoundingClientRect();
   const focal=focus&&focus.detail>0;
   const x=focal?norm((focus.clientX-old.left)/old.width):.5;
   const y=focal?norm((focus.clientY-old.top)/old.height):0;
   dialog.classList.toggle('enlarged',enlarged);
   fit.textContent=enlarged?'전체 보기':'확대';
   fit.setAttribute('aria-pressed',String(enlarged));
   zoom.setAttribute('aria-label',enlarged?'작업물 전체 보기':'작업물 확대');
   size();
   viewport.scrollTop=enlarged?frame.offsetHeight*y-viewport.clientHeight*.5:0;
   viewport.scrollLeft=enlarged?frame.offsetWidth*x-viewport.clientWidth*.5:0;
 }
 function display(n,storeView=inStore,face=0){
   prints=entries();group=getGroup();
   dialog.classList.toggle('single',prints.length===1);
   const nextIndex=wrap(n);
   item=nextIndex;
   onSelect?.(item);
   const entry=prints[item],d=entry.dataset;
   inStore=storeView||!d.source;
   const isSheet=!inStore&&d.css;
   dispose?.();dispose=null;
   const copy=inStore?newPrintImage(group,d):new Image(+(face&&d.bw||d.w),+(face&&d.bh||d.h));
   side=d.back&&face?1:0;
   const sideName=d.back?(side?'뒷면':'앞면'):'도안';
   if(!inStore){copy.src=side?d.back:d.source;copy.alt=d.brand+' '+d.print+' '+sideName}
   faces.hidden=!d.back;
   dialog.classList.toggle('two-sides',!!d.back);
   pressed(faceButtons,inStore?-1:side);
   changeMode.hidden=!d.source;
   changeMode.textContent=d.back?'목업':inStore?'도안 보기':'목업 보기';
   if(d.back)changeMode.setAttribute('aria-pressed',inStore);else changeMode.removeAttribute('aria-pressed');
   fullWidth=isSheet?607:+copy.getAttribute('width');
   if(inStore)copy.addEventListener('load',()=>{
     if(frame.contains(copy)){fullWidth=copy.naturalWidth;fullHeight=copy.naturalHeight;size()}
   },{once:true});
   fullHeight=isSheet?1827:+copy.getAttribute('height');
   frame.className=isSheet?d.css:'';
   frame.replaceChildren(copy);
   if(!inStore&&!side&&d.foil)dispose=window.finishFoil?.(copy,d.foil);
   if(!inStore&&side&&d.scratch)dispose=scratchTicket(frame,copy,dialog);
   one('#print-title').textContent=d.print+' · '+(inStore?(d.back?'양면 목업':printLabel(group)):sideName);
   one('#print-brand').textContent=d.brand;
   one('#print-count').textContent=two(item+1)+' / '+two(prints.length);
   if(!dialog.open)showSheet(dialog);
   setZoom(false);
   run(frame,[{opacity:.3,transform:'translateY(7px)'},{opacity:1,transform:'none'}],330);
 }
 changeMode.onclick=()=>display(item,!!prints[item].dataset.back||!inStore);
 faceButtons.forEach((btn,n)=>btn.onclick=()=>display(item,false,n));
 dialog.addEventListener('close',()=>{dispose?.();dispose=null;enlarged=false;onClose?.()});
 swipe(viewport,n=>display(n));
 one('#print-prev').onclick=()=>display(item-1);
 one('#print-next').onclick=()=>display(item+1);
 fit.onclick=()=>setZoom(!enlarged);
 zoom.onclick=e=>setZoom(!enlarged,e);
 dialog.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     if(enlarged&&viewport.scrollWidth>viewport.clientWidth)return;
     e.preventDefault();display(item+(e.key==='ArrowLeft'?-1:1));
   }
 });
 if('ResizeObserver' in window)new ResizeObserver(()=>{if(dialog.open)size()}).observe(viewport);
 else window.addEventListener('resize',()=>{if(dialog.open)size()});

 return {display,swipe};
}

// One ticket design with interchangeable prize text under the same die-cut silver area.
function scratchTicket(frame, copy, dialog){
 const bar=document.createElement('div');
 bar.className='scratch-bar';
 bar.innerHTML='<button type="button" class="scratch-trigger">은박 긁기</button><button type="button" class="again" hidden>다음 경품</button><span role="status">은박 위를 문질러 보세요</span>';
 dialog.insertBefore(bar,one('.viewer-tools',dialog));
 dialog.classList.add('scratching');
 const trigger=one('.scratch-trigger',bar),next=one('.again',bar),status=one('[role=status]',bar);
 const prizes=['아메리카노','하프더즌','오리지널 글레이즈드 1개','더즌'];
 const patch=document.createElement('canvas'),ctx=patch.getContext('2d');
 patch.width=1120;patch.height=450;patch.className='silver';
 patch.setAttribute('aria-hidden','true');
 const prize=new Image();prize.className='prize';prize.alt='';
 let turn=0,dead=false,uncovered=false,dragging=false,last,raf,coverage;
 const stopDrag=()=>{dragging=false;last=null};
 const prep=async()=>{
   cancelAnimationFrame(raf);stopDrag();
   uncovered=false;next.hidden=true;coverage=new Set();
   trigger.textContent='은박 긁기';trigger.disabled=true;
   status.textContent='은박 위를 문질러 보세요';
   prize.remove();patch.remove();
   prize.src='/ds-journal/assets/cards/kk-reward-'+(turn+1)+'.webp';
   try{await Promise.all([prize.decode(),copy.decode()]);}catch{if(!dead)status.textContent='사진을 다시 열어 주세요.';return}
   if(dead)return;
   ctx.globalCompositeOperation='source-over';
   ctx.drawImage(copy,310,200,1120,450,0,0,1120,450);
   ctx.globalCompositeOperation='destination-out';
   frame.append(prize,patch);trigger.disabled=false;
 };
 function finish(){
   cancelAnimationFrame(raf);stopDrag();uncovered=true;
   ctx.clearRect(0,0,1120,450);
   status.textContent=prizes[turn];trigger.textContent='다시 덮기';trigger.disabled=false;
   next.hidden=false;
 }
 function rub(x,y,x0,y0,radius){
   ctx.lineWidth=radius;ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x,y);ctx.stroke();
 }
 function reveal(){
   if(uncovered){prep();return}
   if(reduce.matches){finish();return}
   trigger.disabled=true;
   let step=0;
   function pass(){
     if(dead)return;
     for(let i=0;i<3;i++,step++){
       const x=-150+step*20,dir=step%2===0;
       rub(x+120,dir?0:450,x,dir?450:0,65);
     }
     if(step<68)raf=requestAnimationFrame(pass);else finish()
   }
   pass();
 }
 trigger.onclick=reveal;
 next.onclick=()=>{turn=(turn+1)%prizes.length;prep();trigger.focus({preventScroll:true})};
 function move(e){
   if(!dragging||uncovered)return;
   const rect=patch.getBoundingClientRect();
   let x=(e.clientX-rect.left)*1120/rect.width,y=(e.clientY-rect.top)*450/rect.height;
   rub(x,y,last?.x??x-1,last?.y??y,126);
   last={x,y};
   if(x>=0&&x<=1120&&y>=0&&y<=450)coverage.add(Math.floor(x/74)+20*Math.floor(y/70));
   if(coverage.size>23)reveal();
 }
 patch.onpointerdown=e=>{
   if(trigger.disabled||uncovered)return;
   dragging=true;patch.setPointerCapture(e.pointerId);move(e)
 };
 patch.onpointermove=move;patch.onpointerup=patch.onpointercancel=stopDrag;
 patch.onclick=e=>{e.stopPropagation();if(!uncovered&&!trigger.disabled&&coverage.size<3)reveal()};
 for(const evt of ['touchstart','touchend'])patch.addEventListener(evt,e=>e.stopPropagation(),{passive:true});
 prep();
 return ()=>{dead=true;cancelAnimationFrame(raf);bar.remove();prize.remove();patch.remove();dialog.classList.remove('scratching')};
}
