const BASE = "https://aurk-ev-website.vercel.app";
const SUPABASE_URL = "https://tkfdsxmwrkucuhkjfouo.supabase.co";
const SUPABASE_KEY = "sb_publishable_xcEAI3PBuys-dS-oMK-zWw_a5Eau7ou";

const esc = (value = "") => String(value).replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

const specsOf = value => {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.map(String).map(x => x.trim()).filter(Boolean).slice(0, 30);
    if (parsed && typeof parsed === "object") return Object.entries(parsed).map(([k, v]) => k + ": " + v).slice(0, 30);
  } catch (_) {}
  return String(value).split(/\r?\n|[;,•]/).map(x => x.trim()).filter(Boolean).slice(0, 30);
};

module.exports = async function handler(req, res) {
  const id = String(req.query.product || "").trim();
  if (!id || id.length > 100) {
    res.status(400).send("A valid product ID is required.");
    return;
  }

  try {
    const endpoint = SUPABASE_URL + "/rest/v1/site_products?select=id,name,tag,price_text,description,image_url,specifications&id=eq." + encodeURIComponent(id) + "&limit=1";
    const response = await fetch(endpoint, {
      headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY }
    });
    if (!response.ok) throw new Error("Product catalogue request failed");
    const rows = await response.json();
    const product = rows && rows[0];

    if (!product) {
      res.status(404).setHeader("Content-Type", "text/html; charset=utf-8");
      res.send('<!doctype html><html lang="en"><meta charset="utf-8"><title>Product not found | AUR-K EV</title><meta name="robots" content="noindex,follow"><h1>We could not find this scooter.</h1><p><a href="/">Browse the AUR-K EV collection</a></p></html>');
      return;
    }

    const name = String(product.name || "Electric Scooter");
    const description = String(product.description || ("Explore the " + name + " electric scooter at AUR-K EV Bike Experts in Faisalabad, Pakistan. View features and contact our showroom.")).replace(/\s+/g, " ").trim().slice(0, 300);
    const canonical = BASE + "/?product=" + encodeURIComponent(product.id);
    const image = product.image_url || "";
    const price = String(product.price_text || "Contact us for price");
    const specs = specsOf(product.specifications);
    const whatsapp = "https://wa.me/923239661747?text=" + encodeURIComponent("Assalam-o-Alaikum AUR-K EV, I would like to know more about " + name + ". Please share its latest price, specifications and availability.");
    const schema = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Product",
          "@id": canonical + "#product",
          "name": name,
          "description": description,
          ...(image ? { "image": [image] } : {}),
          "brand": { "@type": "Brand", "name": String(product.tag || "AUR-K EV").split(/[•|]/)[0].trim() },
          "url": canonical
        },
        {
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": BASE + "/" },
            { "@type": "ListItem", "position": 2, "name": "Electric Scooters", "item": BASE + "/#collection" },
            { "@type": "ListItem", "position": 3, "name": name, "item": canonical }
          ]
        }
      ]
    };
    const galleryResponse = await fetch(SUPABASE_URL + "/rest/v1/site_model_media?select=title,media_type,public_url&model_type=eq.aurk&model_id=eq." + encodeURIComponent(String(product.id)) + "&media_type=eq.image&is_active=eq.true&order=sort_order.asc&limit=8", {
      headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY }
    }).catch(() => null);
    const gallery = galleryResponse && galleryResponse.ok ? await galleryResponse.json().catch(() => []) : [];
    const photos = [...new Set([image, ...(gallery || []).map(x => x.public_url)].filter(Boolean))];
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="index,follow,max-image-preview:large">
<title>${esc(name)} | AUR-K EV Electric Scooters Faisalabad</title>
<meta name="description" content="${esc(description.slice(0, 160))}">
<link rel="canonical" href="${esc(canonical)}">
<meta name="theme-color" content="#101010">
<meta property="og:type" content="product">
<meta property="og:site_name" content="AUR-K EV Bike Experts">
<meta property="og:title" content="${esc(name)} | AUR-K EV">
<meta property="og:description" content="${esc(description.slice(0, 200))}">
<meta property="og:url" content="${esc(canonical)}">
${image ? '<meta property="og:image" content="' + esc(image) + '">' : ""}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(name)} | AUR-K EV">
<meta name="twitter:description" content="${esc(description.slice(0, 200))}">
${image ? '<meta name="twitter:image" content="' + esc(image) + '">' : ""}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/styles.css?v=website-studio-seo-1">
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, "\\u003c")}</script>
<style>
.seo-product-page{min-height:100vh;background:#101010;color:#f4f0e8;padding:34px 5vw 70px;font-family:'DM Sans',sans-serif}
.seo-product-top{display:flex;justify-content:space-between;align-items:center;gap:20px;border-bottom:1px solid #3c372e;padding-bottom:22px;margin-bottom:38px}
.seo-product-brand{font:800 18px Manrope,sans-serif;letter-spacing:.13em;color:#d5b77a;text-decoration:none}
.seo-product-back{color:#d5b77a;text-decoration:none}
.seo-product-grid{max-width:1180px;margin:auto;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(300px,.85fr);gap:55px;align-items:start}
.seo-product-image{width:100%;max-height:660px;object-fit:contain;background:#191919;border:1px solid #3c372e;border-radius:8px}
.seo-product-gallery{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:12px}
.seo-product-gallery img{width:100%;aspect-ratio:1;object-fit:cover;background:#191919;border-radius:5px}
.seo-product-kicker{color:#d5b77a;letter-spacing:.16em;font-size:11px;font-weight:700}
.seo-product-info h1{font:800 clamp(34px,5vw,58px)/1.08 Manrope,sans-serif;margin:15px 0}
.seo-product-description{color:#c9c3b8;line-height:1.8;font-size:16px}
.seo-product-price{border-block:1px solid #3c372e;padding:22px 0;margin:28px 0}
.seo-product-price small{display:block;color:#d5b77a;letter-spacing:.15em;font-size:10px;margin-bottom:8px}
.seo-product-price strong{font:700 27px Manrope,sans-serif}
.seo-product-info h2{font:700 21px Manrope,sans-serif;margin:28px 0 14px}
.seo-product-specs{padding:0;list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:10px}
.seo-product-specs li{padding:13px;background:#1b1a18;border:1px solid #39352d;color:#eee7da;border-radius:4px;font-size:13px}
.seo-product-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:30px}
.seo-product-actions a{padding:15px 22px;text-decoration:none;font-weight:700;border-radius:3px}
.seo-product-primary{background:#d5b77a;color:#17130c}
.seo-product-secondary{border:1px solid #d5b77a;color:#d5b77a}
.seo-product-foot{max-width:1180px;margin:60px auto 0;padding-top:24px;border-top:1px solid #3c372e;color:#aaa}
@media(max-width:760px){.seo-product-page{padding:22px 18px 50px}.seo-product-grid{grid-template-columns:1fr;gap:28px}.seo-product-gallery{grid-template-columns:repeat(3,1fr)}.seo-product-specs{grid-template-columns:1fr 1fr}.seo-product-top{margin-bottom:25px}}
</style>
</head>
<body>
<main class="seo-product-page">
<header class="seo-product-top"><a class="seo-product-brand" href="/">AUR-K EV</a><a class="seo-product-back" href="/#collection">← All scooters</a></header>
<article class="seo-product-grid">
<div>
${image ? '<img class="seo-product-image" src="' + esc(image) + '" alt="' + esc(name) + ' electric scooter" fetchpriority="high">' : '<div class="seo-product-image" role="img" aria-label="Product image unavailable"></div>'}
${photos.length > 1 ? '<div class="seo-product-gallery">' + photos.slice(1).map(src => '<img loading="lazy" src="' + esc(src) + '" alt="' + esc(name) + ' electric scooter photo">').join("") + '</div>' : ""}
</div>
<div class="seo-product-info">
<p class="seo-product-kicker">AUR-K EV • ${esc(product.tag || "ELECTRIC SCOOTER")}</p>
<h1>${esc(name)}</h1>
<p class="seo-product-description">${esc(description)}</p>
<div class="seo-product-price"><small>SHOWROOM PRICE</small><strong>${esc(price)}</strong></div>
<h2>Specifications &amp; highlights</h2>
${specs.length ? '<ul class="seo-product-specs">' + specs.map(x => '<li>' + esc(x) + '</li>').join("") + '</ul>' : '<p class="seo-product-description">Contact our showroom team for the latest specifications and availability.</p>'}
<div class="seo-product-actions"><a class="seo-product-primary" href="${esc(whatsapp)}" target="_blank" rel="noopener">Ask on WhatsApp ↗</a><a class="seo-product-secondary" href="/#collection">Explore all scooters</a></div>
<p class="seo-product-description">AUR-K EV Bike Experts · Faisalabad, Pakistan · 0323-9661747</p>
</div>
</article>
<footer class="seo-product-foot">© AUR-K EV Bike Experts. Confirm final price, specifications and availability with our showroom.</footer>
</main>
</body>
</html>`;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("X-Robots-Tag", "index, follow, max-image-preview:large");
    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=1800");
    res.status(200).send(html);
  } catch (error) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.status(503).send('<!doctype html><html lang="en"><meta charset="utf-8"><title>AUR-K EV product temporarily unavailable</title><meta name="robots" content="noindex,follow"><p>Product details are temporarily unavailable. <a href="/">Return to AUR-K EV</a>.</p></html>');
  }
};
