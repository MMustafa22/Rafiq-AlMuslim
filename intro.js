(function(){
var isLowEnd=function(){try{var mem=navigator.deviceMemory;var cores=navigator.hardwareConcurrency;var isMobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);return isMobile&&(mem&&mem<=3||cores&&cores<=4)||mem&&mem<=2}catch(e){return false}}();
var style=document.createElement("style");
style.textContent=`
#introScreen{position:fixed!important;top:0!important;left:0!important;z-index:99999!important;width:100vw;height:100vh;height:100dvh;background:#050b14;background-image:radial-gradient(ellipse at 50% 30%,#0d1f3c 0%,#050b14 60%,#000 100%);display:flex!important;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;transition:opacity .32s ease;backface-visibility:hidden;contain:layout paint style}html.intro-lock,html.intro-lock body{overflow:hidden!important}
#introScreen.fade-out{opacity:0;pointer-events:none}
body:not(.intro-done) #rafiqHub,body:not(.intro-done) .rfq-daily-toast{visibility:hidden!important}
.intro-stars{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.intro-star{position:absolute;border-radius:50%;background:#fff;pointer-events:none;opacity:0}
#introScreen.intro-go .intro-star{animation:introTwinkle linear infinite}
@keyframes introTwinkle{0%{opacity:0;transform:scale(.4)}50%{opacity:.95;transform:scale(1)}100%{opacity:0;transform:scale(.4)}}
.intro-glow{position:absolute;width:340px;height:340px;border-radius:50%;pointer-events:none;opacity:.95;background:radial-gradient(circle,rgba(251,191,36,.18) 0%,rgba(16,185,129,.08) 40%,transparent 70%)}
.intro-logo-ring{position:relative;width:140px;height:140px;margin-bottom:24px;z-index:2}
#introScreen.intro-go .intro-logo-ring svg.logo-ring-svg{animation:introRingRotate 16s linear infinite;will-change:transform}
.intro-logo-ring svg.logo-ring-svg{position:absolute;top:0;left:0;width:100%;height:100%}
@keyframes introRingRotate{from{transform:rotate(0)}to{transform:rotate(360deg)}}
.intro-logo-inner{position:absolute;inset:12px;border-radius:50%;background:linear-gradient(145deg,#0f2040,#050b14);border:2px solid rgba(251,191,36,.25);display:flex;align-items:center;justify-content:center;font-size:3.5rem;line-height:1;box-shadow:0 0 18px rgba(251,191,36,.28),inset 0 0 14px rgba(16,185,129,.1);overflow:hidden}
.intro-logo-inner img{width:100%;height:100%;object-fit:cover;border-radius:50%;display:block}
.intro-name{font-family:'Amiri',serif;font-size:1.9rem;font-weight:700;background:linear-gradient(135deg,#fbbf24,#fcd34d,#10b981);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;text-align:center;z-index:2;margin-bottom:12px;letter-spacing:.5px}
.intro-tagline{font-family:'Tajawal',sans-serif;font-size:.95rem;font-weight:500;color:rgba(248,250,252,.7);text-align:center;z-index:2;letter-spacing:.3px;padding:0 16px}
.intro-tagline span.sparkle{color:#fbbf24;font-size:1rem}
.intro-progress-wrap{position:absolute;bottom:36px;left:50%;transform:translateX(-50%);width:140px;z-index:2}
.intro-progress-bar{width:100%;height:3px;border-radius:10px;background:linear-gradient(90deg,#10b981,#fbbf24);transform:scaleX(0);transform-origin:right center;box-shadow:0 0 8px rgba(251,191,36,.45)}
#introScreen.intro-go .intro-progress-bar{animation:introProgress 1.25s .1s cubic-bezier(.4,0,.2,1) forwards}
@keyframes introProgress{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.intro-skip-hint{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);font-family:'Tajawal',sans-serif;font-size:.7rem;color:rgba(248,250,252,.35);z-index:2}
@media(max-width:380px){.intro-name{font-size:1.6rem}.intro-logo-ring{width:110px;height:110px}}
`;
document.head.appendChild(style);
var wrapper=document.createElement("div");
wrapper.innerHTML='<div id=introScreen><div class=intro-stars id=introStarsContainer></div><div class=intro-glow></div><div class=intro-logo-ring><svg class=logo-ring-svg viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id=ringGrad x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fbbf24" stop-opacity="0.9"/><stop offset="50%" stop-color="#10b981" stop-opacity="0.5"/><stop offset="100%" stop-color="#fbbf24" stop-opacity="0.1"/></linearGradient></defs><circle cx="80" cy="80" r="70" stroke="url(#ringGrad)" stroke-width="2.5" stroke-linecap="round" opacity="0.9" stroke-dasharray="12 8"/><circle cx="80" cy="80" r="62" stroke="rgba(16,185,129,0.3)" stroke-width="1" stroke-dasharray="5 15"/><circle cx="80" cy="10" r="4" fill="#fbbf24" opacity="0.9"/><circle cx="80" cy="150" r="3" fill="#10b981" opacity="0.7"/><circle cx="10" cy="80" r="3" fill="#fbbf24" opacity="0.6"/><circle cx="150" cy="80" r="3" fill="#10b981" opacity="0.8"/></svg><div class=intro-logo-inner><img src="./icon-512.png" alt="رفيق المسلم" decoding="async" draggable="false"></div></div><div class=intro-name>رفيق المسلم</div><div class=intro-tagline><span style="color:#fbbf24">(</span> <span class=sparkle>✨</span> <span style="color:#fbbf24">رفيق المسلم.. رفيقك مدى الحياة)</span></div><div class=intro-progress-wrap><div class=intro-progress-bar></div></div><div class=intro-skip-hint>اضغط لتخطي المقدمة</div></div>';
document.body.insertBefore(wrapper.firstChild,document.body.firstChild);
(function(){
  var c=document.getElementById("introStarsContainer");if(!c)return;
  var starCount=isLowEnd?5:10;
  var frag=document.createDocumentFragment();
  for(var i=0;i<starCount;i++){
    var s=document.createElement("div");s.className="intro-star";
    var sz=Math.random()*2+1;
    s.style.cssText="width:"+sz+"px;height:"+sz+"px;top:"+Math.random()*100+"%;left:"+Math.random()*100+"%;animation-duration:"+(Math.random()*2+2.5)+"s;animation-delay:"+Math.random()*2+"s;";
    frag.appendChild(s);
  }
  c.appendChild(frag);
})();
function revealHome(){try{document.body.classList.add("rfq-home-reveal")}catch(e){}}
function startIntro(){
  var intro=document.getElementById("introScreen");
  if(!intro){revealHome();document.body.classList.add("intro-done");if(typeof window.rafiqHubSync==="function")window.rafiqHubSync();return}
  var hideTimer=null,revealTimer=null,started=false;
  function hideIntro(){
    if(intro._hiding)return;intro._hiding=true;
    if(hideTimer){clearTimeout(hideTimer);hideTimer=null}
    if(revealTimer){clearTimeout(revealTimer);revealTimer=null}
    try{intro.classList.remove("intro-go")}catch(e){}
    revealHome();
    intro.classList.add("fade-out");
    document.body.classList.add("intro-done");
    if(typeof window.rafiqHubSync==="function")window.rafiqHubSync();
    setTimeout(function(){try{document.documentElement.classList.remove("intro-lock")}catch(e){}if(intro.parentNode)intro.parentNode.removeChild(intro);if(style.parentNode)style.parentNode.removeChild(style)},360);
  }
  function begin(){
    if(started||intro._hiding)return;started=true;
    intro.classList.add("intro-go");
    hideTimer=setTimeout(hideIntro,1350);
  }
  /* ابدأ الحركة بعد انتهاء مهام الإقلاع وأول رسم، ثم أخفِ الانترو بعد 1.6 ثانية */
  if(document.hidden)setTimeout(begin,60);
  else if(typeof requestAnimationFrame==="function")requestAnimationFrame(function(){requestAnimationFrame(begin)});
  else setTimeout(begin,32);
  document.documentElement.classList.add("intro-lock");
  setTimeout(begin,500);
  setTimeout(hideIntro,2600);
  intro.addEventListener("click",hideIntro,{once:true,passive:true});
  document.addEventListener("keydown",hideIntro,{once:true});
}
if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",startIntro)}else{startIntro()}
})();
