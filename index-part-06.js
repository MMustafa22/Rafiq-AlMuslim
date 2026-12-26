(function(){
var rail=document.createElement("div");rail.id="rfqRail";rail.setAttribute("aria-hidden","true");rail.innerHTML='<div class="rr-track"></div><div class="rr-thumb"></div>';document.body.appendChild(rail);
var thumb=rail.querySelector(".rr-thumb"),raf=0,drag=null,mW=0,mH=0,mTot=0,mTh=0,lastH=-1;
function de(){return document.scrollingElement||document.documentElement}
function homeVisible(){var m=document.getElementById("mainApp");if(!m||!m.classList.contains("active"))return false;if(mW>=900)return false;if(document.body.style.overflow==="hidden")return false;if(document.querySelector(".rm-overlay.show,.rm-modal.show,.suc-mdl.show"))return false;return true}
function metrics(){var d=de();mW=window.innerWidth;mH=window.innerHeight;mTot=d.scrollHeight;var rh=Math.max(0,mH-28);mTh=mTot>0?Math.max(44,Math.round(rh*mH/mTot)):0}
function update(){raf=0;if(!mH||!mTot)metrics();var H=mH,tot=mTot,max=tot-H,y=de().scrollTop;var ok=homeVisible()&&max>40;rail.classList.toggle("on",ok);if(!ok)return;var rh=Math.max(0,H-28),th=mTh||Math.max(44,Math.round(rh*H/Math.max(1,tot)));if(th!==lastH){lastH=th;thumb.style.height=th+"px"}thumb.style.transform="translate3d(0,"+Math.round((rh-th)*(y/max))+"px,0)"}
function req(){if(!raf)raf=requestAnimationFrame(update)}
function remeasure(){metrics();req()}
window.addEventListener("scroll",req,{passive:true});
window.addEventListener("resize",remeasure,{passive:true});
window.addEventListener("orientationchange",remeasure);
if("ResizeObserver"in window){var _m=document.getElementById("mainApp");if(_m)new ResizeObserver(remeasure).observe(_m)}
window.addEventListener("load",remeasure,{once:true});
rail.addEventListener("pointerdown",function(e){
  metrics();var d=de(),rh=Math.max(0,mH-28),H=mH,tot=mTot||d.scrollHeight,th=Math.max(44,Math.round(rh*H/Math.max(1,tot)));
  var r=rail.getBoundingClientRect(),t=thumb.getBoundingClientRect();
  var off=e.clientY>=t.top&&e.clientY<=t.bottom?e.clientY-t.top:th/2;
  drag={off:off,th:th,rh:rh,top:r.top};
  try{rail.setPointerCapture(e.pointerId)}catch(_){}
  move(e);e.preventDefault();
});
function move(e){if(!drag)return;var d=de(),max=(mTot||d.scrollHeight)-mH;var p=(e.clientY-drag.top-drag.off)/Math.max(1,drag.rh-drag.th);d.scrollTop=Math.max(0,Math.min(1,p))*max}
rail.addEventListener("pointermove",move);
rail.addEventListener("pointerup",function(){drag=null});
rail.addEventListener("pointercancel",function(){drag=null});
})();
