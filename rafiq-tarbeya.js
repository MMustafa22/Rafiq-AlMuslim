/* رفيق التطوير — مكتبة صوتية: د. إبراهيم الفقي، د. راغب السرجاني، د. طارق السويدان، د. محمد الغليظ، د. عمر عبد الكافي، الشيخ أمجد سمير، د. محمد العريفي، د. جاسم المطوع، د. هالة سمير، د. سولافا سليم.
   الفهرس في rafiq-tarbeya-data.js، وملفات الصوت تُشغَّل وتُنزَّل من أرشيف الإنترنت مباشرة. */
(function(){
'use strict';
if(window.__RFQ_TARBEYA_UI__)return;
window.__RFQ_TARBEYA_UI__=true;

var DATA=window.RFQ_TARBEYA||{sheikhs:[],total:0};
var DB='rafiq-tarbeya-offline-v1',STORE='tracks',PAGE_SIZE=40;

var view='home',curSheikh=null,ser='all',query='',page=0,saved=new Set(),audio=null,currentUrl=null,currentEp=null,lastEp=null;
var POS_KEY='rm_tarbeya_pos_v1',posSaveAt=0,fallbackIdx=0;
function posRead(){try{var o=JSON.parse(localStorage.getItem(POS_KEY)||'{}');if(!o||typeof o!=='object')o={};if(!o.map||typeof o.map!=='object')o.map={};return o}catch(e){return {map:{}}}}
function posWrite(o){try{localStorage.setItem(POS_KEY,JSON.stringify(o))}catch(e){}}
function fmtPos(s){s=Math.max(0,Math.floor(Number(s)||0));var m=Math.floor(s/60),ss=s%60;return m+':'+(ss<10?'0':'')+ss}
function savePos(force){try{if(!lastEp||!audio||!isFinite(audio.duration)||audio.duration<20)return;var t=audio.currentTime||0;if(t<5)return;var now=Date.now();if(!force&&now-posSaveAt<4000)return;posSaveAt=now;var o=posRead();if(t>=audio.duration-15){delete o.map[lastEp.u];if(o.last&&o.last.u===lastEp.u)delete o.last}else{var rec={t:lastEp.t||'',pos:Math.floor(t),dur:Math.floor(audio.duration),at:now};o.map[lastEp.u]=rec;o.last=Object.assign({u:lastEp.u},rec);var ks=Object.keys(o.map);if(ks.length>80){ks.sort(function(a,b){return (o.map[a].at||0)-(o.map[b].at||0)});for(var i=0;i<ks.length-80;i++)delete o.map[ks[i]]}}posWrite(o)}catch(e){}}
function savedPosFor(u){try{var r=posRead().map[u];if(!u||!r)return 0;if(r.pos>=8&&(!r.dur||r.pos<r.dur-15))return r.pos}catch(e){}return 0}
function findEpAll(u){for(var i=0;i<DATA.sheikhs.length;i++){var sh=DATA.sheikhs[i];for(var j=0;j<sh.series.length;j++){var se=sh.series[j];for(var k=0;k<se.e.length;k++){if(se.e[k].u===u)return {sh:sh.id,ep:{t:se.e[k].t,u:se.e[k].u,s:se.e[k].s||0,series:se.n}}}}}return null}
function archiveParts(u){try{var m=/^https:\/\/archive\.org\/download\/([^\/]+)\/(.+)$/.exec(u);if(!m)return null;return {id:decodeURIComponent(m[1]),file:decodeURIComponent(m[2].split('?')[0])}}catch(e){return null}}
function epCandidates(u){var out=[u];var a=archiveParts(u);if(a){var s='https://archive.org/serve/'+encodeURIComponent(a.id)+'/'+a.file.split('/').map(encodeURIComponent).join('/');if(out.indexOf(s)<0)out.push(s)}return out}
function tryMetaResolve(u){var a=archiveParts(u);if(!a)return Promise.reject(new Error('no-meta'));return fetch('https://archive.org/metadata/'+encodeURIComponent(a.id),{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).then(function(j){if(!j||!j.server||!j.dir||!Array.isArray(j.files))throw new Error('meta');var base=a.file.split('/').pop().toLowerCase();var match=null;for(var i=0;i<j.files.length;i++){var fn=j.files[i]&&j.files[i].name;if(!fn)continue;if(String(fn).toLowerCase()===base||String(fn).toLowerCase()===base.replace(/\.[a-z0-9]+$/,'')+'.mp3'){match=String(fn);break}}if(!match)throw new Error('file-missing');return 'https://'+j.server+String(j.dir).replace(/\/$/,'')+'/'+match.split('/').map(encodeURIComponent).join('/')})}
function fetchEp(u){var cand=epCandidates(u),i=0;function next(){if(i>=cand.length)return tryMetaResolve(u).then(function(mu){return fetch(mu,{mode:'cors'})}).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.blob()}).catch(function(){throw new Error('تعذر الوصول للملف من المصدر أو البديل')});var cur=cand[i++];return fetch(cur,{mode:'cors'}).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.blob()}).catch(function(){return next()})}return next()}

var css=
'#tarbeya.page{padding-bottom:40px}.tb-wrap{max-width:960px;margin:0 auto;padding:18px 14px 32px;direction:rtl}'+
'.tb-nav{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}'+
'.tb-back{border:1px solid rgba(212,175,55,.4);border-radius:999px;background:rgba(212,175,55,.1);color:inherit;font:800 .82rem Tajawal,sans-serif;padding:8px 14px;cursor:pointer}'+
'.tb-idx{background:rgba(56,189,248,.14);border-color:rgba(56,189,248,.45)}.tb-idx[hidden]{display:none}'+
'.tb-head{border-radius:20px;padding:14px 16px 12px;text-align:center;background:linear-gradient(145deg,rgba(24,73,58,.96),rgba(12,30,44,.97));border:1px solid rgba(214,177,92,.38);box-shadow:0 10px 26px rgba(0,0,0,.16);color:#f8edce}'+
'.tb-head .tb-em{font-size:1.25rem;line-height:1}.tb-head h1{font-family:Tajawal,sans-serif;font-size:1.15rem;margin:2px 0 3px;color:#f1d18a}'+
'.tb-head p{margin:2px auto;line-height:1.7;max-width:640px;color:#e5e7eb;font-family:Tajawal,sans-serif;font-size:.8rem}'+
'.tb-meta{font-size:.82rem;color:#cbd5e1;font-family:Tajawal,sans-serif}'+
'.tb-cite{margin:8px 0 0;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);padding:8px 10px;border-radius:12px;line-height:1.65;font-size:.7rem;font-family:Tajawal,sans-serif}'+
'.tb-cite a{color:#f4d58d}'+
'.tb-sheikhs{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;margin:16px 0}'+
'.tb-card{display:flex;flex-direction:column;gap:4px;text-align:right;border:1px solid rgba(212,175,55,.35);border-radius:18px;padding:16px 15px;background:var(--panel-card-bg,rgba(255,255,255,.06));color:inherit;cursor:pointer;font-family:Tajawal,sans-serif}'+
'.tb-card:hover{filter:brightness(1.12)}.tb-card .tb-ci{font-size:1.5rem}.tb-card .tb-cn{font-weight:800;font-size:1.02rem;color:var(--text-primary,#eef2f7)}'+
'.tb-card .tb-cs{font-size:.76rem;color:var(--text-secondary,#94a3b8)}.tb-card .tb-cc{font-size:.74rem;color:#f1d18a;margin-top:4px;font-weight:700}'+
'.tb-sheikh-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:6px 0 10px;font-family:Tajawal,sans-serif}'+
'.tb-sheikh-head h2{margin:0;font-size:1.15rem;color:#f1d18a}.tb-sheikh-head span{font-size:.78rem;color:var(--text-secondary,#94a3b8)}'+
'.tb-chips{display:flex;gap:7px;overflow:auto;padding:2px 0 10px}'+
'.tb-chip{border:1px solid rgba(212,175,55,.35);border-radius:999px;background:rgba(212,175,55,.08);color:var(--text-primary,#e5e7eb);padding:8px 13px;font:700 .78rem Tajawal,sans-serif;white-space:nowrap;cursor:pointer}'+
'.tb-chip.on{background:#caa95c;color:#14221c}'+
'.tb-search{width:100%;margin:4px 0 12px;border:1px solid rgba(212,175,55,.35);border-radius:12px;padding:11px 12px;background:var(--panel-input-bg,#fff);color:var(--panel-input-text,#14202b);font:inherit}'+
'.tb-now{position:sticky;top:6px;z-index:12;border-radius:14px;padding:10px;margin:10px 0;background:rgba(11,31,28,.97);border:1px solid rgba(212,175,55,.45);color:#f6edda;box-shadow:0 8px 20px #0002}'+
'.tb-now[hidden]{display:none}.tb-now audio{width:100%;height:38px}'+
'.tb-now-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}'+
'.tb-now-head strong{flex:1;min-width:0;font-size:.84rem;font-family:Tajawal,sans-serif}'+
'.tb-car-btn{border:1px solid rgba(212,175,55,.45);border-radius:999px;background:rgba(212,175,55,.14);color:inherit;font:800 .74rem Tajawal,sans-serif;padding:6px 12px;cursor:pointer;white-space:nowrap}'+
'.tb-list{display:grid;gap:9px;margin:10px 0}'+
'.tb-item{padding:12px;border:1px solid rgba(148,163,184,.22);border-radius:14px;background:var(--panel-card-bg,rgba(255,255,255,.055));display:grid;grid-template-columns:1fr auto;gap:6px 10px;align-items:center}'+
'.tb-title{font-family:Tajawal,sans-serif;font-weight:800;font-size:.92rem;line-height:1.6}'+
'.tb-sub{font-size:.73rem;color:var(--text-secondary,#94a3b8);font-family:Tajawal,sans-serif;margin-top:3px}'+
'.tb-actions{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}'+
'.tb-btn{border:1px solid rgba(212,175,55,.4);border-radius:10px;background:rgba(16,185,129,.14);color:inherit;font:800 .76rem Tajawal,sans-serif;padding:8px 11px;cursor:pointer;white-space:nowrap}'+
'.tb-btn.save{background:rgba(212,175,55,.14)}.tb-btn.saved{background:rgba(16,185,129,.3);border-color:rgba(16,185,129,.6)}.tb-btn:disabled{opacity:.55;cursor:wait}'+
'.tb-empty{padding:16px;text-align:center;color:var(--text-secondary,#94a3b8);font-family:Tajawal,sans-serif}'+
'.tb-pager{display:flex;align-items:center;justify-content:center;gap:10px;margin:14px 0;font-family:Tajawal,sans-serif;font-size:.82rem}'+
'.tb-pager button{border:1px solid rgba(212,175,55,.35);border-radius:10px;background:rgba(212,175,55,.08);color:inherit;font:800 .78rem Tajawal,sans-serif;padding:7px 12px;cursor:pointer}'+
'.tb-pager button:disabled{opacity:.4;cursor:default}'+
'.tb-status{font-size:.78rem;color:#f1d18a;font-family:Tajawal,sans-serif;text-align:center;min-height:18px;margin:8px 0}'+
'.tb-storage{font-size:.72rem;color:var(--text-secondary,#94a3b8);font-family:Tajawal,sans-serif;text-align:center;line-height:1.8;margin:10px 0}'+
'html[data-rafiq-theme="light"] .tb-card{background:#fffdf8;border-color:rgba(163,120,19,.22)}'+
'html[data-rafiq-theme="light"] .tb-card .tb-cn,html[data-rafiq-theme="light"] .tb-title{color:#2b2115}'+
'html[data-rafiq-theme="light"] .tb-btn,html[data-rafiq-theme="light"] .tb-chip{color:#2b2115}'+
'html[data-rafiq-theme="light"] .tb-sheikh-head{background:#fffdf8;border:1px solid rgba(163,120,19,.28);border-radius:16px;padding:10px 14px;box-shadow:0 2px 10px rgba(43,33,21,.06)}'+
'html[data-rafiq-theme="light"] .tb-sheikh-head h2{color:#1f4b3f}'+
'html[data-rafiq-theme="light"] .tb-sheikh-head span{color:#6b5a44}'+
'html[data-rafiq-theme="light"] .tb-sheikh-head span[style]{color:#8a6a1f!important}'+
'html[data-rafiq-theme="light"] .tb-card .tb-cc{color:#8a6a1f}'+
'html[data-rafiq-theme="light"] .tb-status{color:#7a5c14}'+
'html[data-rafiq-theme="light"] .tb-sub{color:#6b5a44}'+
'.tb-resume{border:1px solid rgba(212,175,55,.5);border-radius:16px;padding:12px 14px;margin:10px 0 4px;background:linear-gradient(135deg,rgba(24,73,58,.9),rgba(12,30,44,.94));color:#f8edce;font-family:Tajawal,sans-serif}'+
'.tb-resume-t{font-size:.82rem;font-weight:800;color:#f1d18a}.tb-resume-n{font-size:.92rem;font-weight:800;margin:3px 0;line-height:1.6}.tb-resume-m{font-size:.75rem;color:#cbd5e1}.tb-resume-a{display:flex;gap:8px;margin-top:8px}'+
'html[data-rafiq-theme="light"] .tb-resume{background:#fffdf8;color:#2b2115;border-color:rgba(163,120,19,.3)}html[data-rafiq-theme="light"] .tb-resume-t{color:#7a5c14}html[data-rafiq-theme="light"] .tb-resume-m{color:#6b5a44}'+
'@media(max-width:560px){.tb-item{grid-template-columns:1fr}.tb-actions{justify-content:flex-start}}';

function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function mb(n){return n?(n/1048576).toFixed(1)+' ميجابايت':''}
function dbOpen(){return new Promise(function(res,rej){var r=indexedDB.open(DB,1);r.onupgradeneeded=function(){var d=r.result;if(!d.objectStoreNames.contains(STORE))d.createObjectStore(STORE,{keyPath:'u'})};r.onsuccess=function(){res(r.result)};r.onerror=function(){rej(r.error)}})}
function tx(mode,fn){return dbOpen().then(function(d){return new Promise(function(res,rej){var t=d.transaction(STORE,mode),s=t.objectStore(STORE),r=fn(s);t.oncomplete=function(){d.close();res(r&&r.result)};t.onerror=function(){d.close();rej(t.error)};t.onabort=function(){d.close();rej(t.error)}})})}
function getSaved(u){return tx('readonly',function(s){return s.get(u)}).then(function(v){return v||null})}
function refreshSaved(){return tx('readonly',function(s){return s.getAllKeys()}).then(function(k){saved=new Set(k);renderList()}).catch(function(){})}
function status(t){var e=document.getElementById('tbStatus');if(e)e.textContent=t||''}
function notifyOther(){try{if(typeof window.rfqNotifyAudioStart==='function')window.rfqNotifyAudioStart('tarbeya')}catch(e){}}

function sheikh(){if(!curSheikh)return null;for(var i=0;i<DATA.sheikhs.length;i++)if(DATA.sheikhs[i].id===curSheikh)return DATA.sheikhs[i];return null}
function episodes(){
  var sh=sheikh();if(!sh)return [];
  var out=[];
  for(var i=0;i<sh.series.length;i++){
    var s=sh.series[i];
    if(ser!=='all'&&s.n!==ser)continue;
    for(var j=0;j<s.e.length;j++)out.push({t:s.e[j].t,u:s.e[j].u,s:s.e[j].s||0,series:s.n});
  }
  var q=query.trim().toLocaleLowerCase('ar');
  if(q)out=out.filter(function(x){return (x.t+' '+x.series).toLocaleLowerCase('ar').indexOf(q)>=0});
  return out;
}

function renderHome(){
  var host=document.getElementById('tbBody');if(!host)return;
  host.removeAttribute('data-sh');
  host.innerHTML='<div class="tb-sheikhs">'+DATA.sheikhs.map(function(s){
    return '<button type="button" class="tb-card" data-sheikh="'+s.id+'"><span class="tb-ci">'+s.icon+'</span><span class="tb-cn">'+esc(s.name)+'</span><span class="tb-cs">'+esc(s.sub||'')+'</span><span class="tb-cc">'+s.count+' حلقة · '+s.series.length+' سلسلة</span></button>';
  }).join('')+'</div>';
  var idx=document.getElementById('tbIndex');if(idx)idx.hidden=true;
  var cnt=document.getElementById('tbCount');if(cnt)cnt.textContent=DATA.total.toLocaleString('en-US')+'حلقة في '+DATA.sheikhs.length+' مكتبات صوتية';
  renderResumeCard();
}
function renderResumeCard(){var host=document.getElementById('tbResume');if(!host)return;var last=null;try{last=posRead().last}catch(e){}var found=last&&last.u?findEpAll(last.u):null;if(!found||!(last.pos>=8)||(last.dur&&last.pos>=last.dur-15)){host.innerHTML='';host.hidden=true;return}host.hidden=false;var pct=last.dur?Math.min(100,Math.round(last.pos*100/last.dur)):0;host.innerHTML='<div class="tb-resume"><div class="tb-resume-t">▶ متابعة الاستماع</div><div class="tb-resume-n">'+esc(found.ep.t)+'</div><div class="tb-resume-m">توقفت عند '+fmtPos(last.pos)+(last.dur?' من '+fmtPos(last.dur)+' ('+pct+'%)':'')+'</div><div class="tb-resume-a"><button type="button" class="tb-btn" data-resume="'+esc(last.u)+'">متابعة</button><button type="button" class="tb-btn save" data-resume-clear="1">إخفاء</button></div></div>'}

function renderSheikhHead(){
  var sh=sheikh();if(!sh)return '';
  var chips='<button type="button" class="tb-chip'+(ser==='all'?' on':'')+'" data-ser="all">كل السلاسل ('+sh.count+')</button>'+
    sh.series.map(function(s){return '<button type="button" class="tb-chip'+(ser===s.n?' on':'')+'" data-ser="'+esc(s.n)+'">'+esc(s.n)+' ('+s.e.length+')</button>'}).join('');
  return '<div class="tb-sheikh-head"><span style="font-size:1.3rem">'+sh.icon+'</span><h2>'+esc(sh.name)+'</h2><span>'+esc(sh.sub||'')+'</span></div>'+
    '<input class="tb-search" id="tbSearch" type="search" placeholder="ابحث في حلقات '+esc(sh.name)+'…" aria-label="ابحث في الحلقات" value="'+esc(query)+'">'+
    '<div class="tb-chips" id="tbChips">'+chips+'</div>';
}

function renderList(){
  if(view!=='sheikh'){renderHome();return}
  var host=document.getElementById('tbBody');if(!host)return;
  if(host.getAttribute('data-sh')!==curSheikh){host.setAttribute('data-sh',curSheikh);host.innerHTML=renderSheikhHead()+'<div class="tb-list" id="tbList"></div><div class="tb-pager"><button type="button" id="tbPrev">السابق</button><span id="tbPageLabel">1 / 1</span><button type="button" id="tbNext">التالي</button></div>'}
  var list=document.getElementById('tbList');var arr=episodes();
  var max=Math.max(0,Math.ceil(arr.length/PAGE_SIZE)-1);page=Math.min(page,max);
  var sub=arr.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE);
  list.innerHTML=sub.map(function(x,i){
    var isSaved=saved.has(x.u),idx=page*PAGE_SIZE+i;
    return '<article class="tb-item"><div><div class="tb-title">'+esc(x.t)+'</div><div class="tb-sub">'+esc(x.series)+(x.s?' · '+mb(x.s):'')+'</div></div><div class="tb-actions">'+
      '<button type="button" class="tb-btn" data-act="play" data-i="'+idx+'">▶ استماع</button>'+
      '<button type="button" class="tb-btn" data-act="download" data-i="'+idx+'">⬇ تنزيل للجهاز</button>'+
      '<button type="button" class="tb-btn save '+(isSaved?'saved':'')+'" data-act="save" data-i="'+idx+'">'+(isSaved?'✓ محفوظة دون إنترنت':'حفظ دون إنترنت')+'</button>'+
      '</div></article>';
  }).join('')||'<div class="tb-empty">لا توجد حلقات مطابقة للبحث.</div>';
  document.getElementById('tbPageLabel').textContent=(page+1)+' / '+(max+1);
  document.getElementById('tbPrev').disabled=page<=0;
  document.getElementById('tbNext').disabled=page>=max;
  var cnt=document.getElementById('tbCount');
  if(cnt){var sh=sheikh();cnt.textContent=arr.length.toLocaleString('en-US')+' حلقة معروضة من '+sh.count+' — '+DATA.total.toLocaleString('en-US')+' حلقة في المكتبة كلها'}
}

function showNow(title){var t=document.getElementById('tbNowTitle');if(t)t.textContent=title;var n=document.getElementById('tbNow');if(n)n.hidden=false;try{if(navigator.mediaSession&&typeof MediaMetadata==='function'){var _ep=lastEp||{};navigator.mediaSession.metadata=new MediaMetadata({title:String(title||_ep.t||'رفيق التطوير'),artist:String(_ep.series||'رفيق التطوير'),album:'رفيق التطوير'})}}catch(e){}}
function seekToSaved(want,x){if(!want)return;var done=false;var clean=function(){try{audio.removeEventListener('loadedmetadata',go);audio.removeEventListener('canplay',go)}catch(e){}};var go=function(){if(done)return;try{if(audio.duration&&want<audio.duration-5){audio.currentTime=want;done=true;clean()}}catch(e){}};audio.addEventListener('loadedmetadata',go);audio.addEventListener('canplay',go);setTimeout(go,120);setTimeout(go,600);setTimeout(function(){clean();done=true},8000)}
function playLocal(blob,title,x,want){currentEp=null;if(x)lastEp=x;notifyOther();var src=URL.createObjectURL(blob);if(currentUrl){try{URL.revokeObjectURL(currentUrl)}catch(e){}}currentUrl=src;audio.src=src;seekToSaved(want,x);audio.play().catch(function(){status('اضغط تشغيل من المشغّل لبدء الاستماع.')});showNow(title)}
function playEp(x){
  lastEp=x;fallbackIdx=0;try{x.__metaTried=false}catch(e){}
  var want=savedPosFor(x.u);
  getSaved(x.u).then(function(rec){
    if(rec&&rec.blob){saved.add(x.u);playLocal(rec.blob,x.t,x,want);status('تشغيل النسخة المحفوظة داخل التطبيق — تعمل دون إنترنت.'+(want?' (استكمال من '+fmtPos(want)+')':''));return}
    notifyOther();
    if(currentUrl){try{URL.revokeObjectURL(currentUrl)}catch(e){}currentUrl=null}
    currentEp=x;audio.src=x.u;audio.load();seekToSaved(want,x);audio.play().catch(function(){status('اضغط تشغيل من المشغّل، أو تحقق من الاتصال.')});showNow(x.t);
    status(want?('تشغيل مباشر — استكمال من '+fmtPos(want)):'تشغيل مباشر من أرشيف الإنترنت.');
  }).catch(function(){notifyOther();currentEp=x;audio.src=x.u;audio.load();if(want)seekToSaved(want,x);audio.play().catch(function(){});showNow(x.t);status('تشغيل مباشر من المصدر.')});
}
function onAudioError(){
  if(!currentEp)return;var ep=currentEp,cand=epCandidates(ep.u);
  if(fallbackIdx+1<cand.length){fallbackIdx++;status('تعذّر الرابط الأساسي — جارٍ تجربة رابط بديل…');audio.src=cand[fallbackIdx];audio.load();audio.play().catch(function(){});return}
  if(archiveParts(ep.u)&&!ep.__metaTried){ep.__metaTried=true;status('جارٍ البحث عن رابط بديل من أرشيف الإنترنت…');var orig=currentEp;tryMetaResolve(ep.u).then(function(mu){if(currentEp!==orig)return;audio.src=mu;audio.load();return audio.play()}).catch(function(){if(currentEp===orig)status('تعذّر تشغيل الحلقة — جرّب لاحقًا أو استخدم «تنزيل للجهاز».')});return}
  status('تعذّر تشغيل الحلقة — تحقق من الاتصال أو جرّب لاحقًا.');
}
function stepEp(dir){var arr=episodes();if(!arr.length)return;var idx=lastEp?arr.findIndex(function(e){return e.u===lastEp.u}):-1;if(idx<0)idx=dir<0?0:-1;var nx=arr[(idx+dir+arr.length)%arr.length];if(nx)playEp(nx)}
function saveEp(x,btn){
  btn.disabled=true;btn.textContent='جارٍ الحفظ…';
  status('يتم تنزيل الحلقة'+(x.s?' ('+mb(x.s)+')':'')+' وحفظها على جهازك. لا تغلق الصفحة حتى يكتمل.');
  var persist=(window.__rfqPersist?window.__rfqPersist():Promise.resolve(false));
  Promise.resolve(persist).catch(function(){return false}).then(function(p){
    return fetchEp(x.u).then(function(blob){
      if(!blob.size)throw new Error('ملف فارغ');
      return tx('readwrite',function(s){return s.put({u:x.u,t:x.t,series:x.series,blob:blob,size:blob.size,savedAt:Date.now()})}).then(function(){return p});
    });
  }).then(function(){saved.add(x.u);status('تم حفظ الحلقة داخل التطبيق. تقدر تسمعها بعد كده من غير إنترنت.');renderList()})
    .catch(function(e){btn.disabled=false;btn.textContent='حفظ دون إنترنت';status('تعذر الحفظ داخل التطبيق ('+(e.message||'خطأ')+'). استخدم «تنزيل للجهاز».')});
}
function downloadEp(x,btn){
  btn.disabled=true;btn.textContent='جارٍ التجهيز…';
  getSaved(x.u).catch(function(){return null}).then(function(rec){
    if(rec&&rec.blob)return rec.blob;
    return fetchEp(x.u);
  }).then(function(blob){
    var _fn=(x.t||'lesson').replace(/[\\/:*?"<>|]/g,'-')+'.mp3';
    if(window.rfqSaveFile){window.rfqSaveFile(blob,_fn,x.t||_fn).then(function(ok){btn.disabled=false;btn.textContent='⬇ تنزيل للجهاز';status(ok?'تم تجهيز الحلقة — اختر حفظ في الملفات أو أي تطبيق.':'تعذّر حفظ الملف على هذا الجهاز.')});return;}
    var u=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=u;a.download=_fn;document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(u)},60000);
    btn.disabled=false;btn.textContent='⬇ تنزيل للجهاز';status('بدأ تنزيل الحلقة إلى مجلد التنزيلات.');
  }).catch(function(e){
    btn.disabled=false;btn.textContent='⬇ تنزيل للجهاز';
    status('تعذر التنزيل داخل الصفحة؛ فتحنا المصدر مباشرة. '+(e.message||''));
    window.open(x.u+'?download=1','_blank','noopener');
  });
}
function tbCarState(){var sh=sheikh();return {title:lastEp?lastEp.t:'اختر حلقة من القائمة',sub:lastEp?lastEp.series:(sh?sh.name:''),playing:!!(audio&&!audio.paused),time:audio?audio.currentTime:0,duration:audio?audio.duration:0}}
function tbCarToggle(){if(!audio||!audio.src)return;if(audio.paused)audio.play().catch(function(){});else audio.pause()}
function openCar(){if(!window.RafiqCar)return;RafiqCar.open({audio:audio,getState:tbCarState,prev:function(){stepEp(-1)},next:function(){stepEp(1)},toggle:tbCarToggle})}

function openSheikh(id){
  curSheikh=id;view='sheikh';ser='all';query='';page=0;
  var sh=sheikh();if(!sh)return;
  renderList();
  var idx=document.getElementById('tbIndex');if(idx)idx.hidden=false;
  window.scrollTo({top:0,left:0,behavior:'auto'});
}

function ensureUI(){
  if(document.getElementById('tarbeya'))return;
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  var p=document.createElement('section');p.id='tarbeya';p.className='container page';
  p.innerHTML='<div class="tb-wrap"><div class="tb-nav"><button class="tb-back" type="button" id="tbBack">🏠 الرئيسية</button><button class="tb-back tb-idx" type="button" id="tbIndex" hidden>📑 الفهرس</button></div>'+
    '<header class="tb-head"><div class="tb-em">📚</div><h1>رفيق التطوير</h1>'+
    '<p>اختر المحاضر ليظهر لك كل حلقاته: استماع مباشر، وتنزيل للجهاز، وحفظ داخل التطبيق للاستماع دون إنترنت.</p>'+
    '<div class="tb-meta" id="tbCount">'+DATA.total.toLocaleString('en-US')+' حلقة في '+DATA.sheikhs.length+' مكتبات</div>'+
    '<div class="tb-cite">المصدر: <a href="https://archive.org" target="_blank" rel="noopener">أرشيف الإنترنت</a> — الملفات تُشغَّل وتُنزَّل من المصدر مباشرة.</div></header>'+
    '<div id="tbResume" hidden></div><div class="tb-now" id="tbNow" hidden><div class="tb-now-head"><strong id="tbNowTitle"></strong><button class="tb-car-btn" type="button" id="tbCarBtn">🚗 شاشة السيارة</button></div><audio id="tbAudio" controls preload="none"></audio></div>'+
    '<div id="tbBody"></div>'+
    '<div class="tb-status" id="tbStatus" aria-live="polite"></div>'+
    '<div class="tb-storage">الحلقات المحفوظة تبقى في مساحة هذا المتصفح بعد تحديث التطبيق ما دام على النطاق نفسه ولم تُمسح بيانات الموقع. لتنزيل دائم خارج التطبيق اختر «تنزيل للجهاز».</div></div>';
  var main=document.getElementById('mainApp');
  if(main&&main.parentNode)main.parentNode.insertBefore(p,main.nextSibling);else document.body.appendChild(p);

  audio=document.getElementById('tbAudio');
  try{if(navigator.mediaSession){navigator.mediaSession.setActionHandler('play',function(){tbCarToggle()});navigator.mediaSession.setActionHandler('pause',function(){if(audio&&!audio.paused)audio.pause()});navigator.mediaSession.setActionHandler('previoustrack',function(){stepEp(-1)});navigator.mediaSession.setActionHandler('nexttrack',function(){stepEp(1)});navigator.mediaSession.setActionHandler('stop',function(){if(audio){try{audio.pause()}catch(e){}}})}}catch(e){}
  audio.addEventListener('playing',function(){try{if(navigator.mediaSession)navigator.mediaSession.playbackState='playing'}catch(e){}});
  audio.addEventListener('pause',function(){try{if(navigator.mediaSession)navigator.mediaSession.playbackState='paused'}catch(e){}});
  audio.addEventListener('timeupdate',function(){savePos(false)});
  audio.addEventListener('pause',function(){savePos(true)});
  audio.addEventListener('ended',function(){savePos(true)});
  audio.addEventListener('error',function(){onAudioError()});
  window.addEventListener('pagehide',function(){savePos(true)});
  document.addEventListener('visibilitychange',function(){if(document.hidden)savePos(true)});
  audio.addEventListener('ended',function(){stepEp(1)});
  document.getElementById('tbBack').addEventListener('click',function(){
    if(typeof shPg==='function')shPg('mainApp');
  });
  document.getElementById('tbIndex').addEventListener('click',function(){
    view='home';curSheikh=null;ser='all';query='';page=0;
    this.hidden=true;renderHome();window.scrollTo({top:0,left:0,behavior:'auto'});
  });
  document.getElementById('tbCarBtn').addEventListener('click',openCar);
  var body=document.getElementById('tbBody');
  body.addEventListener('click',function(e){
    var res=e.target.closest&&e.target.closest('[data-resume],[data-resume-clear]');
    if(res){if(res.hasAttribute('data-resume-clear')){try{var o=posRead();delete o.last;posWrite(o)}catch(_){}renderResumeCard();return}var f=findEpAll(res.getAttribute('data-resume'));if(f){curSheikh=f.sh;view='sheikh';ser='all';query='';page=0;renderList();var ix=document.getElementById('tbIndex');if(ix)ix.hidden=false;playEp(f.ep)}return}
    var card=e.target.closest&&e.target.closest('[data-sheikh]');
    if(card){openSheikh(card.getAttribute('data-sheikh'));return}
    var chip=e.target.closest&&e.target.closest('.tb-chip');
    if(chip){ser=chip.getAttribute('data-ser')||'all';page=0;
      [].forEach.call(document.querySelectorAll('#tbChips .tb-chip'),function(c){c.classList.toggle('on',c===chip)});
      renderList();return}
    var b=e.target.closest&&e.target.closest('[data-act]');
    if(!b)return;
    var arr=episodes(),x=arr[parseInt(b.getAttribute('data-i'),10)];
    if(!x)return;
    var act=b.getAttribute('data-act');
    if(act==='play')playEp(x);else if(act==='download')downloadEp(x,b);else if(act==='save')saveEp(x,b);
  });
  body.addEventListener('input',function(e){
    if(e.target.id!=='tbSearch')return;
    query=e.target.value||'';page=0;
    var pos=e.target.selectionStart;
    renderList();
    var s=document.getElementById('tbSearch');if(s){s.focus();try{s.setSelectionRange(pos,pos)}catch(err){}}
  });
  body.addEventListener('click',function(e){
    var id=e.target&&e.target.id;
    if(id==='tbPrev'&&page>0){page--;renderList();}
    if(id==='tbNext'){page++;renderList();}
  });
  renderHome();
}

window.openTarbeya=function(){
  try{ensureUI()}catch(e){if(window.console)console.error('[tarbeya]',e)}
  /* يفتح دائمًا على فهرس المحاضرين، لا على آخر محاضرة */
  try{
    view='home';curSheikh=null;ser='all';query='';page=0;
    var idx=document.getElementById('tbIndex');if(idx)idx.hidden=true;
    renderHome();
  }catch(e){}
  if(typeof shPg==='function')shPg('tarbeya');
};
document.addEventListener('click',function(e){
  var t=e.target&&e.target.closest?e.target.closest('#btnTarbeya'):null;
  if(!t)return;
  e.preventDefault();
  window.openTarbeya();
});
function init(){try{ensureUI()}catch(e){if(window.console)console.error('[tarbeya]',e)}refreshSaved()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
window.addEventListener('beforeunload',function(){savePos(true);if(currentUrl)try{URL.revokeObjectURL(currentUrl)}catch(e){}});
})();
