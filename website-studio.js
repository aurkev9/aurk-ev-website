import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";
const $=id=>document.getElementById(id);
const supabase=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
const frame=$("studioPreviewFrame"),status=$("studioStatus");
let draft={elements:[],sectionOrder:[],decorations:[]},selectedSelector="",selectedVersion=null,versions=[],selectedBaseline={},selectedDecorationId="",selectedDecorationIds=[],studioSnapToGrid=false;
const emptyDraft=()=>({elements:[],sectionOrder:[],decorations:[]});
let fullPagePreview=false,previewResizeObserver=null;
function syncFullPagePreview(){
 if(!fullPagePreview||!frame?.contentDocument)return;
 const doc=frame.contentDocument,body=doc.body,root=doc.documentElement;
 const height=Math.max(body?.scrollHeight||0,root?.scrollHeight||0,body?.offsetHeight||0,root?.offsetHeight||0,620);
 frame.style.height=height+"px";frame.style.flex="0 0 auto";
 const wrap=$("studioFrameWrap");if(wrap){wrap.style.height="calc(100vh - 235px)";wrap.style.minHeight="620px";wrap.style.maxHeight="calc(100vh - 120px)";wrap.style.overflowY="auto";wrap.style.overflowX="auto";wrap.style.alignItems="flex-start";}
}
function setFullPagePreview(enabled){
 fullPagePreview=!!enabled;const button=$("studioFullPageToggle"),wrap=$("studioFrameWrap");
 if(button){button.textContent=fullPagePreview?"Fit preview to screen":"Show complete page";button.setAttribute("aria-pressed",String(fullPagePreview));}
 if(wrap){wrap.classList.toggle("studio-full-page",fullPagePreview);if(!fullPagePreview){wrap.style.height="";wrap.style.minHeight="";wrap.style.maxHeight="";wrap.style.overflowY="";wrap.style.overflowX="";wrap.style.alignItems="";frame.style.height="";frame.style.flex="";}}
 if(fullPagePreview){syncFullPagePreview();setTimeout(syncFullPagePreview,350);setTimeout(syncFullPagePreview,1200);}
}
function setStatus(message,error=false){if(status){status.textContent=message;status.classList.toggle("is-error",error);}}
const studioHistory={items:[],index:-1,limit:100,restoring:false};
function historySnapshot(){return JSON.stringify({draft:draft,pageDraft:typeof pageDraft!=="undefined"?pageDraft:null});}
function updateHistoryButtons(){const undo=$("studioUndo"),redo=$("studioRedo");if(undo)undo.disabled=studioHistory.index<=0;if(redo)redo.disabled=studioHistory.index<0||studioHistory.index>=studioHistory.items.length-1;}
function recordStudioHistory(){if(studioHistory.restoring)return;const snapshot=historySnapshot();if(studioHistory.index>=0&&studioHistory.items[studioHistory.index]===snapshot){updateHistoryButtons();return;}studioHistory.items=studioHistory.items.slice(0,studioHistory.index+1);studioHistory.items.push(snapshot);if(studioHistory.items.length>studioHistory.limit)studioHistory.items.shift();studioHistory.index=studioHistory.items.length-1;updateHistoryButtons();}
function restoreStudioHistory(index){if(index<0||index>=studioHistory.items.length)return;studioHistory.restoring=true;try{const state=JSON.parse(studioHistory.items[index]);draft=normalize(state.draft);if(state.pageDraft&&typeof pageDraft!=="undefined")pageDraft=state.pageDraft;selectedSelector="";selectedDecorationId="";if($("studioDecorationControls"))$("studioDecorationControls").hidden=true;if($("studioElementControls"))$("studioElementControls").hidden=false;applyDraftToPreview();if(typeof renderBlockList==="function"&&typeof pageDraft!=="undefined"&&$("studioBlockList")){renderBlockList();renderBlockFields();}setStatus(index<studioHistory.index?"Undo applied. Save draft to keep this change.":"Redo applied. Save draft to keep this change.");studioHistory.index=index;}finally{studioHistory.restoring=false;updateHistoryButtons();}}
function undoStudio(){if(studioHistory.index>0)restoreStudioHistory(studioHistory.index-1);}
function redoStudio(){if(studioHistory.index<studioHistory.items.length-1)restoreStudioHistory(studioHistory.index+1);}

function normalize(value){if(Array.isArray(value))return {elements:value,sectionOrder:[],theme:{}};return {elements:Array.isArray(value?.elements)?value.elements:[],sectionOrder:Array.isArray(value?.sectionOrder)?value.sectionOrder:[],theme:value?.theme&&typeof value.theme==="object"?value.theme:{},decorations:Array.isArray(value?.decorations)?value.decorations:[]};}
function selectorFor(node){
 if(node.id)return "#"+CSS.escape(node.id);
 const parts=[];let el=node;
 while(el&&el!==node.ownerDocument.body&&el.nodeType===1){
  if(el.id){parts.unshift("#"+CSS.escape(el.id));break;}
  const tag=el.tagName.toLowerCase(),siblings=[...el.parentElement.children].filter(x=>x.tagName===el.tagName),index=siblings.indexOf(el)+1;
  parts.unshift(tag+":nth-of-type("+index+")");el=el.parentElement;
 }
 if(!parts.length||!parts[0].startsWith("#"))parts.unshift("body");
 return parts.join(" > ");
}
function findItem(selector){return draft.elements.find(x=>x.selector===selector);}
function applyItem(doc,item){
 const node=doc.querySelector(item.selector);if(!node)return;
 if(item.text!==undefined)node.textContent=item.text;
 if(item.href!==undefined&&node.tagName==="A"){if(item.href.trim())node.setAttribute("href",item.href);else node.removeAttribute("href");}
 if(item.src!==undefined&&node.tagName==="IMG")node.setAttribute("src",item.src);
 if(item.alt!==undefined&&node.tagName==="IMG")node.setAttribute("alt",item.alt);
 if(item.color!==undefined)node.style.color=item.color;
 if(item.background!==undefined)node.style.backgroundColor=item.background;
 if(item.fontSize!==undefined)node.style.fontSize=item.fontSize+"px";
 if(item.fontFamily!==undefined)node.style.fontFamily='"'+String(item.fontFamily).replace(/["\\]/g,"")+'", sans-serif';
 if(item.fontWeight!==undefined)node.style.fontWeight=item.fontWeight;
 if(item.fontStyle!==undefined)node.style.fontStyle=item.fontStyle;
 if(item.textDecoration!==undefined)node.style.textDecoration=item.textDecoration;
 if(item.textAlign!==undefined)node.style.textAlign=item.textAlign;
 if(item.letterSpacing!==undefined)node.style.letterSpacing=item.letterSpacing+"px";
 if(item.lineHeight!==undefined)node.style.lineHeight=String(item.lineHeight);
 if(item.borderColor!==undefined)node.style.borderColor=item.borderColor;
 if(item.borderWidth!==undefined)node.style.borderWidth=item.borderWidth+"px";
 if(item.width!==undefined)node.style.width=item.width+"px";
 if(item.height!==undefined)node.style.height=item.height+"px";
 if(item.maxWidth!==undefined)node.style.maxWidth=item.maxWidth+"px";
 if(item.padding!==undefined)node.style.padding=item.padding+"px";
 if(item.radius!==undefined)node.style.borderRadius=item.radius+"px";
 if(item.opacity!==undefined)node.style.opacity=String(item.opacity);
 if(item.backgroundCss!==undefined)node.style.backgroundImage=item.backgroundCss||"none";
 else if(item.backgroundImage!==undefined)node.style.backgroundImage=item.backgroundImage?"url("+JSON.stringify(item.backgroundImage)+")":"none";
 if(item.backgroundOverlay!==undefined){const overlay=Math.max(0,Math.min(0.9,Number(item.backgroundOverlay)||0));node.style.backgroundImage=overlay>0?"linear-gradient(rgba(0,0,0,"+overlay+"),rgba(0,0,0,"+overlay+"))"+(item.backgroundCss&&item.backgroundCss!=="none"?", "+item.backgroundCss:""):((item.backgroundCss&&item.backgroundCss!=="none")?item.backgroundCss:(item.backgroundImage?"url("+JSON.stringify(item.backgroundImage)+")":"none"));}
 if(item.backdropBlur!==undefined)node.style.backdropFilter="blur("+Math.max(0,Math.min(24,Number(item.backdropBlur)||0))+"px)";
 if(item.shadowBlur!==undefined)node.style.boxShadow=Number(item.shadowBlur)>0?"0 12px "+Number(item.shadowBlur)+"px "+(item.shadowColor||"#000000")+"55":"none";
 if(item.backgroundSize!==undefined)node.style.backgroundSize=item.backgroundSize;
 if(item.backgroundPosition!==undefined)node.style.backgroundPosition=item.backgroundPosition;
 if(item.objectFit!==undefined&&node.tagName==="IMG")node.style.objectFit=item.objectFit;
 if(item.fontUrl)ensureCustomFont(doc,item.fontFamily,item.fontUrl);else if(item.fontFamily)ensureGoogleFont(doc,item.fontFamily);
 if(item.translateX!==undefined||item.translateY!==undefined)node.style.translate=(Number(item.translateX)||0)+"px "+(Number(item.translateY)||0)+"px";
 if(item.hidden!==undefined)node.hidden=!!item.hidden;
}
function ensureGoogleFont(doc,family){if(!doc||!family||/^(Arial|Georgia|Verdana|Tahoma|Trebuchet MS|Times New Roman|Courier New)$/i.test(family))return;const id="studio-google-font-"+String(family).toLowerCase().replace(/[^a-z0-9]+/g,"-");if(doc.getElementById(id))return;const link=doc.createElement("link");link.id=id;link.rel="stylesheet";link.href="https://fonts.googleapis.com/css2?family="+encodeURIComponent(family).replace(/%20/g,"+")+"&display=swap";doc.head.append(link);}
function ensureCustomFont(doc,family,url){if(!doc||!family||!url)return;const id="studio-font-"+String(family).toLowerCase().replace(/[^a-z0-9]+/g,"-");if(doc.getElementById(id))return;const style=doc.createElement("style");style.id=id;style.textContent='@font-face{font-family:"'+String(family).replace(/["\\]/g,"")+'";src:url("'+String(url).replace(/["\\]/g,"")+'");font-display:swap}';doc.head.append(style);}
function themePatternImage(theme){const gold=theme.gold||"#c9a45c",strength=Math.max(4,Math.min(32,Number(theme.patternOpacity??14))),soft="color-mix(in srgb, "+gold+" "+strength+"%, transparent)";switch(theme.pattern||"none"){case "dots":return "radial-gradient(circle, "+soft+" 1.25px, transparent 1.6px)";case "grid":return "linear-gradient("+soft+" 1px, transparent 1px),linear-gradient(90deg, "+soft+" 1px, transparent 1px)";case "diagonal":return "repeating-linear-gradient(135deg, transparent 0 17px, "+soft+" 18px 19px, transparent 20px 37px)";case "circles":return "radial-gradient(circle at 12% 18%, "+soft+" 0 75px, transparent 77px),radial-gradient(circle at 88% 72%, "+soft+" 0 105px, transparent 107px)";case "diamonds":return "repeating-linear-gradient(45deg, transparent 0 17px, "+soft+" 18px 19px, transparent 20px 36px),repeating-linear-gradient(-45deg, transparent 0 17px, "+soft+" 18px 19px, transparent 20px 36px)";case "waves":return "radial-gradient(ellipse at 50% 0%, transparent 0 28px, "+soft+" 29px 30px, transparent 31px 48px, "+soft+" 49px 50px, transparent 51px 70px)";default:return "none";}}
const STUDIO_THEME_PRESETS={
 original:{label:"Original Black & Gold",gold:"#c9a45c",paper:"#f5f3ee",ink:"#171717",dark:"#101010",dark2:"#24211b",pale:"#eeeae1",border:"#e8e5de",buttonText:"#111111"},
 navy:{label:"Midnight Navy & Silver",gold:"#b9c4d0",paper:"#f2f5f8",ink:"#17212d",dark:"#101b2b",dark2:"#253a52",pale:"#e9eff5",border:"#d4dce5",buttonText:"#101b2b"},
 burgundy:{label:"Royal Burgundy & Champagne",gold:"#d8bd8b",paper:"#f7f2ed",ink:"#2b1b1d",dark:"#2a1017",dark2:"#4a1d2a",pale:"#f2e8e2",border:"#e2d3c8",buttonText:"#2a1017"},
 racing:{label:"Carbon Black & Racing Red",gold:"#e04b42",paper:"#f5f3f0",ink:"#202020",dark:"#151515",dark2:"#35201f",pale:"#f4e9e6",border:"#e3d8d5",buttonText:"#151515"},
 sand:{label:"Desert Sand & Bronze",gold:"#ad8150",paper:"#f3eee5",ink:"#2c261f",dark:"#28221c",dark2:"#4b3b2c",pale:"#eae0d1",border:"#ded1bf",buttonText:"#241b12"},
 modern:{label:"Modern Minimal — Stone & Ink",gold:"#8b8174",paper:"#f5f4f1",ink:"#20201e",dark:"#171918",dark2:"#44443f",pale:"#e9e7e1",border:"#dedbd3",buttonText:"#fff"},
arctic:{label:"Arctic Luxury — Ice & Platinum",gold:"#9caebe",paper:"#f1f6f8",ink:"#1b2933",dark:"#10212c",dark2:"#344d5b",pale:"#e4edf1",border:"#d2dfe5",buttonText:"#10212c"},
emerald:{label:"Emerald Prestige — Forest & Ivory",gold:"#a8b99a",paper:"#f3f4ed",ink:"#1d2921",dark:"#10261d",dark2:"#234936",pale:"#e6ede5",border:"#d5e0d4",buttonText:"#10261d"},
royal:{label:"Royal Purple — Amethyst & Silver",gold:"#c3a6e8",paper:"#f5f2f8",ink:"#282033",dark:"#21152f",dark2:"#45305c",pale:"#eee7f4",border:"#ddd1e8",buttonText:"#21152f"},
ocean:{label:"Ocean Blue — Deep Sea & Aqua",gold:"#65c6c8",paper:"#eff7f7",ink:"#173033",dark:"#0b252b",dark2:"#174750",pale:"#e1f0ef",border:"#cfe3e2",buttonText:"#09252b"},
rose:{label:"Rose Gold — Blush & Copper",gold:"#bd897e",paper:"#f8f1ee",ink:"#342522",dark:"#2c1918",dark2:"#59332e",pale:"#f1e3de",border:"#e6d2ca",buttonText:"#2c1918"},
copper:{label:"Copper Industrial — Steel & Copper",gold:"#c47b4e",paper:"#f2f0ed",ink:"#252321",dark:"#191919",dark2:"#3a302b",pale:"#e9e2dc",border:"#d9d1ca",buttonText:"#171717"},
mono:{label:"Monochrome — Black & White",gold:"#777777",paper:"#f5f5f5",ink:"#171717",dark:"#080808",dark2:"#303030",pale:"#e9e9e9",border:"#d9d9d9",buttonText:"#080808"},
sunset:{label:"Sunset Gradient — Amber & Plum",gold:"#f0a35b",paper:"#fbf2ec",ink:"#352326",dark:"#301a27",dark2:"#703b3b",pale:"#f5e5dc",border:"#ead4c7",buttonText:"#301a27"},
cyber:{label:"Cyber Future — Neon Cyan & Graphite",gold:"#39d7e8",paper:"#edf4f5",ink:"#15272c",dark:"#07171c",dark2:"#12343b",pale:"#dcebed",border:"#c5dadd",buttonText:"#07171c"},
titanium:{label:"Titanium — Graphite & Chrome",gold:"#aab2bb",paper:"#f0f1f2",ink:"#20252a",dark:"#11161b",dark2:"#333c45",pale:"#e3e6e9",border:"#d0d5d9",buttonText:"#11161b"},
classic:{label:"Classic Heritage — Navy & Cream",gold:"#c2a36b",paper:"#f4f0e5",ink:"#242a31",dark:"#14202d",dark2:"#29394a",pale:"#ebe4d4",border:"#ddd3be",buttonText:"#14202d"},
coral:{label:"Coral Modern — Coral & Slate",gold:"#ef796d",paper:"#f7f2ef",ink:"#28313a",dark:"#202c36",dark2:"#40515e",pale:"#f3e4df",border:"#e5d5d0",buttonText:"#202c36"},
lavender:{label:"Soft Lavender — Lilac & Charcoal",gold:"#a994d2",paper:"#f4f1f8",ink:"#282333",dark:"#211c2b",dark2:"#40364f",pale:"#eae4f1",border:"#dcd3e7",buttonText:"#211c2b"},
sandlight:{label:"Warm Minimal — Sand & Espresso",gold:"#b18a5a",paper:"#f5efe5",ink:"#2c261f",dark:"#2c241d",dark2:"#4a3b2c",pale:"#eee3d2",border:"#dfd1bc",buttonText:"#2c241d"}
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
function applyStudioEffects(doc,theme={}){
 if(!doc?.body)return;
 let style=doc.getElementById("aurk-studio-visual-effects");
 if(!style){style=doc.createElement("style");style.id="aurk-studio-visual-effects";doc.head.append(style);}
 const effect=theme.visualEffect||"none",animation=theme.animation||"none",darkness=Math.max(0,Math.min(60,Number(theme.imageDarkness)||0));
 const effects={
  depth:`body.storefront .product-card-luxury,body.storefront .product-card,body.storefront .journey-step,body.storefront .review-form-card,body.storefront .compare-picker,body.storefront .contact-card-v2{box-shadow:0 18px 42px rgba(20,16,10,.14)!important;border:1px solid rgba(201,164,92,.22)!important}body.storefront .product-card-luxury,body.storefront .product-card{transition:transform .35s ease,box-shadow .35s ease!important}body.storefront .product-card-luxury:hover,body.storefront .product-card:hover{transform:translateY(-5px)!important;box-shadow:0 24px 50px rgba(20,16,10,.2)!important}`,
  glow:`body.storefront .btn-gold,body.storefront .hero-stamp,body.storefront .floating-whatsapp{box-shadow:0 0 0 1px var(--gold,#c9a45c)33,0 8px 28px var(--gold,#c9a45c)35!important}body.storefront .hero-v2:after{filter:blur(5px)!important}`,
  glass:`body.storefront .site-header,body.storefront .contact-card-v2,body.storefront .review-form-card,body.storefront .compare-picker{backdrop-filter:blur(16px) saturate(135%)!important;-webkit-backdrop-filter:blur(16px) saturate(135%)!important;background-color:rgba(255,255,255,.78)!important;border:1px solid rgba(255,255,255,.42)!important}body.storefront .why-points article{backdrop-filter:blur(12px)!important}`,neon:`body.storefront .btn-gold,body.storefront .product-order-btn,body.storefront .hero-stamp{box-shadow:0 0 7px var(--gold),0 0 22px var(--gold)66!important}`,soft:`body.storefront .product-card-luxury,body.storefront .journey-step,body.storefront .review-form-card{box-shadow:0 14px 40px rgba(30,25,18,.07)!important;border-radius:18px!important}`,brutal:`body.storefront .product-card-luxury,body.storefront .journey-step,body.storefront .review-form-card{border:2px solid currentColor!important;border-radius:0!important;box-shadow:5px 5px 0 rgba(0,0,0,.22)!important}`,gradient:`body.storefront .product-card-luxury,body.storefront .journey-step,body.storefront .review-form-card{background:linear-gradient(135deg,var(--paper),color-mix(in srgb,var(--gold) 12%,var(--paper)))!important}`,metal:`body.storefront .btn-gold,body.storefront .marquee-band{background:linear-gradient(135deg,#777,#eee 35%,#999 52%,#f8f8f8 70%,#777)!important}`,lift:`body.storefront .product-card-luxury,body.storefront .journey-step{transition:transform .3s ease,box-shadow .3s ease!important}body.storefront .product-card-luxury:hover,body.storefront .journey-step:hover{transform:translateY(-7px)!important;box-shadow:0 20px 42px #0002!important}`,outline:`body.storefront .product-card-luxury,body.storefront .journey-step,body.storefront .review-form-card{border:1px solid var(--gold)!important}`,"glow-cards":`body.storefront .product-card-luxury,body.storefront .journey-step{box-shadow:0 0 32px color-mix(in srgb,var(--gold) 22%,transparent)!important}`,frost:`body.storefront .product-card-luxury,body.storefront .journey-step,body.storefront .review-form-card{backdrop-filter:blur(18px) saturate(145%)!important;background:rgba(255,255,255,.72)!important;border:1px solid #ffffffa8!important}`,retro:`body.storefront .marquee-band{letter-spacing:.18em!important;text-transform:uppercase!important}body.storefront .product-card-luxury{border:2px solid var(--ink)!important;border-radius:2px!important}`};
 const animationCss={
  "fade-up":"from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}",
  "fade-in":"from{opacity:0}to{opacity:1}",
  "slide-left":"from{opacity:0;transform:translateX(28px)}to{opacity:1;transform:translateX(0)}",
  "zoom-in":"from{opacity:0;transform:scale(.96)}to{opacity:1;transform:scale(1)}","slide-up":"from{opacity:0;transform:translateY(38px)}to{opacity:1;transform:translateY(0)}","slide-right":"from{opacity:0;transform:translateX(-32px)}to{opacity:1;transform:translateX(0)}","blur-in":"from{opacity:0;filter:blur(12px)}to{opacity:1;filter:blur(0)}","rotate-in":"from{opacity:0;transform:rotate(-5deg) scale(.96)}to{opacity:1;transform:rotate(0) scale(1)}","flip":"from{opacity:0;transform:perspective(800px) rotateY(-35deg)}to{opacity:1;transform:perspective(800px) rotateY(0)}","bounce":"0%{opacity:0;transform:translateY(24px)}65%{opacity:1;transform:translateY(-7px)}100%{transform:translateY(0)}","clip":"from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(0 0 0 0)}"
 };
 const rules=[];
 if(effects[effect])rules.push(effects[effect]);
 if(darkness>0)rules.push(`body.storefront .hero-image-frame img,body.storefront .why-image img,body.storefront .story-photo{filter:brightness(${(1-darkness/100).toFixed(2)})!important}`);
 if(animationCss[animation])rules.push(`body.storefront [data-aurk-animate="true"]{opacity:0}body.storefront [data-aurk-animate="true"].aurk-animate-visible{animation:aurkStudioEntrance .75s cubic-bezier(.2,.7,.2,1) both}@keyframes aurkStudioEntrance{${animationCss[animation]}}@media(prefers-reduced-motion:reduce){body.storefront [data-aurk-animate="true"]{opacity:1!important;animation:none!important}}`);
 style.textContent=rules.join("\n");
 const sections=[...doc.querySelectorAll("body.storefront main > section,body.storefront main > .why-v2")];
 sections.forEach(section=>{section.removeAttribute("data-aurk-animate");section.classList.remove("aurk-animate-visible");});
 if(animationCss[animation]){
  sections.forEach(section=>section.setAttribute("data-aurk-animate","true"));
  if(doc.defaultView?.IntersectionObserver){
   const observer=new doc.defaultView.IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("aurk-animate-visible");observer.unobserve(entry.target);}}),{threshold:.12});
   sections.forEach(section=>observer.observe(section));
  }else sections.forEach(section=>section.classList.add("aurk-animate-visible"));
 }
}
const STUDIO_SECTION_SELECTORS={hero:".hero-v2",trust:".trust-strip-v2",journey:".customer-journey",products:".collection-v2",why:".why-v2",story:".aurk-story",reviews:".reviews-v2",contact:".contact-v2",footer:".aurk-footer"};function applySectionStyles(doc,theme={}){const styles=theme.sectionStyles||{};let node=doc.getElementById("aurk-studio-section-styles");if(!node){node=doc.createElement("style");node.id="aurk-studio-section-styles";doc.head.append(node);}const effects={depth:"box-shadow:0 18px 48px rgba(0,0,0,.18)!important;border-radius:14px!important",glass:"backdrop-filter:blur(18px) saturate(140%)!important;background-color:rgba(255,255,255,.72)!important;border:1px solid rgba(255,255,255,.5)!important",glow:"box-shadow:0 0 34px color-mix(in srgb,var(--gold) 35%,transparent)!important",outline:"outline:1px solid var(--gold)!important;outline-offset:-8px!important",gradient:"background-image:linear-gradient(135deg,var(--paper),color-mix(in srgb,var(--gold) 18%,var(--paper)))!important",lift:"transition:transform .3s ease,box-shadow .3s ease!important"};const anim={"fade-up":"from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:translateY(0)}","fade-in":"from{opacity:0}to{opacity:1}","slide-left":"from{opacity:0;transform:translateX(28px)}to{opacity:1;transform:translateX(0)}","slide-right":"from{opacity:0;transform:translateX(-28px)}to{opacity:1;transform:translateX(0)}","zoom-in":"from{opacity:0;transform:scale(.96)}to{opacity:1;transform:scale(1)}","blur-in":"from{opacity:0;filter:blur(12px)}to{opacity:1;filter:blur(0)}","flip":"from{opacity:0;transform:perspective(800px) rotateY(-35deg)}to{opacity:1;transform:perspective(800px) rotateY(0)}"};const rules=[];Object.entries(styles).forEach(([key,value])=>{const sel=STUDIO_SECTION_SELECTORS[key];if(!sel)return;if(effects[value.effect])rules.push("body.storefront "+sel+"{"+effects[value.effect]+"}");if(anim[value.animation])rules.push("@keyframes aurkSection_"+key+"{"+anim[value.animation]+"}body.storefront "+sel+"{animation:aurkSection_"+key+" .8s cubic-bezier(.2,.7,.2,1) both}");});node.textContent=rules.join("\n");}
function applyThemeToPreview(){const theme=draft.theme||{};const docs=[frame?.contentDocument,$("studioThemePreviewFrame")?.contentDocument].filter(doc=>doc?.body);docs.forEach(doc=>{applyStudioPreset(doc,theme);if(theme.gold)doc.documentElement.style.setProperty("--gold",theme.gold);if(theme.paper)doc.documentElement.style.setProperty("--paper",theme.paper);if(theme.ink)doc.documentElement.style.setProperty("--ink",theme.ink);const layers=[];if(theme.gradientEnabled)layers.push(studioGradientCss(theme));const pattern=themePatternImage(theme);if(pattern&&pattern!=="none")layers.push(pattern);doc.body.style.backgroundColor=theme.paper||"#f7f5f0";doc.body.style.backgroundImage=layers.join(", ");doc.body.style.backgroundSize=[...(theme.gradientEnabled?["100% 100%"]:[]),theme.pattern==="dots"?"24px 24px":theme.pattern==="grid"?"36px 36px":theme.pattern==="waves"?"180px 120px":"auto"].join(", ");doc.body.style.backgroundAttachment="fixed";applyStudioEffects(doc,theme);applySectionStyles(doc,theme);});}
function applyResponsiveOverrides(doc){
 if(!doc?.body)return;
 const prior=doc.getElementById("aurk-studio-mobile-overrides");if(prior)prior.remove();
 const rules=[];
 draft.elements.forEach((item,index)=>{
  if(item.mobileFontSize==null&&item.mobilePadding==null&&item.mobileImagePosition==null&&!item.mobileHidden)return;
  const node=doc.querySelector(item.selector);if(!node)return;
  const key="m"+index;node.setAttribute("data-aurk-mobile",key);
  const declarations=[];
  if(item.mobileFontSize!=null)declarations.push("font-size:"+Number(item.mobileFontSize)+"px!important");
  if(item.mobilePadding!=null)declarations.push("padding:"+Number(item.mobilePadding)+"px!important");
  if(item.mobileImagePosition)declarations.push("object-position:"+item.mobileImagePosition+"!important");
  if(item.mobileHidden)declarations.push("display:none!important");
  if(declarations.length)rules.push('[data-aurk-mobile="'+key+'"]{'+declarations.join(";")+"}");
 });
 if(rules.length){const style=doc.createElement("style");style.id="aurk-studio-mobile-overrides";style.textContent="@media(max-width:700px){"+rules.join("\n")+"}";doc.head.append(style);}
}
function applyDraftToPreview(){
 try{const doc=frame.contentDocument;if(!doc?.body)return;draft.elements.forEach(item=>applyItem(doc,item));applyResponsiveOverrides(doc);applyOrder(doc);applyThemeToPreview();renderStudioDecorations(doc);if(selectedSelector)highlightSelected();}catch(e){setStatus("Preview could not be accessed. Refresh and try again.",true);}
}
function applyOrder(doc){
 const main=doc.querySelector("main");if(!main||!draft.sectionOrder.length)return;
 const sections=[...main.children].filter(node=>node.tagName==="SECTION");
 const ordered=draft.sectionOrder.map(selector=>doc.querySelector(selector)).filter(node=>node&&node.parentElement===main);
 sections.forEach(node=>{if(!ordered.includes(node))ordered.push(node);});
 const slots=sections.map(node=>{const marker=doc.createComment("studio-section-slot");main.insertBefore(marker,node);return marker;});
 ordered.slice(0,slots.length).forEach((node,index)=>main.insertBefore(node,slots[index]));slots.forEach(marker=>marker.remove());
}
function highlightSelected(){
 const doc=frame.contentDocument;if(!doc)return;
 doc.querySelectorAll("[data-studio-selected]").forEach(n=>n.removeAttribute("data-studio-selected"));
 const node=doc.querySelector(selectedSelector);if(node)node.setAttribute("data-studio-selected","true");
}

function decorationStyle(item){
 const isText=item.type==="text";
 const hasText=isText||String(item.text||"").length>0;
 const style={position:"absolute",left:(Number(item.x)||0)+"px",top:(Number(item.y)||0)+"px",width:Math.max(1,Number(item.width)||140)+"px",height:Math.max(1,Number(item.height)||90)+"px",background:isText||item.type==="line"?"transparent":(item.fill||"#c9a45c"),border:item.type==="line"?"0":((Number(item.borderWidth)||0)+"px solid "+(item.borderColor||"#111111")),borderRadius:item.type==="circle"?"50%":item.type==="rounded-rectangle"||item.type==="pill"?"18px":(Number(item.radius)||0)+"px",opacity:String(Math.max(0,Math.min(1,Number(item.opacity??1)))),zIndex:String(2147483000+(Number(item.zIndex)||0)),pointerEvents:item.locked?"none":"auto",display:item.hidden?"none":"block",boxSizing:"border-box",isolation:"isolate"};
 if(hasText){style.color=item.textColor||"#171717";style.fontFamily=(item.fontFamily||"Manrope")+", sans-serif";style.fontSize=(Number(item.fontSize)||42)+"px";style.fontWeight=String(item.fontWeight||700);style.fontStyle=item.fontStyle||"normal";style.textAlign=item.textAlign||"left";style.lineHeight="1.15";style.textShadow=Number(item.shadowBlur)>0?("0 2px "+Number(item.shadowBlur)+"px #000"):"none";style.webkitTextStroke=Number(item.outlineWidth)>0?(Number(item.outlineWidth)+"px "+(item.outlineColor||"#ffffff")):"";style.letterSpacing=(Number(item.letterSpacing)||0)+"px";style.transform="rotate("+(Number(item.rotation)||0)+"deg)";style.whiteSpace="pre-wrap";style.overflow="visible";}
 const polygons={triangle:"50% 0, 0 100%, 100% 100%", "right-triangle":"0 0, 0 100%, 100% 100%",diamond:"50% 0, 100% 50%, 50% 100%, 0 50%",pentagon:"50% 0, 100% 38%, 81% 100%, 19% 100%, 0 38%",hexagon:"25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%",heptagon:"50% 0, 89% 20%, 100% 62%, 72% 100%, 28% 100%, 0 62%, 11% 20%",octagon:"30% 0, 70% 0, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0 70%, 0 30%",parallelogram:"25% 0, 100% 0, 75% 100%, 0 100%",trapezoid:"20% 0, 80% 0, 100% 100%, 0 100%",chevron:"0 0, 60% 0, 100% 50%, 60% 100%, 0 100%, 40% 50%",arrow:"0 30%, 62% 30%, 62% 0, 100% 50%, 62% 100%, 62% 70%, 0 70%", "double-arrow":"0 50%, 25% 0, 25% 30%, 75% 30%, 75% 0, 100% 50%, 75% 100%, 75% 70%, 25% 70%, 25% 100%",cross:"35% 0, 65% 0, 65% 35%, 100% 35%, 100% 65%, 65% 65%, 65% 100%, 35% 100%, 35% 65%, 0 65%, 0 35%, 35% 35%",plus:"40% 0, 60% 0, 60% 40%, 100% 40%, 100% 60%, 60% 60%, 60% 100%, 40% 100%, 40% 60%, 0 60%, 0 40%, 40% 40%",minus:"0 40%, 100% 40%, 100% 60%, 0 60%",burst:"50% 0, 60% 28%, 88% 10%, 78% 38%, 100% 50%, 78% 62%, 88% 90%, 60% 72%, 50% 100%, 40% 72%, 12% 90%, 22% 62%, 0 50%, 22% 38%, 12% 10%, 40% 28%",shield:"50% 0, 100% 18%, 90% 70%, 50% 100%, 10% 70%, 0 18%",lightning:"55% 0, 18% 55%, 43% 55%, 30% 100%, 82% 38%, 56% 38%",teardrop:"50% 0, 100% 60%, 95% 82%, 80% 96%, 50% 100%, 20% 96%, 5% 82%, 0 60%"};
 if(item.type==="line"){style.height="0px";style.borderTop=(Number(item.borderWidth)||3)+"px solid "+(item.borderColor||item.fill||"#c9a45c");}
 if(item.type==="circle")style.borderRadius="50%";
 if(item.type==="ellipse")style.borderRadius="50%";
 if(item.type==="ring"){style.background="transparent";style.borderRadius="50%";style.borderWidth=Math.max(2,Number(item.borderWidth)||8)+"px";}
 if(item.type==="star"||item.type==="star-6"||item.type==="star-8"){const n=item.type==="star"?5:item.type==="star-6"?6:8;const pts=[];for(let k=0;k<n*2;k++){const a=-Math.PI/2+k*Math.PI/n,r=k%2?34:50;pts.push((50+Math.cos(a)*r)+"% "+(50+Math.sin(a)*r)+"%");}style.clipPath="polygon("+pts.join(",")+")";}
 if(polygons[item.type])style.clipPath="polygon("+polygons[item.type]+")";
 if(item.type==="heart")style.clipPath="path('M 50 90 C 10 60 0 35 18 15 C 32 0 47 8 50 22 C 58 2 80 2 92 18 C 110 45 85 70 50 90 Z')";
 if(item.type==="cloud")style.clipPath="path('M 22 75 C -5 70 0 40 22 38 C 25 8 60 5 70 30 C 100 20 112 65 82 75 Z')";
 if(item.type==="speech-bubble")style.clipPath="polygon(0 0,100% 0,100% 75%,65% 75%,50% 100%,42% 75%,0 75%)";
 if(item.type==="moon")style.clipPath="path('M 75 5 C 20 0 0 65 40 90 C 5 45 45 0 75 5 Z')";
 if(item.type==="bracket")style.clipPath="polygon(35% 0,100% 0,100% 15%,50% 15%,50% 85%,100% 85%,100% 100%,35% 100%)";
 if(item.type==="wave")style.clipPath="polygon(0 30%,20% 10%,40% 30%,60% 10%,80% 30%,100% 10%,100% 55%,80% 75%,60% 55%,40% 75%,20% 55%,0 75%)";
 if(item.type==="cylinder")style.borderRadius="50% / 12%";
 if(item.type==="pie")style.clipPath="circle(50% at 50% 50%)";
 return style;
}
function renderStudioDecorations(doc){
 if(!doc?.body)return;
 doc.querySelectorAll("[data-studio-decoration-id]").forEach(el=>el.remove());
 (draft.decorations||[]).forEach(item=>{
  let anchor;try{anchor=doc.querySelector(item.anchor);}catch{return;}if(!anchor)return;
  if(anchor===doc.body){doc.body.style.position="relative";doc.body.style.minHeight=Math.max(doc.body.scrollHeight,doc.documentElement.scrollHeight)+"px";}else if(doc.defaultView.getComputedStyle(anchor).position==="static")anchor.style.position="relative";
  if(item.type==="text")ensureGoogleFont(doc,item.fontFamily||"Manrope");
  const shape=doc.createElement("div");shape.dataset.studioDecorationId=item.id;
  Object.assign(shape.style,decorationStyle(item),{boxSizing:"border-box",cursor:item.locked?"default":"move",touchAction:"none",zIndex:String(2147483000+(Number(item.zIndex)||0)),display:item.hidden?"none":"block",visibility:"visible"});
  if(item.type==="text"||item.text)shape.textContent=item.text||(item.type==="text"?"Your text":"");
  if(selectedDecorationId===item.id){
   shape.style.outline="3px dashed #171717";shape.style.outlineOffset="3px";shape.style.boxShadow="0 0 0 4px rgba(201,164,92,.35)";
   const handle=doc.createElement("span");handle.dataset.studioResizeHandle="true";
   Object.assign(handle.style,{position:"absolute",right:"-7px",bottom:"-7px",width:"14px",height:"14px",background:"#fff",border:"2px solid #171717",borderRadius:"3px",cursor:"nwse-resize",zIndex:"99999",touchAction:"none"});
   shape.append(handle);
  }
  anchor.append(shape);
  shape.addEventListener("pointerdown",event=>{
   if(item.locked||item.hidden)return;
   if(event.target?.dataset?.studioResizeHandle==="true"){
    event.preventDefault();event.stopPropagation();selectedDecorationId=item.id;
    const sx=event.clientX,sy=event.clientY,bw=Number(item.width)||140,bh=Number(item.height)||90;
    const resize=e=>{item.width=Math.max(24,Math.round(bw+e.clientX-sx));item.height=Math.max(24,Math.round(bh+e.clientY-sy));shape.style.width=item.width+"px";shape.style.height=item.height+"px";$("studioDecorationWidth").value=item.width;$("studioDecorationHeight").value=item.height;};
    const done=()=>{doc.defaultView.removeEventListener("pointermove",resize);doc.defaultView.removeEventListener("pointerup",done);populateDecorationControls(item);recordStudioHistory();setStatus("Element resized. Save draft to keep the change.");};
    doc.defaultView.addEventListener("pointermove",resize);doc.defaultView.addEventListener("pointerup",done,{once:true});return;
   }
   event.preventDefault();event.stopPropagation();selectedDecorationId=item.id;
   const startX=event.clientX,startY=event.clientY,group=(selectedDecorationIds.includes(item.id)&&selectedDecorationIds.length>1?selectedDecorationIds:[item.id]).map(id=>draft.decorations.find(x=>x.id===id)).filter(x=>x&&!x.locked).map(x=>({item:x,x:Number(x.x)||0,y:Number(x.y)||0}));
   const move=e=>{const dx=e.clientX-startX,dy=e.clientY-startY;group.forEach(entry=>{entry.item.x=Math.max(0,snapStudioValue(entry.x+dx));entry.item.y=Math.max(0,snapStudioValue(entry.y+dy));const el=doc.querySelector('[data-studio-decoration-id="'+entry.item.id+'"]');if(el){el.style.left=entry.item.x+"px";el.style.top=entry.item.y+"px";}});$("studioDecorationX").value=item.x;$("studioDecorationY").value=item.y;};
   const up=()=>{doc.defaultView.removeEventListener("pointermove",move);doc.defaultView.removeEventListener("pointerup",up);populateDecorationControls(item);renderStudioLayers();recordStudioHistory();setStatus(group.length>1?"Selected objects moved together. Save draft to keep the change.":"Shape moved. Save draft to keep its new position.");};
   doc.defaultView.addEventListener("pointermove",move);doc.defaultView.addEventListener("pointerup",up,{once:true});
  });
 });
}
function highlightDecoration(){renderStudioDecorations(frame.contentDocument);}
function populateDecorationControls(item){
 if(!item)return;
 $("studioSelectorLabel").value=(item.type==="text"?"Custom text":"Custom "+item.type)+" — "+item.anchor;
 $("studioTextWrap").hidden=true;$("studioLinkWrap").hidden=true;$("studioImageWrap").hidden=true;
 $("studioDecorationType").value=item.type;$("studioDecorationX").value=item.x??20;$("studioDecorationY").value=item.y??20;
 $("studioDecorationText").value=item.text||"";$("studioDecorationFont").value=item.fontFamily||"Manrope";$("studioDecorationFontSize").value=item.fontSize??42;$("studioDecorationTextColor").value=item.textColor||"#171717";$("studioDecorationWeight").value=String(item.fontWeight||700);$("studioDecorationFontStyle").value=item.fontStyle||"normal";$("studioDecorationAlign").value=item.textAlign||"left";$("studioDecorationShadowBlur").value=item.shadowBlur??0;$("studioDecorationRotation").value=item.rotation??0;
 $("studioDecorationWidth").value=item.width??120;$("studioDecorationHeight").value=item.height??60;
 $("studioDecorationFill").value=item.fill||"#c9a45c";$("studioDecorationBorder").value=item.borderColor||"#111111";
 $("studioDecorationBorderWidth").value=item.borderWidth??0;$("studioDecorationRadius").value=item.radius??0;
 $("studioDecorationOpacity").value=item.opacity??1;$("studioDecorationOpacityValue").textContent=Math.round((item.opacity??1)*100)+"%";
 $("studioDecorationControls").hidden=false;$("studioElementControls").hidden=true;
}
async function addStudioDecoration(type){
 const doc=frame.contentDocument;if(!doc?.body){setStatus("Preview is still loading. Try again in a moment.",true);return;}
 const isText=type==="text";
 const item={id:(isText?"text-":"shape-")+crypto.randomUUID(),name:isText?"Text":type.replace(/-/g," "),locked:false,hidden:false,zIndex:(Math.max(0,...(draft.decorations||[]).map(x=>Number(x.zIndex)||0))+1),type,anchor:"body",x:Math.max(24,Math.round((doc.defaultView.scrollX||0)+70)),y:Math.max(24,Math.round((doc.defaultView.scrollY||0)+90)),width:isText?340:type==="line"?180:140,height:isText?110:type==="line"?0:90,fill:"#c9a45c",borderColor:"#171717",borderWidth:type==="line"?3:0,radius:10,opacity:1,zIndex:50,...(isText?{text:"Your text",textColor:"#171717",fontFamily:"Manrope",fontSize:42,fontWeight:700,fontStyle:"normal",textAlign:"left",shadowBlur:0,rotation:0}:{})};
 draft.decorations.push(item);selectedDecorationId=item.id;selectedSelector="";
 renderStudioDecorations(doc);populateDecorationControls(item);renderStudioLayers();recordStudioHistory();setStatus("Shape added to the page. Drag it anywhere, then save your draft.");
}

function layerLabel(item){return item.name||(item.type==="text"?"Text":item.type.replace(/-/g," "));}
function renderStudioLayers(){
 const root=$("studioLayersList");if(!root)return;root.replaceChildren();
 const items=[...(draft.decorations||[])].sort((a,b)=>(Number(b.zIndex)||0)-(Number(a.zIndex)||0));
 if(!items.length){const p=document.createElement("p");p.className="studio-layers-empty";p.textContent="Add a shape or text to see its layer here.";root.append(p);return;}
 items.forEach(item=>{
  const row=document.createElement("div");row.className="studio-layer-row"+(selectedDecorationId===item.id?" is-active":"")+(item.hidden?" is-hidden":"");
  const multi=document.createElement("input");multi.type="checkbox";multi.className="studio-layer-multi";multi.checked=selectedDecorationIds.includes(item.id);multi.title="Include in multi-selection";
  multi.addEventListener("change",()=>{if(multi.checked){if(!selectedDecorationIds.includes(item.id))selectedDecorationIds.push(item.id);}else selectedDecorationIds=selectedDecorationIds.filter(id=>id!==item.id);});
  const select=document.createElement("button");select.type="button";select.className="studio-layer-select";select.textContent=(item.type==="text"?"T":"◇")+"  "+layerLabel(item);select.addEventListener("click",()=>selectStudioLayer(item.id));
  const action=(label,title,fn)=>{const b=document.createElement("button");b.type="button";b.className="studio-layer-action";b.textContent=label;b.title=title;b.addEventListener("click",fn);return b;};
  row.append(multi,select,
   action("✎","Rename layer",()=>{const v=prompt("Layer name",layerLabel(item));if(v&&v.trim()){item.name=v.trim().slice(0,60);renderStudioLayers();recordStudioHistory();setStatus("Layer renamed. Save draft to keep the change.");}}),
   action("↑","Bring forward",()=>{item.zIndex=(Number(item.zIndex)||0)+1;renderStudioDecorations(frame.contentDocument);renderStudioLayers();recordStudioHistory();}),
   action("↓","Send backward",()=>{item.zIndex=(Number(item.zIndex)||0)-1;renderStudioDecorations(frame.contentDocument);renderStudioLayers();recordStudioHistory();}),
   action(item.hidden?"◉":"◌",item.hidden?"Show layer":"Hide layer",()=>{item.hidden=!item.hidden;renderStudioDecorations(frame.contentDocument);renderStudioLayers();recordStudioHistory();}),
   action(item.locked?"🔒":"🔓",item.locked?"Unlock layer":"Lock layer",()=>{item.locked=!item.locked;renderStudioLayers();recordStudioHistory();}));
  root.append(row);
 });
}

function getStudioSelectedObjects(){
 const ids=selectedDecorationIds.length?selectedDecorationIds:[selectedDecorationId];
 return ids.map(id=>draft.decorations.find(item=>item.id===id)).filter(item=>item&&!item.locked&&!item.hidden);
}
function snapStudioValue(value){return studioSnapToGrid?Math.round(value/10)*10:Math.round(value);}
function alignStudioObjects(mode){
 const items=getStudioSelectedObjects();if(items.length<2){setStatus("Select at least two unlocked, visible layers first.");return;}
 const left=Math.min(...items.map(x=>Number(x.x)||0)),top=Math.min(...items.map(x=>Number(x.y)||0));
 const right=Math.max(...items.map(x=>(Number(x.x)||0)+(Number(x.width)||0))),bottom=Math.max(...items.map(x=>(Number(x.y)||0)+(Number(x.height)||0)));
 const cx=(left+right)/2,cy=(top+bottom)/2;
 items.forEach(item=>{
  const w=Number(item.width)||0,hh=Number(item.height)||0;
  if(mode==="left")item.x=snapStudioValue(left);
  if(mode==="right")item.x=snapStudioValue(right-w);
  if(mode==="center-x")item.x=snapStudioValue(cx-w/2);
  if(mode==="top")item.y=snapStudioValue(top);
  if(mode==="bottom")item.y=snapStudioValue(bottom-hh);
  if(mode==="center-y")item.y=snapStudioValue(cy-hh/2);
 });
 renderStudioDecorations(frame.contentDocument);renderStudioLayers();recordStudioHistory();setStatus("Objects aligned. Save draft to keep the changes.");
}
function distributeStudioObjects(axis){
 const items=getStudioSelectedObjects();if(items.length<3){setStatus("Select at least three unlocked, visible layers to distribute evenly.");return;}
 const horizontal=axis==="horizontal",key=horizontal?"x":"y",size=horizontal?"width":"height";
 const sorted=[...items].sort((a,b)=>(Number(a[key])||0)-(Number(b[key])||0));
 const first=Number(sorted[0][key])||0,last=(Number(sorted[sorted.length-1][key])||0)+(Number(sorted[sorted.length-1][size])||0);
 const total=sorted.reduce((sum,item)=>sum+(Number(item[size])||0),0),gap=(last-first-total)/(sorted.length-1);
 let cursor=first;sorted.forEach(item=>{item[key]=snapStudioValue(cursor);cursor=item[key]+(Number(item[size])||0)+gap;});
 renderStudioDecorations(frame.contentDocument);renderStudioLayers();recordStudioHistory();setStatus("Objects distributed evenly. Save draft to keep the changes.");
}

function selectStudioLayer(id){selectedDecorationId=id;if(!selectedDecorationIds.includes(id)||selectedDecorationIds.length<2)selectedDecorationIds=[id];const item=draft.decorations.find(x=>x.id===id);if(!item)return;populateDecorationControls(item);renderStudioDecorations(frame.contentDocument);renderStudioLayers();}

function updateStudioDecoration(){
 const item=draft.decorations.find(x=>x.id===selectedDecorationId);if(!item)return;
 item.type=$("studioDecorationType").value;item.x=Number($("studioDecorationX").value)||0;item.y=Number($("studioDecorationY").value)||0;
 item.width=Math.max(1,Number($("studioDecorationWidth").value)||120);item.height=item.type==="line"?0:Math.max(1,Number($("studioDecorationHeight").value)||60);
 item.fill=$("studioDecorationFill").value;item.borderColor=$("studioDecorationBorder").value;item.borderWidth=Math.max(0,Number($("studioDecorationBorderWidth").value)||0);
 item.radius=Math.max(0,Number($("studioDecorationRadius").value)||0);item.opacity=Number($("studioDecorationOpacity").value);
 item.text=$("studioDecorationText").value||"";item.fontFamily=$("studioDecorationFont").value||"Manrope";item.fontSize=Math.max(8,Number($("studioDecorationFontSize").value)||42);item.textColor=$("studioDecorationTextColor").value;item.fontWeight=Number($("studioDecorationWeight").value)||700;item.fontStyle=$("studioDecorationFontStyle").value;item.textAlign=$("studioDecorationAlign").value;item.shadowBlur=Math.max(0,Number($("studioDecorationShadowBlur").value)||0);item.rotation=Number($("studioDecorationRotation").value)||0;
 renderStudioDecorations(frame.contentDocument);highlightDecoration();renderStudioLayers();
}
function deleteStudioDecoration(){if(!selectedDecorationId)return;draft.decorations=draft.decorations.filter(x=>x.id!==selectedDecorationId);selectedDecorationId="";selectedDecorationIds=[];$("studioDecorationControls").hidden=true;$("studioElementControls").hidden=false;renderStudioDecorations(frame.contentDocument);renderStudioLayers();recordStudioHistory();setStatus("Shape removed from preview. Save draft to keep this change.");}

function installStudioClickShield(){
 const wrap=$("studioFrameWrap");if(!wrap||wrap.querySelector("#studioClickShield"))return;
 const shield=document.createElement("div");shield.id="studioClickShield";shield.setAttribute("aria-label","Visual editing canvas");
 Object.assign(shield.style,{position:"absolute",zIndex:"50",background:"transparent",cursor:"crosshair",touchAction:"none",userSelect:"none"});
 wrap.style.position="relative";wrap.append(shield);
 const outline=document.createElement("div");outline.id="studioSelectionOutline";
 Object.assign(outline.style,{position:"absolute",display:"none",border:"2px solid #c9a45c",boxShadow:"0 0 0 1px #17171755",pointerEvents:"none",boxSizing:"border-box",zIndex:"2"});
 shield.append(outline);
 const handles={};
 ["nw","n","ne","e","se","s","sw","w"].forEach(name=>{
  const h=document.createElement("div");h.dataset.studioHandle=name;
  Object.assign(h.style,{position:"absolute",width:"10px",height:"10px",background:"#fff",border:"2px solid #b58d45",borderRadius:"2px",boxSizing:"border-box",display:"none",zIndex:"3",pointerEvents:"auto",touchAction:"none"});
  const pos={nw:{left:"-6px",top:"-6px",cursor:"nwse-resize"},n:{left:"calc(50% - 5px)",top:"-6px",cursor:"ns-resize"},ne:{right:"-6px",top:"-6px",cursor:"nesw-resize"},e:{right:"-6px",top:"calc(50% - 5px)",cursor:"ew-resize"},se:{right:"-6px",bottom:"-6px",cursor:"nwse-resize"},s:{left:"calc(50% - 5px)",bottom:"-6px",cursor:"ns-resize"},sw:{left:"-6px",bottom:"-6px",cursor:"nesw-resize"},w:{left:"-6px",top:"calc(50% - 5px)",cursor:"ew-resize"}}[name];
  Object.assign(h.style,pos);outline.append(h);handles[name]=h;
 });
 let active=null;
 const getSelectedNode=()=>{
  const doc=frame.contentDocument;if(!doc)return null;
  if(selectedDecorationId)return doc.querySelector('[data-studio-decoration-id="'+CSS.escape(selectedDecorationId)+'"]');
  try{return selectedSelector?doc.querySelector(selectedSelector):null;}catch{return null;}
 };
 const sync=()=>{
  const rect=frame.getBoundingClientRect(),parent=wrap.getBoundingClientRect();
  shield.style.width=rect.width+"px";shield.style.height=rect.height+"px";
  shield.style.left=(rect.left-parent.left+wrap.scrollLeft)+"px";shield.style.top=(rect.top-parent.top+wrap.scrollTop)+"px";
  shield.style.transform="none";drawSelection();
 };
 const drawSelection=()=>{
  const node=getSelectedNode();if(!node||!frame.contentDocument?.body.contains(node)){outline.style.display="none";Object.values(handles).forEach(h=>h.style.display="none");return;}
  const nr=node.getBoundingClientRect(),fr=frame.getBoundingClientRect(),sx=frame.clientWidth/(fr.width||1),sy=frame.clientHeight/(fr.height||1);
  const left=(nr.left-fr.left)*sx,top=(nr.top-fr.top)*sy,width=nr.width*sx,height=nr.height*sy;
  Object.assign(outline.style,{display:"block",left:left+"px",top:top+"px",width:Math.max(12,width)+"px",height:Math.max(12,height)+"px"});
  Object.values(handles).forEach(h=>h.style.display="block");
 };
 const elementAt=(event)=>{
  const doc=frame.contentDocument;if(!doc?.body)return null;
  const rect=frame.getBoundingClientRect(),sx=frame.clientWidth/(rect.width||1),sy=frame.clientHeight/(rect.height||1);
  return doc.elementFromPoint((event.clientX-rect.left)*sx,(event.clientY-rect.top)*sy);
 };
 const beginManipulation=(event,mode,handle,node,item)=>{
  const rect=frame.getBoundingClientRect(),sx=frame.clientWidth/(rect.width||1),sy=frame.clientHeight/(rect.height||1);
  const targetNode=node||getSelectedNode();if(!targetNode)return;
  const box=targetNode.getBoundingClientRect();
  const shape=!!selectedDecorationId;
  const base={x:shape?Number(item.x)||0:Number(item?.translateX)||0,y:shape?Number(item.y)||0:Number(item?.translateY)||0,width:shape?Number(item.width)||box.width:box.width,height:shape?Number(item.height)||box.height:box.height};
  active={mode,handle,startX:event.clientX,startY:event.clientY,scaleX:sx,scaleY:sy,node:targetNode,item,shape,base,moved:false};
  shield.setPointerCapture?.(event.pointerId);
 };
 const updateItem=(a)=>{
  if(!a)return;
  const dx=(a.lastX-a.startX)*a.scaleX,dy=(a.lastY-a.startY)*a.scaleY;
  let {x,y,width,height}=a.base;
  if(a.mode==="move"){x+=dx;y+=dy;}
  else{
   if(a.handle.includes("e"))width=Math.max(20,width+dx);
   if(a.handle.includes("s"))height=Math.max(16,height+dy);
   if(a.handle.includes("w")){const next=Math.max(20,width-dx);x+=width-next;width=next;}
   if(a.handle.includes("n")){const next=Math.max(16,height-dy);y+=height-next;height=next;}
  }
  if(a.shape){
   a.item.x=x;a.item.y=y;
   if(a.mode==="resize"){a.item.width=width;a.item.height=height;}
   Object.assign(a.node.style,{left:x+"px",top:y+"px"});
   if(a.mode==="resize")Object.assign(a.node.style,{width:width+"px",height:height+"px"});
  }else{
   a.item.translateX=x;a.item.translateY=y;
   a.node.style.translate=x+"px "+y+"px";
   if(a.mode==="resize"){a.item.width=width;a.item.height=height;a.node.style.width=width+"px";a.node.style.height=height+"px";}
  }
  drawSelection();
 };
 shield.addEventListener("pointerdown",event=>{
  event.preventDefault();event.stopPropagation();
  const handle=event.target.closest?.("[data-studio-handle]")?.dataset.studioHandle;
  let node=getSelectedNode(),item=selectedDecorationId?draft.decorations.find(x=>x.id===selectedDecorationId):(findItem(selectedSelector)||{selector:selectedSelector});
  if(handle&&node){beginManipulation(event,"resize",handle,node,item);return;}
  const target=elementAt(event);if(!target)return;
  const shape=target.closest?.("[data-studio-decoration-id]");
  if(shape){
   const found=draft.decorations.find(x=>x.id===shape.dataset.studioDecorationId);if(!found)return;
   selectedDecorationId=found.id;selectedSelector="";$("studioDecorationControls").hidden=false;$("studioElementControls").hidden=true;
   populateDecorationControls(found);highlightDecoration();drawSelection();
   const liveShape=frame.contentDocument.querySelector('[data-studio-decoration-id="'+CSS.escape(found.id)+'"]');
   beginManipulation(event,"move","",liveShape,found);return;
  }
  if(target.closest?.("#orderModal,.cart-overlay,.product-detail-page"))return;
  const selectable="header,footer,nav,.announcement,.marquee-band,.hero,.why-v2,.contact-v2,h1,h2,h3,h4,p,a,button,img,small,span,b,strong,em,section,article,main,div:not(body)";
  const picked=target.closest?.(selectable);if(!picked||!frame.contentDocument.body.contains(picked))return;
  selectedDecorationId="";selectedSelector=selectorFor(picked);
  $("studioDecorationControls").hidden=true;$("studioElementControls").hidden=false;
  populateControls(picked);highlightSelected();drawSelection();
  const saved=findItem(selectedSelector)||{selector:selectedSelector};
  beginManipulation(event,"move","",picked,saved);
 });
 shield.addEventListener("pointermove",event=>{
  if(!active)return;
  active.lastX=event.clientX;active.lastY=event.clientY;
  if(Math.abs(active.lastX-active.startX)>2||Math.abs(active.lastY-active.startY)>2)active.moved=true;
  if(active.moved)updateItem(active);
 });
 const finish=()=>{
  if(!active)return;
  const a=active;active=null;
  if(a.moved){
   if(a.shape){setStatus("Shape position updated. Click Save draft to keep your changes.");}
   else{
    const idx=draft.elements.findIndex(x=>x.selector===selectedSelector);
    if(idx>=0)draft.elements[idx]=a.item;else draft.elements.push(a.item);
    setStatus("Element moved/resized. Click Save draft to keep your changes.");
   }
  }
  drawSelection();
 };
 shield.addEventListener("pointerup",finish);shield.addEventListener("pointercancel",finish);
 shield.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();});
 const observer=new ResizeObserver(sync);observer.observe(wrap);observer.observe(frame);
 wrap.addEventListener("scroll",sync);window.addEventListener("resize",sync);frame.addEventListener("load",sync);
 requestAnimationFrame(sync);
}
function attachPreviewEditor(){
 const doc=frame.contentDocument;if(!doc?.body)return;
 installStudioClickShield();
 doc.querySelectorAll("style[data-studio-editor-style]").forEach(n=>n.remove());
 const style=doc.createElement("style");style.dataset.studioEditorStyle="true";style.textContent='[data-studio-selected="true"]{outline:3px solid #c9a45c!important;outline-offset:3px!important;cursor:crosshair!important} body{cursor:crosshair}';doc.head.append(style);
 doc.addEventListener("pointerdown",event=>{
  const shape=event.target.closest("[data-studio-decoration-id]");if(!shape)return;
  const item=draft.decorations.find(x=>x.id===shape.dataset.studioDecorationId);if(!item)return;
  event.preventDefault();event.stopPropagation();selectedDecorationId=item.id;selectedSelector="";populateDecorationControls(item);
  const resizing=!!event.target.closest("[data-studio-resize-handle]");
  const sx=event.clientX,sy=event.clientY,ox=Number(item.x)||0,oy=Number(item.y)||0,ow=Number(item.width)||120,oh=Number(item.height)||60;
  const active=shape;
  const move=e=>{
   const dx=e.clientX-sx,dy=e.clientY-sy;
   if(resizing){item.width=Math.max(12,ow+dx);if(item.type!=="line")item.height=Math.max(12,oh+dy);}
   else{item.x=ox+dx;item.y=oy+dy;}
   active.style.left=item.x+"px";active.style.top=item.y+"px";active.style.width=item.width+"px";
   if(item.type!=="line")active.style.height=item.height+"px";
   $("studioDecorationX").value=Math.round(item.x);$("studioDecorationY").value=Math.round(item.y);
   $("studioDecorationWidth").value=Math.round(item.width);$("studioDecorationHeight").value=Math.round(item.height);
  };
  const up=async()=>{doc.removeEventListener("pointermove",move);await saveDraft(false);renderStudioDecorations(doc);};
  doc.addEventListener("pointermove",move);doc.addEventListener("pointerup",up,{once:true});
 },true);
  if(doc.documentElement.dataset.aurkStudioSelectionAttached!=="true"){
  doc.documentElement.dataset.aurkStudioSelectionAttached="true";
  const selectable="header,footer,nav,.announcement,.marquee-band,.hero,.why-v2,.contact-v2,h1,h2,h3,h4,p,a,button,img,small,span,b,strong,em,section,article,main";
  const selectAtPoint=event=>{
   const path=typeof event.composedPath==="function"?event.composedPath():[event.target];
   const target=path.find(node=>node&&node.nodeType===1);if(!target)return;
   if(target.closest("[data-studio-decoration-id]"))return;
   if(target.closest("#orderModal,.cart-overlay,.product-detail-page"))return;
   const node=target.closest(selectable);if(!node||!doc.body.contains(node))return;
   event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
   if(event.type==="click")return;
   selectedDecorationId="";selectedSelector=selectorFor(node);
   $("studioDecorationControls").hidden=true;$("studioElementControls").hidden=false;populateControls(node);highlightSelected();
  };
  doc.defaultView.addEventListener("pointerdown",selectAtPoint,true);
  doc.defaultView.addEventListener("click",selectAtPoint,true);
 }
 doc.addEventListener("dragstart",event=>{
  const section=event.target.closest("main > section[id]");if(!section)return;
  event.dataTransfer.setData("text/aurk-section",section.id);event.dataTransfer.effectAllowed="move";
 },true);
 doc.querySelectorAll("main > section[id]").forEach(section=>{
  section.draggable=true;section.addEventListener("dragover",e=>e.preventDefault());
  section.addEventListener("drop",e=>{
   e.preventDefault();const id=e.dataTransfer.getData("text/aurk-section"),moving=id&&doc.getElementById(id);
   if(!moving||moving===section)return;
   const rect=section.getBoundingClientRect();section.parentElement.insertBefore(moving,e.clientY<rect.top+rect.height/2?section:section.nextElementSibling);
   draft.sectionOrder=[...doc.querySelectorAll("main > section[id]")].map(n=>"#"+CSS.escape(n.id));
   setStatus("Section order changed in preview — save draft to keep it.");
  });
 });
 applyDraftToPreview();
}
function populateControls(node){
 $("studioDecorationControls").hidden=true;$("studioElementControls").hidden=false;
 $("studioSelectorLabel").value=selectedSelector;
 const tag=node.tagName,saved=findItem(selectedSelector)||{},computed=getComputedStyle(node);
 $("studioTextWrap").hidden=!["H1","H2","H3","H4","P","A","BUTTON","SMALL","SPAN","B","STRONG","EM","LI"].includes(tag);
 $("studioLinkWrap").hidden=tag!=="A";$("studioImageWrap").hidden=tag!=="IMG";
 $("studioText").value=$("studioTextWrap").hidden?"":node.textContent.trim();
 $("studioHref").value=tag==="A"?(node.getAttribute("href")||""):"";
 $("studioImage").value=tag==="IMG"?(node.getAttribute("src")||""):"";
 $("studioImageAlt").value=tag==="IMG"?(saved.alt??node.alt??""):"";
 $("studioObjectFit").value=saved.objectFit||"";
 selectedBaseline={
  color:toHex(computed.color),background:toHex(computed.backgroundColor),
  fontSize:parseFloat(computed.fontSize)||"",fontFamily:computed.fontFamily.split(",")[0].replace(/['"]/g,""),
  fontWeight:computed.fontWeight,textAlign:computed.textAlign,borderColor:toHex(computed.borderColor),
  opacity:Number(computed.opacity)||1,fontStyle:computed.fontStyle,textDecoration:computed.textDecorationLine||computed.textDecoration,
  letterSpacing:parseFloat(computed.letterSpacing)||0,lineHeight:computed.lineHeight==="normal"?"":parseFloat(computed.lineHeight)||"",
  width:parseFloat(computed.width)||"",height:parseFloat(computed.height)||"",maxWidth:parseFloat(computed.maxWidth)||"",
  padding:parseFloat(computed.paddingTop)||0,radius:parseFloat(computed.borderTopLeftRadius)||0,borderWidth:parseFloat(computed.borderTopWidth)||0
 };
 $("studioColor").value=saved.color||selectedBaseline.color||"#171717";
 $("studioBackground").value=saved.background||selectedBaseline.background||"#ffffff";
 $("studioFontSize").value=saved.fontSize??selectedBaseline.fontSize??"";
 $("studioFontFamily").value=saved.fontFamily||selectedBaseline.fontFamily||"";
 $("studioFontWeight").value=saved.fontWeight||"";
 $("studioTextAlign").value=saved.textAlign||"";
 $("studioBorderColor").value=saved.borderColor||selectedBaseline.borderColor||"#c9a45c";
 $("studioWidth").value=saved.width??"";$("studioHeight").value=saved.height??"";$("studioMaxWidth").value=saved.maxWidth??"";
 $("studioPadding").value=saved.padding??"";$("studioRadius").value=saved.radius??"";$("studioBorderWidth").value=saved.borderWidth??"";
 $("studioOpacity").value=saved.opacity??selectedBaseline.opacity;$("studioOpacityValue").textContent=Math.round(Number($("studioOpacity").value)*100)+"%";
 $("studioLetterSpacing").value=saved.letterSpacing??"";$("studioLineHeight").value=saved.lineHeight??"";
 $("studioFontStyle").value=saved.fontStyle||"";$("studioTextDecoration").value=saved.textDecoration||"";
 $("studioBackgroundImage").value=saved.backgroundImage||"";$("studioBackgroundSize").value=saved.backgroundSize||"";$("studioBackgroundPosition").value=saved.backgroundPosition||"";
 $("studioBackgroundMode").value=saved.backgroundMode||((saved.backgroundImage||saved.backgroundCss)?"image":"solid");
 $("studioElementGradientStart").value=saved.gradientStart||"#171717";$("studioElementGradientEnd").value=saved.gradientEnd||"#c9a45c";$("studioElementGradientAngle").value=String(saved.gradientAngle??135);
 $("studioBackgroundOverlay").value=Math.round((saved.backgroundOverlay||0)*100);$("studioOverlayValue").textContent=$("studioBackgroundOverlay").value+"%";
 $("studioBackdropBlur").value=saved.backdropBlur??0;$("studioBackdropBlurValue").textContent=$("studioBackdropBlur").value+"px";
 $("studioShadowBlur").value=saved.shadowBlur??0;$("studioShadowColor").value=saved.shadowColor||"#000000";
 $("studioMobileFontSize").value=saved.mobileFontSize??"";$("studioMobilePadding").value=saved.mobilePadding??"";$("studioMobileImagePosition").value=saved.mobileImagePosition||"";$("studioMobileHidden").checked=!!saved.mobileHidden;
 $("studioHidden").checked=!!saved.hidden||node.hidden;
 $("studioMoveUp").disabled=!node.matches("main > section[id]")||!node.previousElementSibling;
 $("studioMoveDown").disabled=!node.matches("main > section[id]")||!node.nextElementSibling;
}
function toHex(value){const match=String(value).match(/rgba?\(([^)]+)\)/);if(!match)return null;const parts=match[1].split(",").map(x=>x.trim());if(parts.length>3&&Number(parts[3])===0)return null;const nums=parts.slice(0,3).map(Number);return nums.length===3?"#"+nums.map(x=>Math.max(0,Math.min(255,x)).toString(16).padStart(2,"0")).join(""):null;}
function currentPatch(){
 const node=frame.contentDocument?.querySelector(selectedSelector);if(!node)return null;
 const tag=node.tagName,item={...(findItem(selectedSelector)||{}),selector:selectedSelector};
 if(!$("studioTextWrap").hidden)item.text=$("studioText").value;
 if(tag==="A")item.href=$("studioHref").value.trim();
 if(tag==="IMG"){item.src=$("studioImage").value.trim();item.alt=$("studioImageAlt").value.trim();const fit=$("studioObjectFit").value;if(fit)item.objectFit=fit;else delete item.objectFit;}
 const setNumber=(id,key,min,max)=>{const raw=$(id).value.trim();if(!raw){delete item[key];return;}const n=Number(raw);if(Number.isFinite(n)&&n>=min&&n<=max)item[key]=n;};
 const color=$("studioColor").value,bg=$("studioBackground").value;
 if(color===selectedBaseline.color)delete item.color;else item.color=color;
 if(bg===selectedBaseline.background)delete item.background;else item.background=bg;
 const size=$("studioFontSize").value.trim();if(size&&Number(size)>=8&&Number(size)<=400)item.fontSize=Number(size);else delete item.fontSize;
 const family=$("studioFontFamily").value.trim();if(family&&family!==selectedBaseline.fontFamily)item.fontFamily=family;else if(!family||family===selectedBaseline.fontFamily)delete item.fontFamily;
 const weight=$("studioFontWeight").value;if(weight)item.fontWeight=weight;else delete item.fontWeight;
 const align=$("studioTextAlign").value;if(align)item.textAlign=align;else delete item.textAlign;
 const border=$("studioBorderColor").value;if(border===selectedBaseline.borderColor)delete item.borderColor;else item.borderColor=border;
 setNumber("studioWidth","width",1,4000);setNumber("studioHeight","height",1,4000);setNumber("studioMaxWidth","maxWidth",1,4000);
 setNumber("studioPadding","padding",0,300);setNumber("studioRadius","radius",0,300);setNumber("studioBorderWidth","borderWidth",0,40);
 setNumber("studioLetterSpacing","letterSpacing",-10,40);setNumber("studioLineHeight","lineHeight",.7,4);
 item.opacity=Math.max(0,Math.min(1,Number($("studioOpacity").value)));
 const fontStyle=$("studioFontStyle").value;if(fontStyle)item.fontStyle=fontStyle;else delete item.fontStyle;
 const decoration=$("studioTextDecoration").value;if(decoration)item.textDecoration=decoration;else delete item.textDecoration;
 const bgImage=$("studioBackgroundImage").value.trim(),bgMode=$("studioBackgroundMode").value;
 item.backgroundMode=bgMode;
 if(bgMode==="image"&&bgImage&&/^https:\/\//i.test(bgImage)){item.backgroundImage=bgImage;item.backgroundCss="url("+JSON.stringify(bgImage)+")";}
 else if(bgMode==="gradient"){delete item.backgroundImage;item.backgroundCss="linear-gradient("+Number($("studioElementGradientAngle").value)+"deg, "+$("studioElementGradientStart").value+", "+$("studioElementGradientEnd").value+")";}
 else {delete item.backgroundImage;item.backgroundCss="none";}
 item.gradientStart=$("studioElementGradientStart").value;item.gradientEnd=$("studioElementGradientEnd").value;item.gradientAngle=Number($("studioElementGradientAngle").value);
 item.backgroundOverlay=Number($("studioBackgroundOverlay").value)/100;item.backdropBlur=Number($("studioBackdropBlur").value);
 item.shadowBlur=Number($("studioShadowBlur").value);item.shadowColor=$("studioShadowColor").value;
 const bgSize=$("studioBackgroundSize").value;if(bgSize)item.backgroundSize=bgSize;else delete item.backgroundSize;
 const bgPosition=$("studioBackgroundPosition").value;if(bgPosition)item.backgroundPosition=bgPosition;else delete item.backgroundPosition;
 if(studioUploadedFontUrl&&family===studioUploadedFontFamily)item.fontUrl=studioUploadedFontUrl;
 const mobileSize=$("studioMobileFontSize").value.trim();if(mobileSize&&Number(mobileSize)>=8&&Number(mobileSize)<=200)item.mobileFontSize=Number(mobileSize);else delete item.mobileFontSize;
 setNumber("studioMobilePadding","mobilePadding",0,200);
 const mobilePosition=$("studioMobileImagePosition").value;if(mobilePosition)item.mobileImagePosition=mobilePosition;else delete item.mobileImagePosition;
 item.mobileHidden=$("studioMobileHidden").checked;
 item.hidden=$("studioHidden").checked;return item;
}
async function applyCurrent(){
 if(!selectedSelector){setStatus("Select an element in the preview first.",true);return;}
 const item=currentPatch();if(!item){setStatus("Could not apply this change. Select the element again.",true);return;}
 const index=draft.elements.findIndex(x=>x.selector===selectedSelector);
 if(index>=0)draft.elements[index]=item;else draft.elements.push(item);
 applyItem(frame.contentDocument,item);applyResponsiveOverrides(frame.contentDocument);highlightSelected();
 await saveDraft(false);
}
async function resetCurrent(){
 if(!selectedSelector)return;
 draft.elements=draft.elements.filter(x=>x.selector!==selectedSelector);
 selectedSelector="";await saveDraft(false);
 const home=studioPages.find(p=>p.slug==="home");
 frame.src="index.html?page=home&pageId="+encodeURIComponent(home?.id||"")+"&studioPreview=1&refresh="+Date.now();
 $("studioSelectorLabel").value="";setStatus("Element reset and saved to the homepage draft.");
}
async function loadStudio(){
 const withTimeout=(promise,label)=>Promise.race([promise,new Promise((_,reject)=>setTimeout(()=>reject(new Error(label+" timed out. Please refresh the page; if it continues, check the admin connection.")),15000))]);
 try{
  setStatus("Connecting to your secure admin session…");
  const sessionResult=await withTimeout(supabase.auth.getSession(),"Admin session check");
  const session=sessionResult?.data?.session;
  if(!session){setStatus("Please sign in to the admin panel first.",true);return;}
  setStatus("Checking Website Studio permissions…");
  const roleResult=await withTimeout(supabase.rpc("current_staff_role"),"Permission check");
  const {data:role,error:roleError}=roleResult;
  if(roleError||role!=="owner"){setStatus("Website Studio is available to the Owner account only.",true);document.querySelector('[data-view="website-studio"]')?.remove();return;}
  setStatus("Loading your saved website design…");
  const settingsResult=await withTimeout(supabase.from("site_studio_settings").select("*").eq("id","homepage").maybeSingle(),"Website design data");
  const {data,error}=settingsResult;
  if(error)throw new Error("Studio database setup issue: "+error.message);
  draft=normalize(data?.draft_content||emptyDraft());homepageVisualDraft=normalize(draft);renderStudioLayers();
  $("studioThemePreset").value=draft.theme.preset||"original";$("studioThemeGold").value=draft.theme.gold||"#c9a45c";$("studioThemePaper").value=draft.theme.paper||"#f7f5f0";$("studioThemeInk").value=draft.theme.ink||"#11110f";$("studioThemePattern").value=draft.theme.pattern||"none";$("studioThemePatternOpacity").value=draft.theme.patternOpacity??14;$("studioThemePatternValue").textContent=$("studioThemePatternOpacity").value+"%";$("studioGradientStart").value=draft.theme.gradientStart||"#171717";$("studioGradientEnd").value=draft.theme.gradientEnd||"#c9a45c";$("studioGradientAngle").value=String(draft.theme.gradientAngle??135);$("studioGradientOpacity").value=draft.theme.gradientOpacity??100;$("studioGradientOpacityValue").textContent=$("studioGradientOpacity").value+"%";$("studioGradientEnabled").checked=!!draft.theme.gradientEnabled;$("studioVisualEffect").value=draft.theme.visualEffect||"none";$("studioAnimation").value=draft.theme.animation||"none";$("studioImageDarkness").value=draft.theme.imageDarkness??0;$("studioImageDarknessValue").textContent=$("studioImageDarkness").value+"%";renderStudioSavedPalette();updateStudioGradientPreview();updateThemePatternPreview();
  $("studioLastPublished").textContent="Published version: "+(data?.published_at?new Date(data.published_at).toLocaleString():"Not published yet");
  const visualEditor=$("studioVisualEditor"),quickNav=document.querySelector(".studio-quick-nav");if(visualEditor&&quickNav&&quickNav.parentElement!==visualEditor)visualEditor.prepend(quickNav);
  if(frame.contentDocument?.readyState==="complete")attachPreviewEditor();
  setStatus(data?.updated_at?"Website Studio ready. Select an element in the preview to begin.":"Website Studio ready. Your first draft has not been saved yet.");
  // Heavy secondary panels are loaded only when opened, keeping the editor startup fast.
  let versionsLoaded=false;
  // Reuse the quickNav reference declared earlier in loadStudio().
  // Load all page targets as soon as Website Studio starts so the Visual Editor
  // never remains stuck with the static Homepage-only placeholder.
  await initPageBuilder();
  quickNav?.addEventListener("click",event=>{
   const link=event.target.closest("a");if(!link)return;
   const target=link.dataset.studioPage||link.getAttribute("href")||"";
   if((target==="studioPagesPanel"||target==="#studioPagesPanel")&&!pageBuilderInitialized){
    pageMessage("Loading page builder…");
    initPageBuilder().catch(error=>{pageBuilderInitialized=false;pageMessage("Page builder could not load: "+(error?.message||"Please retry."),true);});
   }
   if((target==="studioVersionHistory"||target==="#studioVersionHistory")&&!versionsLoaded){
    versionsLoaded=true;
    $("studioVersions").textContent="Loading version history…";
    loadVersions().catch(error=>{versionsLoaded=false;const host=$("studioVersions");if(host)host.textContent="Version history unavailable: "+(error?.message||"Please retry.");});
   }
  });
 }catch(error){
  console.error("Website Studio initialization failed:",error);
  setStatus("Website Studio could not finish loading: "+(error?.message||"Unknown error"),true);
 }
}
async function saveDraft(publish=false){
 if(selectedSelector){const pending=currentPatch();if(pending){const index=draft.elements.findIndex(item=>item.selector===selectedSelector);if(index>=0)draft.elements[index]=pending;else draft.elements.push(pending);applyItem(frame.contentDocument,pending);}}
 const button=publish?$("studioPublish"):$("studioSaveDraft");if(button)button.disabled=true;setStatus(publish?"Publishing page design…":"Saving page design…");
 try{
 const user=(await supabase.auth.getUser()).data.user;
 const isCustomPage=activeVisualTarget.type==="custom"&&activeStudioPage;
 if(activeVisualTarget.type==="product"){
  const now=new Date().toISOString();
  const {data:existing,error:lookupError}=await supabase.from("site_studio_settings").select("id").eq("id","product-detail").maybeSingle();
  if(lookupError){if(button)button.disabled=false;setStatus("Could not check product detail draft: "+lookupError.message,true);return;}
  const write=existing
   ?await supabase.from("site_studio_settings").update({draft_content:draft,updated_at:now,updated_by:user?.id,...(publish?{published_content:draft,published_at:now}:{})}).eq("id","product-detail")
   :await supabase.from("site_studio_settings").insert({id:"product-detail",draft_content:draft,published_content:publish?draft:{},updated_at:now,updated_by:user?.id,...(publish?{published_at:now}:{})});
  if(write.error){if(button)button.disabled=false;setStatus("Could not save product detail design: "+write.error.message,true);return;}
  if(publish){
   const {error:publishError}=await supabase.from("site_studio_published").upsert({id:"product-detail",content:draft,published_at:now,published_by:user?.id},{onConflict:"id"});
   if(publishError){if(button)button.disabled=false;setStatus("Draft saved, but product detail publishing failed: "+publishError.message,true);return;}
   setStatus("Product detail design published for all scooter models.");
  }else setStatus("Product detail design saved. Publish to make it live on all scooter detail pages.");
 }else if(isCustomPage){
  const visualContent={...pageDraft,visual:draft},now=new Date().toISOString();
  const {data:updated,error}=await supabase.from("site_studio_page_drafts").update({draft_content:visualContent,updated_by:user?.id,updated_at:now}).eq("id",activeStudioPage.id).select("*").single();
  if(error){if(button)button.disabled=false;setStatus("Could not save this page design: "+error.message,true);return;}
  activeStudioPage={...activeStudioPage,...updated};studioPages=studioPages.map(p=>p.id===activeStudioPage.id?activeStudioPage:p);
  if(publish){
   const published={id:activeStudioPage.id,slug:activeStudioPage.draft_slug||activeStudioPage.slug,title:activeStudioPage.draft_title||activeStudioPage.title,published_content:visualContent,status:"published",show_in_nav:activeStudioPage.draft_show_in_nav??activeStudioPage.show_in_nav,nav_order:activeStudioPage.draft_nav_order??activeStudioPage.nav_order,meta_description:activeStudioPage.draft_meta_description,meta_title:activeStudioPage.draft_meta_title,meta_keywords:activeStudioPage.draft_meta_keywords,og_image_url:activeStudioPage.draft_og_image_url,published_at:now};
   const {error:publishError}=await supabase.from("site_studio_pages").upsert(published,{onConflict:"id"});
   if(publishError){if(button)button.disabled=false;setStatus("Draft saved, but publishing failed: "+publishError.message,true);return;}
   activeStudioPage={...activeStudioPage,...published};studioPages=studioPages.map(p=>p.id===activeStudioPage.id?activeStudioPage:p);
   setStatus("Page design published successfully. Your changes are live.");
  }else setStatus("Page design saved as a private draft. Publish when you are ready.");
 }else{
  const payload={id:"homepage",draft_content:draft,updated_at:new Date().toISOString(),updated_by:user?.id};
  if(publish)payload.published_at=new Date().toISOString();
  const {error:saveError}=await supabase.from("site_studio_settings").upsert(payload,{onConflict:"id"});
  if(saveError){if(button)button.disabled=false;setStatus("Could not save draft: "+saveError.message,true);return;}
  homepageVisualDraft=normalize(draft);
  if(publish){
   const {error:publishError}=await supabase.from("site_studio_published").upsert({id:"homepage",content:draft,published_at:payload.published_at,published_by:user?.id},{onConflict:"id"});
   if(publishError){if(button)button.disabled=false;setStatus("Draft saved, but publishing failed: "+publishError.message,true);return;}
  }
  await supabase.from("site_studio_versions").insert({version_label:(publish?"Published":"Draft saved")+" — "+new Date().toLocaleString(),content:draft,created_by:user?.id});
  if(publish){$("studioLastPublished").textContent="Published version: "+new Date(payload.published_at).toLocaleString();setStatus("Published successfully. Your changes are now live.");}
  else setStatus("Draft saved. Visitors will not see it until you publish.");
  await loadVersions();
 }
 if(button)button.disabled=false;
 }catch(error){
  console.error("Website Studio save failed:",error);
  setStatus((publish?"Publishing":"Saving")+" failed: "+(error?.message||"Please try again."),true);
 }finally{
  if(button)button.disabled=false;
 }
}
async function loadVersions(){
 const host=$("studioVersions");if(!host)return;
 const {data,error}=await supabase.from("site_studio_versions").select("id,version_label,created_at,content").order("created_at",{ascending:false}).limit(12);
 if(error){host.textContent="Version history unavailable: "+error.message;return;}
 versions=data||[];host.innerHTML="";
 if(!versions.length){host.textContent="No saved versions yet.";return;}
 versions.forEach(v=>{const label=document.createElement("label");label.className="studio-version-option";const radio=document.createElement("input");radio.type="radio";radio.name="studioVersion";radio.value=v.id;radio.addEventListener("change",()=>{selectedVersion=v; $("studioRestoreVersion").disabled=false;});const text=document.createElement("span");text.textContent=v.version_label;label.append(radio,text);host.append(label);});
}

let studioUploadedFontUrl="",studioUploadedFontFamily="";
function setAssetMessage(message,error=false){const el=$("studioAssetMessage");if(el){el.textContent=message;el.classList.toggle("is-error",error);}}
async function uploadStudioAsset(file,kind){if(!file){setAssetMessage("Choose a file first.",true);return;}const isFont=kind==="font";const allowed=isFont?/\.(woff2?|ttf|otf)$/i.test(file.name):/^image\/(png|jpeg|webp)$/.test(file.type);if(!allowed){setAssetMessage(isFont?"Use WOFF, WOFF2, TTF or OTF font files.":"Use PNG, JPG or WebP images.",true);return;}if(file.size>(isFont?8:15)*1024*1024){setAssetMessage("File is too large. Maximum size: "+(isFont?8:15)+" MB.",true);return;}const button=$(isFont?"studioUploadFontBtn":"studioUploadImageBtn");button.disabled=true;setAssetMessage("Uploading "+file.name+"…");try{const safe=file.name.toLowerCase().replace(/[^a-z0-9._-]+/g,"-").slice(-90);const path="studio-uploads/"+crypto.randomUUID()+"-"+safe;const ext=file.name.split(".").pop().toLowerCase();const mime=file.type||(isFont?({woff2:"font/woff2",woff:"font/woff",ttf:"font/ttf",otf:"font/otf"}[ext]||"application/font-woff"):({png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp"}[ext]||"application/octet-stream"));const {data,error}=await supabase.storage.from("website-images").upload(path,file,{cacheControl:"31536000",upsert:false,contentType:mime});if(error)throw error;const publicData=supabase.storage.from("website-images").getPublicUrl(data.path).data;$("studioAssetUrl").value=publicData.publicUrl;if(isFont){studioUploadedFontUrl=publicData.publicUrl;$("studioUseFont").disabled=false;$("studioUseImage").disabled=true;}else{$("studioUseImage").disabled=false;$("studioUseFont").disabled=true;} $("studioCopyAsset").disabled=false;setAssetMessage("Uploaded successfully. Apply this file to your selected element.");}catch(error){setAssetMessage("Upload failed: "+(error.message||"Please try again."),true);}finally{button.disabled=false;}}
$("studioUploadImageBtn")?.addEventListener("click",()=>uploadStudioAsset($("studioImageUpload").files[0],"image"));
$("studioSelectedImageUploadBtn")?.addEventListener("click",()=>$("studioSelectedImageFile").click());
$("studioSelectedImageFile")?.addEventListener("change",async event=>{
 const file=event.target.files?.[0];if(!file)return;
 if(!selectedSelector||frame.contentDocument?.querySelector(selectedSelector)?.tagName!=="IMG"){
  $("studioSelectedImageUploadStatus").textContent="Select an image in the preview first.";event.target.value="";return;
 }
 const button=$("studioSelectedImageUploadBtn");button.disabled=true;
 $("studioSelectedImageUploadStatus").textContent="Uploading…";
 await uploadStudioAsset(file,"image");
 const uploadedUrl=$("studioAssetUrl").value;
 if(uploadedUrl&&uploadedUrl.startsWith("https://")){
  $("studioImage").value=uploadedUrl;applyCurrent();
  $("studioSelectedImageUploadStatus").textContent="Uploaded and applied. Save draft to keep it.";
 }else{$("studioSelectedImageUploadStatus").textContent="Upload failed. Please try again.";}
 button.disabled=false;event.target.value="";
});
$("studioUploadFontBtn")?.addEventListener("click",()=>uploadStudioAsset($("studioFontUpload").files[0],"font"));
$("studioUseImage")?.addEventListener("click",()=>{if(!selectedSelector){setAssetMessage("Select an image element in the preview first.",true);return;}const node=frame.contentDocument?.querySelector(selectedSelector);if(!node||node.tagName!=="IMG"){$("studioImage").value=$("studioAssetUrl").value;setAssetMessage("URL placed in the image field. Select an image element to apply it.");return;}$("studioImage").value=$("studioAssetUrl").value;applyCurrent();});
$("studioUseFont")?.addEventListener("click",()=>{if(!selectedSelector){setAssetMessage("Select a text element in the preview first.",true);return;}const family=prompt("Enter a name for this custom font:","AURK Custom Font");if(!family?.trim())return;$("studioFontFamily").value=family.trim();studioUploadedFontUrl=$("studioAssetUrl").value;studioUploadedFontFamily=family.trim();applyCurrent();setAssetMessage("Custom font applied. Save your draft to keep it.");});
$("studioCopyAsset")?.addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("studioAssetUrl").value);setAssetMessage("Asset URL copied.");}catch{setAssetMessage("Select and copy the URL from the field above.");}});
function updateThemePatternPreview(){const preview=$("studioThemePatternPreview");if(!preview)return;const theme={gold:$("studioThemeGold").value,pattern:$("studioThemePattern").value,patternOpacity:Number($("studioThemePatternOpacity").value)};preview.style.backgroundColor=$("studioThemePaper").value;preview.style.backgroundImage=themePatternImage(theme);preview.style.backgroundSize=theme.pattern==="dots"?"18px 18px":theme.pattern==="grid"?"24px 24px":"auto";preview.style.color=$("studioThemeInk").value;}
function studioGradientCss(theme){const a=theme.gradientStart||"#171717",b=theme.gradientEnd||"#c9a45c",angle=Number(theme.gradientAngle??135),strength=Math.max(0,Math.min(100,Number(theme.gradientOpacity??100)));const paper=theme.paper||"#f7f5f0";return "linear-gradient("+angle+"deg, color-mix(in srgb, "+a+" "+strength+"%, "+paper+"), color-mix(in srgb, "+b+" "+strength+"%, "+paper+"))";}
function updateStudioGradientPreview(){const preview=$("studioGradientPreview");if(!preview)return;const theme={gradientStart:$("studioGradientStart").value,gradientEnd:$("studioGradientEnd").value,gradientAngle:Number($("studioGradientAngle").value),gradientOpacity:Number($("studioGradientOpacity").value),paper:$("studioThemePaper").value};preview.style.backgroundImage=studioGradientCss(theme);}
function renderStudioSavedPalette(){const host=$("studioSavedPaletteItems");if(!host)return;host.innerHTML="";const colors=Array.isArray(draft.theme?.savedColors)?draft.theme.savedColors:[];if(!colors.length){const empty=document.createElement("span");empty.className="studio-palette-empty";empty.textContent="Your saved brand colours will appear here.";host.append(empty);return;}colors.forEach(color=>{const button=document.createElement("button");button.type="button";button.className="studio-palette-swatch";button.style.backgroundColor=color;button.title=color+" — click to use as gradient start";button.setAttribute("aria-label","Use saved colour "+color);button.addEventListener("click",()=>{$("studioGradientStart").value=color;updateStudioGradientPreview();});host.append(button);});}
["studioThemeGold","studioThemePaper","studioThemeInk","studioThemePattern","studioThemePatternOpacity"].forEach(id=>$(id)?.addEventListener("input",()=>{$("studioThemePatternValue").textContent=$("studioThemePatternOpacity").value+"%";updateThemePatternPreview();}));
function readStudioTheme(){return {preset:$("studioThemePreset")?.value||"original",gold:$("studioThemeGold").value,paper:$("studioThemePaper").value,ink:$("studioThemeInk").value,pattern:$("studioThemePattern").value,patternOpacity:Number($("studioThemePatternOpacity").value),gradientStart:$("studioGradientStart").value,gradientEnd:$("studioGradientEnd").value,gradientAngle:Number($("studioGradientAngle").value),gradientOpacity:Number($("studioGradientOpacity").value),gradientEnabled:$("studioGradientEnabled").checked,visualEffect:$("studioVisualEffect")?.value||"none",animation:$("studioAnimation")?.value||"none",imageDarkness:Number($("studioImageDarkness")?.value||0),savedColors:Array.isArray(draft.theme?.savedColors)?draft.theme.savedColors:[],sectionStyles:draft.theme?.sectionStyles||{}};}
["studioGradientStart","studioGradientEnd","studioGradientAngle","studioGradientOpacity","studioGradientEnabled","studioThemePaper"].forEach(id=>$(id)?.addEventListener("input",()=>{$("studioGradientOpacityValue").textContent=$("studioGradientOpacity").value+"%";updateStudioGradientPreview();}));
$("studioSavePaletteColor")?.addEventListener("click",()=>{const color=$("studioGradientStart").value.toLowerCase();draft.theme=draft.theme||{};const saved=Array.isArray(draft.theme.savedColors)?draft.theme.savedColors:[];if(saved.includes(color)){setStatus("That brand colour is already saved.");return;}draft.theme.savedColors=[...saved,color].slice(-16);renderStudioSavedPalette();setStatus("Brand colour saved to your palette. Save draft to keep it.");});
$("studioApplyGradient")?.addEventListener("click",()=>{$("studioGradientEnabled").checked=true;draft.theme={...draft.theme,...readStudioTheme(),gradientEnabled:true};applyThemeToPreview();setStatus("Custom gradient applied to preview. Save draft to keep it.");});
function chooseStudioPreset(id){
 const preset=STUDIO_THEME_PRESETS[id];if(!preset)return;
 $("studioThemeGold").value=preset.gold;$("studioThemePaper").value=preset.paper;$("studioThemeInk").value=preset.ink;
 $("studioGradientStart").value=preset.dark;$("studioGradientEnd").value=preset.dark2;$("studioGradientEnabled").checked=false;
 draft.theme={...draft.theme,...readStudioTheme(),preset:id,gold:preset.gold,paper:preset.paper,ink:preset.ink,gradientStart:preset.dark,gradientEnd:preset.dark2,gradientEnabled:false};
 updateStudioGradientPreview();updateThemePatternPreview();applyThemeToPreview();
 setStatus(preset.label+" preview applied. Save draft, then publish when ready.");
}
["studioVisualEffect","studioAnimation","studioImageDarkness"].forEach(id=>$(id)?.addEventListener("input",()=>{if(id==="studioImageDarkness")$("studioImageDarknessValue").textContent=$("studioImageDarkness").value+"%";draft.theme={...draft.theme,...readStudioTheme()};applyThemeToPreview();}));
$("studioThemePreset")?.addEventListener("change",event=>chooseStudioPreset(event.target.value));
$("studioThemePreviewFrame")?.addEventListener("load",()=>{applyThemeToPreview();});
$("studioThemePreviewRefresh")?.addEventListener("click",()=>{const preview=$("studioThemePreviewFrame");if(preview){preview.src="index.html?page=home&studioPreview=1&refresh="+Date.now();}});
function activateStudioThemeTab(key){
 const panel=$("studioThemePanel");if(!panel)return;
 const tabs=panel.querySelectorAll("[data-theme-tab]"),pages=panel.querySelectorAll("[data-theme-page]");
 if(!Array.from(tabs).some(tab=>tab.dataset.themeTab===key))key=tabs[0]?.dataset.themeTab||"";
 tabs.forEach(tab=>{const active=tab.dataset.themeTab===key;tab.classList.toggle("is-active",active);tab.setAttribute("aria-selected",String(active));tab.tabIndex=active?0:-1;});
 pages.forEach(page=>{const active=page.dataset.themePage===key;page.classList.toggle("is-active",active);page.hidden=!active;page.style.display=active?"block":"none";});
}
function activateStudioVisualTab(key){
 const editor=$("studioVisualEditor");if(!editor)return;
 const tabs=editor.querySelectorAll("[data-visual-tab]"),pages=editor.querySelectorAll("[data-visual-page]");
 if(!Array.from(tabs).some(tab=>tab.dataset.visualTab===key))key=tabs[0]?.dataset.visualTab||"edit";
 tabs.forEach(tab=>{const active=tab.dataset.visualTab===key;tab.classList.toggle("is-active",active);tab.setAttribute("aria-selected",String(active));tab.tabIndex=active?0:-1;});
 pages.forEach(page=>{const active=page.dataset.visualPage===key;page.classList.toggle("is-active",active);page.hidden=!active;});
}
const studioVisualEditorPanel=$("studioVisualEditor");
if(studioVisualEditorPanel){
 studioVisualEditorPanel.addEventListener("click",event=>{const tab=event.target.closest("[data-visual-tab]");if(tab&&studioVisualEditorPanel.contains(tab))activateStudioVisualTab(tab.dataset.visualTab);});
 activateStudioVisualTab(studioVisualEditorPanel.querySelector("[data-visual-tab].is-active")?.dataset.visualTab||"edit");
}
const studioThemePanel=$("studioThemePanel");
if(studioThemePanel){
 studioThemePanel.addEventListener("click",event=>{const tab=event.target.closest("[data-theme-tab]");if(tab&&studioThemePanel.contains(tab))activateStudioThemeTab(tab.dataset.themeTab);});
 activateStudioThemeTab(studioThemePanel.querySelector("[data-theme-tab].is-active")?.dataset.themeTab||studioThemePanel.querySelector("[data-theme-tab]")?.dataset.themeTab||"");
}


$("studioApplyTheme")?.addEventListener("click",()=>{draft.theme={...draft.theme,...readStudioTheme()};applyThemeToPreview();applyStudioPreset(frame.contentDocument,draft.theme);setStatus("Brand colours, gradient and shape pattern applied to preview. Save draft to keep them.");});

$("studioApplySectionStyle")?.addEventListener("click",()=>{const key=$("studioSectionTarget").value;draft.theme={...draft.theme,sectionStyles:{...(draft.theme.sectionStyles||{}),[key]:{effect:$("studioSectionEffect").value,animation:$("studioSectionAnimation").value}}};applyThemeToPreview();setStatus("Section style applied to preview. Save draft, then publish when ready.");});$("studioSectionTarget")?.addEventListener("change",()=>{const v=draft.theme.sectionStyles?.[$("studioSectionTarget").value]||{};$("studioSectionEffect").value=v.effect||"none";$("studioSectionAnimation").value=v.animation||"none";});
document.querySelectorAll("[data-studio-shape]").forEach(button=>button.addEventListener("click",()=>addStudioDecoration(button.dataset.studioShape)));
document.querySelectorAll("[data-studio-text]").forEach(button=>button.addEventListener("click",()=>addStudioDecoration("text")));
["studioDecorationText","studioDecorationFont","studioDecorationFontSize","studioDecorationTextColor","studioDecorationWeight","studioDecorationFontStyle","studioDecorationAlign","studioDecorationShadowBlur","studioDecorationRotation"].forEach(id=>$(id)?.addEventListener("input",updateStudioDecoration));
$("studioUpdateDecoration")?.addEventListener("click",async()=>{updateStudioDecoration();await saveDraft(false);});
$("studioDeleteDecoration")?.addEventListener("click",deleteStudioDecoration);
$("studioClearMultiSelect")?.addEventListener("click",()=>{selectedDecorationIds=[];renderStudioLayers();});
document.querySelectorAll("[data-studio-align]").forEach(button=>button.addEventListener("click",()=>alignStudioObjects(button.dataset.studioAlign)));
$("studioDistributeHorizontal")?.addEventListener("click",()=>distributeStudioObjects("horizontal"));
$("studioDistributeVertical")?.addEventListener("click",()=>distributeStudioObjects("vertical"));
$("studioSnapGrid")?.addEventListener("change",event=>{studioSnapToGrid=event.target.checked;setStatus(studioSnapToGrid?"Snap to grid enabled (10px).":"Snap to grid disabled.");});
$("studioDecorationType")?.addEventListener("change",updateStudioDecoration);
["studioDecorationX","studioDecorationY","studioDecorationWidth","studioDecorationHeight","studioDecorationFill","studioDecorationBorder","studioDecorationBorderWidth","studioDecorationRadius","studioDecorationOpacity"].forEach(id=>$(id)?.addEventListener("input",()=>{if(id==="studioDecorationOpacity")$("studioDecorationOpacityValue").textContent=Math.round(Number($(id).value)*100)+"%";updateStudioDecoration();}));
["studioBackgroundOverlay","studioBackdropBlur"].forEach(id=>$(id)?.addEventListener("input",()=>{const overlay=$("studioBackgroundOverlay").value; $("studioOverlayValue").textContent=overlay+"%";$("studioBackdropBlurValue").textContent=$("studioBackdropBlur").value+"px";}));
$("studioApply")?.addEventListener("click",applyCurrent);
$("studioResetElement")?.addEventListener("click",resetCurrent);
$("studioSaveDraft")?.addEventListener("click",()=>saveDraft(false));
$("studioPublish")?.addEventListener("click",()=>{if(confirm("Publish the current Website Studio draft to the live AUR-K EV website?"))saveDraft(true);});
$("studioRefreshPreview")?.addEventListener("click",()=>{if(activeVisualTarget.type==="product"&&activeVisualTarget.productId)frame.src="index.html?product="+encodeURIComponent(activeVisualTarget.productId)+"&studioPreview=1&studioTarget=product-detail&refresh="+Date.now();else if(activeStudioPage)loadStudioPagePreview();else frame.src="index.html?page=home&studioPreview=1&refresh="+Date.now();});
$("studioRestoreVersion")?.addEventListener("click",()=>{if(!selectedVersion)return;draft=normalize(selectedVersion.content);selectedSelector="";frame.src="index.html?page=home&pageId="+encodeURIComponent(studioPages.find(p=>p.slug==="home")?.id||"")+"&studioPreview=1&refresh="+Date.now();setStatus("Version restored into the editor. Save draft to keep it.");});
$("studioMoveUp")?.addEventListener("click",()=>moveSection(-1));
$("studioMoveDown")?.addEventListener("click",()=>moveSection(1));
function moveSection(direction){
 const doc=frame.contentDocument,node=doc?.querySelector(selectedSelector);if(!node||!node.matches("main > section[id]"))return;
 const sibling=direction<0?node.previousElementSibling:node.nextElementSibling;if(!sibling)return;
 if(direction<0)node.parentElement.insertBefore(node,sibling);else node.parentElement.insertBefore(sibling,node);
 draft.sectionOrder=[...doc.querySelectorAll("main > section[id]")].map(n=>"#"+CSS.escape(n.id));populateControls(node);setStatus("Section order changed. Save draft to keep it.");
}
let studioViewportWidth=390;
function applyStudioViewport(width){
 studioViewportWidth=Math.max(320,Math.min(1920,Number(width)||390));
 const wrap=$("studioFrameWrap"),frame=$("studioPreviewFrame"),range=$("studioViewportWidth"),label=$("studioViewportWidthValue");
 if(!wrap||!frame)return;
 wrap.dataset.device=studioViewportWidth<=600?"mobile":studioViewportWidth<=1100?"tablet":"desktop";
 frame.style.setProperty("width",studioViewportWidth+"px","important");
 frame.style.setProperty("max-width","none","important");
 frame.style.setProperty("flex","0 0 "+studioViewportWidth+"px","important");
 if(range)range.value=String(studioViewportWidth);
 if(label)label.textContent=studioViewportWidth+"px";
 document.querySelectorAll(".studio-device").forEach(b=>b.classList.toggle("active",(b.dataset.device==="mobile"&&studioViewportWidth<=600)||(b.dataset.device==="tablet"&&studioViewportWidth>600&&studioViewportWidth<=1100)||(b.dataset.device==="desktop"&&studioViewportWidth>1100)));
}
document.querySelectorAll(".studio-device").forEach(button=>button.addEventListener("click",()=>{
 const widths={desktop:1440,tablet:820,mobile:390};applyStudioViewport(widths[button.dataset.device]||390);
 const preset=$("studioViewportPreset");if(preset)preset.value=String(widths[button.dataset.device]||390);
}));
$("studioViewportPreset")?.addEventListener("change",e=>{if(e.target.value!=="custom")applyStudioViewport(Number(e.target.value));});
$("studioViewportWidth")?.addEventListener("input",e=>{const preset=$("studioViewportPreset");if(preset)preset.value="custom";applyStudioViewport(e.target.value);});
$("studioRotateViewport")?.addEventListener("click",()=>{const next=studioViewportWidth<=600?844:390;applyStudioViewport(next);const preset=$("studioViewportPreset");if(preset)preset.value=String(next);});
$("studioCheckResponsive")?.addEventListener("click",()=>{
 const doc=frame.contentDocument,body=doc?.body,root=doc?.documentElement,result=$("studioResponsiveResult");
 if(!body||!root){if(result)result.textContent="Preview is still loading. Try again in a moment.";return;}
 const overflow=Math.max(body.scrollWidth,root.scrollWidth)-Math.max(body.clientWidth,root.clientWidth);
 const issues=[...doc.querySelectorAll("body *")].filter(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.right>root.clientWidth+2&&getComputedStyle(el).position!=="absolute"&&getComputedStyle(el).position!=="fixed";}).slice(0,4);
 if(result)result.textContent=overflow>2||issues.length?"Potential horizontal overflow detected at "+studioViewportWidth+"px. Review wide content, images or fixed-width sections.":"No obvious horizontal overflow detected at "+studioViewportWidth+"px. Check spacing and text visually as well.";
});
applyStudioViewport(390);
frame?.addEventListener("load",()=>{attachPreviewEditor();});
document.querySelector('[data-view="website-studio"]')?.addEventListener("click",()=>loadStudio());

/* Advanced pages and reusable section builder */
let studioPages=[],activeStudioPage=null,pageDraft={sections:[]},selectedBlockId=null,pageBuilderInitialized=false,homepageVisualDraft=null,studioProducts=[],activeVisualTarget={type:"home",id:"homepage"};
const blockDefaults={
 hero:{type:"hero",eyebrow:"WELCOME TO AUR-K EV",heading:"A better way to ride.",body:"Discover a more refined way to move with AUR-K EV.",image_url:"",button_text:"Explore scooters",button_url:"/#collection"},
 text:{type:"text",heading:"Driving Faisalabad Towards an Electric Future",body:"At AUR-K Electric Bikes, we believe every journey can be smarter, cleaner and more affordable. Explore carefully selected electric bikes and scooters, get honest guidance from our team, and enjoy support before and after your purchase. We are here to make your move to electric simple and confident."},
 image:{type:"image",heading:"Designed for your journey",body:"Add supporting details alongside a product or lifestyle image.",image_url:"",image_alt:""},
 video:{type:"video",heading:"See it in action",body:"Show customers a product video or brand film.",video_url:""},
 cta:{type:"cta",heading:"Ready for your next ride?",body:"Speak with our showroom team for friendly guidance.",button_text:"Contact AUR-K EV",button_url:"https://wa.me/923239661747"},
 promo:{type:"promo",eyebrow:"LIMITED-TIME OFFER",heading:"A smarter way to move",body:"Add your promotional message and details here.",image_url:"",button_text:"Explore offers",button_url:"/#collection",background_color:"#171717"},
 products:{type:"products",heading:"Explore our scooters",body:"Discover selected models from the AUR-K EV collection.",product_limit:4}
};
const blockNames={hero:"Hero banner",text:"Text section",image:"Image & text",video:"Video section",cta:"Call to action",promo:"Promotion banner",products:"Product showcase"};
function pageMessage(message,error=false){const el=$("studioPageMessage");if(el){el.textContent=message;el.classList.toggle("is-error",error);}}
function slugify(value){return String(value||"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70);}
function makeBlock(type){return {id:crypto.randomUUID(),...(blockDefaults[type]||blockDefaults.text)};}
function normalizePageContent(value){return {sections:Array.isArray(value?.sections)?value.sections:[]};}
async function initPageBuilder(){
 if(pageBuilderInitialized)return;
 pageBuilderInitialized=true;
 const [draftResult,publishedResult,productResult]=await Promise.all([
  supabase.from("site_studio_page_drafts").select("*").order("created_at",{ascending:true}),
  supabase.from("site_studio_pages").select("id,slug,title,published_content,status,show_in_nav,nav_order,meta_description,meta_title,meta_keywords,og_image_url,published_at").order("created_at",{ascending:true}),
  supabase.from("site_products").select("id,name").order("name",{ascending:true})
 ]);
 if(draftResult.error||publishedResult.error){pageBuilderInitialized=false;const message="Page builder could not load: "+(draftResult.error||publishedResult.error).message;pageMessage(message,true);const host=$("studioBlockList");if(host)host.textContent=message;return;}
 if(productResult.error){pageBuilderInitialized=false;const message="Product pages could not load: "+productResult.error.message;pageMessage(message,true);setStatus(message,true);return;}
 studioProducts=productResult.data||[];
 const publishedById=new Map((publishedResult.data||[]).map(p=>[p.id,p]));
 studioPages=(draftResult.data||[]).map(d=>({...d,...(publishedById.get(d.id)||{}),draft_slug:d.draft_slug,draft_title:d.draft_title,draft_content:d.draft_content,draft_meta_description:d.draft_meta_description,draft_meta_title:d.draft_meta_title,draft_meta_keywords:d.draft_meta_keywords,draft_og_image_url:d.draft_og_image_url,draft_show_in_nav:d.draft_show_in_nav}));
 if(!studioPages.some(p=>p.slug==="home")){
  pageBuilderInitialized=false;pageMessage("Homepage page record is missing. Refresh and try again.",true);const host=$("studioBlockList");if(host)host.textContent="Homepage page record is missing. Refresh and try again.";return;
 }
 const select=$("studioPageSelect");select.innerHTML="";
 studioPages.forEach(p=>{const opt=document.createElement("option");opt.value=p.id;opt.textContent=p.slug==="home"?"Homepage":p.draft_title||p.title;select.append(opt);});
 select.addEventListener("change",()=>{const p=studioPages.find(x=>x.id===select.value);if(p)selectStudioPage(p);});
 renderVisualPageOptions();
 $("studioNewPage").addEventListener("click",createStudioPage);
 $("studioDeletePage").addEventListener("click",deleteStudioPage);
 $("studioPageTitle").addEventListener("input",()=>{if(activeStudioPage?.slug==="home")return;if(!$("studioPageSlug").dataset.edited)$("studioPageSlug").value=slugify($("studioPageTitle").value);});
 $("studioPageSlug").addEventListener("input",()=>{$("studioPageSlug").dataset.edited="true";$("studioPageSlug").value=slugify($("studioPageSlug").value);});
 document.querySelectorAll("[data-add-block]").forEach(button=>button.addEventListener("click",()=>addStudioBlock(button.dataset.addBlock)));
 $("studioPageSave").addEventListener("click",()=>saveStudioPage(false));
 $("studioPagePublish").addEventListener("click",()=>{if(confirm("Publish this page and make it visible on your website?"))saveStudioPage(true);});
 $("studioPagePreview").addEventListener("click",previewStudioPage);
 $("studioPageNav").addEventListener("change",()=>{if(activeStudioPage?.slug==="home")$("studioPageNav").checked=false;});
 selectStudioPage(studioPages.find(p=>p.slug==="home")||studioPages[0]);
}
function renderVisualPageOptions(){
 const select=$("studioVisualPageSelect");if(!select)return;
 const current=select.value;select.innerHTML="";
 const home=document.createElement("option");home.value="home";home.textContent="Homepage";select.append(home);
 if(studioProducts.length){const group=document.createElement("optgroup");group.label="Product detail pages";studioProducts.forEach(product=>{const option=document.createElement("option");option.value="product:"+product.id;option.textContent=product.name+" — Product detail";group.append(option);});select.append(group);}
 const custom=studioPages.filter(p=>(p.draft_slug||p.slug)!=="home");
 if(custom.length){const group=document.createElement("optgroup");group.label="Custom pages";custom.forEach(page=>{const option=document.createElement("option");option.value="page:"+page.id;option.textContent=page.draft_title||page.title;group.append(option);});select.append(group);}
 select.value=current&&[...select.options].some(option=>option.value===current)?current:"home";
 select.onchange=()=>openVisualTarget(select.value);
}
async function openVisualTarget(value){
 if(value==="home"){const home=studioPages.find(p=>(p.draft_slug||p.slug)==="home");if(home){selectStudioPage(home);return;}activeVisualTarget={type:"home",id:"homepage"};activeStudioPage=null;draft=normalize(homepageVisualDraft||emptyDraft());frame.src="index.html?page=home&studioPreview=1&refresh="+Date.now();return;}
 if(value.startsWith("page:")){const page=studioPages.find(p=>p.id===value.slice(5));if(page)selectStudioPage(page);return;}
 if(value.startsWith("product:")){
  const productId=value.slice(8),product=studioProducts.find(p=>String(p.id)===productId);if(!product)return;
  activeVisualTarget={type:"product",id:"product-detail",productId};activeStudioPage=null;pageDraft={sections:[]};selectedBlockId=null;selectedSelector="";selectedDecorationId="";
  setStatus("Loading product detail design…");
  const {data,error}=await supabase.from("site_studio_settings").select("draft_content").eq("id","product-detail").maybeSingle();
  if(error){setStatus("Could not load product detail design: "+error.message,true);return;}
  draft=normalize(data?.draft_content||emptyDraft());
  frame.src="index.html?product="+encodeURIComponent(productId)+"&studioPreview=1&studioTarget=product-detail&refresh="+Date.now();
  $("studioSelectorLabel").value="";setStatus("Product detail preview loaded. Changes apply to all scooter detail pages.");
 }
}
function selectStudioPage(page){
 activeStudioPage=page;pageDraft=normalizePageContent(page.draft_content||page.page_content);selectedBlockId=null;
 const isHome=(page.draft_slug||page.slug)==="home";
 activeVisualTarget=isHome?{type:"home",id:"homepage"}:{type:"custom",id:page.id};
 draft=isHome?normalize(homepageVisualDraft||emptyDraft()):normalize(page.draft_content?.visual||emptyDraft());
 $("studioPageSelect").value=page.id;$("studioPageTitle").value=page.draft_title||page.title;$("studioPageSlug").value=page.draft_slug||page.slug;
 $("studioPageSlug").dataset.edited="";$("studioPageSlug").readOnly=isHome;$("studioPageTitle").readOnly=isHome;
 $("studioPageMeta").value=page.draft_meta_description??page.meta_description??"";$("studioPageSeoTitle").value=page.draft_meta_title??page.meta_title??page.draft_title??page.title??"";
 $("studioPageKeywords").value=page.draft_meta_keywords??page.meta_keywords??"";$("studioPageOgImage").value=page.draft_og_image_url??page.og_image_url??"";
 $("studioPageNav").checked=isHome?false:(page.draft_show_in_nav??page.show_in_nav);$("studioPageNavOrder").value=page.draft_nav_order??page.nav_order??studioPages.indexOf(page);
 $("studioDeletePage").disabled=isHome;$("studioPageState").textContent=page.status==="published"?"Published page — draft edits stay private":"Unpublished draft";
 renderBlockList();renderBlockFields();pageMessage(isHome?"Edit the homepage and its existing sections.":"Edit this page and style its elements in the live preview.");
 const visualSelect=$("studioVisualPageSelect");if(visualSelect)visualSelect.value=isHome?"home":"page:"+page.id;
 loadStudioPagePreview();
}
function renderBlockList(){
 const host=$("studioBlockList");host.innerHTML="";
 if(!pageDraft.sections.length){const empty=document.createElement("p");empty.className="studio-block-empty";empty.textContent="No sections yet. Choose a block from the library to start building.";host.append(empty);return;}
 pageDraft.sections.forEach((block,index)=>{
  const row=document.createElement("div");row.className="studio-block-row"+(block.id===selectedBlockId?" active":"");row.draggable=true;row.addEventListener("dragstart",event=>{event.dataTransfer.setData("text/aurk-block-index",String(index));event.dataTransfer.effectAllowed="move";});row.addEventListener("dragover",event=>event.preventDefault());row.addEventListener("drop",event=>{event.preventDefault();const from=Number(event.dataTransfer.getData("text/aurk-block-index"));if(!Number.isInteger(from)||from===index||from<0||from>=pageDraft.sections.length)return;const [moved]=pageDraft.sections.splice(from,1);pageDraft.sections.splice(index,0,moved);renderBlockList();pageMessage("Sections reordered. Save the page draft to keep this order.");});
  const choose=document.createElement("button");choose.type="button";choose.className="studio-block-select";choose.textContent=(index+1)+". "+(block.heading||blockNames[block.type]||"Section");choose.addEventListener("click",()=>{selectedBlockId=block.id;renderBlockList();renderBlockFields();});
  const up=document.createElement("button");up.type="button";up.textContent="↑";up.title="Move up";up.disabled=index===0;up.addEventListener("click",()=>moveStudioBlock(index,-1));
  const down=document.createElement("button");down.type="button";down.textContent="↓";down.title="Move down";down.disabled=index===pageDraft.sections.length-1;down.addEventListener("click",()=>moveStudioBlock(index,1));
  const copy=document.createElement("button");copy.type="button";copy.textContent="⧉";copy.title="Duplicate section";copy.addEventListener("click",()=>duplicateStudioBlock(index));
  const del=document.createElement("button");del.type="button";del.textContent="×";del.title="Delete section";del.addEventListener("click",()=>deleteStudioBlock(index));
  row.append(choose,up,down,copy,del);host.append(row);
 });
}
function renderBlockFields(){
 const host=$("studioBlockFields");host.innerHTML="";
 const block=pageDraft.sections.find(x=>x.id===selectedBlockId);
 if(!block){const empty=document.createElement("div");empty.className="studio-block-empty";empty.textContent="Select a section to edit its content and layout.";host.append(empty);return;}
 const heading=document.createElement("h4");heading.textContent=(blockNames[block.type]||"Section")+" settings";host.append(heading);
 const fields={
  hero:[["eyebrow","Small label"],["heading","Main heading"],["body","Description"],["image_url","Background / product image URL"],["button_text","Button label"],["button_url","Button link"]],
  text:[["heading","Heading"],["body","Text content"]],
  image:[["heading","Heading"],["body","Text content"],["image_url","Image URL"],["image_alt","Image description"]],
  video:[["heading","Heading"],["body","Description"],["video_url","YouTube or video URL"]],
  cta:[["heading","Heading"],["body","Description"],["button_text","Button label"],["button_url","Button link"]],
  promo:[["eyebrow","Small label"],["heading","Promotion heading"],["body","Promotion details"],["image_url","Image URL"],["button_text","Button label"],["button_url","Button link"],["background_color","Banner background colour"]],
  products:[["heading","Heading"],["body","Description"],["product_limit","Number of products (1–8)"]]
 }[block.type]||[["heading","Heading"],["body","Text content"]];
  if(!fields.some(([key])=>key==="background_color"))fields.push(["background_color","Section background colour"]);
  fields.push(["text_color","Section text colour"],["accent_color","Button / accent colour"],["font_family","Section font family"],["font_url","Custom font file URL (optional)"]);
 fields.forEach(([key,labelText])=>{
  const label=document.createElement("label");label.textContent=labelText;
  let input;
  if(key==="body"){input=document.createElement("textarea");input.rows=4;}
  else if(["background_color","text_color","accent_color"].includes(key)){input=document.createElement("input");input.type="color";}
  else {input=document.createElement("input");input.type=key==="product_limit"?"number":"text";if(key==="product_limit"){input.min="1";input.max="8";}}
  input.value=block[key]??(key==="background_color"?"#171717":"");
  input.dataset.field=key;
  input.addEventListener("input",()=>{block[key]=key==="product_limit"?Math.max(1,Math.min(8,Number(input.value)||4)):input.value;const row=$("studioBlockList").querySelector(".active .studio-block-select");if(row)row.textContent=(pageDraft.sections.indexOf(block)+1)+". "+(block.heading||blockNames[block.type]);});
  label.append(input);host.append(label);
 });
 const hint=document.createElement("p");hint.className="studio-field-hint";hint.textContent="Changes appear in the preview when you select Preview page. Remember to save your draft.";host.append(hint);
}
function addStudioBlock(type){const block=makeBlock(type);pageDraft.sections.push(block);selectedBlockId=block.id;renderBlockList();renderBlockFields();pageMessage((blockNames[type]||"Section")+" added. Edit its fields, then preview and save.");}
function moveStudioBlock(index,direction){const target=index+direction;if(target<0||target>=pageDraft.sections.length)return;[pageDraft.sections[index],pageDraft.sections[target]]=[pageDraft.sections[target],pageDraft.sections[index]];renderBlockList();pageMessage("Section order changed. Save the page draft to keep it.");}
function duplicateStudioBlock(index){const clone={...pageDraft.sections[index],id:crypto.randomUUID()};pageDraft.sections.splice(index+1,0,clone);selectedBlockId=clone.id;renderBlockList();renderBlockFields();pageMessage("Section duplicated.");}
function deleteStudioBlock(index){const block=pageDraft.sections[index];if(!confirm("Delete this "+(blockNames[block.type]||"section")+"?"))return;pageDraft.sections.splice(index,1);if(selectedBlockId===block.id)selectedBlockId=null;renderBlockList();renderBlockFields();pageMessage("Section removed from the draft.");}
async function createStudioPage(){
 const title=prompt("Enter the new page title (for example: About Us):");if(!title?.trim())return;
 const slug=slugify(title);if(!slug||slug==="home"){pageMessage("Please choose a valid page title.",true);return;}
 if(studioPages.some(p=>(p.draft_slug||p.slug)===slug)){pageMessage("That page URL already exists. Choose a different title.",true);return;}
 const user=(await supabase.auth.getUser()).data.user;
 const {data,error}=await supabase.from("site_studio_page_drafts").insert({id:crypto.randomUUID(),draft_slug:slug,draft_title:title.trim(),draft_meta_description:"",draft_show_in_nav:true,draft_nav_order:studioPages.length,draft_content:{sections:[]},created_by:user?.id,updated_by:user?.id}).select("*").single();
 if(error){pageMessage("Could not create page: "+error.message,true);return;}
 studioPages.push(data);const option=document.createElement("option");option.value=data.id;option.textContent=data.draft_title;$("studioPageSelect").append(option);renderVisualPageOptions();selectStudioPage(data);pageMessage("New page created as a private draft. Add sections to build it.");
}
async function deleteStudioPage(){
 if(!activeStudioPage||activeStudioPage.slug==="home")return;
 if(!confirm("Permanently delete this page and remove it from your website menu?"))return;
 if(activeStudioPage.status==="published"){const {error:publicError}=await supabase.from("site_studio_pages").delete().eq("id",activeStudioPage.id);if(publicError){pageMessage("Could not remove published page: "+publicError.message,true);return;}}
 const {error}=await supabase.from("site_studio_page_drafts").delete().eq("id",activeStudioPage.id);
 if(error){pageMessage("Could not delete page draft: "+error.message,true);return;}
 studioPages=studioPages.filter(p=>p.id!==activeStudioPage.id);$("studioPageSelect").querySelector('option[value="'+activeStudioPage.id+'"]')?.remove();$("studioVisualPageSelect")?.querySelector('option[value="'+activeStudioPage.id+'"]')?.remove();renderVisualPageOptions();
 selectStudioPage(studioPages.find(p=>p.slug==="home"));pageMessage("Page deleted.");
}
async function saveStudioPage(publish=false){
 if(!activeStudioPage)return;
 const button=publish?$("studioPagePublish"):$("studioPageSave");button.disabled=true;
 const title=$("studioPageTitle").value.trim(),slug=slugify($("studioPageSlug").value);
 if(!title||!slug){button.disabled=false;pageMessage("Page title and URL slug are required.",true);return;}
 if(activeStudioPage.slug==="home"&&slug!=="home"){button.disabled=false;pageMessage("The homepage URL cannot be changed here.",true);return;}
 if(studioPages.some(p=>p.id!==activeStudioPage.id&&(p.slug===slug||p.draft_slug===slug))){button.disabled=false;pageMessage("This URL is already used by another page.",true);return;}
 const user=(await supabase.auth.getUser()).data.user,now=new Date().toISOString();
 const draftPayload={draft_title:title,draft_slug:slug,draft_meta_description:$("studioPageMeta").value.trim(),draft_meta_title:$("studioPageSeoTitle").value.trim(),draft_meta_keywords:$("studioPageKeywords").value.trim(),draft_og_image_url:$("studioPageOgImage").value.trim(),draft_show_in_nav:activeStudioPage.slug==="home"?false:$("studioPageNav").checked,draft_nav_order:Math.max(0,Math.min(99,Number($("studioPageNavOrder").value)||0)),draft_content:{...pageDraft,visual:draft},updated_by:user?.id,updated_at:now};
 const {data:draftData,error}=await supabase.from("site_studio_page_drafts").update(draftPayload).eq("id",activeStudioPage.id).select("*").single();
 if(error){button.disabled=false;pageMessage("Could not save page draft: "+error.message,true);return;}
 if(publish){
  const publicPayload={id:activeStudioPage.id,slug,title,published_content:{...pageDraft,visual:draft},status:"published",show_in_nav:draftPayload.draft_show_in_nav,nav_order:draftPayload.draft_nav_order,meta_description:draftPayload.draft_meta_description,meta_title:draftPayload.draft_meta_title,meta_keywords:draftPayload.draft_meta_keywords,og_image_url:draftPayload.draft_og_image_url,published_at:now};
  const {error:publishError}=await supabase.from("site_studio_pages").upsert(publicPayload,{onConflict:"id"});
  if(publishError){button.disabled=false;pageMessage("Draft saved, but publishing failed: "+publishError.message,true);return;}
 }
 button.disabled=false;
 const publishedData=publish?{slug,title,status:"published",show_in_nav:draftPayload.draft_show_in_nav,nav_order:draftPayload.draft_nav_order,meta_description:draftPayload.draft_meta_description,meta_title:draftPayload.draft_meta_title,meta_keywords:draftPayload.draft_meta_keywords,og_image_url:draftPayload.draft_og_image_url,published_content:{...pageDraft,visual:draft},published_at:now}:{};
 activeStudioPage={...activeStudioPage,...draftData,...publishedData};
 studioPages=studioPages.map(p=>p.id===activeStudioPage.id?activeStudioPage:p);
 const option=$("studioPageSelect").querySelector('option[value="'+activeStudioPage.id+'"]');if(option)option.textContent=activeStudioPage.draft_title;
 $("studioPageState").textContent=activeStudioPage.status==="published"?(publish?"Published just now":"Published page — draft edits stay private"):"Unpublished draft";
 pageMessage(publish?"Page published successfully. It is now available on your website.":"Page draft saved. Visitors will continue seeing the last published version.");
 if(publish)loadStudioPagePreview();
}
function loadStudioPagePreview(){
 if(!activeStudioPage)return;
 const slug=activeStudioPage.draft_slug||activeStudioPage.slug;
 const controls=document.querySelector(".studio-controls"),workbench=$("studioVisualEditor"),notice=$("studioVisualEditorNotice");
 if(controls)controls.hidden=false;if(workbench)workbench.dataset.editorMode="visual";if(notice)notice.hidden=true;
 frame.src="index.html?page="+encodeURIComponent(slug)+"&pageId="+encodeURIComponent(activeStudioPage.id)+"&studioPreview=1&refresh="+Date.now();
 $("studioSelectorLabel").value="";selectedSelector="";selectedDecorationId="";
}
async function previewStudioPage(){
 if(!activeStudioPage)return;
 await saveStudioPage(false);
 loadStudioPagePreview();
}

frame.addEventListener("load",()=>{
 try{
  attachPreviewEditor();
  const doc=frame.contentDocument;
  if(!doc||!doc.documentElement){setStatus("Live preview failed to load. Use Refresh preview to try again.",true);return;}
  if(previewResizeObserver)previewResizeObserver.disconnect();
  if(doc.documentElement&&window.ResizeObserver){previewResizeObserver=new ResizeObserver(()=>syncFullPagePreview());previewResizeObserver.observe(doc.documentElement);if(doc.body)previewResizeObserver.observe(doc.body);}
  if(fullPagePreview){syncFullPagePreview();setTimeout(syncFullPagePreview,350);setTimeout(syncFullPagePreview,1200);}
  setStatus("Complete page preview loaded. Scroll down to inspect every section.");
 }catch(error){setStatus("Preview editor could not attach: "+(error?.message||"unknown error"),true);}
});
$("studioFullPageToggle")?.addEventListener("click",()=>setFullPagePreview(!fullPagePreview));
frame.addEventListener("error",()=>setStatus("Live preview could not load. Check the website connection and refresh.",true));
document.addEventListener("aurk:studio-workspace-open",event=>{if(!["studioPagesPanel","studioVisualEditor"].includes(event.detail?.id))return;const host=$("studioBlockList");if(!pageBuilderInitialized){if(host)host.textContent="Loading page sections…";pageMessage("Loading pages for the visual editor…");initPageBuilder().catch(error=>{pageBuilderInitialized=false;const message="Page list could not load: "+(error?.message||"Please retry.");pageMessage(message,true);if(host)host.textContent=message;setStatus(message,true);});}});
$("studioUndo")?.addEventListener("click",undoStudio);
$("studioRedo")?.addEventListener("click",redoStudio);
document.addEventListener("keydown",event=>{if(!(event.ctrlKey||event.metaKey)||event.altKey)return;const key=event.key.toLowerCase();if(key==="z"){event.preventDefault();event.shiftKey?redoStudio():undoStudio();}else if(key==="y"){event.preventDefault();redoStudio();}});
document.addEventListener("input",event=>{if(event.target.closest?.("#studioVisualEditor,#studioThemePanel"))recordStudioHistory();});
document.addEventListener("change",event=>{if(event.target.closest?.("#studioVisualEditor,#studioThemePanel"))recordStudioHistory();});
document.addEventListener("click",event=>{if(event.target.closest?.("#studioUndo,#studioRedo"))return;if(event.target.closest?.("#studioVisualEditor,[data-studio-shape],#studioApplyTheme,#studioApply,#studioResetElement,#studioDeleteDecoration"))recordStudioHistory();});
document.addEventListener("pointerup",event=>{if(event.target.closest?.("#studioClickShield"))recordStudioHistory();});
setStatus("Starting Website Studio…");
loadStudio().then(()=>{studioHistory.items=[];studioHistory.index=-1;recordStudioHistory();}).catch(error=>{console.error("Website Studio startup error:",error);setStatus("Website Studio could not start: "+(error?.message||"Unknown error"),true);});
