// Кольцо само меняет разрез: 2 с покоя, 1.1 с плавного перехода. Вращение и цвет не трогает.
(function(){
var REST=4200,GO=1700,SEQ=[1,0,-1,0],i=0,from=0,to=0,at=0,moving=false,off=false,d=document.documentElement;
var snd=null;try{snd=parent!==window&&parent.KuzemSound}catch(e){}snd=snd||window.KuzemSound;
var piece=/[?&]piece/.test(location.search);if(piece){d.classList.add('piece');off=true}if(/[?&]film/.test(location.search)){d.classList.add('film');off=true}
var bs=[].slice.call(document.querySelectorAll('[data-form]')),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function mark(m){bs.forEach(function(b){b.setAttribute('aria-pressed',+b.dataset.form===m)})}
// гость сам выбрал разрез: дальше кольцо его слушается
bs.forEach(function(b){b.addEventListener('click',function(){off=true},true)});
function wake(){var S=KUZEM.S;if(S.tz==null)S.tz=S.z}
function step(now){
  if(off)return;requestAnimationFrame(step);
  if(!at)at=now;
  if(!moving&&(d.classList.contains('ph')||KUZEM.moving())){at=now;return}
  if(!moving){if(now-at<REST)return;from=KUZEM.U.uM.value;to=SEQ[i++%SEQ.length];moving=true;at=now;mark(to);snd&&snd.form(to,true)}
  var q=Math.min(1,(now-at)/GO),e=q*q*q*(q*(6*q-15)+10);KUZEM.form(from+(to-from)*e);wake();
  if(q>=1){moving=false;at=now}
}
(function wait(){if(!d.classList.contains('on')||!window.KUZEM)return setTimeout(wait,60);
  if(parent!==window)parent.postMessage('kuzem:live','*');if(!calm)requestAnimationFrame(step)})();
// музыка: кнопка слева сверху, первое касание кольца включает, цвет меняет инструменты, вращение звенит серебром
if(snd){var sb=snd.button(document);sb.id='snd';document.body.appendChild(sb);
  ['pointerdown','pointerup','touchend','click','keydown'].forEach(function(n){addEventListener(n,function f(e){if(e.target.closest&&e.target.closest('#snd'))return;if(e.type==='keydown'&&/^(Tab|Shift|Meta|Control|Alt|Escape)$/.test(e.key))return;snd.touch();if(snd.running)removeEventListener(n,f,true)},true)});
  if(!piece){snd.prime&&snd.prime();snd.auto();if(!snd.muted)document.getElementById('hint').textContent={ru:'Поверни кольцо, и зазвучит музыка',tt:'Йөзекне бор, музыка уяныр'}[window.KUZEM_LANG]||'Turn the ring to wake the music'}
  document.querySelectorAll('[data-color]').forEach(function(b){b.addEventListener('click',function(){snd.color(b.dataset.color)})});
  document.getElementById('own').addEventListener('click',function(){snd.color('own')});
  bs.forEach(function(b){b.addEventListener('click',function(){snd.form(+b.dataset.form)})});
  (function hear(){if(d.classList.contains('dive'))return snd.spin(0);if(window.KUZEM)snd.spin(Math.abs(KUZEM.S.vy));requestAnimationFrame(hear)})()}
// вход на сайт: взгляд кольца разворачивается к гостю и камера идёт в зрачок
document.getElementById('go').addEventListener('click',function(){if(parent===window||!window.KUZEM||!d.classList.contains('on'))return;
  off=true;d.classList.add('dive');if(snd){snd.touch();snd.fx('dive',.9);snd.stage('film')}KUZEM.dive()});
})();
