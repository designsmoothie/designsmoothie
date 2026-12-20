const one=(s,root=document)=>root.querySelector(s);
const all=(s,root=document)=>Array.from(root.querySelectorAll(s));
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const norm=t=>Math.max(0,Math.min(1,t));
function pressed(group,n){group.forEach((item,k)=>item.setAttribute('aria-pressed',k===n));}
function activate(group,n){
 group.forEach((item,k)=>{
   item.classList.toggle('active',k===n);
   item.setAttribute('aria-hidden',k!==n);
 });
}
// Each spread advances while it is on screen. A direct choice gets a longer reading time.
function slideshow(target,control,advance,interval,onLeave){
 const label=control.title.split(' ')[0];
 let visible=false,paused=false,timer;
 const canRun=()=>visible&&!paused&&!reduce.matches&&!document.hidden&&!one('dialog[open]');
 function queue(delay=interval){
   clearTimeout(timer);
   if(!canRun())return;
   timer=setTimeout(()=>{if(canRun()){advance();queue()}},delay);
 }
 function refresh(){
   control.hidden=reduce.matches;
   control.classList.toggle('paused',paused);
   let text=label+(paused?' 자동 재생':' 일시정지');
   control.setAttribute('aria-label',text);control.title=text;
   if(!canRun())onLeave?.();
   queue();
 }
 control.onclick=()=>{paused=!paused;refresh()};
 document.addEventListener('visibilitychange',refresh);
 reduce.addEventListener('change',refresh);
 const dialogObserver=new MutationObserver(refresh);
 all('dialog').forEach(d=>dialogObserver.observe(d,{attributes:true,attributeFilter:['open']}));
 if('IntersectionObserver' in window){
   const view=new IntersectionObserver(([entry])=>{
     const inView=entry.intersectionRatio>=.32;
     if(visible!==inView){visible=inView;refresh()}
   },{threshold:[0,.32]});
   view.observe(target);
 }else visible=true;
 refresh();
 return {linger:()=>queue(Math.max(8000,interval+2000)),schedule:queue,canRun};
}
const motionEase='cubic-bezier(.17,.76,.13,1)';
function run(el,keyframes,duration,delay=0, easing=motionEase){
  if(!reduce.matches && el.animate)return el.animate(keyframes,{duration,delay,easing,fill:'backwards'});
}
function showSheet(dialog){dialog.showModal();dialog.scrollTop=0}
const toggleMenu=one('#toc'),menuPanel=one('#index');
toggleMenu.onclick=()=>{
 showSheet(menuPanel);
 toggleMenu.setAttribute('aria-expanded','true');
};
menuPanel.addEventListener('close',()=>toggleMenu.setAttribute('aria-expanded','false'));
all('dialog').forEach(d=>{
 one('.close',d).onclick=()=>d.close();
 d.addEventListener('click',e=>{
   if(e.target.closest(d===menuPanel?'a[href]':'a[href^="#"]'))d.close();
   if(e.target===d && e.clientX<d.getBoundingClientRect().left)d.close();
 });
});

 const motion=typeof IntersectionObserver==='function';
 const marks=all('.ink');
 if(motion){
   const pen=new IntersectionObserver(entries=>{
     entries.forEach(e=>e.target.classList.toggle('drawing',e.isIntersecting));
   },{threshold:.15,rootMargin:'-8% 0px -8% 0px'});
   marks.forEach(m=>pen.observe(m));
 }

if(one(".inquiries")){
const inquiryBtns=all('.inquiries button'),brief=one('#briefText');
function inquiry(n,remember=false){
 const button=inquiryBtns[n];
 if(!button)return;
 pressed(inquiryBtns,n);
 brief.textContent=button.dataset.brief;
 if(remember&&location.pathname.replace(/\/$/,'')==='/project-inquiry'){
   const url=new URL(location.href);
   url.searchParams.set('kind',button.dataset.audience);
   history.replaceState(history.state,'',url);
 }
 run(brief,[{opacity:.25,transform:'translateY(5px)'},{opacity:1,transform:'none'}],430);
}
inquiryBtns.forEach((b,n)=>b.onclick=()=>inquiry(n,true));
one('#copy').onclick=async()=>{
 const addr=one('.email a');
 try{await navigator.clipboard.writeText(addr.textContent);one('#copied').textContent='이메일 주소를 복사했어요.'}
 catch{
   const sel=window.getSelection(),range=document.createRange();
   range.selectNodeContents(addr);sel.removeAllRanges();sel.addRange(range);
   one('#copied').textContent=document.execCommand('copy')?'이메일 주소를 복사했어요.':'선택한 주소를 복사해주세요.';
 }
 setTimeout(()=>one('#copied').textContent='',3500);
};

const context=new URLSearchParams(location.search).get('kind');
if(context)inquiry(inquiryBtns.findIndex(b=>b.dataset.audience===context));
}
