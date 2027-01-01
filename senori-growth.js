/* Senori growth pack: share buttons + PWA install banner. Real users only. */
(function(){
"use strict";
if(window.__senoriGrowth)return;window.__senoriGrowth=1;
var isDetail=/\/app\//.test(location.pathname);
var h1=document.querySelector("h1");
var appName=isDetail&&h1?h1.textContent.trim():"Senori";
var canon=document.querySelector('link[rel="canonical"]');
var url=canon?canon.href:location.href.split("#")[0];
var text=isDetail?("Download "+appName+" APK free on Senori — no login needed: "):"Senori — free APK store. Download Android apps & games, no login needed: ";
var enc=encodeURIComponent;
var css=document.createElement("style");
css.textContent=".senori-share{max-width:760px;margin:18px auto;padding:16px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-radius:20px;text-align:center;font-family:system-ui,sans-serif;color:inherit}"
+".senori-share b{display:block;font-size:16px;margin-bottom:12px}"
+".senori-share .row{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}"
+".senori-share a,.senori-share button{border:0;cursor:pointer;text-decoration:none;color:#fff;font-weight:700;font-size:14px;padding:12px 18px;border-radius:99px;font-family:inherit}"
+".ss-wa{background:#25D366}.ss-tg{background:#229ED9}.ss-fb{background:#1877F2}.ss-cp{background:linear-gradient(90deg,#6D28D9,#DB2777)}"
+"#senoriPwa{position:fixed;left:12px;right:12px;bottom:92px;z-index:95;display:none;align-items:center;gap:12px;max-width:560px;margin:0 auto;background:linear-gradient(120deg,#1B1740,#2A1B4D);color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:18px;padding:14px 16px;box-shadow:0 12px 32px rgba(0,0,0,.5);font-family:system-ui,sans-serif}"
+"#senoriPwa img{width:44px;height:44px;border-radius:12px}#senoriPwa .t{flex:1;text-align:left}#senoriPwa .t b{display:block;font-size:15px}#senoriPwa .t span{font-size:12px;opacity:.85}"
+"#senoriPwa button{border:0;cursor:pointer;border-radius:99px;font-weight:700;padding:10px 16px;font-family:inherit}"
+"#senoriPwa .go{background:linear-gradient(90deg,#6D28D9,#DB2777,#FF6B4A);color:#fff}#senoriPwa .x{background:transparent;color:#fff;font-size:18px;padding:6px}";
document.head.appendChild(css);
function shareBar(){
  if(document.querySelector(".senori-share"))return;
  var d=document.createElement("div");d.className="senori-share";
  d.innerHTML="<b>Share "+(isDetail?appName+" with friends":"Senori with friends")+"</b><div class=\"row\">"
   +"<a class=\"ss-wa\" target=\"_blank\" rel=\"noopener\" href=\"https://wa.me/?text="+enc(text+url)+"\">WhatsApp</a>"
   +"<a class=\"ss-tg\" target=\"_blank\" rel=\"noopener\" href=\"https://t.me/share/url?url="+enc(url)+"&text="+enc(text)+"\">Telegram</a>"
   +"<a class=\"ss-fb\" target=\"_blank\" rel=\"noopener\" href=\"https://www.facebook.com/sharer/sharer.php?u="+enc(url)+"\">Facebook</a>"
   +"<button class=\"ss-cp\" type=\"button\">Copy link</button></div>";
  var btn=d.querySelector(".ss-cp");
  btn.addEventListener("click",function(){
    function done(){btn.textContent="Link copied!";setTimeout(function(){btn.textContent="Copy link";},2000);}
    if(navigator.share&&/android|iphone|ipad/i.test(navigator.userAgent)){navigator.share({title:document.title,text:text,url:url}).catch(function(){});return;}
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(done).catch(function(){prompt("Copy this link:",url);});}
    else prompt("Copy this link:",url);
  });
  var card=document.querySelector(".card");
  if(isDetail&&card){card.appendChild(d);}
  else{var m=document.querySelector("main")||document.body;m.appendChild(d);}
}
/* PWA install banner (detail + landing pages; homepage already has its own button) */
function pwa(){
  if(!isDetail&&!document.querySelector('meta[name="senori-landing"]'))return;
  var standalone=window.matchMedia("(display-mode: standalone)").matches||window.navigator.standalone===true;
  if(standalone)return;
  try{if(localStorage.getItem("senori-pwa-dismissed"))return;}catch(e){}
  var deferred=null,bar=document.createElement("div");bar.id="senoriPwa";
  bar.innerHTML='<img src="/app_logo.png" alt=""><div class="t"><b>Install Senori app</b><span>Free APK store on your home screen. No login needed.</span></div><button class="go" type="button">Install</button><button class="x" type="button" aria-label="Close">&times;</button>';
  document.body.appendChild(bar);
  var isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent);
  function show(){bar.style.display="flex";}
  window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();deferred=e;setTimeout(show,2500);});
  if(isIOS)setTimeout(show,2500);
  bar.querySelector(".x").addEventListener("click",function(){bar.style.display="none";try{localStorage.setItem("senori-pwa-dismissed","1");}catch(e){}});
  bar.querySelector(".go").addEventListener("click",function(){
    if(deferred){deferred.prompt();deferred.userChoice.then(function(){deferred=null;bar.style.display="none";});}
    else if(isIOS){bar.querySelector(".t span").textContent="Tap Share, then Add to Home Screen.";}
    else{bar.querySelector(".t span").textContent="Chrome menu (⋮) → Install app / Add to Home screen.";}
  });
  window.addEventListener("appinstalled",function(){bar.style.display="none";});
}
function init(){shareBar();pwa();}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
