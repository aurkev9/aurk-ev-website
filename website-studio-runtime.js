import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";
const supabase=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
const params=new URLSearchParams(location.search);
const requestedSlug=params.get("page")||"home";
const previewPageId=params.get("pageId");
const studioPreview=params.get("studioPreview")==="1";
const mainElement=document.getElementById("storefrontMain");
const footer=document.querySelector(".footer-v2");
function safeUrl(value){
 const raw=String(value||"").trim();if(!raw)return "";
 if(/^https?:\/\//i.test(raw)||/^mailto:/i.test(raw)||/^tel:/i.test(raw)||raw.startsWith("/")||raw.startsWith("#"))return raw;
 return "";
}
function applyPageSeo(page,isOwner=false){
 const title=(isOwner?page?.draft_meta_title:page?.meta_title)||((isOwner?page?.draft_title:page?.title)||"AUR-K EV | Electric Scooters in Faisalabad");
 const description=(isOwner?page?.draft_meta_description:page?.meta_description)||"Discover electric scooters at AUR-K EV Bike Experts in Faisalabad, Pakistan.";
 const keywords=(isOwner?page?.draft_meta_keywords:page?.meta_keywords)||"electric scooters Faisalabad, electric bikes Pakistan, AUR-K EV";
 const image=(isOwner?page?.draft_og_image_url:page?.og_image_url)||"https://tkfdsxmwrkucuhkjfouo.supabase.co/storage/v1/object/public/website-images/b86a4231-50a4-47ae-9273-598aab36d65d.jpeg";
 document.title=title;
 const setMeta=(key,value,isProperty=false)=>{let el=[...document.head.querySelectorAll("meta")].find(x=>x.getAttribute(isProperty?"property":"name")===key);if(!el){el=document.createElement("meta");el.setAttribute(isProperty?"property":"name",key);document.head.append(el);}el.content=value;};
 setMeta("description",description);setMeta("keywords",keywords);setMeta("og:title",title,true);setMeta("og:description",description,true);setMeta("og:image",image,true);setMeta("twitter:title",title);setMeta("twitter:description",description);setMeta("twitter:image",image);
 let canonical=document.querySelector("link[rel=canonical]");if(!canonical){canonical=document.createElement("link");canonical.rel="canonical";document.head.append(canonical);}canonical.href=location.origin+(requestedSlug==="home"?"/":"/?page="+encodeURIComponent(requestedSlug));
}
function node(tag,className,text){
 const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=String(text);return el;
}
function youtubeId(value){
 const match=String(value||"").match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);return match?match[1]:null;
}
function makeButton(label,url){
 const href=safeUrl(url);if(!label||!href)return null;
 const a=node("a","studio-section-button",label);a.href=href;return a;
}
async function productShowcase(section){
 const wrap=node("section","studio-custom-section studio-products");
 if(section.background_color)wrap.style.backgroundColor=section.background_color;
 if(section.text_color)wrap.style.color=section.text_color;
 if(section.accent_color)wrap.style.setProperty("--studio-section-accent",section.accent_color);
 const inner=node("div","studio-section-inner");
 inner.append(node("p","studio-section-eyebrow","AUR-K EV COLLECTION"),node("h2","studio-section-heading",section.heading||"Explore our scooters"));
 if(section.body)inner.append(node("p","studio-section-body",section.body));
 const {data}=await supabase.from("site_products").select("id,name,price_text,description,image_url,featured").order("featured",{ascending:false}).limit(Math.max(1,Math.min(8,Number(section.product_limit)||4)));
 const grid=node("div","studio-product-grid");
 (data||[]).forEach(product=>{
  const card=node("a","studio-product-card");card.href="/?product="+encodeURIComponent(product.id);
  if(product.image_url){const img=node("img","");img.src=product.image_url;img.alt=product.name||"AUR-K EV scooter";img.loading="lazy";card.append(img);}
  const details=node("div","studio-product-card-copy");details.append(node("h3","",product.name||"Electric scooter"));
  if(product.price_text)details.append(node("p","",product.price_text));
  details.append(node("span","studio-product-link","Explore model ↗"));card.append(details);grid.append(card);
 });
 if(!data?.length)grid.append(node("p","studio-section-body","Our scooter collection is being updated. Please contact our showroom for current models."));
 inner.append(grid);wrap.append(inner);return wrap;
}
async function renderSection(section){
 if(section.type==="products")return productShowcase(section);
 const wrap=node("section","studio-custom-section studio-block-"+(section.type||"text"));
 if(section.background_color)wrap.style.backgroundColor=section.background_color;
 if(section.text_color)wrap.style.color=section.text_color;
 if(section.accent_color)wrap.style.setProperty("--studio-section-accent",section.accent_color);
 if(section.font_family){wrap.style.fontFamily='"'+String(section.font_family).replace(/["\\]/g,"")+'", sans-serif';if(section.font_url){const sid="studio-custom-font-"+String(section.font_family).toLowerCase().replace(/[^a-z0-9]+/g,"-");if(!document.getElementById(sid)){const style=document.createElement("style");style.id=sid;style.textContent='@font-face{font-family:"'+String(section.font_family).replace(/["\\]/g,"")+'";src:url("'+String(section.font_url).replace(/["\\]/g,"")+'");font-display:swap}';document.head.append(style);}}else{const gid="studio-google-font-"+String(section.font_family).toLowerCase().replace(/[^a-z0-9]+/g,"-");if(!document.getElementById(gid)){const link=document.createElement("link");link.id=gid;link.rel="stylesheet";link.href="https://fonts.googleapis.com/css2?family="+encodeURIComponent(section.font_family).replace(/%20/g,"+")+"&display=swap";document.head.append(link);}}}
 if(section.type==="hero"||section.type==="promo"){
  const bg=section.background_color||"#171717";wrap.style.setProperty("--studio-section-bg",bg);
  const heroImage=safeUrl(section.image_url);if(/^https?:\/\//i.test(heroImage)){wrap.style.setProperty("--studio-section-image",'url("'+heroImage+'")');}
 }
 const inner=node("div","studio-section-inner");
 if(section.eyebrow)inner.append(node("p","studio-section-eyebrow",section.eyebrow));
 if(section.heading)inner.append(node("h2","studio-section-heading",section.heading));
 if(section.body)inner.append(node("p","studio-section-body",section.body));
 if(section.type==="image"&&/^https?:\/\//i.test(safeUrl(section.image_url))){
  const img=node("img","studio-section-image");img.src=safeUrl(section.image_url);img.alt=section.image_alt||section.heading||"AUR-K EV";img.loading="lazy";inner.append(img);
 }
 if(section.type==="video"&&section.video_url){
  const id=youtubeId(section.video_url);
  if(id){const box=node("div","studio-video-frame");const iframe=node("iframe");iframe.src="https://www.youtube-nocookie.com/embed/"+id;iframe.title=section.heading||"AUR-K EV video";iframe.loading="lazy";iframe.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";iframe.allowFullscreen=true;box.append(iframe);inner.append(box);}
  else if(/^https?:\/\//i.test(section.video_url)){const video=node("video","studio-video-frame");video.controls=true;video.src=section.video_url;inner.append(video);}
 }
 if((section.type==="hero"||section.type==="promo")&&/^https?:\/\//i.test(safeUrl(section.image_url))&&!section.background_color){
  const img=node("img","studio-section-hero-image");img.src=safeUrl(section.image_url);img.alt=section.heading||"AUR-K EV";img.loading="lazy";inner.append(img);
 }
 const button=makeButton(section.button_text,section.button_url);if(button)inner.append(button);
 wrap.append(inner);return wrap;
}
async function renderSections(container,sections){
 if(!container)return;
 for(const section of sections||[]){const rendered=await renderSection(section);container.append(rendered);}
}
async function addNavigationPages(){
 const nav=document.getElementById("nav");if(!nav)return;
 const {data}=await supabase.from("site_studio_pages").select("slug,title,show_in_nav,nav_order").eq("status","published").eq("show_in_nav",true).neq("slug","home").order("nav_order",{ascending:true});
 (data||[]).forEach(page=>{
  const link=node("a","",page.title);link.href="/?page="+encodeURIComponent(page.slug);link.dataset.studioPageLink=page.slug;nav.append(link);
 });
 if(requestedSlug!=="home"){
  nav.querySelectorAll('a[href^="#"]').forEach(link=>{link.href="/"+link.getAttribute("href");});
 }
}
const STUDIO_THEME_PRESETS={
 original:{label:"Original Black & Gold",gold:"#c9a45c",paper:"#f5f3ee",ink:"#171717",dark:"#101010",dark2:"#24211b",pale:"#eeeae1",border:"#e8e5de",buttonText:"#111111"},
 navy:{label:"Midnight Navy & Silver",gold:"#b9c4d0",paper:"#f2f5f8",ink:"#17212d",dark:"#101b2b",dark2:"#253a52",pale:"#e9eff5",border:"#d4dce5",buttonText:"#101b2b"},
 burgundy:{label:"Royal Burgundy & Champagne",gold:"#d8bd8b",paper:"#f7f2ed",ink:"#2b1b1d",dark:"#2a1017",dark2:"#4a1d2a",pale:"#f2e8e2",border:"#e2d3c8",buttonText:"#2a1017"},
 racing:{label:"Carbon Black & Racing Red",gold:"#e04b42",paper:"#f5f3f0",ink:"#202020",dark:"#151515",dark2:"#35201f",pale:"#f4e9e6",border:"#e3d8d5",buttonText:"#151515"},
 sand:{label:"Desert Sand & Bronze",gold:"#ad8150",paper:"#f3eee5",ink:"#2c261f",dark:"#28221c",dark2:"#4b3b2c",pale:"#eae0d1",border:"#ded1bf",buttonText:"#241b12"}
};
function studioPresetCss(theme){
 const p=STUDIO_THEME_PRESETS[theme?.preset];if(!p)return "";
 const css=[
  `body.storefront{--gold:${p.gold};--paper:${p.paper};--ink:${p.ink};--studio-theme-dark:${p.dark};--studio-theme-dark2:${p.dark2};--studio-theme-pale:${p.pale};--studio-theme-border:${p.border};--studio-theme-button:${p.buttonText};background:${p.paper}!important;color:${p.ink}!important}`,
  `body.storefront .premium-topbar,body.storefront .footer-v2,body.storefront .why-v2{background:${p.dark}!important;color:#f7f5f0!important}`,
  `body.storefront .site-header{background:${p.paper}!important;border-color:${p.border}!important}`,
  `body.storefront .site-header nav a,body.storefront .cart-button{color:${p.ink}!important}`,
  `body.storefront .hero-v2{background:linear-gradient(112deg,${p.dark} 0%,${p.dark2} 100%)!important;color:#fff!important}`,
  `body.storefront .hero-v2:after{background:radial-gradient(ellipse at 78% 48%,${p.gold}44,transparent 48%)!important}`,
  `body.storefront .hero-v2 h1,body.storefront .hero-v2 .hero-lead,body.storefront .hero-v2 .hero-proof span,body.storefront .why-v2 h2,body.storefront .why-v2 p{color:#f7f5f0!important}`,
  `body.storefront .hero-v2 .hero-index,body.storefront .hero-v2 .hero-stamp strong{color:${p.gold}!important}`,
  `body.storefront .btn-gold,body.storefront .product-order-btn,body.storefront .contact-card-v2 .btn,body.storefront .marquee-band{background:${p.gold}!important;border-color:${p.gold}!important;color:${p.buttonText}!important}`,
  `body.storefront .trust-strip-v2,body.storefront .customer-journey,body.storefront .collection-v2,body.storefront .competitor-compare,body.storefront .reviews-v2,body.storefront .aurk-story,body.storefront .contact-v2{background:${p.paper}!important;color:${p.ink}!important}`,
  `body.storefront .trust-strip-v2 article,body.storefront .journey-step,body.storefront .product-card-luxury,body.storefront .review-form-card,body.storefront .compare-picker{background:#fff!important;border-color:${p.border}!important}`,
  `body.storefront .journey-icon{background:${p.pale}!important;border-color:${p.border}!important;color:${p.ink}!important}`,
  `body.storefront .journey-number,body.storefront .trust-icon,body.storefront .journey-step a,body.storefront .journey-footer a,body.storefront .section-eyebrow,body.storefront .story-values strong,body.storefront .contact-copy a{color:${p.gold}!important}`,
  `body.storefront .filter{background:#fff!important;border-color:${p.border}!important;color:${p.ink}!important}`,
  `body.storefront .filter.active{background:${p.dark}!important;border-color:${p.gold}!important;color:#fff!important}`,
  `body.storefront .product-details-btn{background:${p.pale}!important;border-color:${p.border}!important;color:${p.ink}!important}`,
  `body.storefront .why-v2{background:linear-gradient(125deg,${p.dark},${p.dark2})!important}`,
  `body.storefront .why-v2 .why-points article>span{color:${p.gold}!important}`,
  `body.storefront .aurk-story{background:${p.paper}!important}body.storefront .story-photo-wrap{background:${p.pale}!important}`,
  `body.storefront .story-values>div{border-color:${p.border}!important}`,
  `body.storefront .contact-v2{background:${p.pale}!important}`,
  `body.storefront .contact-card-v2{background:linear-gradient(135deg,${p.dark},${p.dark2})!important;border-color:${p.gold}!important;color:#f7f5f0!important}`,
  `body.storefront .contact-card-v2 *{color:inherit}body.storefront .contact-card-v2 .btn{color:${p.buttonText}!important}`,
  `body.storefront .footer-v2{border-top:1px solid ${p.gold}55!important}body.storefront .footer-v2 a{color:${p.gold}!important}`,
  `body.storefront .floating-whatsapp{background:${p.gold}!important;color:${p.buttonText}!important;border-color:${p.gold}!important}`,
  `body.storefront input,body.storefront select,body.storefront textarea{border-color:${p.border}!important;color:${p.ink}!important}`,
  `body.storefront input:focus,body.storefront select:focus,body.storefront textarea:focus{border-color:${p.gold}!important;box-shadow:0 0 0 3px ${p.gold}26!important}`,
  `body.storefront .cart-drawer,body.storefront .order-modal-card,body.storefront .product-modal-card{background:${p.paper}!important;border-color:${p.border}!important}`,
  `body.storefront .aurk-footer{background:linear-gradient(135deg,${p.dark},${p.dark2})!important;color:#f7f5f0!important;border-top-color:${p.gold}55!important}`,
  `body.storefront .aurk-footer-tagline,body.storefront .aurk-footer-cta,body.storefront .aurk-footer-column a:hover,body.storefront .aurk-footer-contact a[href^="tel:"],body.storefront .aurk-back-top{color:${p.gold}!important}`,
  `body.storefront .aurk-footer-cta{border-color:${p.gold}88!important;background:${p.gold}18!important}body.storefront .aurk-footer-column h3{color:#fff!important}`,
  `body.storefront .aurk-footer-column a,body.storefront .aurk-footer-column p,body.storefront .aurk-footer-about{color:#c5c1b8!important}body.storefront .aurk-footer-bottom{border-color:${p.gold}33!important}`
 ].join("\n");
 return css;
}
function applyStudioPreset(doc,theme){
 if(!doc)return;
 let style=doc.getElementById("aurk-studio-theme-preset");
 if(!style){style=doc.createElement("style");style.id="aurk-studio-theme-preset";doc.head.append(style);}
 style.textContent=studioPresetCss(theme);
}
const PUBLISHED_SECTION_SELECTORS={hero:".hero-v2",trust:".trust-strip-v2",journey:".customer-journey",products:".collection-v2",why:".why-v2",story:".aurk-story",reviews:".reviews-v2",contact:".contact-v2",footer:".aurk-footer"};function applyPublishedSectionStyles(doc,theme={}){const styles=theme.sectionStyles||{};let node=doc.getElementById("aurk-studio-section-styles");if(!node){node=doc.createElement("style");node.id="aurk-studio-section-styles";doc.head.append(node);}const effects={depth:"box-shadow:0 18px 48px rgba(0,0,0,.18)!important;border-radius:14px!important",glass:"backdrop-filter:blur(18px) saturate(140%)!important;background-color:rgba(255,255,255,.72)!important;border:1px solid rgba(255,255,255,.5)!important",glow:"box-shadow:0 0 34px color-mix(in srgb,var(--gold) 35%,transparent)!important",outline:"outline:1px solid var(--gold)!important;outline-offset:-8px!important",gradient:"background-image:linear-gradient(135deg,var(--paper),color-mix(in srgb,var(--gold) 18%,var(--paper)))!important",lift:"transition:transform .3s ease,box-shadow .3s ease!important"};const anim={"fade-up":"from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:translateY(0)}","fade-in":"from{opacity:0}to{opacity:1}","slide-left":"from{opacity:0;transform:translateX(28px)}to{opacity:1;transform:translateX(0)}","slide-right":"from{opacity:0;transform:translateX(-28px)}to{opacity:1;transform:translateX(0)}","zoom-in":"from{opacity:0;transform:scale(.96)}to{opacity:1;transform:scale(1)}","blur-in":"from{opacity:0;filter:blur(12px)}to{opacity:1;filter:blur(0)}","flip":"from{opacity:0;transform:perspective(800px) rotateY(-35deg)}to{opacity:1;transform:perspective(800px) rotateY(0)}"};const rules=[];Object.entries(styles).forEach(([key,value])=>{const sel=PUBLISHED_SECTION_SELECTORS[key];if(!sel)return;if(effects[value.effect])rules.push("body.storefront "+sel+"{"+effects[value.effect]+"}");if(anim[value.animation])rules.push("@keyframes aurkSection_"+key+"{"+anim[value.animation]+"}body.storefront "+sel+"{animation:aurkSection_"+key+" .8s cubic-bezier(.2,.7,.2,1) both}");});node.textContent=rules.join("\n");}
function applyPublishedStudioEffects(doc,theme={}){
 const effect=theme.visualEffect||"none",animation=theme.animation||"none",darkness=Math.max(0,Math.min(60,Number(theme.imageDarkness)||0));
 const style=doc.getElementById("aurk-studio-visual-effects")||doc.head.appendChild(Object.assign(doc.createElement("style"),{id:"aurk-studio-visual-effects"}));
 const effects={
  depth:`body.storefront .product-card-luxury,body.storefront .product-card,body.storefront .journey-step,body.storefront .review-form-card,body.storefront .compare-picker,body.storefront .contact-card-v2{box-shadow:0 18px 42px rgba(20,16,10,.14)!important;border:1px solid rgba(201,164,92,.22)!important}body.storefront .product-card-luxury,body.storefront .product-card{transition:transform .35s ease,box-shadow .35s ease!important}body.storefront .product-card-luxury:hover,body.storefront .product-card:hover{transform:translateY(-5px)!important;box-shadow:0 24px 50px rgba(20,16,10,.2)!important}`,
  glow:`body.storefront .btn-gold,body.storefront .hero-stamp,body.storefront .floating-whatsapp{box-shadow:0 0 0 1px var(--gold,#c9a45c)33,0 8px 28px var(--gold,#c9a45c)35!important}body.storefront .hero-v2:after{filter:blur(5px)!important}`,
  glass:`body.storefront .site-header,body.storefront .contact-card-v2,body.storefront .review-form-card,body.storefront .compare-picker{backdrop-filter:blur(16px) saturate(135%)!important;-webkit-backdrop-filter:blur(16px) saturate(135%)!important;background-color:rgba(255,255,255,.78)!important;border:1px solid rgba(255,255,255,.42)!important}body.storefront .why-points article{backdrop-filter:blur(12px)!important}`
 };
 const animations={"fade-up":"from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}","fade-in":"from{opacity:0}to{opacity:1}","slide-left":"from{opacity:0;transform:translateX(28px)}to{opacity:1;transform:translateX(0)}","zoom-in":"from{opacity:0;transform:scale(.96)}to{opacity:1;transform:scale(1)}"};
 const rules=[];if(effects[effect])rules.push(effects[effect]);if(darkness>0)rules.push(`body.storefront .hero-image-frame img,body.storefront .why-image img,body.storefront .story-photo{filter:brightness(${(1-darkness/100).toFixed(2)})!important}`);
 if(animations[animation])rules.push(`body.storefront [data-aurk-animate="true"]{opacity:0}body.storefront [data-aurk-animate="true"].aurk-animate-visible{animation:aurkStudioEntrance .75s cubic-bezier(.2,.7,.2,1) both}@keyframes aurkStudioEntrance{${animations[animation]}}@media(prefers-reduced-motion:reduce){body.storefront [data-aurk-animate="true"]{opacity:1!important;animation:none!important}}`);
 style.textContent=rules.join("\n");
 const sections=[...doc.querySelectorAll("body.storefront main > section,body.storefront main > .why-v2")];sections.forEach(section=>{section.removeAttribute("data-aurk-animate");section.classList.remove("aurk-animate-visible");});
 if(animations[animation]){sections.forEach(section=>section.setAttribute("data-aurk-animate","true"));if(doc.defaultView?.IntersectionObserver){const observer=new doc.defaultView.IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("aurk-animate-visible");observer.unobserve(entry.target);}}),{threshold:.12});sections.forEach(section=>observer.observe(section));}else sections.forEach(section=>section.classList.add("aurk-animate-visible"));}
}
function applyVisualContent(raw){
 const content=raw&&typeof raw==="object"?raw:{};
 if(content.theme&&typeof content.theme==="object"){const theme=content.theme;applyStudioPreset(document,theme);if(theme.gold)document.documentElement.style.setProperty("--gold",theme.gold);if(theme.paper)document.documentElement.style.setProperty("--paper",theme.paper);if(theme.ink)document.documentElement.style.setProperty("--ink",theme.ink);const gold=theme.gold||"#c9a45c",strength=Math.max(4,Math.min(32,Number(theme.patternOpacity??14))),soft="color-mix(in srgb, "+gold+" "+strength+"%, transparent)";let pattern="none";switch(theme.pattern){case "dots":pattern="radial-gradient(circle, "+soft+" 1.25px, transparent 1.6px)";document.body.style.backgroundSize="24px 24px";break;case "grid":pattern="linear-gradient("+soft+" 1px, transparent 1px),linear-gradient(90deg, "+soft+" 1px, transparent 1px)";document.body.style.backgroundSize="36px 36px";break;case "diagonal":pattern="repeating-linear-gradient(135deg, transparent 0 17px, "+soft+" 18px 19px, transparent 20px 37px)";break;case "circles":pattern="radial-gradient(circle at 12% 18%, "+soft+" 0 75px, transparent 77px),radial-gradient(circle at 88% 72%, "+soft+" 0 105px, transparent 107px)";break;case "diamonds":pattern="repeating-linear-gradient(45deg, transparent 0 17px, "+soft+" 18px 19px, transparent 20px 36px),repeating-linear-gradient(-45deg, transparent 0 17px, "+soft+" 18px 19px, transparent 20px 36px)";break;case "waves":pattern="radial-gradient(ellipse at 50% 0%, transparent 0 28px, "+soft+" 29px 30px, transparent 31px 48px, "+soft+" 49px 50px, transparent 51px 70px)";document.body.style.backgroundSize="180px 120px";break;}const layers=[];if(theme.gradientEnabled){const a=theme.gradientStart||"#171717",b=theme.gradientEnd||"#c9a45c",angle=Number(theme.gradientAngle??135),strength=Math.max(0,Math.min(100,Number(theme.gradientOpacity??100))),paper=theme.paper||"#f7f5f0";layers.push("linear-gradient("+angle+"deg, color-mix(in srgb, "+a+" "+strength+"%, "+paper+"), color-mix(in srgb, "+b+" "+strength+"%, "+paper+"))");}if(pattern&&pattern!=="none")layers.push(pattern);document.body.style.backgroundColor=theme.paper||"#f7f5f0";document.body.style.backgroundImage=layers.join(", ");document.body.style.backgroundAttachment="fixed";}
 applyPublishedStudioEffects(document,content.theme||{});applyPublishedSectionStyles(document,content.theme||{});
 (Array.isArray(content.elements)?content.elements:[]).forEach(item=>{
  let target;try{target=document.querySelector(item.selector);}catch{return;}
  if(!target)return;
  if(item.text!==undefined)target.textContent=item.text;
  if(item.href!==undefined&&target.tagName==="A"){const url=safeUrl(item.href);if(url)target.setAttribute("href",url);else target.removeAttribute("href");}
  if(item.src!==undefined&&target.tagName==="IMG"&&/^https?:\/\//i.test(item.src))target.setAttribute("src",item.src);
  if(item.color)target.style.color=item.color;
  if(item.background)target.style.backgroundColor=item.background;
  if(item.fontSize)target.style.fontSize=Number(item.fontSize)+"px";
  if(item.fontFamily&&!item.fontUrl&&!/^(Arial|Georgia|Verdana|Tahoma|Trebuchet MS|Times New Roman|Courier New)$/i.test(item.fontFamily)){const googleId="studio-google-font-"+String(item.fontFamily).toLowerCase().replace(/[^a-z0-9]+/g,"-");if(!document.getElementById(googleId)){const link=document.createElement("link");link.id=googleId;link.rel="stylesheet";link.href="https://fonts.googleapis.com/css2?family="+encodeURIComponent(item.fontFamily).replace(/%20/g,"+")+"&display=swap";document.head.append(link);}}
  if(item.fontFamily){target.style.fontFamily='"'+String(item.fontFamily).replace(/["\\]/g,"")+'", sans-serif';if(item.fontUrl){const styleId="studio-font-"+String(item.fontFamily).toLowerCase().replace(/[^a-z0-9]+/g,"-");if(!document.getElementById(styleId)){const style=document.createElement("style");style.id=styleId;style.textContent='@font-face{font-family:"'+String(item.fontFamily).replace(/["\\]/g,"")+'";src:url("'+String(item.fontUrl).replace(/["\\]/g,"")+'");font-display:swap}';document.head.append(style);}}}
  if(item.fontWeight)target.style.fontWeight=item.fontWeight;
  if(item.textAlign)target.style.textAlign=item.textAlign;
  if(item.borderColor)target.style.borderColor=item.borderColor;
  if(item.borderWidth!==undefined)target.style.borderWidth=item.borderWidth+"px";
  if(item.width!==undefined)target.style.width=item.width+"px";
  if(item.height!==undefined)target.style.height=item.height+"px";
  if(item.maxWidth!==undefined)target.style.maxWidth=item.maxWidth+"px";
  if(item.padding!==undefined)target.style.padding=item.padding+"px";
  if(item.radius!==undefined)target.style.borderRadius=item.radius+"px";
  if(item.opacity!==undefined)target.style.opacity=String(item.opacity);
  if(item.fontStyle!==undefined)target.style.fontStyle=item.fontStyle;
  if(item.textDecoration!==undefined)target.style.textDecoration=item.textDecoration;
  if(item.letterSpacing!==undefined)target.style.letterSpacing=item.letterSpacing+"px";
  if(item.lineHeight!==undefined)target.style.lineHeight=String(item.lineHeight);
  if(item.backgroundImage!==undefined)target.style.backgroundImage=item.backgroundImage?"url("+JSON.stringify(item.backgroundImage)+")":"none";
  if(item.backgroundSize!==undefined)target.style.backgroundSize=item.backgroundSize;
  if(item.backgroundPosition!==undefined)target.style.backgroundPosition=item.backgroundPosition;
  if(item.objectFit!==undefined&&target.tagName==="IMG")target.style.objectFit=item.objectFit;
  if(item.alt!==undefined&&target.tagName==="IMG")target.setAttribute("alt",item.alt);
  if(item.hidden!==undefined)target.hidden=!!item.hidden;
 });

 (Array.isArray(content.decorations)?content.decorations:[]).forEach(item=>{
  let anchor;try{anchor=document.querySelector(item.anchor);}catch{return;}if(!anchor)return;
  if(getComputedStyle(anchor).position==="static")anchor.style.position="relative";
  const shape=document.createElement("div");shape.setAttribute("aria-hidden","true");
  Object.assign(shape.style,{position:"absolute",left:(Number(item.x)||0)+"px",top:(Number(item.y)||0)+"px",width:Math.max(1,Number(item.width)||120)+"px",height:item.type==="line"?"0px":Math.max(1,Number(item.height)||60)+"px",background:item.type==="line"?"transparent":(item.fill||"#c9a45c"),border:item.type==="line"?"0":((Number(item.borderWidth)||0)+"px solid "+(item.borderColor||"#171717")),borderRadius:item.type==="circle"?"50%":(item.type==="pill"?"999px":(Number(item.radius)||0)+"px"),opacity:String(Math.max(0,Math.min(1,Number(item.opacity??1)))),zIndex:String(item.zIndex||2),pointerEvents:"none"});
  if(item.type==="line")shape.style.borderTop=(Number(item.borderWidth)||3)+"px solid "+(item.borderColor||item.fill||"#c9a45c");
  if(item.type==="triangle")shape.style.clipPath="polygon(50% 0, 0 100%, 100% 100%)";
  if(item.type==="diamond")shape.style.clipPath="polygon(50% 0, 100% 50%, 50% 100%, 0 50%)";
  anchor.append(shape);
 });
 const root=document.querySelector("#storefrontMain");
 if(root&&Array.isArray(content.sectionOrder)&&content.sectionOrder.length){
  const sections=[...root.children].filter(el=>el.tagName==="SECTION");
  const ordered=content.sectionOrder.map(selector=>{try{return document.querySelector(selector);}catch{return null;}}).filter(el=>el&&el.parentElement===root);
  sections.forEach(el=>{if(!ordered.includes(el))ordered.push(el);});
  const slots=sections.map(el=>{const marker=document.createComment("studio-section-slot");root.insertBefore(marker,el);return marker;});
  ordered.slice(0,slots.length).forEach((el,index)=>root.insertBefore(el,slots[index]));slots.forEach(marker=>marker.remove());
 }
}
async function main(){
 try{
  const {data:{session}}=await supabase.auth.getSession();
  let isOwner=false;
  if(studioPreview&&session){const {data:role}=await supabase.rpc("current_staff_role");isOwner=role==="owner";}
  const pageQuery=studioPreview&&isOwner&&previewPageId
   ?supabase.from("site_studio_page_drafts").select("*").eq("id",previewPageId)
   :supabase.from("site_studio_pages").select("id,slug,title,published_content,status,show_in_nav,nav_order,meta_description,meta_title,meta_keywords,og_image_url,published_at").eq("slug",requestedSlug);
  const {data:page,error}=await pageQuery.maybeSingle();
  if(error)console.warn("Website page lookup failed:",error.message);
  if(requestedSlug!=="home"){
   if(!page||(!isOwner&&page.status!=="published")){
    if(mainElement)mainElement.innerHTML="<section class='studio-page-not-found'><h1>Page not available</h1><p>This page may be unpublished or the address may be incorrect.</p><a href='/'>Return to AUR-K EV homepage</a></section>";
   }else{
    if(mainElement)mainElement.hidden=true;
    document.getElementById("productDetailPage")?.setAttribute("hidden","");
    const root=node("main","studio-custom-page");root.id="studioCustomPageRoot";
    applyPageSeo(page,isOwner);
    const pageContent=isOwner?page.draft_content:page.published_content;
    await renderSections(root,pageContent?.sections||[]);
    if(footer)footer.before(root);else document.body.append(root);
    if(pageContent?.visual)applyVisualContent(pageContent.visual);
   }
  }else if(params.has("product")){
   const visualResult=studioPreview&&isOwner
    ?await supabase.from("site_studio_settings").select("draft_content").eq("id","product-detail").maybeSingle()
    :await supabase.from("site_studio_published").select("content").eq("id","product-detail").maybeSingle();
   const visual=studioPreview&&isOwner?visualResult.data?.draft_content:visualResult.data?.content;
   if(visual){
    const target=document.getElementById("productDetailContent");
    if(target){
     const apply=()=>{if(target.children.length)applyVisualContent(visual);};
     const observer=new MutationObserver(apply);observer.observe(target,{childList:true,subtree:true});apply();
     window.addEventListener("beforeunload",()=>observer.disconnect(),{once:true});
    }
   }
  }else{
   const content=isOwner?page?.draft_content:page?.published_content;
   if(page)applyPageSeo(page,isOwner);
   await renderSections(mainElement,content?.sections||[]);
   if(isOwner){const {data:visual}=await supabase.from("site_studio_settings").select("draft_content").eq("id","homepage").maybeSingle();if(visual?.draft_content)applyVisualContent(visual.draft_content);}
   else {const {data:visual}=await supabase.from("site_studio_published").select("content").eq("id","homepage").maybeSingle();if(visual?.content)applyVisualContent(visual.content);}
  }
  await addNavigationPages();
 }catch(error){console.warn("AUR-K Website Studio content could not be loaded.",error);}
}
main();
