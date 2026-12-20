const cover=one('.cover'),hero=one('.hero'),photos=all('.window img'),swatches=all('.tone button'),pages=all('.pages button');
function coverIntro(){
  one('#again').hidden=reduce.matches;
  if(reduce.matches)return;
  run(one('.sun'),[{transform:'scale(.08)',opacity:0},{transform:'scale(1)',opacity:1}],1150,55);
  all('.cut b').forEach((node,i)=>run(node,[{transform:'translateY(114%) rotate(2deg)'},{transform:'none'}],970,i*110));
  run(one('.fill'),[{clipPath:'inset(0)'},{clipPath:'inset(0 100% 0 0)'}],1100,620,'cubic-bezier(.67,0,.18,1)');
  run(one('.counter'),[{opacity:0,transform:'translateY(47%)'},{opacity:1,transform:'none'}],1100,280);
  run(hero,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],1280,160);
  run(one('.window img.active'),[{transform:'scale(1.15)'},{transform:'scale(1)'}],2300,120);
  all('.byline > *, .spine,.cover-bar').forEach((node,k)=>run(node,[{opacity:0,transform:'translateY(20px)'},{opacity:1,transform:'none'}],850,340+k*85));
}
let coverPage=0;
const covers=[
 {key:'smoothie',label:'디자인스무디',title:'Design Smoothie'},
 {key:'luna',label:'루나8',title:'LUNA8'},
 {key:'feely',label:'필리밀',title:'FeelyMeal'},
 {key:'yuhyun',label:'유현숯불갈비',title:'유현숯불갈비'}
];
const wrapCover=n=>(n+covers.length)%covers.length;
function turnCover(n,manual=true){
 if(manual)coverAuto.linger();
 if (coverPage===n) return;
 const previous=photos[coverPage],next=photos[n],dir=!manual||n>coverPage;
 photos.forEach(p=>{p.getAnimations().forEach(a=>a.cancel());p.style.zIndex=0;});
 next.style.zIndex=2;
 activate(photos,n);pressed(pages,n);
 run(previous,[{opacity:1},{opacity:1}],955);
 run(next,[{clipPath:dir?'inset(0 100% 0 0)':'inset(0 0 0 100%)'},{clipPath:'inset(0)'}],950);
 run(next,[{transform:'scale(1.09)'},{transform:'scale(1)'}],1420);
 one('#coverName').textContent=covers[n].title;
 one('#coverName').href='/work/'+covers[n].key;
 one('#coverName').setAttribute('aria-label', covers[n].label+' 상세 보기');
 one('.counter>div').style.transform='translateY('+(-100*n/covers.length)+'%)';
 run(one('.sun'),[{transform:'scale(1)'},{transform:'scale(.88)',offset:.35},{transform:'scale(1)'}],1420);
 const fill=one('.fill');
 run(fill,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)',offset:.46},{clipPath:'inset(0 0 0 100%)'}],1510);
 run(one('#coverName'),[{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],550);
 coverPage=n;
}
const coverAuto=slideshow(hero,one('[data-loop="cover"]'),()=>turnCover(wrapCover(coverPage+1),false),5600);
pages.forEach((btn,n)=>btn.onclick=()=>turnCover(n));
let x0,y0;
hero.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
hero.addEventListener('touchend',e=>{
 const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;
 if(Math.abs(dx)>42&&Math.abs(dx)>1.45*Math.abs(dy))turnCover(wrapCover(coverPage+(dx<0?1:-1)));
},{passive:true});
swatches.forEach((b,n)=>b.onclick=()=>{
 pressed(swatches,n);cover.dataset.tone=b.dataset.ink;
 one('#toneLabel').textContent=b.title;
 run(one('.fill'),[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)',offset:.48},{clipPath:'inset(0 0 0 100%)'}],1090);
});
one('#again').onclick=()=>{
 cover.getAnimations({subtree:true}).forEach(a=>{if(!a.animationName)a.cancel()});
 coverAuto.linger();coverIntro();
};
coverIntro();

const fields=all('.accordions details'),servPics=all('.service-art img');
activate(servPics,0);
fields.forEach((row,n)=>row.addEventListener('toggle',()=>{
 if(row.open){
  fields.forEach(r=>{if(r!==row)r.open=false});
  activate(servPics,n);
 }
}));

const stage=one('.feature-stage'),steps=all('.steps button:not(.auto-play)');
const series=all('.feature-images img'),notes=all('.feature-notes>div');
let stageNo=-1;
function choose(n){
 if(stageNo===n)return;
 stageNo=n;activate(series,n);activate(notes,n);pressed(steps,n);
}
choose(0);
const featureAuto=slideshow(stage,one('[data-loop="feature"]'),()=>choose((stageNo+1)%3),6200);
steps.forEach((button,n)=>button.addEventListener('click',()=>{
 featureAuto.linger();
 choose(n);
}));

const franchisePhotos=all('.fr-display img'),franchiseOptions=all('.fr-choices button');
const franchiseNotes=[
 ['Matcha','주문대 메뉴판','menus'],
 ['Matcha','입구 배너','banners'],
 ['Matcha','스탬프 적립 쿠폰','cards/?type=coupon'],
 ['한화라이프랩','대상 시상판','foamex'],
 ['명주원','쿠키 헤더택','headers']
];
let franchiseIndex=0;
function showMaterial(n){
 if(n===franchiseIndex)return;
 franchiseIndex=n;
 activate(franchisePhotos,n);pressed(franchiseOptions,n);
 const note=one('#fr-note');
 const [brand,caption,route]=franchiseNotes[n];
 one('.fr-display .meta').textContent=brand;
 note.textContent=caption;
 note.href='/formats/'+route.replace('/?', '?');
 run(note,[{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],560);
}
const franchiseAuto=slideshow(one('.fr-display'),one('[data-loop="franchise"]'),()=>showMaterial((franchiseIndex+1)%franchisePhotos.length),5600);
franchiseOptions.forEach((option,n)=>option.addEventListener('click',()=>{franchiseAuto.linger();showMaterial(n)}));

const articleIntro=all('[data-in],.reveal');
let observer;
if('IntersectionObserver'in window){
 observer=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('seen')}else if(entry.boundingClientRect.top>innerHeight*.90){entry.target.classList.remove('seen')}});
 },{rootMargin:'0px 0px -4% 0px',threshold:.01});
 articleIntro.forEach(node=>observer.observe(node));
 document.body.classList.toggle('motion',!reduce.matches);
}
const drifts=all('[data-drift]'),win=one('.window'),progress=one('#readProgress');
let queued=false;
function paint(){
 queued=false;
 const y=window.scrollY,h=window.innerHeight,top=one('#top').offsetHeight;
 progress.style.transform='scaleX('+norm(y/(document.documentElement.scrollHeight-h))+')';
 if(!reduce.matches){
  if(y<=2*h)win.style.transform='translateY('+Math.min(y*.042,hero.offsetHeight*.038)+'px) scale('+(1+Math.min(y/h,.8)*.12)+')';
  for(const node of drifts){
   const box=node.parentNode.getBoundingClientRect();
   if(box.top<h+60&&box.bottom>-60)node.style.transform='translateY('+((box.top+box.height*.3-h*.55)*.092)+'px)';
  }
 }
}
function later(){if(!queued){queued=true;requestAnimationFrame(paint)}}
window.addEventListener('scroll',later,{passive:true});
window.addEventListener('resize',later);
window.addEventListener('load',later);
reduce.addEventListener('change',()=>{
 document.body.classList.toggle('motion',!reduce.matches&&!!observer);
 one('#again').hidden=reduce.matches;
 if(reduce.matches){
  cover.getAnimations({subtree:true}).forEach(a=>a.cancel());
  [win,...drifts].forEach(node=>node.style.transform='none');
 }
 later();
});
paint();
