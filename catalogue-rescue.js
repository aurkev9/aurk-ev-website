/* AUR-K EV catalogue safety net. Main module owns the interactive catalogue. */
(function () {
 var grid=document.getElementById('productGrid'); if(!grid)return;
 function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
 var thumbs=new Set(["ROADKING-PANTHER.webp","ROADKING-BESTIE.webp","ROADKING-CANDY.webp","ROADKING-GEN-BETA.webp","ROADKING-IBRA.webp","ROADKING-K9.webp","ROADKING-K9-PRO.webp","ROADKING-MUSO.webp","ROADKING-R99-PRO.webp","ROADKING-RAPTOR.webp","ROADKING-RK-100E.webp","ROADKING-RK-125E.webp","ROADKING-RK-70E.webp"]);
 function thumb(url){if(!url)return "";var m="/website-images/",i=url.lastIndexOf(m);if(i<0)return url;var f=url.slice(i+m.length),candidate=f.replace(/\.(?:png|jpe?g|webp)$/i,".webp");return thumbs.has(candidate)?url.slice(0,i+m.length)+candidate:url;}
 function paint(products){
  if(grid.dataset.aurkModuleReady==='true'||!Array.isArray(products)||!products.length)return;
  grid.innerHTML=products.map(function(p,n){
   var id=String(p.id||''),name=esc(p.name||'AUR-K EV Scooter'),msg=encodeURIComponent('Assalam-o-Alaikum AUR-K EV, I would like to enquire about '+(p.name||'this scooter')+'.');
   return '<article class="product-card product-card-luxury"><div class="product-photo product-photo-luxury">'+(p.image_url?'<img loading="lazy" decoding="async" src="'+esc(thumb(p.image_url))+'" alt="'+name+' electric scooter">':'')+'<span class="product-tag">'+esc(p.featured?'FEATURED MODEL':(p.tag||'AUR-K EV'))+'</span><span class="product-photo-mark">AUR-K EV</span></div><div class="product-info product-info-luxury"><div class="product-kicker"><span>THE AUR-K COLLECTION</span><span class="product-index">EV / '+String(n+1).padStart(2,'0')+'</span></div><h3>'+name+'</h3><p>'+esc(p.description||'Contact AUR-K EV for details and availability.')+'</p><div class="product-price-row"><span class="product-price-label">SHOWROOM PRICE</span><strong class="price">'+esc(p.price_text||'Ask for price')+'</strong></div><div class="product-actions"><a class="product-details-btn" href="/?product='+encodeURIComponent(id)+'">View details <span>↗</span></a><button class="product-order-btn" type="button" onclick="if(window.addToCart){window.addToCart('+JSON.stringify(id)+')}else{window.open(\'https://wa.me/923239661747?text='+msg+'\',\'_blank\')}">Add to Cart <span>＋</span></button></div></div></article>';
  }).join('');
  grid.setAttribute('data-catalogue-rendered',String(products.length));
 }
 fetch('/api/catalogue',{headers:{'Accept':'application/json'}}).then(function(x){if(!x.ok)throw new Error('HTTP '+x.status);return x.json();}).then(paint).catch(function(e){console.error('AUR-K EV catalogue safety net:',e);});
})();