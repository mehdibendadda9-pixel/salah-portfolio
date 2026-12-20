(function(){
  var KEY='lume_analytics_consent';
  function loadAnalytics(){
    if(window.__lumeAnalyticsLoaded)return;
    window.__lumeAnalyticsLoaded=true;
    window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};
    var s=document.createElement('script');
    s.defer=true;s.src='/_vercel/insights/script.js';
    document.head.appendChild(s);
  }
  try{
    var choice=localStorage.getItem(KEY);
    if(choice==='accepted'){loadAnalytics();return}
    if(choice==='declined')return;
  }catch(e){}
  var banner=document.createElement('aside');
  banner.setAttribute('role','dialog');
  banner.setAttribute('aria-label','Analytics notice');
  banner.style.cssText='position:fixed;left:18px;right:18px;bottom:18px;z-index:9999;max-width:720px;margin:auto;padding:16px 18px;background:#121714;color:#eef1e9;border:1px solid #ffffff22;box-shadow:0 20px 60px #0007;display:flex;align-items:center;gap:18px;justify-content:space-between;flex-wrap:wrap;font:13px/1.5 Arial,sans-serif';
  banner.innerHTML='<div style="max-width:500px"><strong style="display:block;margin-bottom:4px">Privacy & analytics</strong><span>We use privacy-respecting analytics to understand how the studio website is used. You can continue without analytics.</span> <a href="privacy.html" style="color:#cbd6c2">Privacy</a></div><div style="display:flex;gap:8px"><button data-consent="decline" style="padding:9px 12px;border:1px solid #59625b;background:transparent;color:#eef1e9;cursor:pointer">No thanks</button><button data-consent="accept" style="padding:9px 12px;border:1px solid #cbd6c2;background:#cbd6c2;color:#111714;font-weight:700;cursor:pointer">Allow analytics</button></div>';
  document.body.appendChild(banner);
  banner.querySelector('[data-consent="accept"]').onclick=function(){try{localStorage.setItem(KEY,'accepted')}catch(e){}banner.remove();loadAnalytics()};
  banner.querySelector('[data-consent="decline"]').onclick=function(){try{localStorage.setItem(KEY,'declined')}catch(e){}banner.remove()};
})();