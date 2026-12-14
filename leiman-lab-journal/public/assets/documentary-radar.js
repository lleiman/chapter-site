const root=document.querySelector('[data-documentary-radar]');
if(root){
  const filters=root.querySelector('[data-doc-filters]');
  const cards=[...root.querySelectorAll('[data-doc-kind]')];
  const count=root.querySelector('[data-doc-count]');
  const empty=root.querySelector('[data-doc-empty]');
  function filter(){
    const {kind,stage,status}=Object.fromEntries(new FormData(filters));
    let visible=0;
    for(const card of cards){
      const show=(kind==='all'||card.dataset.docKind===kind)&&
        (stage==='all'||card.dataset.docStage.split(' ').includes(stage))&&
        (status==='all'||card.dataset.docStatus===status);
      card.hidden=!show;if(show)visible++;
    }
    count.textContent=`${visible} / ${cards.length} ${root.dataset.lang==='en'?'programmes':'программ'}`;
    empty.hidden=visible>0;
  }
  filters.hidden=false;
  filters.addEventListener('change',filter);
  filters.addEventListener('submit',event=>event.preventDefault());
  filter();
}
