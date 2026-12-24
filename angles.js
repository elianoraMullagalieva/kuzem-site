// Набор фото каждого украшения: на оливковой фактуре, на человеке, другие стороны, на белом (…-w)
// Первые два снимка те же, что в каталоге. На карточке их листают мышкой или пальцем, внутри украшения вниз
window.KuzemSets={'Küzem':['ring-on','ring-front','ring-b','ring-side','ring-back','ring-macro','ring-w','ring-w2'],'Çulpı':['long-b','long-on','long-charm','long-w'],'Tumar':['head-34','head-flat','head-macro-on','head-a','head-w'],'Qalqan':['cuff-a','cuff-on','cuff-side','cuff-back','cuff-macro','cuff-w','cuff-w2'],'Qaraş':['ear-l-on','ear-l-pair','ear-l-b','ear-l-side','ear-l-back','ear-l-macro','ear-l-w','ear-l-w2'],'Yul':['chain-a','chain-on','chain-eye','chain-side','chain-clasp','chain-w'],'Qolaq':['cuffear-near','cuffear-ear-on','cuffear-d','cuffear-side','cuffear-back','cuffear-w'],'Bizäk':['orn-ear-on','orn-b','orn-d','orn-w'],'Yan küz':['new-A-flat','new-A-on','new-A-front','new-A-macro','new-A-w'],'Yoldız':['new-B-on','new-B-flat','new-B-side','new-B-macro','new-B-w']};
window.KuzemTurn=function(ph,list){if(!ph||!list)return;var box=null,im=[],ds=[],at=-1,touch=matchMedia('(hover:none)').matches;
  function mark(i){ph.classList.toggle('wt',/-w2?$/.test(list[i]));ds.forEach(function(d,j){d.className=j===i?'on':''})}
  function build(){if(box)return;box=document.createElement('span');box.className='trn'+(touch?' tch':'');box.setAttribute('aria-hidden','true');
    var s=document.createElement('span');s.className='trs';list.forEach(function(n){var m=new Image;m.alt='';m.decoding='async';if(touch)m.loading='lazy';m.src='i/s/'+n+'.jpg';s.appendChild(m);im.push(m)});
    var d=document.createElement('span');d.className='dsh';list.forEach(function(){var i=document.createElement('i');d.appendChild(i);ds.push(i)});box.appendChild(s);box.appendChild(d);ph.appendChild(box);
    if(touch){mark(0);s.addEventListener('scroll',function(){mark(Math.round(s.scrollLeft/s.clientWidth))},{passive:true})}}
  function set(i){im.forEach(function(m,j){m.className=j===i?'on':''});at=i}
  if(touch){if(!('IntersectionObserver' in window))return build();var o=new IntersectionObserver(function(e){if(e[0].isIntersecting){o.disconnect();build()}},{rootMargin:'200px'});return o.observe(ph)}
  var from=-1,pick=function(e){var r=ph.getBoundingClientRect();return Math.max(0,Math.min(list.length-1,Math.floor((e.clientX-r.left)/r.width*list.length)))};
  ph.addEventListener('mouseenter',function(e){build();from=pick(e);at=-1;mark(1)});
  ph.addEventListener('mousemove',function(e){var i=pick(e);if(at<0&&i===from)return;if(i!==at){set(i);mark(i)}});
  ph.addEventListener('mouseleave',function(){if(box)set(-1);ph.classList.remove('wt')})};
