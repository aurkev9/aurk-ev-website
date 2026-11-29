const SUPABASE_URL = "https://tkfdsxmwrkucuhkjfouo.supabase.co";
const SUPABASE_KEY = "sb_publishable_xcEAI3PBuys-dS-oMK-zWw_a5Eau7ou";

module.exports = async function handler(req, res) {
  try {
    const url = SUPABASE_URL + "/rest/v1/site_products?select=id,name,category,tag,price_text,description,image_url,specifications,featured,created_at&order=created_at.desc";
    const response = await fetch(url, {
      headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY }
    });
    if (!response.ok) throw new Error("Catalogue source unavailable");
    const products = await response.json();
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.status(200).json(Array.isArray(products) ? products : []);
  } catch (error) {
    res.setHeader("Cache-Control", "no-store");
    res.status(503).json({ error: "The scooter catalogue is temporarily unavailable." });
  }
};
