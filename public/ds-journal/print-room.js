(()=>{
 const tabs=all('.format-nav a');
 const groups=tabs.map(tab=>one(`.catalog-list[data-group="${tab.id}"]`));
 const keys=tabs.map(t=>t.id);
 const deck=one('.catalog'),photo=one('.catalog-photo'),label=one('.catalog-title');
 const shelf=one('.list-window'),openFlat=one('#open-flat');
 const two=n=>String(n).padStart(2,'0');
 const memory=new Map(), filters=one('#card-filters'), filterButtons=all('[data-filter]',filters);
 let cardKind='all';
 const selection=()=>group==='cards'?group+'-'+cardKind:group;
 const jump=new URLSearchParams(location.search).get('piece');
 let group='',prints=[],item=0;
 const wrap=n=>(n+prints.length)%prints.length;
 const sceneFor=entry=>newPrintImage(group,entry.dataset);
 function scrollIndex(){
   const active=prints[item];
   const top=active.offsetTop,h=active.offsetHeight,H=shelf.clientHeight;
   if(top<shelf.scrollTop||top+h>shelf.scrollTop+H){
     shelf.scrollTop=Math.max(0,top-Math.floor(H/(2*h))*h);
   }
   shelf.classList.toggle('more-below',shelf.scrollHeight-shelf.scrollTop>H+3);
 }
 // Decode one slide ahead. Keep the current, opaque frame until its successor is ready.
 let ahead,shown,request=0,loading=false;
 function prepareNext(){
   if(prints.length<2||reduce.matches||navigator.connection?.saveData)return;
   const entry=prints[wrap(item+1)];
   if(ahead?.entry===entry)return;
   const pic=sceneFor(entry);
   ahead={entry,pic};
   pic.decode?.().catch(()=>{});
 }
 function dissolve(pic){
   for(const layer of photo.children)layer.setAttribute('aria-hidden','true');
   photo.append(pic);
   const finish=()=>{
     // Rapid manual changes can overlap. Only remove layers older than this one.
     while(pic.previousElementSibling)pic.previousElementSibling.remove();
   };
   const fade=run(pic,[{opacity:0},{opacity:1}],720,0,'cubic-bezier(.38,0,.28,1)');
   if(fade)fade.onfinish=fade.oncancel=finish;
   else finish();
 }
 async function showOne(n,automatic=false){
   const change=++request;
   item=wrap(n);
   const entry=prints[item],d=entry.dataset;
   const current=photo.lastElementChild;
   const same=current?.getAttribute('src')===d.scene;
   const pic=same?current:ahead?.entry===entry?ahead.pic:sceneFor(entry);
   loading=!same;
   if(loading){
     try{
       if(pic.decode)await pic.decode();
       else if(!pic.complete)await new Promise((resolve,reject)=>{pic.onload=resolve;pic.onerror=reject});
     }catch{ /* A browser can reject decode even when the image is available. */ }
     if(change!==request)return;
     loading=false;
     if(automatic&&!cardTimer.canRun()){
       item=prints.indexOf(shown);
       return;
     }
     if(!pic.naturalWidth){
       const prior=prints.indexOf(shown);
       if(prior>=0){item=prior;ahead=null;return}
       photo.replaceChildren(pic);
     }else dissolve(pic);
   }
   shown=entry;
   memory.set(selection(),item);
   photo.setAttribute('aria-label',pic.alt+' 크게 보기');
   one('span',label).textContent=d.brand;
   one('strong',label).textContent=d.print+(d.back?' · 양면':'');
   openFlat.hidden=!d.source;
   openFlat.textContent=d.back?'앞뒷면 보기':'도안 보기';
   one('.catalog-count strong').textContent=two(item+1);
   one('.catalog-count span').textContent='/ '+two(prints.length);
   pressed(prints,item);
   scrollIndex();
   if(!same)run(label,[{opacity:.55,transform:'translateY(3px)'},{opacity:1,transform:'none'}],410);
   if(pic.complete)prepareNext();
   else pic.addEventListener('load',()=>{if(change===request)prepareNext()},{once:true});
 }
 function setGroup(key,force=false){
   if(!keys.includes(key))key='banners';
   if(group===key&&!force)return;
   group=key;
   tabs.forEach((tab,i)=>{
     groups[i].hidden=key!==tab.id;
     if(tab.id===key)tab.setAttribute('aria-current','location');
     else tab.removeAttribute('aria-current');
   });
   const full=one('#format-full');
   full.href='/formats/'+group+(group==='cards'&&cardKind!=='all'?'?type='+cardKind:'');
   full.textContent=tabs[keys.indexOf(group)].textContent+' 전체 보기';
   deck.dataset.kind=group;
   deck.classList.toggle('wide',isLandscapePrint(group));
   filters.hidden=group!=='cards';
   prints=all('[data-print]',groups[keys.indexOf(group)]).filter(btn=>{
     btn.hidden=group==='cards'&&cardKind!=='all'&&btn.dataset.piece!==cardKind;
     if(btn.hidden)btn.setAttribute('aria-pressed','false');
     return !btn.hidden;
   });
   deck.classList.toggle('single',prints.length===1);
   shelf.scrollTop=0;
   const at=jump ? prints.findIndex(el=>el.dataset.jump===jump) : -1;
   showOne(memory.get(selection())??Math.max(at,0));
 }
 const aliases={feelymeal:'banners',krispykreme:'posters',varistro:'menus',materials:'banners'};
 function readTarget(){
   const id=location.hash.slice(1);
   const key=aliases[id]||id;
   if(keys.includes(key)||!group)setGroup(key);
   if(['feelymeal','krispykreme','varistro'].includes(id))one('#materials').scrollIntoView();
 }
 readTarget();
 const cardTimer=slideshow(photo,one('.auto-play',deck),()=>{
   if(!loading&&prints.length>1&&!deck.matches(':active')&&!shelf.querySelector(':focus-visible'))showOne(item+1,true);
 },3100);
 filterButtons.forEach((button,index)=>button.addEventListener('click',()=>{
   cardKind=button.dataset.filter;
   pressed(filterButtons,index);
   setGroup('cards',true);
   cardTimer.schedule();
 }));
 const choose=n=>{cardTimer.linger();showOne(n)};
 window.addEventListener('hashchange',()=>{readTarget();cardTimer.schedule()});
 all('a[href^="#"]').forEach(a=>{
   const id=a.hash.slice(1);
   if(keys.includes(id))a.addEventListener('click',()=>{
     setGroup(id);cardTimer.schedule();
   });
 });
 all('[data-print]').forEach(b=>b.addEventListener('click',()=>choose(prints.indexOf(b))));
 window.addEventListener('resize',scrollIndex);
 one('#cat-prev').onclick=()=>choose(item-1);
 one('#cat-next').onclick=()=>choose(item+1);
 deck.addEventListener('keydown',e=>{
   if(e.altKey||e.metaKey||e.ctrlKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();choose(item+(e.key==='ArrowLeft'?-1:1));
   if(shelf.contains(document.activeElement))prints[item].focus({preventScroll:true});
 });
 let viewerItem=0;
 const viewer=makeViewer(()=>group,()=>prints,n=>{
   viewerItem=n;
   if(n!==item)showOne(n);
 },()=>cardTimer.linger());
 // The viewer tracks its own index. Apply just the gesture direction to the catalog.
 viewer.swipe(photo,n=>choose(item+(n-viewerItem)));
 function openShown(mockup){
   const visible=prints.indexOf(shown);
   viewer.display(visible>=0?visible:item,mockup);
 }
 photo.onclick=one('.catalog-view .plus').onclick=()=>openShown(true);
 openFlat.onclick=()=>openShown(false);
})();
