/* obraz v4 — игра: «кто ты» (5 ходов, один раз) + «куда сегодня» (3 хода) → проявка → подборка.
   Расчёт: совпадение = 0,5·сегодня + 0,2·мотив + 0,3·кто ты (без «кто ты»: 0,7·сегодня + 0,3·мотив). */
(function(){
'use strict';
var C={night:'#030508',deep:'#070D1E',plane:'#132C4B',light:'#20D2DB',ochre:'#C69732',text:'#E8E4F0',paper:'#EDE7DC'};
var NS='http://www.w3.org/2000/svg', K=Math.cos(Math.PI/8);
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var TODAY=new Date('2026-12-05');
var stage=document.getElementById('stage'), gmark=document.getElementById('gmark'), gstep=document.getElementById('gstep');
var S={who:null,tmp:{},day:{},others:[],filter:'all',moves:0,skipWho:false};
var LS_NEG='obraz-negativ', LS_ALB='obraz-album';
function $(s,r){return (r||document).querySelector(s);}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));}
function clamp(v){return Math.max(0,Math.min(1,v));}
function store(k,v){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function load(k){try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}}

/* ---------- знак-прогресс ---------- */
function ringPts(size,stem){var R=size/(2*K),r=R-stem/K,c=size/2,o=[];function p(rad,a){return (c+rad*Math.cos(a)).toFixed(1)+','+(c+rad*Math.sin(a)).toFixed(1);}
  for(var i=0;i<8;i++){var a1=(-112.5+45*i)*Math.PI/180,a2=(-67.5+45*i)*Math.PI/180;o.push([p(R,a1),p(R,a2),p(r,a2),p(r,a1)].join(' '));}return o;}
function ring(svg,fills,size,stem,bg){svg.setAttribute('viewBox','0 0 '+size+' '+size);svg.textContent='';
  ringPts(size,stem).forEach(function(pts,i){var g=document.createElementNS(NS,'polygon');g.setAttribute('points',pts);g.setAttribute('fill',fills[i]);g.setAttribute('stroke',bg||C.night);g.setAttribute('stroke-width',size/80);svg.appendChild(g);});}
function personal(){return S.who?S.who.col:C.light;}
function fillsFor(n){ // n граней проявлено: 0 — охра, 1–4 — «кто ты», 5–7 — «сегодня»
  var f=[];for(var i=0;i<8;i++){if(i>=n)f.push(i===0?'#4a3c1c':C.plane);else f.push(i===0?C.ochre:(i<5?personal():C.paper));}return f;}
function setProg(n,label){S.moves=n;ring(gmark,fillsFor(n),400,100);gstep.textContent=label||'';}

/* ---------- кодирование профиля в ссылку ---------- */
var MK=['key','bridge','flash','loupe','water'];
function d9(v){return Math.round(clamp(v)*9);}
function enc(p){var w=p.who?p.who.v.map(d9).join(''):'x';var t=[p.day.warm,p.day.heavy,p.day.complex,p.day.sharp,p.day.novelty].map(d9).join('');return w+'.'+t+MK.indexOf(p.day.motive);}
function dec(s){var m=/^(x|\d{5})\.(\d{5})(\d)$/.exec(s||'');if(!m)return null;
  var who=m[1]==='x'?null:mkWho(m[1].split('').map(function(c){return +c/9;}));var t=m[2].split('').map(function(c){return +c/9;});
  return {who:who,day:{warm:t[0],heavy:t[1],complex:t[2],sharp:t[3],novelty:t[4],motive:MK[+m[3]]||'water',wname:wname(t[0],t[1])}};}
function hashArgs(){var o={};location.hash.replace(/^#/,'').split('&').forEach(function(kv){var i=kv.indexOf('=');if(i>0)o[kv.slice(0,i)]=decodeURIComponent(kv.slice(i+1));});return o;}
function base(){return location.href.split('#')[0];}

/* ---------- «кто ты» → тип ---------- */
function mkWho(v){ // v = [экстраверсия, открытость, доброжелательность, добросовестность, устойчивость]
  var L=(v[0]>.5?'E':'I')+(v[1]>.5?'N':'S')+(v[2]>.5?'F':'T')+(v[3]>.5?'J':'P')+'-'+(v[4]>.5?'A':'T');
  var temp=v[0]>.5?(v[4]>.5?'сангвиник':'холерик'):(v[4]>.5?'флегматик':'меланхолик');
  var cols=['#EB3B92','#20D2DB','#8B6CF0','#5B8CFF','#EDE7DC'],cn=['маджента','бирюза','фиолет','ультрамарин','бумага'];
  var k=0,best=-1;v.forEach(function(x,i){var s=Math.abs(x-.5)*(i===1?1.2:1);if(s>best){best=s;k=i;}});
  var adj=v[0]>.5?'звонкий':'тихий', noun={NJ:'архитектор',NP:'искатель',SJ:'хранитель',SP:'наблюдатель'}[L[1]+L[3]];
  return {v:v,type:L,temp:temp,col:cols[k],colName:cn[k],name:adj+' '+noun};}

/* ---------- рисунки ---------- */
function fig(x,y,s,c){return '<g fill="'+(c||C.text)+'"><circle cx="'+x+'" cy="'+(y-s*2.2)+'" r="'+(s*.55)+'"/><rect x="'+(x-s*.5)+'" y="'+(y-s*1.6)+'" width="'+s+'" height="'+(s*1.6)+'"/></g>';}
function hall(people,beam){var h='<svg viewBox="0 0 160 120"><rect width="160" height="120" fill="'+C.deep+'"/><path d="M0 92h160" stroke="'+C.plane+'" stroke-width="2"/>';
  h+='<rect x="30" y="30" width="34" height="26" fill="'+C.plane+'"/><rect x="96" y="26" width="26" height="34" fill="'+C.plane+'"/>';
  if(beam)h+='<path d="M80 0 L60 92 H100 Z" fill="'+C.light+'" opacity=".12"/>';
  for(var i=0;i<people;i++){var x=14+((i*37)%136),y=96+((i*13)%14);h+=fig(x,y,people>3?5:7,people>3?(i%3?C.text:C.light):C.light);}
  return h+'</svg>';}
function door(k){var b='<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="'+C.deep+'"/>';
  if(k===0)b+='<rect x="32" y="22" width="36" height="66" fill="'+C.plane+'"/><path d="M50 88 L50 100" stroke="'+C.ochre+'" stroke-width="3"/><circle cx="60" cy="56" r="2" fill="'+C.text+'"/>';
  if(k===1)b+='<path d="M30 88 V40 a20 20 0 0 1 40 0 V88Z" fill="'+C.plane+'"/><path d="M38 88 V44 a12 12 0 0 1 24 0 V88" fill="none" stroke="'+C.light+'" stroke-width="1.5" opacity=".6"/>';
  if(k===2)b+='<path d="M28 88 L40 18 H74 L62 88Z" fill="'+C.plane+'"/><path d="M40 18 L62 88" stroke="'+C.light+'" stroke-width="2"/>';
  if(k===3)b+='<polygon points="38,14 62,14 80,32 80,68 62,86 38,86 20,68 20,32" fill="'+C.night+'" stroke="'+C.light+'" stroke-width="3"/><path d="M50 50 L100 100 L0 100Z" fill="'+C.light+'" opacity=".22"/>';
  return b+'</svg>';}
function wave(k){var a=[0,4,9,15,22][k],f=[1,1.5,2,2.5,3][k],d='M0 50';for(var x=0;x<=100;x+=4)d+=' L'+x+' '+(50+a*Math.sin(x/100*Math.PI*2*f+k)).toFixed(1);
  return '<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="'+C.deep+'"/><path d="'+d+' L100 100 L0 100Z" fill="'+C.plane+'"/><path d="'+d+'" fill="none" stroke="'+C.light+'" stroke-width="2"/></svg>';}
var ICON={
 key:'<circle cx="34" cy="50" r="14" fill="none" stroke="#C69732" stroke-width="5"/><path d="M48 50H82M70 50v12M78 50v8" stroke="#C69732" stroke-width="5" fill="none"/>',
 bridge:'<path d="M8 66h84M18 66V40M82 66V40M18 40 Q50 72 82 40" stroke="#20D2DB" stroke-width="5" fill="none"/>',
 flash:'<path d="M56 10 L30 54 H48 L40 90 L72 42 H54 Z" fill="#EB3B92"/>',
 loupe:'<circle cx="42" cy="42" r="22" fill="none" stroke="#EDE7DC" stroke-width="5"/><path d="M58 58 L84 84" stroke="#EDE7DC" stroke-width="7"/>',
 water:'<path d="M10 44 q10 -10 20 0 t20 0 t20 0 t20 0M10 62 q10 -10 20 0 t20 0 t20 0 t20 0" stroke="#8B6CF0" stroke-width="5" fill="none"/>'};
function icon(m){return '<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="'+C.deep+'"/>'+ICON[m]+'</svg>';}
/* узор: плитки разной сложности */
function rng(seed){return function(){seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};}
function tile(cv,level,seed,sharp){var n=1+level,ctx=cv.getContext('2d'),W=cv.width,s=W/n,r=rng(seed);
  var pal=[C.plane,C.light,C.ochre,'#EB3B92','#8B6CF0',C.paper].slice(0,Math.min(6,1+level));
  ctx.fillStyle=C.deep;ctx.fillRect(0,0,W,W);
  for(var i=0;i<n;i++)for(var j=0;j<n;j++){var x=i*s,y=j*s,c=pal[Math.floor(r()*pal.length)],t=Math.floor(r()*Math.min(4,level));
    ctx.fillStyle=c;ctx.beginPath();
    if(sharp){ctx.moveTo(x+r()*s,y);ctx.lineTo(x+s,y+r()*s);ctx.lineTo(x+r()*s*.3,y+s);ctx.closePath();ctx.fill();continue;}
    if(t===0)ctx.rect(x+1,y+1,s-2,s-2);
    else if(t===1){ctx.moveTo(x,y);ctx.lineTo(x+s,y);ctx.lineTo(x,y+s);ctx.closePath();}
    else if(t===2)ctx.arc(x+s/2,y+s/2,s*.42,0,Math.PI*2);
    else{ctx.moveTo(x+s/2,y);ctx.lineTo(x+s,y+s/2);ctx.lineTo(x+s/2,y+s);ctx.lineTo(x,y+s/2);ctx.closePath();}
    ctx.fill();}
  if(sharp===0){ctx.fillStyle='rgba(7,13,30,.35)';ctx.fillRect(0,0,W,W);}}

/* ---------- экраны ---------- */
function show(html,focus){stage.innerHTML=html;window.scrollTo(0,0);if(focus!==false)stage.focus({preventScroll:true});}
function head(game,n,total,title){return '<p class="label mono">'+game+' · ход '+n+' из '+total+' · '+title+'</p>';}
function nextBtn(label,dis){return '<div class="next row"><button class="btn" id="nx"'+(dis?' disabled':'')+'>'+(label||'дальше')+'</button></div>';}
function onNext(fn){$('#nx').addEventListener('click',fn);}
function choose(sel,fn){$$(sel).forEach(function(b){b.addEventListener('click',function(){$$(sel).forEach(function(x){x.setAttribute('aria-pressed','false');});b.setAttribute('aria-pressed','true');fn(+b.dataset.v,b);var nx=$('#nx');if(nx)nx.disabled=false;});});}

function intro(){
  var a=hashArgs(),inv=a.w?a.w.split(',').map(dec).filter(Boolean).slice(0,4):[];
  S.others=inv;
  var saved=load(LS_NEG); if(a.n){var d=dec(a.n+'.55555'+'4');if(d&&d.who)saved=d.who.v;}
  if(saved&&!S.who)S.who=mkWho(saved);
  setProg(S.who?5:0,'');
  if(a.r){var ps=a.r.split(',').map(dec).filter(Boolean).slice(0,5);if(ps.length){S.others=ps.slice(1);S.who=ps[0].who;S.day=ps[0].day;S.viewOnly=true;return results();}}
  var h='';
  if(inv.length)h+='<p class="label mono">вместе · '+(inv.length+1)+' из 5</p><h1 class="q">тебя позвали проявить общий кадр</h1><p class="hint">пройди игру: obraz найдёт выставки, где ваши образы совпадают. твои ответы не отправляются никуда, общий результат считается здесь, в браузере</p>';
  else h+='<p class="label mono">игра</p><h1 class="q">'+(S.who?'с возвращением, '+S.who.type:'восемь ходов, восемь граней')+'</h1>';
  if(S.who){h+='<p class="hint">твой негатив уже есть: '+S.who.name+', '+S.who.temp+'. сегодня только 3 хода: погода, узор, карта</p><div class="row"><button class="btn" id="go3">начать: 3 хода</button><button class="ghost-sm" id="re">пройти «кто ты» заново</button></div>';}
  else{h+='<p class="hint">сначала «кто ты»: 5 картинок, один раз. потом «куда сегодня»: 3 хода. около четырёх минут, без регистрации</p><div class="row"><button class="btn" id="go8">начать</button><button class="ghost-sm" id="go3">только 3 хода, без «кто ты»</button></div>';}
  var pend=albAll().filter(function(a){return !a.review&&exById(a.id);})[0];
  if(pend)h+='<div class="box"><p class="label mono">альбом</p><p style="margin:0 0 12px">«'+exById(pend.id).t+'» ещё не проявлена. пять коротких ответов — и будет отпечаток</p><button class="ghost-sm" id="pend">проявить впечатление</button></div>';
  h+='<p class="note-s mono">каждый ход зажигает грань знака. охра наверху горит всегда</p>';
  show(h);
  var pd=$('#pend');if(pd)pd.onclick=function(){impression(exById(pend.id),[]);};
  var g8=$('#go8');if(g8)g8.onclick=function(){S.tmp={};who1();};
  var re=$('#re');if(re)re.onclick=function(){S.who=null;S.tmp={};setProg(0);who1();};
  $('#go3').onclick=function(){if(!S.who)S.skipWho=true;weather();};
}

function who1(){setProg(0,'кто ты');
  show(head('кто ты',1,5,'вход')+'<h1 class="q">куда тебе легче войти?</h1><p class="hint">поставь себя на шкалу между двумя залами</p><div class="scenes"><div class="scene">'+hall(9)+'</div><div class="scene">'+hall(1,true)+'</div></div><input type="range" id="r" min="0" max="100" value="50" aria-label="от шумного вернисажа к пустому залу утром"><div class="ends mono"><span>шумный вернисаж</span><span>пустой зал утром</span></div>'+nextBtn());
  onNext(function(){S.tmp.e=1-$('#r').value/100;setProg(1);who2();});}
function who2(){var L=['знакомая тропа','старый сад','новый коридор','дверь в неизвестное'];
  show(head('кто ты',2,5,'развилка')+'<h1 class="q">какую дверь откроешь?</h1><p class="hint">не думай долго: первая, к которой тянется рука</p><div class="choices">'+L.map(function(l,i){return '<button class="choice" data-v="'+i+'" aria-pressed="false">'+door(i)+'<span class="mono">'+l+'</span></button>';}).join('')+'</div>'+nextBtn('дальше',1));
  choose('.choice',function(v){S.tmp.o=v/3;});onNext(function(){setProg(2);who3();});}
function who3(){
  show(head('кто ты',3,5,'зал')+'<h1 class="q">где ты в этом зале?</h1><p class="hint">перетащи себя: к картине одна или к людям, которые обсуждают</p><div class="scene" style="max-width:640px;aspect-ratio:16/7"><svg viewBox="0 0 320 140" id="hallsvg"><rect width="320" height="140" fill="'+C.deep+'"/><rect x="20" y="30" width="60" height="44" fill="'+C.plane+'"/><path d="M0 118h320" stroke="'+C.plane+'" stroke-width="2"/>'+fig(250,124,8)+fig(270,122,8)+fig(290,124,8)+fig(262,128,8)+'<g id="me">'+fig(0,124,9,C.light)+'</g></svg></div><input type="range" id="r" min="0" max="100" value="50" aria-label="от одиночества у картины к группе людей"><div class="ends mono" style="max-width:640px"><span>смотрю одна / один</span><span>обсуждаем вместе</span></div>'+nextBtn());
  var r=$('#r'),me=$('#me');function mv(){me.setAttribute('transform','translate('+(60+r.value*1.7)+',0)');}r.oninput=mv;mv();
  onNext(function(){S.tmp.a=r.value/100;setProg(3);who4();});}
function who4(){
  show(head('кто ты',4,5,'маршрут')+'<h1 class="q">проведи свой путь по залам</h1><p class="hint">от входа (внизу слева) к выходу (вверху справа). можно по стрелкам, можно как захочется</p><canvas class="plan" id="pl" width="520" height="520" aria-label="план выставки: нарисуй маршрут пальцем или мышью"></canvas><div class="row" style="margin-top:12px"><button class="ghost-sm" id="clr">стереть</button><span class="mono" style="color:var(--mute)">или выбери:</span><button class="ghost-sm" data-q="1">по стрелкам</button><button class="ghost-sm" data-q="0">куда глаза глядят</button></div>'+nextBtn('дальше',1));
  var cv=$('#pl'),ctx=cv.getContext('2d'),pts=[],down=false,val=null;
  function plan(){ctx.fillStyle=C.deep;ctx.fillRect(0,0,520,520);ctx.strokeStyle=C.plane;ctx.lineWidth=6;
    for(var i=0;i<3;i++)for(var j=0;j<3;j++)ctx.strokeRect(20+i*163,20+j*163,154,154);
    ctx.fillStyle=C.ochre;ctx.font='16px IBM Plex Mono, monospace';ctx.fillText('вход',30,500);ctx.fillText('выход',430,40);
    ctx.strokeStyle='rgba(198,151,50,.45)';ctx.lineWidth=2;[[97,423,97,260],[97,260,260,260],[260,260,260,97],[260,97,423,97]].forEach(function(l){ctx.beginPath();ctx.moveTo(l[0],l[1]);ctx.lineTo(l[2],l[3]);ctx.stroke();});
    ctx.strokeStyle=C.light;ctx.lineWidth=5;ctx.lineJoin='round';ctx.beginPath();pts.forEach(function(p,i){i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);});ctx.stroke();}
  function pos(e){var b=cv.getBoundingClientRect();return [(e.clientX-b.left)/b.width*520,(e.clientY-b.top)/b.height*520];}
  cv.addEventListener('pointerdown',function(e){down=true;pts=[pos(e)];cv.setPointerCapture(e.pointerId);plan();});
  cv.addEventListener('pointermove',function(e){if(!down)return;pts.push(pos(e));plan();});
  cv.addEventListener('pointerup',function(){down=false;if(pts.length<8)return;var len=0,turns=0;
    for(var i=1;i<pts.length;i++)len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
    var st=Math.hypot(pts[pts.length-1][0]-pts[0][0],pts[pts.length-1][1]-pts[0][1])/Math.max(len,1);
    for(var k=10;k<pts.length;k+=5){var a1=Math.atan2(pts[k-5][1]-pts[k-10][1],pts[k-5][0]-pts[k-10][0]),a2=Math.atan2(pts[k][1]-pts[k-5][1],pts[k][0]-pts[k-5][0]);var d=Math.abs(a2-a1);if(d>Math.PI)d=2*Math.PI-d;if(d>1.2)turns++;}
    val=clamp((st-.35)/.45-turns*.05);$('#nx').disabled=false;});
  $('#clr').onclick=function(){pts=[];val=null;plan();$('#nx').disabled=true;};
  $$('[data-q]').forEach(function(b){b.onclick=function(){val=+b.dataset.q;$('#nx').disabled=false;};});
  plan();onNext(function(){S.tmp.c=val==null?.5:val;setProg(4);who5();});}
function who5(){var L=['гладь','рябь','волна','шторм','буря'];
  show(head('кто ты',5,5,'выход')+'<h1 class="q">какая вода сейчас внутри?</h1><p class="hint">не про сегодня, а как обычно</p><div class="choices">'+L.map(function(l,i){return '<button class="choice" data-v="'+i+'" aria-pressed="false">'+wave(i)+'<span class="mono">'+l+'</span></button>';}).join('')+'</div>'+nextBtn('проявить негатив',1));
  choose('.choice',function(v){S.tmp.s=1-v/4;});onNext(function(){S.who=mkWho([S.tmp.e,S.tmp.o,S.tmp.a,S.tmp.c,S.tmp.s]);setProg(5,'негатив');negative();});}

function negative(){var w=S.who,names=['экстраверсия','открытость новому','доброжелательность','любовь к плану','устойчивость'];
  show('<p class="label mono">кто ты · негатив</p><div class="neg"><svg id="bigmark" class="mark" style="width:100%;max-width:300px"></svg><div><p class="type" style="color:'+w.col+'">'+w.type+'</p><p class="lead" style="color:var(--text);margin-top:8px">'+w.name+'</p><dl class="kv"><dt>темперамент</dt><dd>'+w.temp+'</dd><dt>твой свет</dt><dd><span style="color:'+w.col+'">■</span> '+w.colName+'</dd></dl><div class="bars">'+w.v.map(function(x,i){return '<div class="bar"><span>'+names[i]+'</span><i><b style="width:'+Math.round(x*100)+'%;background:'+w.col+'"></b></i></div>';}).join('')+'</div><p class="note-s">буквы — язык 16 типов, а считаются они по шкалам «большой пятёрки» (TIPI-RU). это не диагноз, а твой негатив: с него печатается каждая подборка</p><div class="row next"><button class="btn" id="nx">дальше: куда сегодня</button><button class="ghost-sm" id="keep">запомнить на этом устройстве</button></div></div></div>');
  ring($('#bigmark'),fillsFor(5),400,100);
  $('#keep').onclick=function(){store(LS_NEG,w.v);this.textContent='запомнено · стереть можно в альбоме';this.disabled=true;};
  onNext(weather);}

var WN=[['солнце','лёгкий ветер','иней'],['тёплый вечер','туман','снег'],['зной','гроза','метель']];
function wname(w,h){return WN[Math.min(2,Math.floor(h*3))][Math.min(2,Math.floor((1-w)*3))];}
function weather(){var base0=S.who?5:0;setProg(base0,'куда сегодня');
  show(head('куда сегодня',1,3,'погода')+'<h1 class="q">какая у тебя сегодня погода?</h1><p class="hint">поставь точку: где тебе сейчас</p><div class="pad" id="pad" role="slider" tabindex="0" aria-label="погода: стрелки меняют тепло и тяжесть"><span class="ax" style="left:8px;top:50%">тепло</span><span class="ax" style="right:8px;top:50%">холод</span><span class="ax" style="top:8px;left:50%;transform:translateX(-50%)">легко</span><span class="ax" style="bottom:8px;left:50%;transform:translateX(-50%)">тяжело</span><i class="dot" id="dot"></i></div><p class="wname" id="wn"></p>'+nextBtn());
  var pad=$('#pad'),x=.5,y=.5;
  function upd(){var warm=1-x,heavy=y,hue=warm>.5?28:205,sat=Math.round(20+Math.abs(warm-.5)*90),l=Math.round(30-heavy*24);
    pad.style.background='radial-gradient(circle at '+(x*100)+'% '+(y*100)+'%,hsla('+hue+','+sat+'%,'+(l+20)+'%,.75),hsl('+hue+','+Math.round(sat*.6)+'%,'+l+'%) 70%)';
    var d=$('#dot');d.style.left=(x*100)+'%';d.style.top=(y*100)+'%';$('#wn').textContent=wname(warm,heavy);pad.setAttribute('aria-valuetext',wname(warm,heavy));}
  function set(e){var b=pad.getBoundingClientRect();x=clamp((e.clientX-b.left)/b.width);y=clamp((e.clientY-b.top)/b.height);upd();}
  var dn=false;pad.addEventListener('pointerdown',function(e){dn=true;pad.setPointerCapture(e.pointerId);set(e);});pad.addEventListener('pointermove',function(e){if(dn)set(e);});pad.addEventListener('pointerup',function(){dn=false;});
  pad.addEventListener('keydown',function(e){var k=e.key,st=.05;if(k==='ArrowLeft')x-=st;else if(k==='ArrowRight')x+=st;else if(k==='ArrowUp')y-=st;else if(k==='ArrowDown')y+=st;else return;e.preventDefault();x=clamp(x);y=clamp(y);upd();});
  upd();onNext(function(){S.day.warm=1-x;S.day.heavy=y;S.day.wname=wname(1-x,y);setProg(base0+1);pattern(1,3);});}
function pattern(round,L){var base0=S.who?6:1;
  if(round===3){show(head('куда сегодня',2,3,'узор')+'<h1 class="q">а сегодня какой из них?</h1><p class="hint">последний раунд: спокойный или острый</p><div class="choices" style="max-width:520px"><button class="choice" data-v="0" aria-pressed="false"><canvas width="300" height="300"></canvas><span class="mono">ровный</span></button><button class="choice" data-v="1" aria-pressed="false"><canvas width="300" height="300"></canvas><span class="mono">взрывной</span></button></div>'+nextBtn('дальше',1));
    var cs=$$('.choice canvas');tile(cs[0],L,7,0);tile(cs[1],L,7,1);
    choose('.choice',function(v){S.day.sharp=v?.85:.15;});onNext(function(){S.day.complex=(L-1)/4;setProg(base0+1);card();});return;}
  var opts=[Math.max(1,L-1),L,Math.min(5,L+1)].map(function(l,i){return {l:l,i:i};});opts.sort(function(){return Math.random()-.5;});
  show(head('куда сегодня',2,3,'узор')+'<h1 class="q">какой узор ближе?</h1><p class="hint">раунд '+round+' из 3. выбирай глазами, правильного ответа нет</p><div class="choices">'+opts.map(function(o){return '<button class="choice" data-v="'+o.l+'" aria-pressed="false"><canvas width="300" height="300" data-l="'+o.l+'"></canvas></button>';}).join('')+'</div>'+nextBtn('дальше',1));
  $$('.choice canvas').forEach(function(cv,i){tile(cv,+cv.dataset.l,round*31+i*7+3);});
  var pick=L;choose('.choice',function(v){pick=v;});onNext(function(){pattern(round+1,pick);});}
function card(){var base0=S.who?7:2;
  show(head('куда сегодня',3,3,'карта')+'<h1 class="q">сегодня я хочу…</h1><p class="hint">выбери одну карту, потом реши, сколько нового добавить</p><div class="choices">'+MK.map(function(m,i){return '<button class="choice" data-v="'+i+'" aria-pressed="false">'+icon(m)+'<b>'+MOTIVES[m].n+'</b><span class="mono">'+MOTIVES[m].v+'</span></button>';}).join('')+'</div><div style="max-width:520px;margin-top:28px"><input type="range" id="nv" min="0" max="100" value="50" aria-label="от знакомого к новому"><div class="ends mono"><span>знакомое</span><span>новое</span></div></div>'+nextBtn('проявить',1));
  choose('.choice',function(v){S.day.motive=MK[v];});onNext(function(){S.day.novelty=$('#nv').value/100;setProg(8,'проявка');develop();});}

/* ---------- проявка ---------- */
function develop(){
  show('<p class="label mono">проявка</p><div class="devel"><canvas id="dv" width="420" height="420" aria-label="изображение проявляется из зерна"></canvas></div><p class="hint" style="text-align:center">восемь граней проявлены. печатаем отпечатки</p>');
  var cv=$('#dv'),ctx=cv.getContext('2d'),t0=performance.now(),D=reduce?0:1800,col=personal();
  var pts=ringPts(420,110);
  function frame(now){var k=Math.min(1,(now-t0)/(D||1));ctx.fillStyle=C.night;ctx.fillRect(0,0,420,420);
    pts.forEach(function(p,i){ctx.beginPath();p.split(' ').forEach(function(q,j){var a=q.split(',');j?ctx.lineTo(+a[0],+a[1]):ctx.moveTo(+a[0],+a[1]);});ctx.closePath();ctx.globalAlpha=k;ctx.fillStyle=i===0?C.ochre:(i<5?col:C.paper);ctx.fill();});
    ctx.globalAlpha=1;var img=ctx.getImageData(0,0,420,420),d=img.data,g=(1-k)*140;
    for(var i=0;i<d.length;i+=4){var n=(Math.random()-.5)*g;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}ctx.putImageData(img,0,0);
    if(k<1)requestAnimationFrame(frame);else setTimeout(results,reduce?0:400);}
  requestAnimationFrame(frame);}

/* ---------- расчёт ---------- */
var VENUE=function(e){return e.v.split(',')[0];};
function scoreOne(p,e){
  var d=p.day,today=1-(Math.abs(d.warm-e.warm)+Math.abs(d.heavy-e.heavy)+Math.abs(d.complex-e.complex)+.5*Math.abs(d.sharp-e.sharp)+Math.abs(d.novelty-e.novelty))/4.5;
  var mot=e.m[0]===d.motive?1:(e.m[1]===d.motive?.5:0);
  if(!p.who)return {s:.7*today+.3*mot,today:today,mot:mot,who:null};
  var v=p.who.v,w=[1,2,1,1,1],x=[e.event,e.novelty,e.social,e.nav,e.sharp],sum=0,ws=0;
  for(var i=0;i<5;i++){sum+=w[i]*Math.abs(v[i]-x[i]);ws+=w[i];}
  var who=1-sum/ws;return {s:.5*today+.2*mot+.3*who,today:today,mot:mot,who:who};}
function why(p,e){var d=p.day,out=[];
  var axes=[
   ['warm',1,'погода «'+(d.wname||wname(d.warm,d.heavy))+'»: '+(e.warm>.6?'здесь тёплая палитра':e.warm<.4?'здесь холодный свет':'палитра ровная, без крайностей')],
   ['heavy',1,e.heavy>.6?'тёмные плотные залы, как твоя тяжёлая погода':e.heavy<.4?'светлые лёгкие залы, как твоя погода':'залы ни тёмные, ни светлые'],
   ['complex',1,e.complex>.6?'ты выбираешь узор посложнее: здесь много деталей':e.complex<.4?'ты выбираешь простой узор: здесь много воздуха':'узор средней сложности, как ты выбираешь'],
   ['novelty',1,e.novelty>.6?'хочешь нового: здесь эксперимент':e.novelty<.4?'хочешь знакомого: здесь классика':'знакомое и новое пополам']];
  var sc=axes.map(function(a){return {t:a[2],v:1-Math.abs(d[a[0]]-e[a[0]])};}).sort(function(a,b){return b.v-a.v;});
  if(e.m[0]===d.motive)out.push('карта «'+MOTIVES[d.motive].n+'»: сюда идут, чтобы '+MOTIVES[d.motive].v);
  out.push(sc[0].t);if(out.length<2)out.push(sc[1].t);
  if(p.who){var v=p.who.v,ph=[[0,e.event,'людно и живо','тихие залы'],[1,e.novelty,'смелое и новое — твоя открытость','спокойная классика'],[2,e.social,'хорошо смотреть вместе','удобно смотреть одной или одному'],[3,e.nav,'понятный маршрут по плану','можно блуждать без карты'],[4,e.sharp,'острая тема тебе по силам','спокойная тема']];
    var ok=ph.filter(function(q){return Math.abs(q[1]-.5)>=.15&&(q[1]-.5)*(v[q[0]]-.5)>0;}).map(function(q){return {q:q,v:Math.abs(q[1]-.5)+Math.abs(v[q[0]]-.5)};}).sort(function(a,c){return c.v-a.v;});
    if(ok.length){var b=ok[0].q;out.push('негатив '+p.who.type+': '+(b[1]>.5?b[2]:b[3]));}}
  return out;}
function ranked(){var ps=[{who:S.who,day:S.day}].concat(S.others),alb=albAll().map(function(a){return a.id;});
  var list=EX.filter(function(e){return new Date(e.to)>=TODAY;}).filter(function(e){return S.filter==='free'?e.free:S.filter==='pk'?e.pk:true;}).map(function(e){
    var each=ps.map(function(p){return scoreOne(p,e);}),s=Math.min.apply(null,each.map(function(x){return x.s;}));
    return {e:e,s:s,each:each,rank:s+(alb.indexOf(e.id)<0?.05:0)};}).sort(function(a,b){return b.rank-a.rank;});
  var seen={};list.forEach(function(r){var v=VENUE(r.e);if(seen[v]){r.rank*=.75;}seen[v]=1;});list.sort(function(a,b){return b.rank-a.rank;});
  var good=list.filter(function(r){return r.s>=.6;}).slice(0,5);return {list:good.length>=3?good:list.slice(0,3),few:good.length<3};}
function photo(e){var hue=e.warm>.5?20+(1-e.warm)*40:180+(.5-e.warm)*60,l1=Math.round(62-e.heavy*44),l2=Math.round(l1*.5);
  var n=2+Math.round(e.complex*6),s='<svg class="ph" viewBox="0 0 120 90" preserveAspectRatio="none"><defs><linearGradient id="g'+e.id+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl('+hue+',45%,'+l1+'%)"/><stop offset="1" stop-color="hsl('+(hue+25)+',35%,'+l2+'%)"/></linearGradient></defs><rect width="120" height="90" fill="url(#g'+e.id+')"/>';
  for(var i=0;i<n;i++){var x=(i*37+e.id.length*11)%110,y=(i*23+7)%70,w=6+(i*7)%18;s+=e.sharp>.5?'<path d="M'+x+' '+y+'l'+w+' '+(w/2)+'l'+(-w/1.5)+' '+w+'z" fill="rgba(255,255,255,.18)"/>':'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+(w*.7)+'" fill="rgba(255,255,255,.14)"/>';}
  return s+'</svg>';}
function results(){
  if(!S.day.motive){return intro();}
  setProg(8,S.others.length?'вместе':'отпечатки');var R=ranked(),n=S.others.length+1;
  var h='<p class="label mono">'+(n>1?'двойная экспозиция · '+n+' человека':'проявлено · '+(S.day.wname||'')+' · '+MOTIVES[S.day.motive].n)+'</p><h1 class="q">'+(n>1?'выставки, где ваши образы совпадают':'твои выставки на сегодня')+'</h1>';
  h+='<p class="hint">'+(n>1?'процент — у того, кому совпадение меньше всего: выставка подойдёт каждому':'процент совпадения: '+(S.who?'0,5 · сегодня + 0,2 · мотив + 0,3 · кто ты':'0,7 · сегодня + 0,3 · мотив. пройди «кто ты», и подборка станет точнее'))+'</p>';
  h+='<div class="chips" role="group" aria-label="фильтр">'+[['all','все'],['free','бесплатно'],['pk','пушкинская карта']].map(function(f){return '<button class="chip" data-f="'+f[0]+'" aria-pressed="'+(S.filter===f[0])+'">'+f[1]+'</button>';}).join('')+'</div>';
  if(R.few)h+='<p class="note-s">сегодня близких выставок меньше трёх (совпадение от 60%). показываем лучшие из того, что идёт</p>';
  h+='<div class="prints">'+R.list.map(function(r,i){var e=r.e;return '<button class="print" data-i="'+i+'">'+photo(e)+'<span class="row" style="justify-content:space-between"><span class="pct">'+Math.round(r.s*100)+'%</span><span>'+(e.free?'<span class="badge">бесплатно</span>':'')+(e.pk?'<span class="badge">пушкинская</span>':'')+'</span></span><span class="t">'+e.t+'</span><span class="meta">'+e.v+' · '+e.d+'</span><span class="why">почему твоё: '+why({who:S.who,day:S.day},e).slice(0,2).join('; ')+'</span></button>';}).join('')+'</div>';
  h+='<div class="box"><p class="label mono">вместе</p><p class="hint" style="margin-bottom:14px">позови до четырёх человек: они пройдут игру по ссылке, и obraz покажет общие выставки. ответы едут внутри ссылки, сервер их не хранит</p><div class="row"><button class="ghost-sm" id="inv">позвать с собой</button>'+(n>1?'<button class="ghost-sm" id="shr">отправить общий результат</button>':'')+'<button class="ghost-sm" id="again">ещё раз: 3 хода</button><button class="ghost-sm" data-go="album">альбом</button></div><p class="mono note-s" id="msg" role="status"></p></div>';
  h+='<p class="note-s mono">даты выставок по афишам на 5 декабря 2026, перед походом сверь на сайте музея. «фото» на отпечатках нарисованы по паспорту выставки</p>';
  show(h);
  $$('.chip').forEach(function(b){b.onclick=function(){S.filter=b.dataset.f;results();};});
  $$('.print').forEach(function(b){b.onclick=function(){detail(R.list[+b.dataset.i]);};});
  $('#inv').onclick=function(){share(base()+'#w='+[enc({who:S.who,day:S.day})].concat(S.others.map(enc)).slice(0,4).join(','),'позвать: ссылка');};
  var sh=$('#shr');if(sh)sh.onclick=function(){share(base()+'#r='+[enc({who:S.who,day:S.day})].concat(S.others.map(enc)).join(','),'общий результат');};
  $('#again').onclick=function(){S.day={};S.others=[];S.viewOnly=false;history.replaceState(null,'',base());weather();};
  bindGo();}
function share(url,what){var m=$('#msg');
  if(navigator.share){navigator.share({title:'obraz',text:'проявим общий кадр?',url:url}).catch(function(){});return;}
  if(navigator.clipboard)navigator.clipboard.writeText(url).then(function(){m.textContent=what+' скопирована';},function(){m.textContent=url;});else m.textContent=url;}
function detail(r){var e=r.e;
  var el=document.createElement('div');el.className='sheet';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',e.t);
  el.innerHTML='<div><div class="row" style="justify-content:space-between"><span class="pct mono" style="color:var(--light);font-family:var(--tek);font-size:32px">'+Math.round(r.s*100)+'%</span><button class="ghost-sm" id="cls">закрыть</button></div><h3>'+e.t+'</h3><p class="mono" style="color:var(--mute);margin:0">'+e.v+' · '+e.d+' · '+e.p+(e.pk?' · пушкинская карта':'')+'</p><p>'+e.about+'</p><p class="label mono" style="margin:18px 0 4px">почему твоё</p><ul class="why-list">'+why({who:S.who,day:S.day},e).map(function(t){return '<li>'+t+'</li>';}).join('')+'</ul>'
   +(r.each.length>1?'<p class="mono" style="color:var(--mute)">совпадение у каждого: '+r.each.map(function(x){return Math.round(x.s*100)+'%';}).join(' · ')+'</p>':'')
   +'<p class="mono" style="color:var(--mute)">из чего процент: сегодня '+Math.round(r.each[0].today*100)+'% · мотив '+Math.round(r.each[0].mot*100)+'%'+(r.each[0].who!=null?' · кто ты '+Math.round(r.each[0].who*100)+'%':'')+'</p>'
   +'<div class="row" style="margin-top:18px"><button class="btn" id="gd">аудиогид по выставке</button><a class="ghost-sm" href="https://'+e.q+'" target="_blank" rel="noopener">сайт музея и билеты</a><a class="ghost-sm" href="https://yandex.ru/maps/?text='+encodeURIComponent(e.v)+'" target="_blank" rel="noopener">как добраться</a><button class="ghost-sm" id="been">'+(albGet(e.id)&&albGet(e.id).review?'впечатление в альбоме':'я был(а): проявить впечатление')+'</button></div><p class="note-s mono">аудиогид: вступление и три остановки. надень наушники уже в зале</p></div>';
  document.body.appendChild(el);var prev=document.activeElement;$('#cls',el).focus();
  function close(){el.remove();if(prev)prev.focus();}
  $('#cls',el).onclick=close;el.addEventListener('click',function(ev){if(ev.target===el)close();});el.addEventListener('keydown',function(ev){if(ev.key==='Escape')close();});
  $('#gd',el).onclick=function(){el.remove();guide(e,0,[]);};
  $('#been',el).onclick=function(){el.remove();var a=albGet(e.id);if(a&&a.review)return printView(e,a,false);impression(e,[]);};}
/* ---------- альбом: хранится только в браузере, по согласию ---------- */
var LS_OK='obraz-album-ok';
function albAll(){var a=load(LS_ALB)||[];return a.map(function(x){return typeof x==='string'?{id:x}:x;});}
function albGet(id){return albAll().filter(function(x){return x.id===id;})[0]||null;}
function albPut(entry){var a=albAll().filter(function(x){return x.id!==entry.id;});a.push(entry);store(LS_ALB,a);}
function exById(id){return EX.filter(function(e){return e.id===id;})[0];}

/* ---------- аудиогид ---------- */
var synth=window.speechSynthesis;
function ruVoice(){if(!synth)return null;var v=synth.getVoices().filter(function(x){return /^ru/i.test(x.lang);});
  // лучшие голоса первыми: премиум и улучшенные голоса macOS/iOS, нейросетевые голоса Edge, Google
  var rank=[/premium|премиум/i,/enhanced|улучш/i,/natural|neural|online/i,/google/i,/milena|милена/i];
  for(var i=0;i<rank.length;i++){var f=v.filter(function(x){return rank[i].test(x.name);})[0];if(f)return f;}return v[0]||null;}
/* если в папке audio/ есть записанный голос (id-0.mp3 … id-3.mp3), играет он; иначе читает голос браузера */
var curAudio=null;
function playFile(e,k,onend,onfail){if(!(window.AUDIO&&AUDIO[e.id]))return onfail();if(curAudio){curAudio.pause();}var a=new Audio('audio/'+e.id+'-'+k+'.mp3');curAudio=a;a.onended=onend;a.onerror=onfail;var pr=a.play();if(pr&&pr.catch)pr.catch(onfail);}
function speak(parts,onend){if(!synth){onend&&onend();return;}synth.cancel();var i=0;
  (function next(){if(i>=parts.length){onend&&onend();return;}var u=new SpeechSynthesisUtterance(parts[i++]);u.lang='ru-RU';var v=ruVoice();if(v)u.voice=v;u.rate=.92;u.onend=function(){setTimeout(next,700);};u.onerror=function(){};synth.speak(u);})();}
function guideScript(e,k){var g=GUIDE[e.id];
  if(k===0)return ['Это obraz. Ты на выставке '+e.t.replace(/[«»]/g,'')+'.',g.story,'На этой выставке три остановки. Иди медленно. Когда дойдёшь до следующей, нажми «дальше» или просто продолжай слушать.'];
  var st=g.stops[k-1],q=st[1].split(/[.?]\s/);return ['Остановка '+['один','два','три'][k-1]+'. '+st[0]+'.',st[1],'Не торопись. Побудь здесь, сколько захочется.'];}
function guide(e,k,feel){var g=GUIDE[e.id],n=g.stops.length,title=k===0?'вступление':g.stops[k-1][0];
  setProg(Math.min(8,k*2+2),'аудиогид');
  var txt=guideScript(e,k).join(' ');
  show('<p class="label mono">путь по выставке · '+(k===0?'вступление':'остановка '+k+' из '+n)+'</p><h1 class="q">'+title+'</h1><p class="mono" style="color:var(--mute);margin:0 0 20px">'+e.t+'</p>'
   +'<div class="player"><button class="play" id="pl" aria-label="слушать">▶</button><div><p class="mono" style="margin:0;color:var(--light)" id="st">наушники надеты? нажми и слушай</p><div class="dots">'+[0,1,2,3].map(function(i){return '<i class="'+(i<=k?'on':'')+'"></i>';}).join('')+'</div></div></div>'
   +'<details class="box"><summary class="mono">текст остановки</summary><p style="margin:12px 0 0">'+txt+'</p></details>'
   +(k>0?'<p class="label mono" style="margin-top:24px">что здесь чувствуешь? можно не отвечать</p><div class="chips" id="fl">'+FEEL.map(function(f){return '<button class="chip" data-f="'+f+'" aria-pressed="'+(feel[k-1]===f)+'">'+f+'</button>';}).join('')+'</div>':'')
   +'<div class="row next">'+(k>0?'<button class="ghost-sm" id="bk">назад</button>':'')+'<button class="btn" id="nx">'+(k<n?'дальше: остановка '+(k+1):'выйти и проявить впечатление')+'</button></div>'
   +'<p class="note-s mono">в рабочей версии здесь записанный голос куратора или актёра. сейчас читает голос браузера: если его нет, открой текст остановки</p>');
  var playing=false,pl=$('#pl'),st=$('#st');
  function stop(){if(synth)synth.cancel();if(curAudio){curAudio.pause();curAudio=null;}playing=false;pl.textContent='▶';pl.setAttribute('aria-label','слушать');}
  pl.onclick=function(){if(playing)return stop();
    playing=true;pl.textContent='❚❚';pl.setAttribute('aria-label','пауза');st.textContent='звучит · '+title;
    var done=function(){stop();st.textContent=k<n?'дойди до следующей остановки и нажми «дальше»':'это всё. выйди, когда захочешь';};
    playFile(e,k,done,function(){curAudio=null;if(!playing)return;if(!synth){st.textContent='в этом браузере нет голоса: открой текст ниже';return;}speak(guideScript(e,k),done);});};
  $$('#fl .chip').forEach(function(b){b.onclick=function(){var on=b.getAttribute('aria-pressed')==='true';$$('#fl .chip').forEach(function(x){x.setAttribute('aria-pressed','false');});if(!on){b.setAttribute('aria-pressed','true');feel[k-1]=b.dataset.f;}else feel[k-1]=null;};});
  var bk=$('#bk');if(bk)bk.onclick=function(){stop();guide(e,k-1,feel);};
  $('#nx').onclick=function(){stop();if(k<n){guide(e,k+1,feel);setTimeout(function(){$('#pl').click();},300);}else impression(e,feel);};}

/* ---------- отпечаток впечатления ---------- */
function impression(e,feel){var path=GUIDE[e.id].stops.map(function(s){return s[0];}),R={feel:(feel||[]).filter(Boolean),held:[],miss:[]};
  setProg(8,'впечатление');
  var grid='<div class="wgrid">'+WN.map(function(row,r){return row.map(function(nm,c){return '<button class="chip" data-r="'+r+'" data-c="'+c+'" aria-pressed="false" style="background:'+wcol(1-(c+.5)/3,(r+.5)/3)+'">'+nm+'</button>';}).join('');}).join('')+'</div>';
  var words=R.feel.concat(FEEL.filter(function(f){return R.feel.indexOf(f)<0;}));
  show('<p class="label mono">проявить впечатление · '+e.t+'</p><h1 class="q">пять коротких ответов</h1><p class="hint">из них соберётся отпечаток и рецензия на уровне чувств. меньше минуты</p>'
   +'<p class="label mono">1 · какая погода внутри после выставки?</p>'+grid
   +'<p class="label mono" style="margin-top:28px">2 · одно слово о выставке</p><div class="chips" id="wd">'+words.map(function(f){return '<button class="chip" data-v="'+f+'" aria-pressed="false">'+f+'</button>';}).join('')+'</div><input id="wdx" class="txt" maxlength="24" placeholder="или своё слово" aria-label="своё слово">'
   +'<p class="label mono" style="margin-top:28px">3 · что задержало взгляд?</p><div class="chips" id="hd">'+path.concat(['свет','цвет','пространство','люди','текст на стенах']).map(function(f){return '<button class="chip" data-v="'+f+'" aria-pressed="false">'+f+'</button>';}).join('')+'</div>'
   +'<p class="label mono" style="margin-top:28px">4 · что не откликнулось?</p><div class="chips" id="ms">'+MISS.map(function(f){return '<button class="chip" data-v="'+f+'" aria-pressed="false">'+f+'</button>';}).join('')+'</div>'
   +'<p class="label mono" style="margin-top:28px">5 · узнал(а) себя в этой выставке?</p><div class="chips" id="rc">'+[1,2,3,4,5].map(function(i){return '<button class="chip" data-v="'+i+'" aria-pressed="false">'+i+(i===1?' · нет':i===5?' · очень':'')+'</button>';}).join('')+'</div>'
   +'<div class="row next"><button class="btn" id="nx" disabled>проявить отпечаток</button></div>');
  function need(){$('#nx').disabled=!(R.after&&(R.word)&&R.rec);}
  $$('.wgrid .chip').forEach(function(b){b.onclick=function(){$$('.wgrid .chip').forEach(function(x){x.setAttribute('aria-pressed','false');});b.setAttribute('aria-pressed','true');var r=+b.dataset.r,c=+b.dataset.c;R.after={n:WN[r][c],w:1-(c+.5)/3,h:(r+.5)/3};need();};});
  $$('#wd .chip').forEach(function(b){b.onclick=function(){$$('#wd .chip').forEach(function(x){x.setAttribute('aria-pressed','false');});b.setAttribute('aria-pressed','true');R.word=b.dataset.v;$('#wdx').value='';need();};});
  $('#wdx').oninput=function(){var v=this.value.trim().toLowerCase();if(v){$$('#wd .chip').forEach(function(x){x.setAttribute('aria-pressed','false');});R.word=v;}need();};
  function multi(id,key){$$('#'+id+' .chip').forEach(function(b){b.onclick=function(){var on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);var a=R[key],v=b.dataset.v;if(on)a.push(v);else a.splice(a.indexOf(v),1);};});}
  multi('hd','held');multi('ms','miss');
  $$('#rc .chip').forEach(function(b){b.onclick=function(){$$('#rc .chip').forEach(function(x){x.setAttribute('aria-pressed','false');});b.setAttribute('aria-pressed','true');R.rec=+b.dataset.v;need();};});
  $('#nx').onclick=function(){if(S.day.wname)R.before={n:S.day.wname,w:S.day.warm,h:S.day.heavy};R.date=new Date().toISOString().slice(0,10);R.col=personal();var entry={id:e.id,review:R};printView(e,entry,true);};}
function wcol(w,h){var hue=w>.5?28:205,sat=Math.round(25+Math.abs(w-.5)*80),l=Math.round(58-h*36);return 'hsl('+hue+','+sat+'%,'+l+'%)';}
function reviewLines(e,R){var L=[];
  if(R.before){var dw=R.after.w-R.before.w,dh=R.after.h-R.before.h,fx=Math.abs(dw)<.2&&Math.abs(dh)<.2?'выставка совпала с настроением':dw>=.2?'выставка согрела':dw<=-.2?'выставка остудила и прояснила':dh<=-.2?'стало легче':'осталась тяжесть, о которой хочется думать';
    L.push('до выставки — «'+R.before.n+'», после — «'+R.after.n+'»: '+fx);}
  else L.push('после выставки внутри — «'+R.after.n+'»');
  L.push('одно слово: '+R.word);
  if(R.feel.length)L.push('по пути: '+R.feel.join(' → '));
  if(R.held.length)L.push('задержало взгляд: '+R.held.join(', '));
  if(R.miss.length)L.push(R.miss.indexOf('всё откликнулось')>=0?'откликнулось всё':'не откликнулось: '+R.miss.join(', '));
  L.push('узнавание: '+R.rec+' из 5');return L;}
function drawPrint(cv,e,R){var x=cv.getContext('2d'),W=1080,H=1350;cv.width=W;cv.height=H;
  x.fillStyle=C.paper;x.fillRect(0,0,W,H);
  var g=x.createLinearGradient(60,60,1020,780);g.addColorStop(0,wcol(R.before?R.before.w:R.after.w,R.before?R.before.h:R.after.h));g.addColorStop(1,wcol(R.after.w,R.after.h));x.fillStyle=g;x.fillRect(60,60,960,720);
  for(var i=0;i<9000;i++){x.fillStyle='rgba(255,255,255,'+(Math.random()*.08)+')';x.fillRect(60+Math.random()*960,60+Math.random()*720,2,2);}
  var pts=ringPts(260,62);pts.forEach(function(p,i){x.beginPath();p.split(' ').forEach(function(q,j){var a=q.split(',');var X=+a[0]+410,Y=+a[1]+290;j?x.lineTo(X,Y):x.moveTo(X,Y);});x.closePath();x.fillStyle=i===0?C.ochre:(i<=R.rec?(R.col||C.light):'rgba(3,5,8,.35)');x.fill();});
  x.fillStyle=C.night;x.font='300 46px Geologica, sans-serif';wrap(x,e.t,60,860,960,54,2);
  x.font='26px "IBM Plex Mono", monospace';x.fillStyle='#3a3a46';var y=990;reviewLines(e,R).forEach(function(l){y=wrap(x,l,60,y,960,36,3)+10;});
  x.font='22px "IBM Plex Mono", monospace';x.fillStyle='#6b6878';x.fillText('obraz · отпечаток · '+R.date,60,1300);}
function wrap(x,t,X,Y,maxW,lh,maxL){var w=t.split(' '),line='',n=0;for(var i=0;i<w.length;i++){var test=line?line+' '+w[i]:w[i];if(x.measureText(test).width>maxW&&line){x.fillText(line,X,Y);Y+=lh;line=w[i];if(++n>=maxL-1){line=w.slice(i).join(' ');break;}}else line=test;}x.fillText(line,X,Y);return Y+lh;}
function printView(e,entry,fresh){var R=entry.review;setProg(8,'отпечаток');
  show('<p class="label mono">отпечаток впечатления</p><div class="neg"><canvas id="pc" style="width:100%;max-width:360px;height:auto" aria-label="отпечаток впечатления"></canvas><div><h1 class="q" style="font-size:32px">'+e.t+'</h1><p class="label mono" style="margin-top:16px">рецензия на уровне чувств</p><ul class="why-list" style="color:var(--text)">'+reviewLines(e,R).map(function(l){return '<li>'+l+'</li>';}).join('')+'</ul>'
   +'<div class="row next">'+(fresh?'<button class="btn" id="sv">сохранить в альбом</button>':'')+'<button class="ghost-sm" id="dl">скачать картинку</button><button class="ghost-sm" data-go="album">альбом</button>'+(fresh?'':'<button class="ghost-sm" id="re">ответить заново</button>')+'</div><p class="note-s mono" id="m4" role="status"></p></div></div>');
  var cv=$('#pc');var go=function(){drawPrint(cv,e,R);};if(document.fonts&&document.fonts.ready)document.fonts.ready.then(go);else go();
  $('#dl').onclick=function(){var a=document.createElement('a');a.download='obraz-'+e.id+'.png';a.href=cv.toDataURL('image/png');a.click();};
  var sv=$('#sv');if(sv)sv.onclick=function(){var m=$('#m4');if(!load(LS_OK)){if(!m.dataset.ok){m.dataset.ok=1;m.textContent='альбом — по желанию, как вход в аккаунт. в прототипе он хранится только в этом браузере, удалить можно одной кнопкой. нажми ещё раз, чтобы сохранить';return;}store(LS_OK,1);}
    albPut(entry);sv.disabled=true;m.textContent='в альбоме · '+albAll().length+' из 8';};
  var re=$('#re');if(re)re.onclick=function(){impression(e,R.feel);};
  bindGo();}
function album(){var items=albAll().filter(function(a){return exById(a.id);});
  setProg(Math.min(8,items.length),'альбом');
  show('<p class="label mono">альбом</p><h1 class="q">'+items.length+' из 8 отпечатков</h1><p class="hint">каждая выставка зажигает грань обложки. восемь — и кадр проявлен. нажми на отпечаток, чтобы перечитать рецензию</p><svg id="cov" class="mark" style="max-width:200px;margin-bottom:24px"></svg>'
   +(items.length?'<div class="album">'+items.map(function(a,i){var e=exById(a.id);return '<button class="print" data-i="'+i+'">'+(a.review?'<span class="ph" style="display:block;background:linear-gradient(135deg,'+wcol(a.review.before?a.review.before.w:a.review.after.w,a.review.before?a.review.before.h:a.review.after.h)+','+wcol(a.review.after.w,a.review.after.h)+')"></span>':photo(e))+'<span class="t" style="font-size:15px">'+e.t+'</span><span class="why">'+(a.review?'«'+a.review.word+'» · узнавание '+a.review.rec+'/5':'впечатление ещё не проявлено')+'</span></button>';}).join('')+'</div>':'<p class="hint">пока пусто. после выставки нажми «я был(а): проявить впечатление» в её карточке</p>')
   +'<div class="row next"><button class="btn" id="play">к игре</button><button class="ghost-sm" id="del">удалить всё с этого устройства</button></div><p class="note-s mono" id="m3" role="status"></p>');
  ring($('#cov'),fillsFor(Math.min(8,items.length)),400,100);
  $$('.album .print').forEach(function(b){b.onclick=function(){var a=items[+b.dataset.i],e=exById(a.id);if(a.review)printView(e,a,false);else impression(e,[]);};});
  $('#play').onclick=function(){S.day.motive?results():intro();};
  $('#del').onclick=function(){store(LS_ALB,null);store(LS_NEG,null);store(LS_OK,null);$('#m3').textContent='альбом и негатив удалены';setTimeout(album,600);};}
function bindGo(){$$('[data-go=album]').forEach(function(a){a.onclick=function(ev){ev.preventDefault();album();};});}
bindGo();
window.addEventListener('hashchange',function(){if(location.hash==='#album')album();});
if(location.hash==='#album')album();else intro();
})();
