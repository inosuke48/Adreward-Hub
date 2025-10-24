// Admin - Products and Orders Management

// Supabase Configuration
const SUPABASE_URL = 'https://fadntlqkrvmoqhpbtjuq.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZhZG50bHFrcnZtb3FocGJ0anVxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcyMjE0ODksImV4cCI6MjA3Mjc5NzQ4OX0.N0TZVjsPXNP-FCY_iSH5zwJ2kjN3tyAu-UPnzIn5b38';

// Initialize Supabase client
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Local admin credentials (demo)
const ADMIN_CREDENTIALS = {
  email: localStorage.getItem('adminUsername') || 'admin@idcards.shop',
  password: localStorage.getItem('adminPassword') || 'admin123'
};

// State
let isAdminLoggedIn = false;
let products = [];
let orders = [];
let editingAdId = null;

document.addEventListener('DOMContentLoaded', function () {
  checkAuthStatus();
  setupEventListeners();
  if (localStorage.getItem('adminLoggedIn') === 'true') {
    loadProducts();
    loadOrders();
    updateDashboardStats();
  }
  setTimeout(loadSettings, 100);
});

function checkAuthStatus() {
  const isLoggedIn = localStorage.getItem('adminLoggedIn') === 'true';
  const loginForm = document.getElementById('login-form');
  const adminDashboard = document.getElementById('admin-dashboard');
  if (isLoggedIn) {
    isAdminLoggedIn = true;
    if (loginForm) loginForm.style.display = 'none';
    if (adminDashboard) adminDashboard.style.display = 'block';
  } else {
    isAdminLoggedIn = false;
    if (loginForm) loginForm.style.display = 'block';
    if (adminDashboard) adminDashboard.style.display = 'none';
  }
}

function setupEventListeners() {
  const loginForm = document.getElementById('admin-login');
  if (loginForm) loginForm.addEventListener('submit', handleLogin);

  const newProductForm = document.getElementById('new-product-form');
  if (newProductForm) newProductForm.addEventListener('submit', handleAddProduct);

  const securitySettings = document.getElementById('security-settings');
  if (securitySettings) securitySettings.addEventListener('submit', handleSecuritySettings);

  window.addEventListener('click', function (event) {
    const editModal = document.getElementById('edit-ad-modal');
    if (event.target === editModal) closeEditModal();
  });
}

function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('username').value;
  const password = document.getElementById('password').value;
  if (email === ADMIN_CREDENTIALS.email && password === ADMIN_CREDENTIALS.password) {
    isAdminLoggedIn = true;
    localStorage.setItem('adminLoggedIn', 'true');
    localStorage.setItem('adminUser', JSON.stringify({ email, loginTime: new Date().toISOString() }));
    checkAuthStatus();
    loadProducts();
    loadOrders();
    updateDashboardStats();
    showNotification('Login successful!', 'success');
  } else {
    showNotification('Invalid credentials. Please try again.', 'error');
  }
}

function logout() {
  localStorage.removeItem('adminLoggedIn');
  localStorage.removeItem('adminUser');
  isAdminLoggedIn = false;
  checkAuthStatus();
  showNotification('Logged out successfully.', 'info');
}

// Tabs
function showTab(tabName) {
  document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));
  document.querySelectorAll('.tab-button').forEach((b) => b.classList.remove('active'));
  document.getElementById(`${tabName}-tab`)?.classList.add('active');
  document.querySelector(`[onclick="showTab('${tabName}')"]`)?.classList.add('active');
  if (tabName === 'products') loadProducts();
  if (tabName === 'orders') loadOrders();
}

// Products CRUD
function showAddProductForm() { document.getElementById('add-product-form').style.display = 'block'; }
function hideAddProductForm() { document.getElementById('add-product-form').style.display = 'none'; document.getElementById('new-product-form').reset(); }

async function handleAddProduct(e) {
  e.preventDefault();
  const form = e.target;
  const title = form.title.value.trim();
  const price = parseFloat(form.price.value);
  const description = form.description.value.trim();
  const status = document.getElementById('prod-status').value;
  const file = document.getElementById('prod-image').files[0];

  if (!title || isNaN(price)) return showNotification('Please provide title and price', 'error');

  let image_url = null;
  try {
    if (file) {
      const bucket = 'product-images';
      const path = `${Date.now()}_${file.name}`;
      const { error: upErr } = await supabase.storage.from(bucket).upload(path, file, { cacheControl: '3600', upsert: false });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from(bucket).getPublicUrl(path);
      image_url = pub?.publicUrl || null;
    }
    const { error } = await supabase.from('products').insert({ title, price, description, status, image_url });
    if (error) throw error;
    showNotification('Product created', 'success');
    hideAddProductForm();
    loadProducts();
  } catch (err) {
    console.error('addProduct', err);
    showNotification('Failed to create product', 'error');
  }
}

async function loadProducts() {
  try {
    const { data, error } = await supabase.from('products').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    products = data || [];
    renderProductsTable();
    updateDashboardStats();
  } catch (e) {
    console.error('loadProducts', e);
    products = [];
    renderProductsTable();
  }
}

function renderProductsTable(list = products) {
  const body = document.getElementById('products-list');
  if (!body) return;
  if (!list.length) {
    body.innerHTML = '<div style="text-align:center;padding:40px;color:#64748b"><i class="fas fa-box" style="font-size:3rem;color:#6366f1"></i><p>No products yet</p></div>';
    return;
  }
  body.innerHTML = list.map(p => `
    <div class="ad-row" data-id="${p.id}">
      <div class="col-title" data-label="Title">${p.title}</div>
      <div class="col-category" data-label="Price">$${Number(p.price).toFixed(2)}</div>
      <div class="col-reward" data-label="Status">${p.status}</div>
      <div class="col-duration" data-label="Image">${p.image_url ? '<a href="'+p.image_url+'" target="_blank">View</a>' : '-'}</div>
      <div class="col-status" data-label="Created">${new Date(p.created_at).toLocaleDateString()}</div>
      <div class="col-views" data-label="Actions">
        <button class="action-button edit-button" onclick="editAd(${p.id})"><i class="fas fa-edit"></i> Edit</button>
        <button class="action-button delete-button" onclick="deleteAd(${p.id})"><i class="fas fa-trash"></i> Delete</button>
      </div>
    </div>
  `).join('');

  const search = document.getElementById('search-products');
  if (search) {
    search.oninput = () => {
      const q = (search.value || '').toLowerCase();
      const filtered = products.filter(p => (p.title || '').toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q));
      renderProductsTable(filtered);
    };
  }
}

function editAd(id) {
  const p = products.find(x => String(x.id) === String(id));
  if (!p) return;
  editingAdId = p.id;
  document.getElementById('edit-ad-id').value = p.id;
  document.getElementById('edit-ad-title').value = p.title;
  document.getElementById('edit-ad-reward').value = p.price;
  document.getElementById('edit-ad-description').value = p.description || '';
  document.getElementById('edit-ad-status').value = p.status;
  document.getElementById('edit-ad-modal').style.display = 'block';
  document.body.style.overflow = 'hidden';
}

async function saveEditedAd() {
  const id = document.getElementById('edit-ad-id').value;
  const title = document.getElementById('edit-ad-title').value.trim();
  const price = parseFloat(document.getElementById('edit-ad-reward').value);
  const description = document.getElementById('edit-ad-description').value.trim();
  const status = document.getElementById('edit-ad-status').value;
  const file = document.getElementById('edit-image').files[0];

  if (!title || isNaN(price)) return showNotification('Title and price required', 'error');

  let update = { title, price, description, status, updated_at: new Date().toISOString() };
  try {
    if (file) {
      const bucket = 'product-images';
      const path = `${Date.now()}_${file.name}`;
      const { error: upErr } = await supabase.storage.from(bucket).upload(path, file, { cacheControl: '3600', upsert: false });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from(bucket).getPublicUrl(path);
      update.image_url = pub?.publicUrl || null;
    }
    const { error } = await supabase.from('products').update(update).eq('id', id);
    if (error) throw error;
    showNotification('Product updated', 'success');
    closeEditModal();
    loadProducts();
  } catch (err) {
    console.error('saveEditedAd', err);
    showNotification('Failed to update product', 'error');
  }
}

function closeEditModal() {
  const modal = document.getElementById('edit-ad-modal');
  if (modal) modal.style.display = 'none';
  document.body.style.overflow = 'auto';
  editingAdId = null;
}

async function deleteAd(id) {
  if (!confirm('Delete this product?')) return;
  try {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw error;
    showNotification('Product deleted', 'success');
    loadProducts();
  } catch (err) {
    console.error('deleteAd', err);
    showNotification('Failed to delete product', 'error');
  }
}

// Orders
async function loadOrders() {
  try {
    const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    orders = data || [];
    renderOrders();
    updateDashboardStats();
  } catch (e) {
    console.error('loadOrders', e);
    orders = [];
    renderOrders();
  }
}

function renderOrders() {
  const body = document.getElementById('orders-list');
  if (!body) return;
  if (!orders.length) {
    body.innerHTML = '<div style="text-align:center;padding:40px;color:#64748b"><i class="fas fa-receipt" style="font-size:3rem;color:#6366f1"></i><p>No orders yet</p></div>';
    return;
  }
  body.innerHTML = orders.map(o => `
    <div class="ad-row" data-id="${o.id}">
      <div class="col-title" data-label="Order ID">#${o.id}</div>
      <div class="col-category" data-label="Customer">${o.customer_name}</div>
      <div class="col-reward" data-label="Email">${o.customer_email}</div>
      <div class="col-duration" data-label="Total">$${Number(o.total).toFixed(2)}</div>
      <div class="col-status" data-label="Status">
        <select class="order-status" data-id="${o.id}">
          <option value="pending" ${o.status==='pending'?'selected':''}>pending</option>
          <option value="processing" ${o.status==='processing'?'selected':''}>processing</option>
          <option value="shipped" ${o.status==='shipped'?'selected':''}>shipped</option>
          <option value="delivered" ${o.status==='delivered'?'selected':''}>delivered</option>
          <option value="cancelled" ${o.status==='cancelled'?'selected':''}>cancelled</option>
        </select>
      </div>
      <div class="col-views" data-label="Date">${new Date(o.created_at).toLocaleString()}</div>
      <div class="col-actions" data-label="Actions">
        <button class="action-button edit-button" onclick="viewOrder(${o.id})"><i class="fas fa-eye"></i> View</button>
      </div>
    </div>
  `).join('');

  body.querySelectorAll('.order-status').forEach(sel => {
    sel.addEventListener('change', async (e) => {
      const id = sel.getAttribute('data-id');
      const status = sel.value;
      try {
        const { error } = await supabase.from('orders').update({ status, updated_at: new Date().toISOString() }).eq('id', id);
        if (error) throw error;
        showNotification('Status updated', 'success');
        loadOrders();
      } catch (err) {
        console.error('update status', err);
        showNotification('Failed to update status', 'error');
      }
    });
  });
}

function viewOrder(id) {
  const o = orders.find(x => String(x.id) === String(id));
  if (!o) return;
  alert(`Order #${o.id}\nItems: ${JSON.stringify(o.items, null, 2)}`);
}

// Settings
function handleSecuritySettings(e) {
  e.preventDefault();
  const email = document.getElementById('admin-username').value;
  const pwd = document.getElementById('admin-password').value;
  if (email) localStorage.setItem('adminUsername', email);
  if (pwd) localStorage.setItem('adminPassword', pwd);
  showNotification('Admin credentials saved locally', 'success');
  document.getElementById('admin-password').value = '';
}

function loadSettings() {
  const email = localStorage.getItem('adminUsername') || 'admin@idcards.shop';
  const emailInput = document.getElementById('admin-username');
  if (emailInput) emailInput.value = email;
}

// Notifications
function showNotification(message, type = 'info') {
  const existing = document.querySelectorAll('.notification');
  existing.forEach(n => n.remove());
  const el = document.createElement('div');
  el.className = `notification notification-${type}`;
  el.innerHTML = `
    <div class="notification-content">
      <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
      <span>${message}</span>
      <button class="notification-close" onclick="this.parentElement.parentElement.remove()"><i class="fas fa-times"></i></button>
    </div>`;
  el.style.cssText = `position:fixed;top:20px;right:20px;z-index:3000;background:${type==='success'?'#10b981':type==='error'?'#ef4444':'#6366f1'};color:#fff;padding:15px 20px;border-radius:10px;box-shadow:0 10px 25px rgba(0,0,0,.2);max-width:400px;`;
  document.body.appendChild(el);
  setTimeout(()=>{ el.remove(); }, 5000);
}

// Dashboard stats
async function updateDashboardStats() {
  try {
    const rev = orders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const prodEl = document.getElementById('stat-products');
    const ordEl = document.getElementById('stat-orders');
    const revEl = document.getElementById('stat-revenue');
    if (prodEl) prodEl.textContent = products.length;
    if (ordEl) ordEl.textContent = orders.length;
    if (revEl) revEl.textContent = `$${rev.toFixed(2)}`;
  } catch {}
}

// Expose for inline handlers
window.AdminPanel = { showTab, showAddProductForm, hideAddProductForm, editAd, saveEditedAd, closeEditModal, deleteAd, logout };