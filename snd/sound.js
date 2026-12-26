// Музыка KÜZEM: шесть синхронных дорожек. Цвет глаза и сцена меняют оркестровку. Без касания гостя не звучит
(function(){
if(window.KuzemSound)return;
var base=document.currentScript.src.replace(/[^/]*$/,''),LOOP=48,PAD=.5,AC=window.AudioContext||window.webkitAudioContext;
// курай ведёт всегда (выбор Эли 23.12), остальные только подкрашивают
var MIX={ring:{iris:{base:.9,kurai:1.15,strings:.4},'iris-amber':{base:.9,kurai:1.05,strings:.45,dombra:.32},'iris-blue':{base:.8,kurai:1.05,strings:.35,glass:.45},'iris-green':{base:.9,kurai:1.1,strings:.4,dombra:.15},own:{base:.9,kurai:1.1,strings:.55,glass:.2}},
 film:{base:.9,strings:.75,kurai:1.15,glass:.2},shop:{base:.7,strings:.35,kurai:.8,glass:.15},piece:{base:.7,strings:.6,kurai:1,glass:.1},finale:{base:.8,strings:.6,kurai:1.15,glass:.25,dombra:.28}};
// музыка слышна сразу, полная громкость через 3 секунды, курай вступает почти вместе с остальными
var WAKE=3,IN={base:0,strings:0,kurai:.4,dombra:.6,glass:.6},wake=0,VOL=.75;
var FX={c0:[0,5.6],c1:[6,5.6],c2:[12,5.6],f0:[18,3.8],f1:[22,3.8],f2:[26,3.8],dive:[30,7.5],rax:[37.85,8]};
var c,out,lpf,t0=0,buf={},tr={},on=false,stage='ring',col='iris',subs=[],chain,saved=null;
try{saved=localStorage.getItem('kuzem-sound')}catch(e){}
// файлы скачиваем и распаковываем заранее (prime), чтобы по касанию звук шёл без паузы
var dec;function decoder(){if(c)return c;if(!dec){var O=window.OfflineAudioContext||window.webkitOfflineAudioContext;dec=new O(2,1,48000)}return dec}
function load(n){return buf[n]||(buf[n]=fetch(base+n+'.m4a').then(function(r){if(!r.ok)throw r.status;return r.arrayBuffer()}).then(function(b){return new Promise(function(y,x){decoder().decodeAudioData(b,y,x)})}).catch(function(e){delete buf[n];throw e}))}
function track(n,len){if(tr[n])return tr[n];var g=c.createGain();g.gain.value=0;g.connect(out);var o=tr[n]={g:g};
  load(n).then(function(b){var s=c.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=PAD;s.loopEnd=PAD+len;s.connect(g);var at=c.currentTime+.06;if(!t0)t0=at;s.start(at,PAD+(((at-t0)%len)+len)%len);o.live=true;if(n!=='silver')mix(c.currentTime<wake+WAKE?.5:2.2)}).catch(function(){delete tr[n]});return o}
function to(p,v,s,d){var t=c.currentTime;if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(t);else{p.cancelScheduledValues(t);p.setValueAtTime(p.value,t)}p.setTargetAtTime(v,t+(d||0),s/3)}
function mix(s){if(!c)return;var m=stage==='ring'?MIX.ring[col]||MIX.ring.iris:MIX[stage];Object.keys(m).forEach(function(n){track(n,LOOP)});
  Object.keys(tr).forEach(function(n){if(n!=='silver'&&tr[n].live){var d=stage==='ring'?Math.max(0,wake+(IN[n]||0)-c.currentTime):0;to(tr[n].g.gain,m[n]||0,d?1.4:s||1.6,m[n]?d:0)}})}
function fx(n,v){if(!on||!c)return;load('fx').then(function(b){if(!on)return;var s=c.createBufferSource(),g=c.createGain(),t=c.currentTime,q=FX[n];g.gain.setValueAtTime(v,t);g.gain.setValueAtTime(v,t+q[1]-.5);g.gain.linearRampToValueAtTime(0,t+q[1]);s.buffer=b;s.connect(g);g.connect(out);s.start(t,q[0]+.02,q[1])}).catch(function(){})}
function tell(){subs=subs.filter(function(f){try{f(on);return true}catch(e){return false}})}
var S=window.KuzemSound={
  get on(){return on},get ctx(){return c},get out(){return out},get tracks(){return tr},
  start:function(){if(on||!AC)return;
    if(!c){c=new AC();out=c.createGain();out.gain.value=0;var k=c.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=3;k.attack.value=.02;k.release.value=.35;lpf=c.createBiquadFilter();lpf.type='lowpass';lpf.frequency.value=18000;lpf.Q.value=.3;out.connect(lpf);lpf.connect(k);k.connect(c.destination);load('fx').catch(function(){});track('silver',6)}
    on=true;c.resume();var g=out.gain,t=c.currentTime,f=lpf.frequency;
    if(!wake){wake=t+.01;g.setValueAtTime(0,t);[[.12,.3],[1,.52],[WAKE,VOL]].forEach(function(q){g.linearRampToValueAtTime(q[1],t+q[0])});f.setValueAtTime(2600,t);f.exponentialRampToValueAtTime(18000,t+WAKE)}
    else to(g,VOL,3);mix(2.5);tell()},
  prime:function(){if(saved==='off'||!AC||S.primed)return;S.primed=true;['base','kurai','strings','fx','silver','glass'].reduce(function(p,n){return p.then(function(){return load(n)}).catch(function(){})},Promise.resolve())},
  get running(){return on&&!!c&&c.state==='running'},
  // если браузер позволяет, музыка просыпается сама ещё на загрузке; если нет, ждёт первого касания
  auto:function(){if(saved==='off'||on||!AC)return;try{if(navigator.getAutoplayPolicy?navigator.getAutoplayPolicy('audiocontext')==='allowed':navigator.userActivation&&navigator.userActivation.hasBeenActive){S.start();return}var q=new AC();q.resume().catch(function(){});setTimeout(function(){var ok=q.state==='running';q.close();if(ok&&!on)S.start()},250)}catch(e){}},
  stop:function(){if(!on)return;on=false;to(out.gain,0,.7);setTimeout(function(){if(!on)c.suspend()},900);tell()},
  // первое касание включает музыку, если гость раньше её не выключал
  touch:function(){if(saved==='off')return;if(on){if(c.state!=='running')c.resume()}else S.start()},get muted(){return saved==='off'},
  toggle:function(){on?S.stop():S.start();saved=on?'on':'off';try{localStorage.setItem('kuzem-sound',saved)}catch(e){}},
  stage:function(n){if(stage===n)return;stage=n;if(c){if(n!=='ring'&&on&&c.currentTime<wake+WAKE){to(out.gain,VOL,5);to(lpf.frequency,18000,4)}mix(3);S.spin(0)}},
  color:function(k){col=k;if(!c)return;mix(1.6);fx(k==='iris-amber'?'c1':k==='iris-blue'?'c2':'c0',.8)},
  form:function(m,soft){fx(m<0?'f0':m>0?'f2':'f1',soft?.3:.8)},
  spin:function(v){if(!tr.silver)return;var g=on?Math.min(1,Math.max(0,(v-.25)/5)):0;if(Math.abs(g-(tr.silver.v||0))<.015)return;tr.silver.v=g;tr.silver.g.gain.setTargetAtTime(g*.9,c.currentTime,g?.06:.25)},
  fx:fx,sub:function(f){subs.push(f);f(on)},
  // переключатель: слово и рычажок. Влево тихо, вправо играет
  button:function(d){var b=d.createElement('button');b.type='button';b.className='snd';b.setAttribute('role','switch');b.innerHTML='<span>'+({ru:'Звук',tt:'Тавыш'}[(d.defaultView||window).KUZEM_LANG]||'Sound')+'</span><i></i>';b.addEventListener('click',function(e){e.stopPropagation();S.toggle()});
    if(!d.getElementById('snd-css')){var s=d.createElement('style');s.id='snd-css';s.textContent='.snd{display:inline-flex;align-items:center;gap:9px;min-width:44px;min-height:44px;background:none;border:0;color:inherit;font:inherit;letter-spacing:inherit;text-transform:inherit;cursor:pointer;padding:0;white-space:nowrap}.snd i{position:relative;width:30px;height:16px;border:1px solid currentColor;border-radius:9px;transition:background .3s;flex:none}.snd i::after{content:"";position:absolute;left:3px;top:3px;width:8px;height:8px;border-radius:50%;background:currentColor;transition:transform .35s cubic-bezier(.2,.7,.1,1)}.snd.on i{background:currentColor}.snd.on i::after{transform:translateX(14px);background:var(--sndk,#4e523a)}@media(prefers-reduced-motion:reduce){.snd i,.snd i::after{transition:none}}';d.head.appendChild(s)}
    S.sub(function(v){if(!d.defaultView)throw 0;b.classList.toggle('on',v);b.setAttribute('aria-checked',v)});return b}
};
document.addEventListener('visibilitychange',function(){if(!c||!on)return;document.hidden?c.suspend():c.resume()});
})();
