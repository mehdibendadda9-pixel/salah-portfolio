(()=>{"use strict";
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const qs=(s,r=document)=>r.querySelector(s),qsa=(s,r=document)=>[...r.querySelectorAll(s)];
document.documentElement.classList.add("px-ready");

/* Scroll intelligence */
const progress=document.createElement("div");progress.className="px-progress";document.body.append(progress);
const paintProgress=()=>{const d=document.documentElement,max=d.scrollHeight-d.clientHeight;progress.style.width=(max>0?scrollY/max*100:0)+"%"};addEventListener("scroll",paintProgress,{passive:true});paintProgress();

/* Premium first-visit loader */
if(!reduce&&!sessionStorage.getItem("px-loader-seen")){const loader=document.createElement("div");loader.className="px-loader";loader.innerHTML='<div class="px-loader-inner"><div class="px-loader-top"><span>SALAH BOUDDAT.</span><span>STUDIO / ONLINE</span></div><div class="px-loader-bar"><i></i></div></div>';document.body.prepend(loader);requestAnimationFrame(()=>setTimeout(()=>{loader.classList.add("out");sessionStorage.setItem("px-loader-seen","1");setTimeout(()=>loader.remove(),650)},380))}

/* Reveal engine */
const revealTargets=qsa("section,article,.card,.feature,.collection,.project,.service,.webcard,.panel,.final,.story,.architecture,.workspace,.grid");
const revealSafe=el=>!el.closest("#work")&&!el.matches("#work *");
revealTargets.forEach((el,i)=>{if(revealSafe(el)&&!el.classList.contains("px-reveal")){el.classList.add("px-reveal");el.style.transitionDelay=Math.min(i%6,5)*45+"ms"}});
if("IntersectionObserver"in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("px-visible");io.unobserve(e.target)}}),{threshold:.07,rootMargin:"0px 0px -7%"});revealTargets.forEach(e=>io.observe(e))}else revealTargets.forEach(e=>e.classList.add("px-visible"));

/* Section-aware navigation */
const links=qsa("nav a[href^='#'],.navlinks a[href^='#'],header a[href^='#']"),sections=qsa("main section[id],section[id]");
if(links.length&&sections.length&&"IntersectionObserver"in window){const io2=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)links.forEach(a=>a.classList.toggle("px-nav-active",a.getAttribute("href")==="#"+e.target.id))}),{rootMargin:"-28% 0px -62%"});sections.forEach(s=>io2.observe(s))}

/* Pointer-driven depth and magnetic CTAs */
if(!reduce&&matchMedia("(pointer:fine)").matches){qsa(".card,.feature,.example,.project,.webcard,.service,.benefit,.demo,.earn,.final,.architecture article,.gallery figure,.room,.metric,.step").forEach(el=>{el.classList.add("px-card-hover");el.addEventListener("pointermove",e=>{const r=el.getBoundingClientRect();el.style.setProperty("--mx",e.clientX-r.left+"px");el.style.setProperty("--my",e.clientY-r.top+"px")})});
qsa(".btn,.primary,.submit,button").forEach(el=>{if(el.closest(".cart"))return;el.classList.add("px-magnetic");el.addEventListener("pointermove",e=>{const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;el.style.transform="translate("+x*5+"px,"+y*4+"px)"});el.addEventListener("pointerleave",()=>el.style.transform="")});
if(innerWidth>900)qsa(".hero,.story-art").forEach(el=>{el.classList.add("px-parallax");el.addEventListener("pointermove",e=>{if(innerWidth<900)return;const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;el.style.transform="scale(1.015) translate("+x*-8+"px,"+y*-6+"px)"});el.addEventListener("pointerleave",()=>el.style.transform="")});
qsa(".earn,.final,.benefit,.feature").forEach(el=>{el.classList.add("px-tilt");el.addEventListener("pointermove",e=>{const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;el.style.transform="perspective(900px) rotateX("+(-y*2.2)+"deg) rotateY("+(x*2.8)+"deg) translateY(-2px)"});el.addEventListener("pointerleave",()=>el.style.transform="")})}

/* Case-study chrome: makes project pages feel like designed product experiences */
const title=document.title.toUpperCase(),isCase=/ATLAS NOIR|DAR SOL|FLOWOS|REF|SERVICE CATALOGUE/.test(title);
if(isCase){const bar=document.createElement("div");bar.className="px-casebar";const label=title.split("—")[0].trim();bar.innerHTML="<span>"+label+" / DIGITAL CASE STUDY</span><span>Interactive prototype · "+(location.hostname||"local")+"</span>";const nav=qs("nav,.top");if(nav)nav.after(bar)}
/* Cursor layer on desktop */
if(!reduce&&innerWidth>900){const cursor=document.createElement("div");cursor.className="px-cursor";document.body.append(cursor);addEventListener("pointermove",e=>{cursor.style.left=e.clientX+"px";cursor.style.top=e.clientY+"px";cursor.classList.add("on")},{passive:true});qsa("a,button,.card,.room,.metric,.step").forEach(el=>{el.addEventListener("pointerenter",()=>cursor.classList.add("big"));el.addEventListener("pointerleave",()=>cursor.classList.remove("big"))})}

/* Back to top */
const top=document.createElement("button");top.className="px-top";top.type="button";top.setAttribute("aria-label","Back to top");top.textContent="↑";document.body.append(top);const syncTop=()=>top.classList.toggle("show",scrollY>700);addEventListener("scroll",syncTop,{passive:true});syncTop();top.onclick=()=>scrollTo({top:0,behavior:reduce?"auto":"smooth"});

/* Robust keyboard escape */
addEventListener("keydown",e=>{if(e.key==="Escape")qsa("dialog[open]").forEach(d=>d.close())});
qsa('a[href^="http"]').forEach(a=>{try{if(new URL(a.href,location.href).origin!==location.origin)a.setAttribute("rel","noopener noreferrer")}catch{}});

/* Lightweight analytics events when Vercel Analytics is available */
const track=(name,data={})=>{try{if(typeof window.va==="function")window.va("event",{name,data})}catch{}};
qsa('a[href*="partner"],a[href*="catalogue"],a[href*="whatsapp"],a[href^="mailto:"]').forEach(a=>a.addEventListener("click",()=>track("portfolio_cta",{target:a.getAttribute("href")})));
window.PXTrack=track;
})();

/* v3 project showcase enhancement */
const qs=(s,r=document)=>r.querySelector(s),qsa=(s,r=document)=>[...r.querySelectorAll(s)];
const enhanceShowcase=()=>{
  qsa(".feature").forEach((el,i)=>{
    el.classList.add("px-showcase-frame");
    if(!qs(".px-project-index",el)){
      const idx=document.createElement("div");
      idx.className="px-project-index";
      idx.innerHTML="<span>SELECTED / CASE STUDY</span><b>"+String(i+1).padStart(2,"0")+"</b>";
      el.prepend(idx);
    }
    const link=qs("a[href*='.webp']",el);
    if(link&&!link.classList.contains("px-image-wrap")){
      link.classList.add("px-image-wrap");
    }
    const meta=qs(".px-project-meta",el);
    if(!meta){
      const m=document.createElement("div");
      m.className="px-project-meta";
      const tag=qs(".tag",el);
      m.innerHTML="<span>"+(tag?tag.textContent.replace(/\s+/g," ").trim():"DIGITAL EXPERIENCE")+"</span><i>↗</i>";
      el.append(m);
    }
  });
  qsa(".webcard").forEach(el=>el.classList.add("px-webcase"));
};
enhanceShowcase();
document.addEventListener("portfolio:rendered",()=>requestAnimationFrame(enhanceShowcase));

/* v6 mobile navigation */
(()=>{
  const nav=qs("nav");
  if(!nav||qs(".px-menu-toggle"))return;
  const anchors=qsa('a[href^="#"]',nav).filter(a=>a.getAttribute("href")!=="#");
  if(!anchors.length)return;
  const toggle=document.createElement("button");
  toggle.className="px-menu-toggle";toggle.type="button";toggle.setAttribute("aria-label","Open navigation");toggle.setAttribute("aria-expanded","false");
  toggle.innerHTML="<span></span>";
  nav.append(toggle);
  const menu=document.createElement("div");menu.className="px-mobile-menu";menu.id="px-mobile-menu";menu.setAttribute("aria-label","Mobile navigation");
  anchors.forEach(a=>{const clone=a.cloneNode(true);menu.append(clone)});
  document.body.append(menu);toggle.setAttribute("aria-controls",menu.id);
  const close=()=>{toggle.setAttribute("aria-expanded","false");toggle.setAttribute("aria-label","Open navigation");menu.classList.remove("open");document.body.classList.remove("px-menu-open")};
  toggle.addEventListener("click",()=>{const open=toggle.getAttribute("aria-expanded")==="true";if(open)close();else{toggle.setAttribute("aria-expanded","true");toggle.setAttribute("aria-label","Close navigation");menu.classList.add("open");document.body.classList.add("px-menu-open")}});
  menu.addEventListener("click",e=>{if(e.target.closest("a"))close()});
  addEventListener("keydown",e=>{if(e.key==="Escape")close()});
  addEventListener("resize",()=>{if(innerWidth>760)close()},{passive:true});
})();

/* v7 performance guard — interaction effects only run where they add value */
(()=>{
  const fine=matchMedia("(pointer:fine)").matches;
  if(!fine)document.documentElement.classList.add("px-touch");
  if("requestIdleCallback"in window){requestIdleCallback(()=>document.documentElement.classList.add("px-idle-ready"),{timeout:1200})}
})();
