module.exports = async function handler(req,res){
  const base="https://aurk-ev-website.vercel.app";
  const project="https://tkfdsxmwrkucuhkjfouo.supabase.co";
  const key="sb_publishable_xcEAI3PBuys-dS-oMK-zWw_a5Eau7ou";
  const headers={apikey:key,Authorization:"Bearer "+key};
  const escapeXml=value=>String(value).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
  const formatDate=value=>{
    if(!value)return "";
    const date=new Date(value);
    return Number.isNaN(date.getTime())?"":"<lastmod>"+date.toISOString().slice(0,10)+"</lastmod>";
  };
  try{
    const [pagesResponse,productsResponse]=await Promise.all([
      fetch(project+"/rest/v1/site_studio_pages?select=slug,published_at&status=eq.published&order=published_at.desc",{headers}),
      fetch(project+"/rest/v1/site_products?select=id,created_at&order=created_at.desc",{headers})
    ]);
    const pages=pagesResponse.ok?await pagesResponse.json():[];
    const products=productsResponse.ok?await productsResponse.json():[];
    const urls=new Map();
    const add=(loc,lastmod)=>urls.set(loc,{loc,lastmod});
    add(base+"/",new Date().toISOString());
    for(const page of pages||[]){
      if(page.slug&&page.slug!=="home"){
        add(base+"/?page="+encodeURIComponent(page.slug),page.published_at);
      }
    }
    for(const product of products||[]){
      if(product.id!==null&&product.id!==undefined){
        add(base+"/?product="+encodeURIComponent(product.id),product.created_at);
      }
    }
    const entries=[...urls.values()].map(item=>"  <url><loc>"+escapeXml(item.loc)+"</loc>"+formatDate(item.lastmod)+"</url>").join("\n");
    const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+entries+"\n</urlset>";
    res.setHeader("Content-Type","application/xml; charset=utf-8");
    res.setHeader("X-Robots-Tag","noindex");
    res.setHeader("Cache-Control","public, s-maxage=1800, stale-while-revalidate=86400");
    res.status(200).send(xml);
  }catch(error){
    res.setHeader("Content-Type","application/xml; charset=utf-8");
    res.status(503).send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+base+'/</loc></url></urlset>');
  }
};
