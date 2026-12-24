// Путь покупки. Это показ магазина: данные никуда не уходят и нигде не сохраняются, кроме списка украшений в этой вкладке
(function(){
var S=window.KuzemSound,$=function(q,r){return (r||document).querySelector(q)},$$=function(q,r){return [].slice.call((r||document).querySelectorAll(q))};
var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var EYE={iris:'grey iris','iris-amber':'brown iris','iris-green':'hazel iris','iris-blue':'blue iris'},FORM={'-1':'narrow eye','0':'collection eye','1':'wide eye'};
var bag=[],cur=null,step='',opened=false,last=null;try{bag=JSON.parse(sessionStorage.getItem('kuzem-bag'))||[]}catch(e){}
document.body.insertAdjacentHTML('beforeend','<section id="flow" role="dialog" aria-modal="true" aria-label="Your piece"><div class="fv"></div><div class="fp">'+['piece','bag','send'].map(function(s){return '<div class="st" data-s="'+s+'"></div>'}).join('')+'</div></section><section id="bless" role="dialog" aria-modal="true" aria-label="Thank you"><img src="i/pupil.jpg?v=6" alt=""><div></div></section>');
var flow=$('#flow'),view=$('.fv'),bless=$('#bless'),bagB=$$('.right .ic').pop();
var nb=document.createElement('button');nb.type='button';nb.className='ic bagb';nb.innerHTML=bagB.innerHTML;bagB.replaceWith(nb);bagB=nb;
if(S)bagB.before(S.button(document));
var iris=function(k){return '<i class="iris" style="background-image:url(ring/assets/'+k+'-m.webp)"></i>'};
var edit=-1,gone=null;function total(){return bag.reduce(function(a,b){return a+(b.q||1)},0)}
function same(a,b){return ['name','iris','form','size','word'].every(function(k){return (a[k]||'')===(b[k]||'')})}
function put(x){x.q=x.q||1;var f=bag.filter(function(b){return same(b,x)})[0];if(f)f.q=(f.q||1)+x.q;else bag.push(x);count()}
function count(){bagB.lastChild.textContent='('+total()+')';try{sessionStorage.setItem('kuzem-bag',JSON.stringify(bag))}catch(e){}}count();
var way=function(n){return '<div class="way">'+['Piece','Bag','Delivery'].map(function(w,i){return '<span class="'+(i===n?'on':'')+'"'+(i===n?' aria-current="step"':'')+'>'+w+'</span>'}).join('')+'</div>'};
function show(s){step=s;$$('.st').forEach(function(x){var o=x.dataset.s===s;x.classList.toggle('on',o);x.inert=!o});flow.classList.toggle('wide',s!=='piece');$('.fp').scrollTop=0;var h=$('.st.on h2');if(h&&!h.contains(document.activeElement))setTimeout(function(){h.focus({preventScroll:true})},60)}
function photos(a,b,alt){view.innerHTML='<img class="on" src="i/shop/'+a+'.jpg" alt="'+esc(alt)+'"><img src="i/shop/'+b+'.jpg" alt="'+esc(alt)+', another view">'}
function open(s){last=document.activeElement;if(!opened){opened=true;history.pushState({flow:1},'');document.body.classList.add('buying');$$('main,.intro,.filters,footer').forEach(function(x){x.inert=true})}flow.classList.add('on');show(s);if(S)S.stage('piece')}
function shut(){if(!opened)return;opened=false;flow.classList.remove('on');bless.classList.remove('on');document.body.classList.remove('buying');$$('main,.intro,.filters,footer').forEach(function(x){x.inert=false});setTimeout(function(){if(!opened)view.innerHTML=''},700);if(S)S.stage('shop');if(last&&last.isConnected)last.focus({preventScroll:true})}
function close(){if(opened)history.back()}
addEventListener('popstate',shut);addEventListener('keydown',function(e){if(e.key==='Escape')close()});
// украшение
function piece(p,card,worn,pre){
  var ring=p[1]==='Küzem',on=/-on$/.test(p[3])?p[3]:p[4],still=on===p[3]?p[4]:p[3];cur={name:p[1],kind:p[0],img:p[3],iris:ring?'iris':'',form:ring?'0':'',size:ring?'17':'',word:'',q:1};if(pre)cur=Object.assign({},pre);else edit=-1;
  photos(worn?on:still,worn?still:on,p[1]);
  var names=ring?['In 3D','Photo','Worn']:worn?['Worn','Photo']:['Photo','Worn'],fr=null;
  if(ring){fr=document.createElement('iframe');fr.title='Küzem ring in 3D';fr.src='ring/index.html?piece';if(ring&&(cur.iris!=='iris'||cur.form!=='0'))fr.addEventListener('load',function(){var n=0,want=cur;(function set(){var D=fr.contentDocument;if(!fr.isConnected||n++>80)return;if(!D||!D.documentElement.classList.contains('on'))return setTimeout(set,150);[['color',want.iris],['form',want.form]].forEach(function(k){var q=D.querySelector('[data-'+k[0]+'="'+k[1]+'"]');q&&q.click()})})()});view.appendChild(fr);fr.style.opacity=worn?0:1;fr.style.transition='opacity .8s';if(worn)fr.style.pointerEvents='none'}
  view.insertAdjacentHTML('beforeend','<div class="shots">'+names.map(function(n){return '<button type="button" aria-pressed="false">'+n+'</button>'}).join('')+'</div>');
  var im=$$('img',view),sb=$$('.shots button',view);function shot(i){sb.forEach(function(b,j){b.setAttribute('aria-pressed',i===j)});var k=ring?i-1:i;if(fr){fr.style.opacity=i?0:1;fr.style.pointerEvents=i?'none':'auto'}if(k>=0)im.forEach(function(m){m.classList.toggle('on',ring?(m.src.indexOf('/'+(k?on:still)+'.jpg')>0):im.indexOf(m)===k)})}
  sb.forEach(function(b,i){b.onclick=function(){shot(i)}});shot(ring&&worn?2:0);
  var o=function(k,list,cls){return '<div class="opts '+(cls||'')+'" data-k="'+k+'">'+list.map(function(v){return '<button type="button" data-v="'+v[0]+'" aria-pressed="'+(cur[k]===v[0])+'"'+(v[2]||'')+'>'+v[1]+'</button>'}).join('')+'</div>'};
  $('[data-s=piece]').innerHTML=way(0)+'<h2 tabindex="-1">'+p[1]+'</h2><p class="sub">'+p[2]+'</p>'+(ring?
   '<div class="row"><b>Iris</b>'+o('iris',Object.keys(EYE).map(function(k){return [k,iris(k),' aria-label="'+EYE[k]+'"']}),'eye')+'</div>'+
   '<div class="row"><b>Eye shape</b>'+o('form',[['-1','Narrow'],['0','Collection'],['1','Wide']])+'</div>'+
   '<div class="row"><b>Ring size</b>'+o('size',['15','16','17','18','19'].map(function(v){return [v,v]}))+'</div>'+
   '<div class="row"><b><label for="word">A word inside the band</label></b><input class="word" id="word" maxlength="12" placeholder="Up to 12 letters" autocomplete="off"><div class="opts" data-w>'+['Qızım','Äni','Räxmät'].map(function(w){return '<button type="button" lang="tt">'+w+'</button>'}).join('')+'</div></div>':'')+
   '<div class="act"><button type="button" class="go2" data-add>'+(edit>=0?'Save':'Add to bag')+'</button><button type="button" class="lnk" data-x>Collection</button></div>';
  $$('.opts[data-k] button').forEach(function(b){b.onclick=function(){var k=b.parentNode.dataset.k;cur[k]=b.dataset.v;$$('button',b.parentNode).forEach(function(x){x.setAttribute('aria-pressed',x===b)});
    if(k!=='size'){shot(0);try{var q=fr.contentDocument.querySelector(k==='iris'?'[data-color="'+cur.iris+'"]':'[data-form="'+cur.form+'"]');q&&q.click()}catch(e){}}}});
  $$('[data-w] button').forEach(function(b){b.onclick=function(){$('#word').value=b.textContent}});
  $('[data-add]').onclick=function(){if(ring)cur.word=$('#word').value.trim();if(edit>=0){bag.splice(edit,1);edit=-1}put(cur);if(S)S.fx('c0',.7);toBag(cur)};if(ring&&cur.word)$('#word').value=cur.word;$('[data-x]').onclick=close;
  if(card)fly($('img.a',card));open('piece');
}
// снимок из карточки вырастает в большой кадр
function fly(im){if(!im||matchMedia('(prefers-reduced-motion:reduce)').matches)return;var r=im.parentNode.getBoundingClientRect(),f=im.cloneNode();f.id='fly';f.className='';f.removeAttribute('loading');f.style.cssText='left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px';document.body.appendChild(f);
  requestAnimationFrame(function(){requestAnimationFrame(function(){var m=innerWidth<=760;f.style.left=0;f.style.top=0;f.style.width=(m?innerWidth:innerWidth*1.25/2.25)+'px';f.style.height=(m?innerHeight*.44:innerHeight)+'px'})});
  setTimeout(function(){f.style.transition='opacity .6s';f.style.opacity=0;setTimeout(function(){f.remove()},650)},1000)}
function line(b){return [b.kind,EYE[b.iris],FORM[b.form],b.size&&'size '+b.size,b.word&&'“'+esc(b.word)+'” inside'].filter(Boolean).join(', ')}
function look(b){if(b.name==='Küzem'&&$('iframe',view))return;var im=$('img.on',view);if(im&&im.src.indexOf('/'+b.img+'.jpg')>0)return;photos(b.img,b.img,b.name)}
function toBag(show1){
  var e=$('[data-s=bag]'),x1=show1&&show1.name?show1:bag[bag.length-1],back=gone?'<p class="undo"><span>Removed.</span> <button type="button" class="lnk" data-undo>Undo</button></p>':'';
  if(!bag.length){e.innerHTML=way(1)+'<h2 tabindex="-1">Your bag</h2><p class="sub">Still empty. Your gaze is waiting in the collection.</p>'+back+'<div class="act"><button type="button" class="go2" data-x>See the collection</button></div>';photos('head-34','head-macro-on','Tumar')}
  else{look(x1);var n=total(),more=items.filter(function(p){return !bag.some(function(b){return b.name===p[1]})&&p[1]!=='Küzem'}).slice(0,3);
    e.innerHTML=way(1)+'<h2 tabindex="-1">Your bag</h2><p class="sub">'+(n===1?'One piece is yours.':n+' pieces are yours.')+'</p>'+back+'<div class="its">'+bag.map(function(x,i){var im=x.name==='Küzem'?'ring-on':x.img;return '<div class="it"><button type="button" class="pic" data-look="'+i+'" aria-label="'+x.name+'"><img src="i/shop/'+im+'.jpg" alt="">'+(x.iris?iris(x.iris):'')+'</button><div class="tx"><b>'+x.name+'</b><small>'+line(x)+'</small><div class="ctl"><span class="qty"><button type="button" data-q="-1" data-i="'+i+'" aria-label="Fewer"'+((x.q||1)<2?' disabled':'')+'>−</button><i>'+(x.q||1)+'</i><button type="button" data-q="1" data-i="'+i+'" aria-label="More">+</button></span>'+(x.iris?'<button type="button" class="lnk" data-edit="'+i+'">Edit</button>':'')+'<button type="button" class="lnk" data-del="'+i+'">Remove</button></div></div></div>'}).join('')+'</div>'+
    '<div class="act"><button type="button" class="go2" data-send>Continue</button><button type="button" class="lnk" data-x>Add another</button></div>'+
    (more.length?'<div class="more"><b>Goes well together</b><div>'+more.map(function(p){return '<button type="button" data-more="'+items.indexOf(p)+'"><img src="i/shop/'+(/-on$/.test(p[3])?p[4]:p[3])+'.jpg" alt=""><span>'+p[1]+'</span><i>Add</i></button>'}).join('')+'</div></div>':'');
    $('[data-send]',e).onclick=function(){gone=null;toSend()};
    $$('[data-q]',e).forEach(function(d){d.onclick=function(){var x=bag[+d.dataset.i];x.q=Math.max(1,Math.min(9,(x.q||1)+ +d.dataset.q));gone=null;count();toBag(x)}});
    $$('[data-look]',e).forEach(function(d){d.onclick=function(){look(bag[+d.dataset.look])}});
    $$('[data-edit]',e).forEach(function(d){d.onclick=function(){edit=+d.dataset.edit;piece(items[0],null,false,bag[edit])}});
    $$('[data-more]',e).forEach(function(d){d.onclick=function(){var p=items[+d.dataset.more],x={name:p[1],kind:p[0],img:p[3],iris:'',form:'',size:'',word:'',q:1};gone=null;put(x);if(S)S.fx('c1',.5);toBag(x)}});
    $$('[data-del]',e).forEach(function(d){d.onclick=function(){var i=+d.dataset.del;gone=[i,bag.splice(i,1)[0]];count();toBag()}})}
  var u=$('[data-undo]',e);if(u)u.onclick=function(){var g=gone;gone=null;bag.splice(g[0],0,g[1]);count();toBag(g[1])};
  $('.act [data-x]',e).onclick=function(){gone=null;close()};var tp=$('.fp').scrollTop,was=step==='bag'&&opened;if(opened)show('bag');else open('bag');if(was)$('.fp').scrollTop=tp}
function toSend(){var e=$('[data-s=send]'),f=function(n,l,t,a,m){return '<label class="fld"><span>'+l+'</span><input name="'+n+'" type="'+t+'" autocomplete="'+a+'"><em>'+m+'</em></label>'};
  e.innerHTML=way(2)+'<h2 tabindex="-1">Where to</h2><p class="sub">Who will wear it, and where it should arrive.</p><form novalidate>'+f('name','Name','text','name','Please tell us the name.')+f('mail','Email','email','email','This email looks incomplete.')+f('city','City and address','text','street-address','Please add the address.')+'<div class="act"><button class="go2">Place the order</button><button type="button" class="lnk" data-b>Back to bag</button></div><p class="note">This is a preview of the shop. Nothing is sent or charged.</p></form>';
  $('[data-b]').onclick=function(){toBag()};$$('.fld input',e).forEach(function(i){i.oninput=function(){i.closest('.fld').classList.remove('bad');i.removeAttribute('aria-invalid')}});$('form',e).onsubmit=function(ev){ev.preventDefault();var bad=null;$$('.fld',e).forEach(function(l){var i=$('input',l),ok=i.type==='email'?/^\S+@\S+\.\S+$/.test(i.value.trim()):i.value.trim();l.classList.toggle('bad',!ok);i.setAttribute('aria-invalid',!ok);if(!ok&&!bad)bad=i});if(bad)return bad.focus();done(ev.target)};show('send')}
function done(form){var list=bag.map(function(b){return b.name}).join(' · ');form.reset();bag=[];count();
  $('div',bless).innerHTML='<h2 lang="tt" tabindex="-1">Räxmät</h2><p>'+list+'<br>May no evil eye touch you.</p><p class="note">Preview only, no order was sent.</p><button type="button" class="go2">Back to the collection</button>';
  $('button',bless).onclick=close;bless.classList.add('on');if(S){S.stage('finale');S.fx('dive',.7);setTimeout(function(){S.fx('rax',.9)},1300)}setTimeout(function(){$('h2',bless).focus({preventScroll:true})},1500)}
bagB.onclick=function(){gone=null;toBag()};
var items=P.filter(function(p){return p[0]!=='ED'});
$$('.p').forEach(function(c,i){c.addEventListener('click',function(e){e.preventDefault();var b=e.target.closest('.btn2');piece(items[i],c,!!b&&b.classList.contains('try'))});
  $$('.btn2',c).forEach(function(b){b.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();b.click()}})})});
// с главной сразу к выбранному украшению: #piece-2, #try-2, #buy-2
var hm=/^#(piece|try|buy)-(\d+)$/.exec(location.hash);if(hm&&items[+hm[2]]){history.replaceState(null,'','#all');piece(items[+hm[2]],null,hm[1]==='try')}
// тихий колокольчик, когда взгляд переходит на новое украшение
var tb=0;if(S&&matchMedia('(hover:hover)').matches)$$('.p').forEach(function(c,i){c.addEventListener('mouseenter',function(){var n=Date.now();if(n-tb<1400||opened)return;tb=n;S.fx('c'+i%3,.1)})});
// внутри общей сцены «Story» и «Film» возвращают к фильму без перезагрузки, музыка не рвётся
var shell=null;try{shell=parent!==window&&parent.KuzemShell}catch(e){}
document.addEventListener('click',function(e){var a=e.target.closest('a[href^="index"]');if(a&&shell){e.preventDefault();shell.story()}});
if(S){S.stage('shop');if(!shell){['pointerdown','touchend','click','keydown'].forEach(function(n){addEventListener(n,function f(e){if(e.target.closest&&e.target.closest('.snd'))return;S.touch();if(S.running)removeEventListener(n,f)},true)});S.auto()}}
})();
