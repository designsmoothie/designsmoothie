// Preserve the selected colour when following a gallery link or sharing a detail.
(()=>{
 const choices=document.querySelector('[data-choice-detail]');
 if(!choices)return;
 function selectView(){
   const view=document.getElementById(location.hash.slice(1));
   if(choices.contains(view)&&view.type==='radio')view.checked=true;
 }
 selectView();
 window.addEventListener('hashchange',selectView);
 choices.addEventListener('change',({target})=>{
   if(target.type==='radio')history.replaceState(history.state,'','#'+target.id);
 });
})();
