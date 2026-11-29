const $=id=>document.getElementById(id);
const checksHost=$("seoAuditResults"),runButton=$("seoRunAudit");
function addCheck(results,status,title,detail){results.push({status,title,detail});}
async function auditSite(){
 if(runButton)runButton.disabled=true;
 $("seoAuditStatus").textContent="Checking the public website and indexing files…";
 checksHost.innerHTML='<p class="seo-empty">Running checks…</p>';
 const checks=[];
 try{
  const response=await fetch("/",{cache:"no-store"});
  if(!response.ok)throw new Error("The public homepage returned HTTP "+response.status);
  const html=await response.text(),doc=new DOMParser().parseFromString(html,"text/html");
  const title=doc.querySelector("title")?.textContent.trim()||"";
  addCheck(checks,title.length>=25&&title.length<=60?"pass":"warn","Homepage title",title?title.length+" characters — "+title:"No page title found. Add a clear title of around 25–60 characters.");
  const description=doc.querySelector('meta[name="description"]')?.content?.trim()||"";
  addCheck(checks,description.length>=120&&description.length<=170?"pass":description?"warn":"fail","Meta description",description?description.length+" characters — "+description:"Add a unique description that explains AUR-K EV and the showroom.");
  const canonical=doc.querySelector('link[rel="canonical"]')?.href||"";
  addCheck(checks,canonical==="https://aurk-ev-website.vercel.app/"?"pass":canonical?"warn":"fail","Canonical URL",canonical||"No canonical URL found.");
  const robots=doc.querySelector('meta[name="robots"]')?.content||"";
  addCheck(checks,/index/i.test(robots)&&!/noindex/i.test(robots)?"pass":"fail","Search indexing directive",robots||"No robots meta directive found.");
  const h1=doc.querySelectorAll("h1");
  addCheck(checks,h1.length===1?"pass":h1.length===0?"fail":"warn","Main page heading",h1.length+" H1 headings found. Aim for one clear primary heading.");
  const images=[...doc.images],missing=images.filter(img=>!img.hasAttribute("alt")||!img.getAttribute("alt").trim()).length;
  addCheck(checks,missing===0?"pass":missing>Math.max(2,images.length*.2)?"fail":"warn","Image alternative text",images.length+" images checked; "+missing+" missing alt text.");
  const og=doc.querySelector('meta[property="og:title"]')&&doc.querySelector('meta[property="og:image"]');
  addCheck(checks,og?"pass":"warn","Social sharing metadata",og?"Open Graph title and image are present.":"Add Open Graph title and image tags.");
  const schema=[...doc.querySelectorAll('script[type="application/ld+json"]')];
  let schemaValid=false;
  for(const node of schema){try{JSON.parse(node.textContent);schemaValid=true;}catch{}}
  addCheck(checks,schemaValid?"pass":"warn","Structured data",schemaValid?"Valid JSON-LD structured data found.":"Add valid JSON-LD to describe your business and website.");
  const [robotsRes,sitemapRes]=await Promise.all([fetch("/robots.txt",{cache:"no-store"}),fetch("/sitemap.xml",{cache:"no-store"})]);
  const robotsText=robotsRes.ok?await robotsRes.text():"";
  const sitemapText=sitemapRes.ok?await sitemapRes.text():"";
  addCheck(checks,robotsRes.ok&&/Sitemap:\s*https:\/\/aurk-ev-website\.vercel\.app\/sitemap\.xml/i.test(robotsText)?"pass":"fail","robots.txt and sitemap reference",robotsRes.ok?"robots.txt is available.":"robots.txt could not be loaded or returned an error.");
  addCheck(checks,sitemapRes.ok&&/<urlset[\s>]/i.test(sitemapText)&&/<loc>https:\/\/aurk-ev-website\.vercel\.app\//i.test(sitemapText)?"pass":"fail","XML sitemap",sitemapRes.ok?"Sitemap is reachable and contains a public URL.":"Sitemap is missing, invalid or unavailable.");
  const passed=checks.filter(x=>x.status==="pass").length,issues=checks.length-passed,score=Math.round(passed/checks.length*100);
  $("seoScore").textContent=score+"/100";$("seoPassed").textContent=passed+"/"+checks.length;$("seoIssues").textContent=String(issues);$("seoPages").textContent="1";
  checksHost.replaceChildren();
  checks.forEach(item=>{const card=document.createElement("article");card.className="seo-check "+(item.status==="pass"?"":item.status);const mark=document.createElement("span");mark.className="seo-check-mark";mark.textContent=item.status==="pass"?"✓":item.status==="warn"?"!":"×";const body=document.createElement("div"),heading=document.createElement("strong"),detail=document.createElement("p");heading.textContent=item.title;detail.textContent=item.detail;body.append(heading,detail);card.append(mark,body);checksHost.append(card);});
  $("seoAuditStatus").textContent="Audit completed for the public homepage. "+passed+" checks passed; "+issues+" need attention.";
  $("seoAuditTime").textContent="Checked "+new Date().toLocaleString();
 }catch(error){
  $("seoAuditStatus").textContent="Audit could not finish: "+(error?.message||"Unknown error");
  checksHost.innerHTML='<p class="seo-empty">Please open the live website and try again.</p>';
 }finally{if(runButton)runButton.disabled=false;}
}
runButton?.addEventListener("click",auditSite);
$("seoOpenPages")?.addEventListener("click",()=>{
 document.querySelector('[data-view="website-studio"]')?.click();
 setTimeout(()=>document.querySelector('.studio-quick-nav a[href="#studioPagesPanel"]')?.click(),250);
});
document.querySelector('[data-view="seo"]')?.addEventListener("click",()=>{if($("seoScore")?.textContent==="—")auditSite();});
