// ID Cards Shop - Ecommerce Frontend

// Supabase Configuration
const SUPABASE_URL = 'https://fadntlqkrvmoqhpbtjuq.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZhZG50bHFrcnZtb3FocGJ0anVxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcyMjE0ODksImV4cCI6MjA3Mjc5NzQ4OX0.N0TZVjsPXNP-FCY_iSH5zwJ2kjN3tyAu-UPnzIn5b38';

// Initialize Supabase client
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// State
let products = [];
let cartItems = []; // {id, title, price, image_url, qty}

// Helpers
const money = (n) => `$${(Math.round((Number(n) || 0) * 100) / 100).toFixed(2)}`;
const toastRoot = () => document.getElementById('toast-root');
function showToast(message, type = 'success') {
  const root = toastRoot();
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i><span>${message}</span>`;
  root.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

// Load from localStorage
function loadCart() {
  try { cartItems = JSON.parse(localStorage.getItem('cartItems') || '[]'); } catch { cartItems = []; }
}
function saveCart() { localStorage.setItem('cartItems', JSON.stringify(cartItems)); }

function updateCartBadge() {
  const count = cartItems.reduce((s, i) => s + i.qty, 0);
  const el = document.getElementById('cart-count');
  if (el) el.textContent = String(count);
}

// Fetch products from Supabase
async function loadProducts() {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false });
    if (error) throw error;
    products = data || [];
  } catch (e) {
    console.error('loadProducts', e);
    products = [];
  }
}

function renderProducts() {
  const grid = document.getElementById('product-grid');
  const empty = document.getElementById('products-empty');
  if (!grid) return;

  if (!products.length) {
    grid.innerHTML = '';
    if (empty) empty.style.display = 'block';
    return;
  }
  if (empty) empty.style.display = 'none';

  grid.innerHTML = products.map(p => `
    <div class="product-card">
      <img class="product-image" src="${p.image_url || 'https://via.placeholder.com/600x400?text=ID+Card'}" alt="${p.title}"/>
      <div class="product-content">
        <div class="product-title">${p.title}</div>
        <div class="product-desc">${p.description || ''}</div>
        <div class="product-meta">
          <div class="product-price">${money(p.price)}</div>
          <button class="add-to-cart" data-id="${p.id}"><i class="fas fa-cart-plus"></i> Add</button>
        </div>
      </div>
    </div>
  `).join('');

  grid.querySelectorAll('.add-to-cart').forEach(btn => {
    btn.addEventListener('click', () => addToCart(btn.getAttribute('data-id')));
  });
}

function addToCart(productId) {
  const product = products.find(p => String(p.id) === String(productId));
  if (!product) return;
  const existing = cartItems.find(i => String(i.id) === String(product.id));
  if (existing) existing.qty += 1; else cartItems.push({ id: product.id, title: product.title, price: product.price, image_url: product.image_url, qty: 1 });
  saveCart();
  updateCartBadge();
  renderCart();
  document.getElementById('cart-drawer')?.classList.add('open');
  document.getElementById('drawer-overlay')?.classList.add('show');
  showToast('Added to cart');
}

function renderCart() {
  const container = document.getElementById('cart-items');
  const subtotalEl = document.getElementById('cart-subtotal');
  if (!container) return;

  if (!cartItems.length) {
    container.innerHTML = `<div class="loading"><i class="fas fa-box-open"></i><p>Your cart is empty</p></div>`;
    if (subtotalEl) subtotalEl.textContent = money(0);
    return;
  }

  container.innerHTML = cartItems.map(item => `
    <div class="cart-item" data-id="${item.id}">
      <img class="cart-thumb" src="${item.image_url || 'https://via.placeholder.com/150'}" alt="${item.title}"/>
      <div>
        <div class="cart-title">${item.title}</div>
        <div class="cart-price">${money(item.price)}</div>
        <div class="qty-controls">
          <button class="dec">-</button>
          <input class="qty" type="number" min="1" value="${item.qty}" />
          <button class="inc">+</button>
        </div>
      </div>
      <div>
        <button class="remove-item"><i class="fas fa-trash"></i></button>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('.cart-item').forEach(row => {
    const id = row.getAttribute('data-id');
    row.querySelector('.inc')?.addEventListener('click', () => changeQty(id, +1));
    row.querySelector('.dec')?.addEventListener('click', () => changeQty(id, -1));
    row.querySelector('.qty')?.addEventListener('change', (e) => setQty(id, Number(e.target.value || 1)));
    row.querySelector('.remove-item')?.addEventListener('click', () => removeItem(id));
  });

  const subtotal = cartItems.reduce((s, i) => s + i.price * i.qty, 0);
  if (subtotalEl) subtotalEl.textContent = money(subtotal);
}

function changeQty(id, delta) {
  const item = cartItems.find(i => String(i.id) === String(id));
  if (!item) return;
  item.qty = Math.max(1, (item.qty || 1) + delta);
  saveCart(); updateCartBadge(); renderCart();
}
function setQty(id, q) {
  const item = cartItems.find(i => String(i.id) === String(id));
  if (!item) return; item.qty = Math.max(1, q || 1);
  saveCart(); updateCartBadge(); renderCart();
}
function removeItem(id) {
  cartItems = cartItems.filter(i => String(i.id) !== String(id));
  saveCart(); updateCartBadge(); renderCart();
}

// Checkout -> create order in Supabase
async function placeOrder(e) {
  e.preventDefault();
  if (!cartItems.length) return showToast('Cart is empty', 'error');

  const form = e.target;
  const payload = {
    customer_name: form.name.value.trim(),
    customer_email: form.email.value.trim(),
    customer_phone: form.phone.value.trim(),
    shipping_address: `${form.address.value.trim()}, ${form.city.value.trim()} ${form.postal_code.value.trim()}`,
    status: 'pending',
    items: cartItems.map(i => ({ product_id: i.id, title: i.title, qty: i.qty, price: i.price })),
    total: cartItems.reduce((s, i) => s + i.price * i.qty, 0)
  };

  try {
    const { data, error } = await supabase.from('orders').insert(payload).select('id').single();
    if (error) throw error;
    showToast('Order placed successfully');
    cartItems = []; saveCart(); updateCartBadge(); renderCart();
    form.reset();
  } catch (err) {
    console.error('placeOrder', err);
    showToast('Failed to place order', 'error');
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  loadCart();
  updateCartBadge();

  await loadProducts();
  renderProducts();
  renderCart();

  const checkoutForm = document.getElementById('checkout-form');
  if (checkoutForm) checkoutForm.addEventListener('submit', placeOrder);
});
