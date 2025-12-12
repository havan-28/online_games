// Simple store app.js - handles rendering, filtering, cart & persistence
(function(){
  // ----- Sample product dataset -----
  const products = [
    { id: 1, title: 'Crochet Dice Set', price: 299, category: 'crochet', img: 'images/dice.jpeg', stock: 12 },
    { id: 2, title: 'Handmade Board: Forest Quest', price: 1299, category: 'board', img: 'images/board.jpeg', stock: 5 },
    { id: 3, title: 'Amigurumi Dragon', price: 799, category: 'crochet', img: 'images/dragon.jpeg', stock: 3 },
    { id: 4, title: 'DIY Miniatures Kit', price: 499, category: 'kits', img: 'images/kit.jpeg', stock: 10 },
    { id: 5, title: 'Crochet Plush Tokens (Set)', price: 349, category: 'crochet', img: 'images/tokens.jpeg', stock: 8 },
    { id: 6, title: 'Travel Size Board', price: 699, category: 'board', img: 'images/travel.jpeg', stock: 7 }
  ];

  // ----- App state -----
  let cart = loadCart() || {}; // {productId: qty}
  const productGrid = document.getElementById('productGrid');
  const cartBtn = document.getElementById('cartBtn');
  const cartModal = document.getElementById('cartModal');
  const cartItemsEl = document.getElementById('cartItems');
  const cartCountEl = document.getElementById('cartCount');
  const cartTotalEl = document.getElementById('cartTotal');
  const closeCart = document.getElementById('closeCart');
  const searchInput = document.getElementById('search');
  const categorySelect = document.getElementById('category');
  const sortSelect = document.getElementById('sort');

  // initialize
  document.getElementById('year').textContent = new Date().getFullYear();
  renderProducts();
  renderCart();

  // ----- Event listeners -----
  // Delegated click handling for add-to-cart
  productGrid.addEventListener('click', (e) => {
    const addBtn = e.target.closest('.add-btn');
    if(!addBtn) return;
    const card = addBtn.closest('.product-card');
    const id = Number(card.dataset.id);
    addToCart(id, 1);
  });

  // Search, filter, sort
  searchInput.addEventListener('input', () => renderProducts());
  categorySelect.addEventListener('change', () => renderProducts());
  sortSelect.addEventListener('change', () => renderProducts());

  // Cart open/close
  cartBtn.addEventListener('click', () => openCart());
  closeCart.addEventListener('click', () => closeCartModal());
  cartModal.addEventListener('click', (e) => { if(e.target === cartModal) closeCartModal(); });

  // Checkout (mock)
  document.getElementById('checkoutBtn').addEventListener('click', () => {
    if(Object.keys(cart).length === 0){ alert('Your cart is empty!'); return; }
    alert('Checkout successful (demo). Thank you!');
    cart = {};
    saveCart();
    renderCart();
    closeCartModal();
  });

  // keyboard accessibility for ESC to close modal
  document.addEventListener('keydown', (e) => { if(e.key === 'Escape') closeCartModal(); });

  // ----- Functions -----
  function renderProducts(){
    const q = searchInput.value.trim().toLowerCase();
    const category = categorySelect.value;
    const sort = sortSelect.value;

    let filtered = products.filter(p => {
      const textMatch = (p.title + ' ' + (p.category||'')).toLowerCase().includes(q);
      const categoryMatch = (category === 'all') ? true : p.category === category;
      return textMatch && categoryMatch;
    });

    if(sort === 'price-asc') filtered.sort((a,b)=>a.price-b.price);
    else if(sort === 'price-desc') filtered.sort((a,b)=>b.price-a.price);
    else filtered.sort((a,b)=>b.id-a.id); // default: newest first by id

    // render
    productGrid.innerHTML = filtered.map(p => (
      `<article class="product-card" data-id="${p.id}" data-price="${p.price}">
          <img src="${p.img}" alt="${escapeHtml(p.title)}" loading="lazy">
          <h3 class="product-title">${escapeHtml(p.title)}</h3>
          <p class="product-price">${formatCurrency(p.price)}</p>
          <button class="add-btn">Add to cart</button>
        </article>`
    )).join('');
  }

  function renderCart(){
    // Build cart items list
    const lines = [];
    let total = 0;
    for(const idStr of Object.keys(cart)){
      const id = Number(idStr);
      const qty = cart[id];
      const p = products.find(x=>x.id===id);
      if(!p) continue;
      const sub = p.price * qty;
      total += sub;
      lines.push(`<div class="cart-line" data-id="${id}">
        <strong>${escapeHtml(p.title)}</strong>
        <div>₹${p.price} × ${qty} = ${formatCurrency(sub)}</div>
        <div style="margin-top:6px;display:flex;gap:6px;">
          <button class="decr" data-id="${id}">-</button>
          <button class="incr" data-id="${id}">+</button>
          <button class="rm" data-id="${id}">Remove</button>
        </div>
      </div>`);
    }
    cartItemsEl.innerHTML = lines.length ? lines.join('') : '<p>Your cart is empty.</p>';
    cartTotalEl.textContent = formatCurrency(total);
    // update cart count
    const count = Object.values(cart).reduce((s,n)=>s+n,0);
    cartCountEl.textContent = count;

    // attach buttons inside cart (delegation)
    cartItemsEl.querySelectorAll('.incr').forEach(btn=>btn.addEventListener('click',()=>{
      const id = Number(btn.dataset.id); addToCart(id,1);
    }));
    cartItemsEl.querySelectorAll('.decr').forEach(btn=>btn.addEventListener('click',()=>{
      const id = Number(btn.dataset.id); changeQty(id,-1);
    }));
    cartItemsEl.querySelectorAll('.rm').forEach(btn=>btn.addEventListener('click',()=>{
      const id = Number(btn.dataset.id); removeFromCart(id);
    }));
  }

  function addToCart(id, qty){
    const p = products.find(x=>x.id===id);
    if(!p) return;
    cart[id] = (cart[id] || 0) + qty;
    if(cart[id] > p.stock) cart[id] = p.stock; // cap at stock
    saveCart(); renderCart();
  }

  function changeQty(id, delta){
    if(!cart[id]) return;
    cart[id] += delta;
    if(cart[id] <= 0) delete cart[id];
    saveCart(); renderCart();
  }

  function removeFromCart(id){ delete cart[id]; saveCart(); renderCart(); }

  function openCart(){ cartModal.setAttribute('aria-hidden','false'); cartModal.focus?.(); }
  function closeCartModal(){ cartModal.setAttribute('aria-hidden','true'); }

  function saveCart(){ localStorage.setItem('handmade_cart_v1', JSON.stringify(cart)); }
  function loadCart(){ try{ return JSON.parse(localStorage.getItem('handmade_cart_v1')||'{}'); }catch(e){return {}} }

  function formatCurrency(num){ // using INR formatting
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(num);
  }

  // small helper to avoid HTML injection in titles
  function escapeHtml(str){ return String(str).replace(/[&<>"]+/g, s=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[s])); }

})();
console.log("abhi");
