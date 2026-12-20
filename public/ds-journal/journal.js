(()=>{
  if(motion){
    const watch=new IntersectionObserver(items=>items.forEach(e=>{
      if(e.isIntersecting){e.target.classList.add('seen');watch.unobserve(e.target)}
    }),{rootMargin:'0px 0px 60px'});
    all('[data-in]').forEach(el=>watch.observe(el));
    const pref=()=>document.body.classList.toggle('motion',!reduce.matches);
    pref();reduce.addEventListener('change',pref);
  }
  const progress=one('#readProgress');
  const read=()=>progress.style.transform='scaleX('+norm(window.scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))+')';
  addEventListener('scroll',read,{passive:true});addEventListener('resize',read);addEventListener('load',read);
  read();
  all('.word b,.word em,.case-title h1,.column h1').forEach((el,i)=>run(el,[{opacity:.1,transform:'translateY(21%)'},{opacity:1,transform:'none'}],695,120*i));
  const lead=one('.opener .opener-image,.case .main-frame');
  if(lead)run(lead,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],870,35);

  const root=one('[data-collection]');
  if(!root){
    const groups=all('[data-family]');
    if(groups.length){
      let selected;
      const viewer=makeViewer(()=>selected.dataset.family,()=>all('[data-print]',selected));
      for(const group of groups)group.addEventListener('click',event=>{
        const btn=event.target.closest('[data-show],[data-flat]');
        if(!btn)return;
        selected=group;
        const n=Number(btn.dataset.show??btn.dataset.flat),photo=btn.hasAttribute('data-show');
        viewer.display(n,photo,!photo&&btn.closest('figure').dataset.scratch?1:0);
      });
    }
    return;
  }
  const rows=all('[data-print]',root), selector=all('.subfilters [data-filter]');
  const count=one('sup',root),featured=rows[Number(one('[data-show]',lead).dataset.show)];
  const match=(row,value)=>value==='all'||value===row.dataset.piece||value===(row.dataset.back?'duplex':'single');
  let showing=rows;
  const applyFilter=n=>{
    pressed(selector,n);
    const value=selector[n]?.dataset.filter||'all';
    showing=rows.filter(row=>match(row,value));
    const first=showing.includes(featured)?featured:showing[0];
    rows.forEach(row=>row.hidden=!showing.includes(row)||row===first);
    count.textContent=String(showing.length-1).padStart(2,'0');
    if(one('[data-show]',lead).dataset.show!==one('[data-show]',first).dataset.show){
      const img=one('[data-show]',first).cloneNode(true);
      one('img',img).loading='eager';
      const caption=document.createElement('figcaption'),title=document.createElement('span');
      title.textContent=first.dataset.brand+'　'+first.dataset.print;
      caption.append(title);
      const flat=one('[data-flat]',first);
      if(flat)caption.append(flat.cloneNode(true));
      lead.replaceChildren(img,caption);
    }
    read();
  };
  selector.forEach((button,i)=>{
    const quantity=document.createElement('sup');
    quantity.textContent=rows.filter(row=>match(row,button.dataset.filter)).length;
    quantity.setAttribute('aria-hidden','true');
    button.append(quantity);
    button.onclick=()=>{
      const url=new URL(location.href);
      if(button.dataset.filter==='all')url.searchParams.delete('type');
      else url.searchParams.set('type',button.dataset.filter);
      url.hash='';
      history.replaceState(null,'',url);
      applyFilter(i);
    };
  });
  const initial=new URLSearchParams(location.search).get('type');
  applyFilter(Math.max(0,selector.findIndex(button=>button.dataset.filter===initial)));
  const viewer=makeViewer(()=>root.dataset.collection,()=>showing);
  document.addEventListener('click',event=>{
    const btn=event.target.closest('[data-show],[data-flat]');
    if(!btn)return;
    const isPhoto=btn.hasAttribute('data-show');
    const item=rows[+(btn.dataset.show??btn.dataset.flat)];
    viewer.display(showing.indexOf(item),isPhoto,!isPhoto&&item.dataset.scratch?1:0);
  });
})();
