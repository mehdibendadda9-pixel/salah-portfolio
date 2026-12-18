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
revealTargets.forEach((el,i)=>{if(!el.classList.contains("px-reveal")){el.classList.add("px-reveal");el.style.transitionDelay=Math.min(i%6,5)*45+"ms"}});
if("IntersectionObserver"in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("px-visible");io.unobserve(e.target)}}),{threshold:.07,rootMargin:"0px 0px -7%"});revealTargets.forEach(e=>io.observe(e))}else revealTargets.forEach(e=>e.classList.add("px-visible"));

/* Section-aware navigation */
const links=qsa("nav a[href^='#'],.navlinks a[href^='#'],header a[href^='#']"),sections=qsa("main section[id],section[id]");
if(links.length&&sections.length&&"IntersectionObserver"in window){const io2=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)links.forEach(a=>a.classList.toggle("px-nav-active",a.getAttribute("href")==="#"+e.target.id))}),{rootMargin:"-28% 0px -62%"});sections.forEach(s=>io2.observe(s))}

/* Pointer-driven depth and magnetic CTAs */
if(!reduce){qsa(".card,.feature,.example,.project,.webcard,.service,.benefit,.demo,.earn,.final,.architecture article,.gallery figure,.room,.metric,.step").forEach(el=>{el.classList.add("px-card-hover");el.addEventListener("pointermove",e=>{const r=el.getBoundingClientRect();el.style.setProperty("--mx",e.clientX-r.left+"px");el.style.setProperty("--my",e.clientY-r.top+"px")})});
qsa(".btn,.primary,.submit,button").forEach(el=>{if(el.closest(".cart"))return;el.classList.add("px-magnetic");el.addEventListener("pointermove",e=>{const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;el.style.transform="translate("+x*5+"px,"+y*4+"px)"});el.addEventListener("pointerleave",()=>el.style.transform="")});
qsa(".hero,.story-art").forEach(el=>{el.classList.add("px-parallax");el.addEventListener("pointermove",e=>{if(innerWidth<900)return;const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;el.style.transform="scale(1.015) translate("+x*-8+"px,"+y*-6+"px)"});el.addEventListener("pointerleave",()=>el.style.transform="")});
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
/* 4D world layer: cursor = camera, scroll = timeline, clicks = interaction */
if(!reduce){
 document.documentElement.classList.add("px-depth-active");
 const world=document.createElement("div");world.className="px-world";world.innerHTML='<div class="px-world-grid"></div><div class="px-world-vignette"></div>';document.body.append(world);
 const hud=document.createElement("div");hud.className="px-hud";hud.innerHTML='<i></i><span>WORLD <b>04</b></span><span>·</span><span>CAMERA <b id="pxCam">00</b></span>';document.body.append(hud);
 const cross=document.createElement("div");cross.className="px-crosshair";cross.innerHTML="<span></span>";document.body.append(cross);
 const scene=document.createElement("div");scene.className="px-scene-index";scene.textContent="DIMENSION / 04";document.body.append(scene);
 let tx=50,ty=50,cx=50,cy=50,cam=0;
 addEventListener("pointermove",e=>{tx=e.clientX/innerWidth*100;ty=e.clientY/innerHeight*100}, {passive:true});
 const tick=()=>{cx+=(tx-cx)*.06;cy+=(ty-cy)*.06;world.style.setProperty("--world-x",cx+"%");world.style.setProperty("--world-y",cy+"%");cam=Math.round((cx-50)*.18);const c=qs("#pxCam");if(c)c.textContent=String(Math.abs(cam)).padStart(2,"0");requestAnimationFrame(tick)};tick();
 addEventListener("pointerdown",e=>{if(e.target.closest("a,button,input,textarea,select"))return;const r=document.createElement("div");r.className="px-ripple";r.style.left=e.clientX+"px";r.style.top=e.clientY+"px";document.body.append(r);setTimeout(()=>r.remove(),750)});
 addEventListener("scroll",()=>{const d=document.documentElement,max=d.scrollHeight-d.clientHeight;document.body.style.setProperty("--world-scroll",max?scrollY/max:0);document.documentElement.style.setProperty("--timeline",Math.round(max?scrollY/max*100:0)+"%")},{passive:true});
 qsa(".project,.feature,.service,.collection,.contact,.card").forEach(el=>el.addEventListener("pointermove",e=>{const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5;el.style.setProperty("--ry",(x*3)+"deg")}));
}
