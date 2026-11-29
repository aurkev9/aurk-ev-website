/* AUR-K EV standalone catalogue renderer.
   Deliberately classic JS: this runs even if an optional ES module fails to load. */
(function () {
  var grid = document.getElementById('productGrid');
  if (!grid) return;
  var fallback = [
    {id:'fallback-r99',name:'ROADKING R99 PRO',category:'premium',tag:'FEATURED MODEL',price_text:'Ask for price',description:'A bold electric ride for confident everyday journeys.'},
    {id:'fallback-raptor',name:'ROADKING RAPTOR',category:'premium',tag:'PERFORMANCE STYLE',price_text:'Ask for price',description:'Stand out with a striking design and electric convenience.'},
    {id:'fallback-city',name:'AUR-K CITY SERIES',category:'commuter',tag:'CITY COMMUTE',price_text:'Ask for price',description:'A practical choice for your everyday city routine.'}
  ];
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function paint(products) {
    if (!Array.isArray(products) || !products.length) products = fallback;
    grid.innerHTML = products.map(function (p, index) {
      var id = esc(p.id);
      var name = esc(p.name || 'AUR-K EV Scooter');
      var image = esc(p.image_url || '');
      var description = esc(p.description || 'Contact AUR-K EV for details and availability.');
      var price = esc(p.price_text || 'Ask for price');
      var tag = esc(p.featured ? 'FEATURED MODEL' : (p.tag || 'AUR-K EV'));
      return '<article class="product-card product-card-luxury">' +
        '<div class="product-photo product-photo-luxury">' +
        (image ? '<img loading="lazy" decoding="async" src="' + image + '" alt="' + name + ' electric scooter">' : '') +
        '<span class="product-tag">' + tag + '</span><span class="product-photo-mark">AUR-K EV</span></div>' +
        '<div class="product-info product-info-luxury"><div class="product-kicker"><span>THE AUR-K COLLECTION</span>' +
        '<span class="product-index">EV / ' + String(index + 1).padStart(2, '0') + '</span></div>' +
        '<h3>' + name + '</h3><p>' + description + '</p>' +
        '<div class="product-price-row"><span class="product-price-label">SHOWROOM PRICE</span><strong class="price">' + price + '</strong></div>' +
        '<div class="product-actions"><a class="product-details-btn" href="?product=' + encodeURIComponent(p.id) + '">View details <span>↗</span></a>' +
        '<a class="product-order-btn" href="https://wa.me/923239661747?text=' + encodeURIComponent('Assalam-o-Alaikum AUR-K EV, I would like to enquire about ' + (p.name || 'this scooter') + '.') + '">Enquire <span>↗</span></a></div></div></article>';
    }).join('');
    grid.setAttribute('data-catalogue-rendered', String(products.length));
  }
  paint(fallback);
  fetch('/api/catalogue', {headers:{'Accept':'application/json'}})
    .then(function (response) { if (!response.ok) throw new Error('HTTP ' + response.status); return response.json(); })
    .then(function (products) { if (Array.isArray(products) && products.length) paint(products); })
    .catch(function (error) { console.error('AUR-K EV standalone catalogue:', error); });
})();