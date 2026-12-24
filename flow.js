// Путь покупки. Это показ магазина: данные никуда не уходят и нигде не сохраняются, кроме списка украшений в этой вкладке
(function(){
var S=window.KuzemSound,$=function(q,r){return (r||document).querySelector(q)},$$=function(q,r){return [].slice.call((r||document).querySelectorAll(q))};
var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var EYE={iris:'grey iris','iris-amber':'brown iris','iris-green':'hazel iris','iris-blue':'blue iris'},FORM={'-1':'narrow eye','0':'collection eye','1':'wide eye'};
var bag=[],cur=null,step='',opened=false,last=null;try{bag=JSON.parse(sessionStorage.getItem('kuzem-bag'))||[]}catch(e){}
document.body.insertAdjacentHTML('beforeend','<section id="flow" role="dialog" aria-modal="true" aria-label="Your piece"><div class="fv"></div><div class="fp">'+['piece','bag','send'].map(function(s){return '<div class="st" data-s="'+s+'"></div>'}).join('')+'</div><section class="sim" aria-label="You may also like"></section></section><section id="bless" role="dialog" aria-modal="true" aria-label="Thank you"><img src="i/pupil.jpg?v=6" alt=""><div></div></section>');
var flow=$('#flow'),view=$('.fv'),bless=$('#bless'),bagB=$$('.right .ic').pop();
var nb=document.createElement('button');nb.type='button';nb.className='ic bagb';nb.innerHTML=bagB.innerHTML;bagB.replaceWith(nb);bagB=nb;
if(S)bagB.before(S.button(document));
var iris=function(k){return '<i class="iris" style="background-image:url(ring/assets/'+k+'-m.webp)"></i>'};
var edit=-1,gone=null;function total(){return bag.reduce(function(a,b){return a+(b.q||1)},0)}
function same(a,b){return ['name','iris','form','size','word'].every(function(k){return (a[k]||'')===(b[k]||'')})}
function put(x){x.q=x.q||1;var f=bag.filter(function(b){return same(b,x)})[0];if(f)f.q=(f.q||1)+x.q;else bag.push(x);count()}
function count(){bagB.lastChild.textContent='('+total()+')';try{sessionStorage.setItem('kuzem-bag',JSON.stringify(bag))}catch(e){}}count();
var way=function(n){return '<div class="way"><button type="button" class="bk" data-back>← <u>Back</u></button>'+['Piece','Bag','Delivery'].map(function(w,i){return '<span class="'+(i===n?'on':'')+'"'+(i===n?' aria-current="step"':'')+'>'+w+'</span>'}).join('')+'</div>'};
var depth=0,pop=false,at0=0;
function mark(s,i){if(pop)return;history.pushState({flow:++depth,step:s,i:i},'')}
function show(s){if(opened&&step!==s&&s!=='piece')mark(s);step=s;flow.classList.toggle('pg',s==='piece');flow.scrollTop=0;$$('.st').forEach(function(x){var o=x.dataset.s===s;x.classList.toggle('on',o);x.inert=!o});flow.classList.toggle('wide',s!=='piece');$('.fp').scrollTop=0;tone();var h=$('.st.on h2');if(h&&!h.contains(document.activeElement))setTimeout(function(){h.focus({preventScroll:true})},60)}
function photos(a,b,alt){view.shot=view.onclick=view.ontouchstart=view.ontouchend=null;view.innerHTML='<img class="on" src="i/shop/'+a+'.jpg" alt="'+esc(alt)+'"><img src="i/shop/'+b+'.jpg" alt="'+esc(alt)+', another view">'}
function open(s){last=document.activeElement;if(!opened){opened=true;step=s;if(!pop){depth=0;mark(s,at0)}document.body.classList.add('buying');$$('main,.intro,.filters,footer').forEach(function(x){x.inert=true})}flow.classList.add('on');show(s);if(S)S.stage('piece')}
function shut(){if(!opened)return;opened=false;step='';depth=0;flow.classList.remove('on');bless.classList.remove('on');document.body.classList.remove('buying','lt');$$('main,.intro,.filters,footer').forEach(function(x){x.inert=false});setTimeout(function(){if(!opened)view.innerHTML=''},700);if(S)S.stage('shop');if(last&&last.isConnected)last.focus({preventScroll:true})}
function close(){if(opened)history.go(-depth)}
if(history.state&&history.state.flow)history.replaceState(null,'');
addEventListener('popstate',function(e){var s=e.state;if(!s||!s.flow)return shut();pop=true;bless.classList.remove('on');depth=s.flow;try{if(s.step==='piece')piece(items[s.i||0]);else if(s.step==='send'&&bag.length)toSend();else toBag()}finally{pop=false}});
document.addEventListener('click',function(e){if(e.target.closest('[data-back]')){e.preventDefault();history.back()}});addEventListener('keydown',function(e){if(e.key==='Escape'&&!findOff())close()});
// все фото украшения лежат в angles.js: в карточке их листают вниз, стрелками, пальцем или по маленьким снимкам
var SETS=window.KuzemSets;
// образец Lichi. Компьютер: снимки идут вниз лентой, короткое описание стоит рядом. Телефон: снимки сменяют друг друга на месте при движении вверх, после последнего едет страница
function gallery(list,alt){
  view.innerHTML='<div class="reel">'+list.map(function(n,i){return '<div class="ph1"><img src="i/shop/'+n+'.jpg" alt="'+esc(alt)+' '+(i+1)+'"'+(i>1?' loading="lazy"':'')+'></div>'}).join('')+'</div><div class="dots" aria-hidden="true">'+list.map(function(){return '<i></i>'}).join('')+'</div>';
  var reel=$('.reel',view),ds=$$('.dots i',view),at=-1,pg=[].slice.call(reel.children),own=function(){return reel.scrollHeight>reel.clientHeight+4};
  function on(i){at=i;view.lt=/-w2?$/.test(list[i]);tone();ds.forEach(function(d,j){d.className=j===i?'on':''})}
  function shot(i){i=Math.max(0,Math.min(pg.length-1,i));var o={top:pg[i].offsetTop,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'};(own()?reel:flow).scrollTo(o)}
  function seen(){if(step!=='piece'||!reel.isConnected)return;var k=(own()?reel:flow).scrollTop/(pg[0].offsetHeight||1);k=Math.max(0,Math.min(pg.length-1,Math.round(k)));if(k!==at)on(k)}
  reel.onscroll=seen;flow.onscroll=function(){if(!own())seen()};
  shot.step=function(d){shot(at+d)};view.shot=shot;on(0);setTimeout(function(){$$('img[loading]',flow).forEach(function(m){m.loading='eager'})},900);return shot}
// «Примерить»: вместо фото появляется 3D. Своей модели у других украшений пока нет, для них стоит кольцо Күзем
var fr=null,fitted=false;
function tone(){document.body.classList.toggle('lt',opened&&step==='piece'&&!fitted&&!!view.lt)}
function fit(yes){fitted=yes;flow.classList.toggle('fit',yes);var b=$('[data-try]',flow);if(b)$('span',b).textContent=yes?'Back to photos':'Try on';tone();if(!yes)return;
  flow.scrollTo({top:0,behavior:'instant'});if(fr&&fr.isConnected)return;
  var d=document.createElement('div');d.className='three';fr=document.createElement('iframe');fr.title='Küzem ring in 3D';fr.src='ring/index.html?piece&v=11';d.appendChild(fr);if(cur.name!=='Küzem')d.insertAdjacentHTML('beforeend','<p>For now the Küzem ring is here in 3D</p>');view.insertBefore(d,view.firstChild);
  fr.addEventListener('load',dress)}
// радужка и форма, выбранные рядом, сразу видны на кольце
function dress(){if(!cur.iris)return;var n=0,f=fr;(function set(){var D;try{D=f.contentDocument}catch(e){return}if(!f.isConnected||n++>80)return;if(!D||!D.documentElement.classList.contains('on'))return setTimeout(set,150);[['color',cur.iris],['form',cur.form]].forEach(function(k){var q=D.querySelector('[data-'+k[0]+'="'+k[1]+'"]');q&&q.getAttribute('aria-pressed')!=='true'&&q.click()})})()}
// похожие украшения: сначала из той же группы
function like(p){var g=function(x){return /^Ear/.test(x[0])?'ear':x[0]==='Bracelet'||x[0]==='Ring'?'hand':'head'},o=items.filter(function(x){return x!==p}),a=o.filter(function(x){return g(x)===g(p)}),b=o.filter(function(x){return g(x)!==g(p)}),k=items.indexOf(p),r=a.slice(k%Math.max(1,a.length)).concat(a.slice(0,k%Math.max(1,a.length)),b).slice(0,4);
  $('.sim',flow).innerHTML='<h3>You may also like</h3><div>'+r.map(function(x){return '<button type="button" data-sim="'+items.indexOf(x)+'"><span class="sp1"><img src="i/shop/'+x[3]+'.jpg" alt="" loading="lazy"></span><b>'+x[1]+'</b><small>'+x[2]+'</small></button>'}).join('')+'</div><button type="button" class="go2" data-all>See the whole collection</button>';
  $$('[data-sim]',flow).forEach(function(b){b.onclick=function(){piece(items[+b.dataset.sim],null,false,null,true)}});$('[data-all]',flow).onclick=close}
addEventListener('keydown',function(e){if(step==='piece'&&opened&&!fitted&&view.shot&&!/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();view.shot.step(e.key==='ArrowRight'?1:-1)}});
// украшение
function piece(p,card,worn,pre,next){
  at0=items.indexOf(p);if(next&&opened)mark('piece',at0);else if(opened&&step!=='piece'&&!pop)mark('piece',at0);
  var ring=p[1]==='Küzem';cur={name:p[1],kind:p[0],img:p[3],iris:ring?'iris':'',form:ring?'0':'',size:ring?'17':'',word:'',q:1};if(pre)cur=Object.assign({},pre);else edit=-1;
  fr=null;fitted=false;flow.classList.remove('fit');gallery(SETS[p[1]],p[1]);like(p);
  var o=function(k,list,cls){return '<div class="opts '+(cls||'')+'" data-k="'+k+'">'+list.map(function(v){return '<button type="button" data-v="'+v[0]+'" aria-pressed="'+(cur[k]===v[0])+'"'+(v[2]||'')+'>'+v[1]+'</button>'}).join('')+'</div>'};
  var row=function(n,c,v){return '<div class="row"><b><span>'+n+'</span>'+(v?'<small data-val="'+v+'"></small>':'')+'</b>'+c+'</div>'};
  // форма глаза рисунком: серебряное веко, разрез и радужка выбранного цвета
  var lid=function(k,h,nm){var a=function(w,u,d,y){return 'M'+(60-w)+' '+y+'C'+(60-w*.45)+' '+(y-u)+' '+(60+w*.4)+' '+(y-u)+' '+(60+w)+' '+y+'C'+(60+w*.42)+' '+(y+d)+' '+(60-w*.45)+' '+(y+d)+' '+(60-w)+' '+y+'Z'},o=a(41,h*1.3,h*1.05,37),R=18;
    return '<svg viewBox="0 0 120 74" aria-hidden="true"><defs><linearGradient id="ag'+k+'" x1=".15" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#f4f0e8"/><stop offset=".3" stop-color="#a7a299"/><stop offset=".55" stop-color="#6d6963"/><stop offset=".78" stop-color="#cfc9be"/><stop offset="1" stop-color="#5a5650"/></linearGradient><clipPath id="cl'+k+'"><path d="'+o+'"/></clipPath><clipPath id="ci'+k+'"><circle cx="60" cy="37" r="'+(R-.6)+'"/></clipPath><radialGradient id="wh'+k+'"><stop offset=".45" stop-color="#d9d6d0"/><stop offset="1" stop-color="#6f6b67"/></radialGradient><filter id="bl'+k+'" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="3"/></filter></defs>'+
      '<path d="'+a(56,h*1.3+17,h*1.05+15,37)+'" fill="url(#ag'+k+')"/><path d="'+a(48,h*1.3+8,h*1.05+7,37)+'" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width=".8"/><path d="'+o+'" fill="url(#wh'+k+')"/>'+
      '<g clip-path="url(#cl'+k+')"><g clip-path="url(#ci'+k+')"><image data-ir x="'+(60-R-1)+'" y="'+(37-R-1)+'" width="'+(2*R+2)+'" height="'+(2*R+2)+'"/></g><path d="'+o+'" fill="none" stroke="#000" stroke-width="9" opacity=".6" filter="url(#bl'+k+')"/><ellipse cx="54" cy="'+(37-Math.min(7,h*.4))+'" rx="3" ry="2" fill="#fff" opacity=".85"/></g><path d="'+o+'" fill="none" stroke="#2a2724" stroke-width="1.1"/></svg><small>'+nm+'</small>'};
  $('[data-s=piece]').innerHTML='<div class="way"><button type="button" class="bk" data-back>← <u>Back</u></button></div><div class="mid"><h2 tabindex="-1">'+p[1]+'</h2>'+(ring?
   row('Colour',o('iris',Object.keys(EYE).map(function(k){return [k,iris(k),' aria-label="'+EYE[k]+'"']}),'eye'),'iris')+
   row('Shape',o('form',[['-1',lid('a',7,'Narrow')],['0',lid('b',14,'As in photo')],['1',lid('c',23,'Wide')]],'lids'))+
   row('Size',o('size',['15','16','17','18','19'].map(function(v){return [v,v]}),'num'))+
   '<div class="row grv"><b><label for="word">Engraving</label></b><input class="word" id="word" maxlength="12" placeholder="Up to 12 letters" autocomplete="off"><div class="wds" data-w>'+[['Qızım','My girl'],['Äni','Mum'],['Räxmät','Thank you']].map(function(w){return '<button type="button"><i lang="tt">'+w[0]+'</i><small>'+w[1]+'</small></button>'}).join('')+'</div></div>':'')+
   '<div class="act"><button type="button" class="go2 main" data-add><span>'+(edit>=0?'Save':'Add to bag')+'</span><svg viewBox="0 0 26 12" aria-hidden="true"><path d="M0 6h24M19 1l5 5-5 5"/></svg></button><button type="button" class="go2 sec" data-try>'+
   '<svg class="eyes" viewBox="0 0 46 16" aria-hidden="true"><path d="M1 8Q10.500 -2 20 8Q10.500 18 1 8ZM26 8Q35.500 -2 45 8Q35.500 18 26 8Z"/><g><circle cx="10.500" cy="8" r="2.700"/><circle cx="35.500" cy="8" r="2.700"/></g></svg><span>Try on</span></button></div></div>';
  var VAL={iris:'Grey','iris-amber':'Brown','iris-green':'Hazel','iris-blue':'Blue'},say=function(){$$('[data-val]',flow).forEach(function(e){e.innerHTML='<span>'+VAL[cur.iris]+'</span>'});$$('[data-ir]',flow).forEach(function(e){e.setAttribute('href','ring/assets/'+cur.iris+'-m.webp')})};say();
  $$('.opts[data-k] button').forEach(function(b){b.onclick=function(){var k=b.parentNode.dataset.k;cur[k]=b.dataset.v;$$('button',b.parentNode).forEach(function(x){x.setAttribute('aria-pressed',x===b)});say();
if(k!=='size'){var ready=fr&&fr.isConnected;fit(true);if(ready)dress()}}});
  $$('[data-w] button').forEach(function(b){b.onclick=function(){$('#word').value=$('i',b).textContent}});
  $('[data-add]').onclick=function(){if(ring)cur.word=$('#word').value.trim();if(edit>=0){bag.splice(edit,1);edit=-1}put(cur);if(S)S.fx('c0',.7);toBag(cur)};if(ring&&cur.word)$('#word').value=cur.word;
  $('[data-try]').onclick=function(){fit(!fitted)};if(card&&!worn)fly($('img.a',card));open('piece');fit(!!worn);
}
// снимок из карточки вырастает в большой кадр
function fly(im){if(!im||matchMedia('(prefers-reduced-motion:reduce)').matches)return;var r=im.parentNode.getBoundingClientRect(),f=im.cloneNode();f.id='fly';f.className='';f.removeAttribute('loading');f.style.cssText='left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px';document.body.appendChild(f);
  requestAnimationFrame(function(){requestAnimationFrame(function(){var m=innerWidth<=760,q=!m&&innerWidth<=innerHeight;f.style.left=0;f.style.top=0;f.style.width=(m||q?innerWidth:innerWidth*1.25/2.25)+'px';f.style.height=(m?Math.min(innerWidth+40,innerHeight*.56):q?innerHeight*.58:innerHeight)+'px'})});
  setTimeout(function(){f.style.transition='opacity .6s';f.style.opacity=0;setTimeout(function(){f.remove()},650)},1000)}
function line(b){return [b.kind,EYE[b.iris],FORM[b.form],b.size&&'size '+b.size,b.word&&'“'+esc(b.word)+'” inside'].filter(Boolean).join(', ')}
function look(b){if(b.name==='Küzem'&&$('iframe',view))return;var im=$('img.on',view);if(im&&im.src.indexOf('/'+b.img+'.jpg')>0)return;photos(b.img,b.img,b.name)}
function toBag(show1){
  var e=$('[data-s=bag]'),x1=show1&&show1.name?show1:bag[bag.length-1],back=gone?'<p class="undo"><span>Removed.</span> <button type="button" class="lnk" data-undo>Undo</button></p>':'';
  if(!bag.length){e.innerHTML=way(1)+'<h2 tabindex="-1">Your bag</h2><p class="sub">Still empty. Your gaze is waiting in the collection.</p>'+back+'<div class="act"><button type="button" class="go2" data-x>See the collection</button></div>';photos('head-34','head-flat','Tumar')}
  else{look(x1);var n=total(),more=items.filter(function(p){return !bag.some(function(b){return b.name===p[1]})&&p[1]!=='Küzem'}).slice(0,3);
    e.innerHTML=way(1)+'<h2 tabindex="-1">Your bag</h2><p class="sub">'+(n===1?'One piece is yours.':n+' pieces are yours.')+'</p>'+back+'<div class="its">'+bag.map(function(x,i){var im=x.name==='Küzem'?'ring-on':x.img;return '<div class="it"><button type="button" class="pic" data-look="'+i+'" aria-label="'+x.name+'"><img src="i/shop/'+im+'.jpg" alt="">'+(x.iris?iris(x.iris):'')+'</button><div class="tx"><b>'+x.name+'</b><small>'+line(x)+'</small><div class="ctl"><span class="qty"><button type="button" data-q="-1" data-i="'+i+'" aria-label="Fewer"'+((x.q||1)<2?' disabled':'')+'>−</button><i>'+(x.q||1)+'</i><button type="button" data-q="1" data-i="'+i+'" aria-label="More">+</button></span>'+(x.iris?'<button type="button" class="lnk" data-edit="'+i+'">Edit</button>':'')+'<button type="button" class="lnk" data-del="'+i+'">Remove</button></div></div></div>'}).join('')+'</div>'+
    '<div class="act"><button type="button" class="go2" data-send>Continue</button><button type="button" class="lnk" data-x>Add another</button></div>'+
    (more.length?'<div class="more"><b>Goes well together</b><div>'+more.map(function(p){return '<button type="button" data-more="'+items.indexOf(p)+'"><img src="i/shop/'+(/-on$|^head-34$/.test(p[3])?p[4]:p[3])+'.jpg" alt=""><span>'+p[1]+'</span><i>Add</i></button>'}).join('')+'</div></div>':'');
    $('[data-send]',e).onclick=function(){gone=null;toSend()};
    $$('[data-q]',e).forEach(function(d){d.onclick=function(){var x=bag[+d.dataset.i];x.q=Math.max(1,Math.min(9,(x.q||1)+ +d.dataset.q));gone=null;count();toBag(x)}});
    $$('[data-look]',e).forEach(function(d){d.onclick=function(){look(bag[+d.dataset.look])}});
    $$('[data-edit]',e).forEach(function(d){d.onclick=function(){edit=+d.dataset.edit;piece(items[0],null,false,bag[edit])}});
    $$('[data-more]',e).forEach(function(d){d.onclick=function(){var p=items[+d.dataset.more],x={name:p[1],kind:p[0],img:p[3],iris:'',form:'',size:'',word:'',q:1};gone=null;put(x);if(S)S.fx('c1',.5);toBag(x)}});
    $$('[data-del]',e).forEach(function(d){d.onclick=function(){var i=+d.dataset.del;gone=[i,bag.splice(i,1)[0]];count();toBag()}})}
  var u=$('[data-undo]',e);if(u)u.onclick=function(){var g=gone;gone=null;bag.splice(g[0],0,g[1]);count();toBag(g[1])};
  $('.act [data-x]',e).onclick=function(){gone=null;close()};var tp=$('.fp').scrollTop,was=step==='bag'&&opened;if(opened)show('bag');else open('bag');if(was)$('.fp').scrollTop=tp}
function toSend(){if(!bag.length)return toBag();var e=$('[data-s=send]'),f=function(n,l,t,a,m){return '<label class="fld"><span>'+l+'</span><input name="'+n+'" type="'+t+'" autocomplete="'+a+'"><em>'+m+'</em></label>'};
  e.innerHTML=way(2)+'<h2 tabindex="-1">Where to</h2><p class="sub">Who will wear it, and where it should arrive.</p><form novalidate>'+f('name','Name','text','name','Please tell us the name.')+f('mail','Email','email','email','This email looks incomplete.')+f('city','City and address','text','street-address','Please add the address.')+'<div class="act"><button class="go2">Place the order</button><button type="button" class="lnk" data-b>Back to bag</button></div><p class="note">This is a preview of the shop. Nothing is sent or charged.</p></form>';
  $('[data-b]').onclick=function(){toBag()};$$('.fld input',e).forEach(function(i){i.oninput=function(){i.closest('.fld').classList.remove('bad');i.removeAttribute('aria-invalid')}});$('form',e).onsubmit=function(ev){ev.preventDefault();var bad=null;$$('.fld',e).forEach(function(l){var i=$('input',l),ok=i.type==='email'?/^\S+@\S+\.\S+$/.test(i.value.trim()):i.value.trim();l.classList.toggle('bad',!ok);i.setAttribute('aria-invalid',!ok);if(!ok&&!bad)bad=i});if(bad)return bad.focus();done(ev.target)};show('send')}
function done(form){var list=bag.map(function(b){return b.name}).join(' · ');form.reset();bag=[];count();
  $('div',bless).innerHTML='<h2 lang="tt" tabindex="-1">Räxmät</h2><p>'+list+'<br>May no evil eye touch you.</p><p class="note">Preview only, no order was sent.</p><button type="button" class="go2">Back to the collection</button>';
  $('button',bless).onclick=close;bless.classList.add('on');if(S){S.stage('finale');S.fx('dive',.7);setTimeout(function(){S.fx('rax',.9)},1300)}setTimeout(function(){$('h2',bless).focus({preventScroll:true})},1500)}
bagB.onclick=function(){gone=null;toBag()};
// поиск и меню: одно окно, на телефоне открывается по «Коллекция»
document.body.insertAdjacentHTML('beforeend','<section id="find" role="dialog" aria-modal="true" aria-label="Search"><button type="button" class="lnk fx">Close</button><input type="search" placeholder="Find a piece" aria-label="Find a piece" autocomplete="off"><nav aria-label="Menu"><a href="#all">Collection</a><a href="#rings">Rings</a><a href="#earrings">Earrings</a><a href="#bracelets">Bracelets</a><a href="#headpieces">Headpieces</a><a href="index.html">Story</a></nav><p class="none" hidden>Nothing found</p><div class="fr1"></div></section>');
var find=$('#find'),fi=$('input',find),fb=null;
function findOn(){fb=document.activeElement;$('.fr1',find).innerHTML=items.map(function(p,i){return '<button type="button" data-f1="'+i+'"><img src="i/shop/'+p[3]+'.jpg" alt=""><b>'+p[1]+'</b></button>'}).join('');fi.value='';filter();find.classList.add('on');if(!matchMedia('(pointer:coarse)').matches)setTimeout(function(){fi.focus()},60);else $('.fx',find).focus()}
function findOff(){if(!find.classList.contains('on'))return false;find.classList.remove('on');if(fb&&fb.isConnected)fb.focus({preventScroll:true});return true}
function norm(t){return t.toLowerCase().replace(/ё/g,'е').replace(/[\ue010-\ue01f]/g,'ү')}
function filter(){var q=norm(fi.value.trim()),n=0;$$('[data-f1]',find).forEach(function(b){var i=+b.dataset.f1,c=$$('.p')[i],t=norm(items[i].slice(0,3).join(' ')+' '+b.textContent+' '+(c?c.textContent:'')),v=[t,t.replace(/ү/g,'у').replace(/ә/g,'э'),t.replace(/ү/g,'ю').replace(/ә/g,'е')];var ok=!q||q.split(/\s+/).every(function(w){return v.some(function(x){return x.indexOf(w)>=0})});b.hidden=!ok;if(ok)n++});$('.none',find).hidden=n>0}
fi.oninput=filter;$('.fx',find).onclick=findOff;
find.addEventListener('click',function(e){var b=e.target.closest('[data-f1]'),a=e.target.closest('nav a');if(b){findOff();piece(items[+b.dataset.f1],null,false,null,opened)}else if(a){findOff();if(opened&&a.hash)close()}});
(function(){var ic=$('header .right .ic:not(.bagb)');if(ic){var b=document.createElement('button');b.type='button';b.className='ic sch';b.innerHTML=ic.innerHTML;ic.replaceWith(b);b.onclick=findOn}
$('header nav a').addEventListener('click',function(e){if(innerWidth<=760){e.preventDefault();findOn()}})})();
addEventListener('message',function(e){if(e.origin===location.origin&&e.data&&typeof e.data.kuzemWheel==='number'&&flow.classList.contains('pg'))flow.scrollTop+=e.data.kuzemWheel});
// на телефоне и планшете шапка становится чёрной, когда фото ушло вверх
flow.addEventListener('scroll',function(){var v=$('.fv',flow);document.body.classList.toggle('deep',flow.classList.contains('pg')&&v&&flow.scrollTop>v.offsetHeight-90)},{passive:true});
var items=P.filter(function(p){return p[0]!=='ED'});
$$('.p').forEach(function(c,i){window.KuzemTurn($('.ph',c),SETS[items[i][1]]);c.addEventListener('click',function(e){e.preventDefault();var b=e.target.closest('.btn2');piece(items[i],c,!!b&&b.classList.contains('try'))});
  $$('.btn2',c).forEach(function(b){b.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();b.click()}})})});
if(location.hash==='#find'){history.replaceState(null,'','#all');findOn()}
// с главной сразу к выбранному украшению: #piece-2, #try-2, #buy-2
var hm=/^#(piece|try|buy)-(\d+)$/.exec(location.hash);if(hm&&items[+hm[2]]){history.replaceState(null,'','#all');piece(items[+hm[2]],null,hm[1]==='try')}
// тихий колокольчик, когда взгляд переходит на новое украшение
var tb=0;if(S&&matchMedia('(hover:hover)').matches)$$('.p').forEach(function(c,i){c.addEventListener('mouseenter',function(){var n=Date.now();if(n-tb<1400||opened)return;tb=n;S.fx('c'+i%3,.1)})});
// внутри общей сцены «Story» и «Film» возвращают к фильму без перезагрузки, музыка не рвётся
var shell=null;try{shell=parent!==window&&parent.KuzemShell}catch(e){}
document.addEventListener('click',function(e){var a=e.target.closest('a[href^="index"]');if(a&&shell){e.preventDefault();shell.story()}});
if(S){S.stage('shop');if(!shell){['pointerdown','touchend','click','keydown'].forEach(function(n){addEventListener(n,function f(e){if(e.target.closest&&e.target.closest('.snd'))return;S.touch();if(S.running)removeEventListener(n,f)},true)});S.auto()}}
})();
