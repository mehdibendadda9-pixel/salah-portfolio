(()=>{"use strict";
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const qs=(s,r=document)=>r.querySelector(s), qsa=(s,r=document)=>[...r.querySelectorAll(s)];
document.documentElement.classList.add("px-ready");

/* Progress */
const progress=document.createElement("div");progress.className="px-progress";document.body.append(progress);
const paintProgress=()=>{const d=document.documentElement,max=d.scrollHeight-d.clientHeight;progress.style.width=(max>0?(scrollY/max)*100:0)+"%"};
addEventListener("scroll",paintProgress,{passive:true});paintProgress();

/* Loader: never blocks interaction and skips when motion is reduced */
if(!reduce&&!sessionStorage.getItem("px-loader-seen")){
 const loader=document.createElement("div");loader.className="px-loader";loader.innerHTML='<div class="px-loader-inner"><div class="px-loader-top"><span>SALAH BOUDDAT.</span><span>READY</span></div><div class="px-loader-bar"><i></i></div></div>';document.body.prepend(loader);
 requestAnimationFrame(()=>setTimeout(()=>{loader.classList.add("out");sessionStorage.setItem("px-loader-seen","1");setTimeout(()=>loader.remove(),650)},420));
}
/* Reveal */
const revealTargets=qsa("section,article,.card,.feature,.collection,.project,.service,.webcard,.panel,.final,.story,.architecture,.workspace");
revealTargets.forEach((el,i)=>{if(!el.classList.contains("px-reveal")){el.classList.add("px-reveal");el.style.transitionDelay=Math.min(i%6,5)*45+"ms"}});
if("IntersectionObserver" in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("px-visible");io.unobserve(e.target)}}),{threshold:.08,rootMargin:"0px 0px -8%"});revealTargets.forEach(e=>io.observe(e))}else revealTargets.forEach(e=>e.classList.add("px-visible"));
/* Active navigation */
const links=qsa("nav a[href^='#'],.navlinks a[href^='#'],header a[href^='#']");
const sections=qsa("main section[id],section[id]");
if(links.length&&sections.length&&"IntersectionObserver" in window){const io2=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){links.forEach(a=>a.classList.toggle("px-nav-active",a.getAttribute("href")==="#"+e.target.id))}}),{rootMargin:"-30% 0px -60%"});sections.forEach(s=>io2.observe(s))}
/* Premium pointer light on cards */
if(!reduce){qsa(".card,.feature,.example,.project,.webcard,.service,.benefit,.demo,.earn,.final,.architecture article,.gallery figure").forEach(el=>{el.classList.add("px-card-hover");el.addEventListener("pointermove",e=>{const r=el.getBoundingClientRect();el.style.setProperty("--mx",e.clientX-r.left+"px");el.style.setProperty("--my",e.clientY-r.top+"px")})})}
/* Subtle 3D tilt only for larger screens */
if(!reduce&&innerWidth>900){qsa(".earn,.final,.benefit,.feature").forEach(el=>{el.classList.add("px-tilt");el.addEventListener("pointermove",e=>{const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;el.style.transform="perspective(900px) rotateX("+(-y*2.2)+"deg) rotateY("+(x*2.8)+"deg) translateY(-2px)"});el.addEventListener("pointerleave",()=>el.style.transform="")})}
/* Back to top */
const top=document.createElement("button");top.className="px-top";top.type="button";top.setAttribute("aria-label","Back to top");top.textContent="↑";document.body.append(top);
const syncTop=()=>top.classList.toggle("show",scrollY>700);addEventListener("scroll",syncTop,{passive:true});syncTop();top.onclick=()=>scrollTo({top:0,behavior:reduce?"auto":"smooth"});
/* Keyboard escape for dialogs/overlays */
addEventListener("keydown",e=>{if(e.key==="Escape")qsa("dialog[open]").forEach(d=>d.close())});
/* External navigation polish */
qsa('a[href^="http"]').forEach(a=>{try{if(new URL(a.href,location.href).origin!==location.origin)a.setAttribute("rel","noopener noreferrer")}catch{}});
})();