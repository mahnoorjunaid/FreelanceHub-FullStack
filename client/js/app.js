// ================================================================
//  FREELANCEHUB — FRONTEND APPLICATION
//  api.js — API client and application state
// ================================================================

const API_BASE = '/api';

// ── STATE ────────────────────────────────────────────────────────
const State = {
  services: [],
  filtered: [],
  saved: new Set(),
  hired: new Set(),
  categories: [],
  stats: {},
  filters: {
    search: '',
    category: 'all',
    sort: 'default',
    minPrice: '',
    maxPrice: '',
    minRating: ''
  },
  ui: {
    currentPage: 'home',
    modalOpen: false,
    detailServiceId: null,
    loading: false
  }
};

// ── API CLIENT ───────────────────────────────────────────────────
const API = {
  async request(path, options = {}) {
    const url = `${API_BASE}${path}`;
    const response = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...options.headers },
      ...options,
      body: options.body ? JSON.stringify(options.body) : undefined
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Request failed');
    return data;
  },

  async getServices(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v) qs.set(k, v); });
    const query = qs.toString() ? `?${qs}` : '';
    return this.request(`/services${query}`);
  },

  async getService(id) {
    return this.request(`/services/${id}`);
  },

  async addService(data) {
    return this.request('/services', { method: 'POST', body: data });
  },

  async saveService(serviceId) {
    return this.request('/save', { method: 'POST', body: { serviceId } });
  },

  async hireService(serviceId, requirements) {
    return this.request('/hire', { method: 'POST', body: { serviceId, requirements } });
  },

  async getSaved() {
    return this.request('/saved');
  },

  async getHired() {
    return this.request('/hired');
  },

  async getCategories() {
    return this.request('/categories');
  },

  async getStats() {
    return this.request('/stats');
  }
};

// ── HELPERS ──────────────────────────────────────────────────────
function stars(rating) {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(empty);
}

function categoryClass(cat) {
  const map = {
    'design': 'design', 'development': 'dev', 'writing': 'writing',
    'marketing': 'marketing', 'video': 'video', 'audio': 'audio', 'business': 'business'
  };
  return map[cat?.toLowerCase()] || 'default';
}

function categoryEmoji(cat) {
  const map = {
    'design': '🎨', 'development': '💻', 'writing': '✍️',
    'marketing': '📣', 'video': '🎬', 'audio': '🎙️', 'business': '📊'
  };
  return map[cat?.toLowerCase()] || '⚡';
}

function avatarClass(name) {
  if (!name) return 'av-0';
  const idx = name.charCodeAt(0) % 6;
  return `av-${idx}`;
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatDelivery(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ── TOAST ────────────────────────────────────────────────────────
function toast(message, type = 'info', duration = 3500) {
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="toast-icon">${icons[type]}</span><span class="toast-msg">${message}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.classList.add('removing');
    setTimeout(() => el.remove(), 300);
  }, duration);
}

// ── NAVIGATION ───────────────────────────────────────────────────
function navigate(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(`${page}-page`).classList.add('active');

  document.querySelectorAll('.nav-link').forEach(l => {
    l.classList.toggle('active', l.dataset.page === page);
  });
  State.ui.currentPage = page;
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (page === 'dashboard') loadDashboard();
  if (page === 'services') renderServicesPage();
}

// ── BADGE COUNTS ─────────────────────────────────────────────────
function updateBadges() {
  const savedBadge = document.getElementById('saved-badge');
  const hiredBadge = document.getElementById('hired-badge');
  const sc = State.saved.size;
  const hc = State.hired.size;
  savedBadge.textContent = sc;
  savedBadge.classList.toggle('visible', sc > 0);
  hiredBadge.textContent = hc;
  hiredBadge.classList.toggle('visible', hc > 0);
}

// ── RENDER HELPERS ───────────────────────────────────────────────
function renderStars(rating) {
  let s = '';
  const full = Math.floor(rating);
  for (let i = 0; i < 5; i++) {
    if (i < full) s += '★';
    else if (i === full && rating % 1 >= 0.5) s += '½';
    else s += '☆';
  }
  return s;
}

// ── SERVICE CARD ─────────────────────────────────────────────────
function createServiceCard(svc) {
  const catKey = categoryClass(svc.category);
  const emoji = categoryEmoji(svc.category);
  const av = avatarClass(svc.seller?.name);
  const isSaved = State.saved.has(svc.id);
  const card = document.createElement('div');
  card.className = 'service-card';
  card.dataset.id = svc.id;
  card.setAttribute('draggable', 'true');

  card.innerHTML = `
    <div class="card-image">
      <div class="card-image-inner">
        <div class="card-image-bg cat-${catKey}"></div>
        <span style="position:relative;z-index:1">${emoji}</span>
      </div>
      <span class="card-category-badge badge-${catKey}">${svc.category}</span>
      ${svc.featured ? `<span class="card-featured-badge">⭐ Featured</span>` : ''}
      <button class="card-save-btn ${isSaved ? 'saved' : ''}" data-id="${svc.id}" title="${isSaved ? 'Remove from saved' : 'Save service'}">
        ${isSaved ? '🔖' : '🤍'}
      </button>
    </div>
    <div class="card-body">
      <div class="card-seller">
        <div class="seller-avatar ${av}">${svc.seller?.avatar || '??'}</div>
        <div class="seller-info">
          <div class="seller-name">${svc.seller?.name || 'Anonymous'}</div>
          <div class="seller-level">${svc.seller?.level || 'Freelancer'} · ${svc.seller?.country || ''}</div>
        </div>
      </div>
      <div class="card-title">${svc.title}</div>
      <div class="card-rating">
        <span class="stars">${renderStars(svc.rating)}</span>
        <span class="rating-num">${svc.rating.toFixed(1)}</span>
        <span class="rating-count">(${svc.reviewCount.toLocaleString()})</span>
      </div>
      <div class="card-footer">
        <div class="card-delivery">⏱ ${svc.deliveryTime}d delivery</div>
        <div class="card-price">
          <div class="price-from">Starting at</div>
          <div class="price-amount">$${svc.price.toLocaleString()}</div>
        </div>
      </div>
    </div>
  `;

  // Click to view details
  card.addEventListener('click', (e) => {
    if (!e.target.closest('.card-save-btn')) {
      openDetailModal(svc.id);
    }
  });

  // Save button
  card.querySelector('.card-save-btn').addEventListener('click', async (e) => {
    e.stopPropagation();
    await toggleSave(svc.id, card.querySelector('.card-save-btn'));
  });

  // Drag events
  card.addEventListener('dragstart', (e) => {
    e.dataTransfer.setData('serviceId', svc.id);
    card.classList.add('dragging');
  });
  card.addEventListener('dragend', () => card.classList.remove('dragging'));

  return card;
}

// ── TOGGLE SAVE ───────────────────────────────────────────────────
async function toggleSave(id, btn) {
  try {
    const res = await API.saveService(id);
    if (res.saved) {
      State.saved.add(id);
      btn.className = 'card-save-btn saved';
      btn.textContent = '🔖';
      btn.title = 'Remove from saved';
      toast('Service saved! 🔖', 'success');
    } else {
      State.saved.delete(id);
      btn.className = 'card-save-btn';
      btn.textContent = '🤍';
      btn.title = 'Save service';
      toast('Removed from saved', 'info');
    }
    updateBadges();
    // Update all matching cards
    document.querySelectorAll(`.card-save-btn[data-id="${id}"]`).forEach(b => {
      b.className = `card-save-btn ${State.saved.has(id) ? 'saved' : ''}`;
      b.textContent = State.saved.has(id) ? '🔖' : '🤍';
    });
  } catch (err) {
    toast(err.message || 'Failed to save', 'error');
  }
}

// ── DETAIL MODAL ──────────────────────────────────────────────────
async function openDetailModal(id) {
  const overlay = document.getElementById('detail-modal');
  const body = document.getElementById('detail-modal-body');
  overlay.classList.add('open');
  body.innerHTML = `<div class="loading-state"><div class="spinner"></div><p>Loading service...</p></div>`;

  try {
    const res = await API.getService(id);
    const s = res.data;
    State.ui.detailServiceId = id;
    const catKey = categoryClass(s.category);
    const emoji = categoryEmoji(s.category);
    const av = avatarClass(s.seller?.name);
    const isSaved = State.saved.has(id);
    const isHired = State.hired.has(id);

    body.innerHTML = `
      <div class="modal-hero cat-${catKey}">
        <span>${emoji}</span>
      </div>
      <div class="modal-body">
        <div class="modal-category-row">
          <span class="modal-cat-badge badge-${catKey}">${s.category} · ${s.subcategory}</span>
          <div class="modal-rating">
            <span class="stars">${renderStars(s.rating)}</span>
            <span class="rating-num" style="margin-left:6px;font-size:0.85rem">${s.rating.toFixed(1)}</span>
            <span class="rating-count">&nbsp;(${s.reviewCount.toLocaleString()} reviews)</span>
          </div>
        </div>
        <h2 class="modal-title">${s.title}</h2>
        <p class="modal-desc">${s.description}</p>

        <div class="modal-tags">
          ${s.tags.map(t => `<span class="modal-tag">#${t}</span>`).join('')}
        </div>

        ${s.skills && s.skills.length ? `
          <div style="margin-bottom:20px">
            <div style="font-size:.78rem;color:var(--text-3);text-transform:uppercase;letter-spacing:.06em;margin-bottom:8px">Skills & Tools</div>
            <div class="skills-list">${s.skills.map(sk => `<span class="skill-tag">${sk}</span>`).join('')}</div>
          </div>
        ` : ''}

        <div class="modal-info-grid">
          <div class="modal-info-card">
            <div class="modal-info-label">⏱ Delivery Time</div>
            <div class="modal-info-value">${s.deliveryTime} day${s.deliveryTime > 1 ? 's' : ''}</div>
          </div>
          <div class="modal-info-card">
            <div class="modal-info-label">⭐ Rating</div>
            <div class="modal-info-value">${s.rating.toFixed(1)} / 5.0</div>
          </div>
          <div class="modal-info-card">
            <div class="modal-info-label">💬 Reviews</div>
            <div class="modal-info-value">${s.reviewCount.toLocaleString()}</div>
          </div>
          <div class="modal-info-card">
            <div class="modal-info-label">✅ Completed Orders</div>
            <div class="modal-info-value">${s.seller?.completedOrders?.toLocaleString() || 'N/A'}</div>
          </div>
        </div>

        <div class="modal-seller-card">
          <div class="modal-seller-avatar ${av}">${s.seller?.avatar || '??'}</div>
          <div>
            <div class="modal-seller-name">${s.seller?.name || 'Anonymous'}</div>
            <div class="modal-seller-meta">${s.seller?.level || 'Freelancer'} · ${s.seller?.country || 'Unknown'}</div>
          </div>
          <div class="modal-seller-stats">
            <div class="modal-seller-orders">${s.seller?.completedOrders?.toLocaleString() || '0'}</div>
            <div class="modal-seller-orders-label">Orders done</div>
          </div>
        </div>

        <div class="modal-price-display">
          <div class="modal-price-big">$${s.price.toLocaleString()}</div>
          <div class="modal-price-label">starting price</div>
        </div>

        <div class="modal-actions">
          <button class="btn btn-primary btn-lg" id="modal-hire-btn" ${isHired ? 'disabled style="opacity:.5;cursor:not-allowed"' : ''}>
            ${isHired ? '✅ Already Hired' : '🚀 Hire Now'}
          </button>
          <button class="btn btn-outline btn-lg" id="modal-save-btn">
            ${isSaved ? '🔖 Saved' : '🤍 Save'}
          </button>
        </div>
      </div>
    `;

    // Wire up modal buttons
    if (!isHired) {
      document.getElementById('modal-hire-btn').addEventListener('click', () => {
        overlay.classList.remove('open');
        openHireModal(id, s.title, s.price);
      });
    }
    document.getElementById('modal-save-btn').addEventListener('click', async () => {
      const btn = document.getElementById('modal-save-btn');
      await toggleSave(id, { // dummy btn for card updates
        className: '', textContent: '', title: ''
      });
      const nowSaved = State.saved.has(id);
      btn.innerHTML = nowSaved ? '🔖 Saved' : '🤍 Save';
    });

  } catch (err) {
    body.innerHTML = `<div class="loading-state"><p style="color:var(--red)">❌ ${err.message}</p></div>`;
  }
}

// ── HIRE MODAL ────────────────────────────────────────────────────
function openHireModal(id, title, price) {
  const overlay = document.getElementById('hire-modal');
  document.getElementById('hire-service-name').textContent = title;
  document.getElementById('hire-service-price').textContent = `$${price.toLocaleString()}`;
  document.getElementById('hire-requirements').value = '';
  overlay.classList.add('open');

  document.getElementById('confirm-hire-btn').onclick = async () => {
    const requirements = document.getElementById('hire-requirements').value;
    await doHire(id, requirements);
    overlay.classList.remove('open');
  };
}

async function doHire(id, requirements) {
  try {
    const res = await API.hireService(id, requirements);
    State.hired.add(id);
    updateBadges();
    toast(`🎉 Service hired! Expected delivery: ${formatDelivery(res.data.expectedDelivery)}`, 'success', 5000);
    // Update modal hire btn if open
    const hireBtn = document.getElementById('modal-hire-btn');
    if (hireBtn) {
      hireBtn.textContent = '✅ Already Hired';
      hireBtn.disabled = true;
      hireBtn.style.opacity = '0.5';
    }
    // Re-render dashboard if visible
    if (State.ui.currentPage === 'dashboard') loadDashboard();
  } catch (err) {
    toast(err.message || 'Failed to hire service', 'error');
  }
}

// ── SERVICES RENDER ───────────────────────────────────────────────
async function loadAndRenderServices(params = {}) {
  const grid = document.getElementById('services-grid');
  const countEl = document.getElementById('services-count');
  if (!grid) return;

  // Show skeletons
  grid.innerHTML = Array(6).fill(0).map(() =>
    `<div class="skeleton skeleton-card"></div>`
  ).join('');

  try {
    const res = await API.getServices(params);
    State.services = res.data;
    State.filtered = res.data;

    grid.innerHTML = '';
    if (res.data.length === 0) {
      grid.innerHTML = `
        <div style="grid-column:1/-1">
          <div class="empty-state">
            <div class="empty-state-icon">🔍</div>
            <div class="empty-state-text">No services found matching your criteria.</div>
          </div>
        </div>`;
    } else {
      res.data.forEach(svc => grid.appendChild(createServiceCard(svc)));
    }
    if (countEl) countEl.textContent = `${res.count} services`;
  } catch (err) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;color:var(--red);padding:40px">${err.message}</div>`;
  }
}

function gatherFilters() {
  return {
    search: State.filters.search,
    category: State.filters.category === 'all' ? '' : State.filters.category,
    sort: State.filters.sort === 'default' ? '' : State.filters.sort,
    minPrice: State.filters.minPrice,
    maxPrice: State.filters.maxPrice,
    minRating: State.filters.minRating
  };
}

function applyFilters() {
  loadAndRenderServices(gatherFilters());
}

// ── SERVICES PAGE SETUP ───────────────────────────────────────────
function renderServicesPage() {
  applyFilters();
}

// ── CATEGORY PILLS ────────────────────────────────────────────────
async function loadCategoryPills() {
  try {
    const res = await API.getCategories();
    State.categories = res.data;
    const container = document.getElementById('category-pills');
    if (!container) return;

    container.innerHTML = `
      <div class="cat-pill active" data-cat="all">
        All <span class="cat-pill-count">${State.services.length || ''}</span>
      </div>
    `;

    res.data.forEach(cat => {
      const pill = document.createElement('div');
      pill.className = 'cat-pill';
      pill.dataset.cat = cat.name;
      pill.innerHTML = `${categoryEmoji(cat.name)} ${cat.name} <span class="cat-pill-count">${cat.count}</span>`;
      pill.addEventListener('click', () => {
        document.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        State.filters.category = cat.name;
        // Update select too
        const sel = document.getElementById('filter-category');
        if (sel) sel.value = cat.name;
        applyFilters();
        if (State.ui.currentPage !== 'services') navigate('services');
      });
      container.appendChild(pill);
    });

    // "All" pill click
    container.querySelector('[data-cat="all"]').addEventListener('click', function() {
      document.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
      this.classList.add('active');
      State.filters.category = 'all';
      const sel = document.getElementById('filter-category');
      if (sel) sel.value = 'all';
      applyFilters();
    });
  } catch (err) {
    console.error('Failed to load categories:', err);
  }
}

// ── DASHBOARD ─────────────────────────────────────────────────────
async function loadDashboard() {
  try {
    const [savedRes, hiredRes, statsRes] = await Promise.all([
      API.getSaved(), API.getHired(), API.getStats()
    ]);

    // Update stat cards
    document.getElementById('stat-saved').textContent = savedRes.count;
    document.getElementById('stat-hired').textContent = hiredRes.count;
    document.getElementById('stat-spent').textContent = `$${statsRes.data.totalSpent.toLocaleString()}`;
    document.getElementById('stat-cats').textContent = statsRes.data.categories;

    // Render saved list
    renderOrderList('saved-list', savedRes.data, 'saved');
    // Render hired list
    renderOrderList('hired-list', hiredRes.data, 'hired');
  } catch (err) {
    toast('Failed to load dashboard', 'error');
  }
}

function renderOrderList(containerId, items, type) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!items.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">${type === 'saved' ? '🔖' : '🚀'}</div>
        <div class="empty-state-text">No ${type} services yet. ${type === 'saved' ? 'Browse and save services you like!' : 'Hire a freelancer to get started!'}</div>
      </div>`;
    return;
  }

  container.innerHTML = '';
  items.forEach(item => {
    const svc = item.service;
    const catKey = categoryClass(svc.category);
    const card = document.createElement('div');
    card.className = 'order-card';
    card.innerHTML = `
      <div class="order-icon cat-${catKey}">${categoryEmoji(svc.category)}</div>
      <div class="order-info">
        <div class="order-title">${svc.title}</div>
        <div class="order-meta">
          ${svc.seller?.name || 'Unknown'} · ${type === 'hired' ? `Expected: ${formatDelivery(item.expectedDelivery)}` : `Saved: ${formatDate(item.savedAt)}`}
        </div>
      </div>
      <div class="order-price">$${svc.price.toLocaleString()}</div>
      <span class="order-status ${type === 'hired' ? 'status-pending' : 'status-saved'}">${type === 'hired' ? item.status : 'saved'}</span>
      <button class="remove-btn" data-id="${svc.id}" data-type="${type}">Remove</button>
    `;

    // Click to view
    card.addEventListener('click', (e) => {
      if (!e.target.closest('.remove-btn')) openDetailModal(svc.id);
    });

    card.querySelector('.remove-btn').addEventListener('click', async (e) => {
      e.stopPropagation();
      if (type === 'saved') {
        await toggleSave(svc.id, {});
        State.saved.delete(svc.id);
        updateBadges();
        await loadDashboard();
      }
    });

    container.appendChild(card);
  });
}

// ── DRAG & DROP ZONES ─────────────────────────────────────────────
function initDropZones() {
  const saveZone = document.getElementById('drop-save');
  const hireZone = document.getElementById('drop-hire');

  [saveZone, hireZone].forEach(zone => {
    zone.addEventListener('dragover', (e) => {
      e.preventDefault();
      zone.classList.add('drag-active');
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-active'));
    zone.addEventListener('drop', async (e) => {
      e.preventDefault();
      zone.classList.remove('drag-active');
      const id = e.dataTransfer.getData('serviceId');
      if (!id) return;

      if (zone.id === 'drop-save') {
        if (State.saved.has(id)) { toast('Already saved!', 'warning'); return; }
        try {
          await API.saveService(id);
          State.saved.add(id);
          updateBadges();
          toast('🔖 Saved via drag & drop!', 'success');
          // Update any visible card buttons
          document.querySelectorAll(`.card-save-btn[data-id="${id}"]`).forEach(b => {
            b.className = 'card-save-btn saved';
            b.textContent = '🔖';
          });
        } catch (err) { toast(err.message, 'error'); }
      } else {
        if (State.hired.has(id)) { toast('Already hired!', 'warning'); return; }
        const svc = State.services.find(s => s.id === id);
        if (svc) openHireModal(id, svc.title, svc.price);
      }
    });
  });
}

// ── HOME PAGE FEATURED ────────────────────────────────────────────
async function loadFeatured() {
  const grid = document.getElementById('featured-grid');
  if (!grid) return;
  try {
    const res = await API.getServices();
    const featured = res.data.filter(s => s.featured).slice(0, 4);
    grid.innerHTML = '';
    featured.forEach(svc => grid.appendChild(createServiceCard(svc)));
  } catch (err) {
    grid.innerHTML = `<p style="color:var(--red);grid-column:1/-1">${err.message}</p>`;
  }
}

// ── INIT ──────────────────────────────────────────────────────────
async function init() {
  // Sync saved/hired state
  try {
    const [savedRes, hiredRes] = await Promise.all([API.getSaved(), API.getHired()]);
    savedRes.data.forEach(s => State.saved.add(s.serviceId));
    hiredRes.data.forEach(h => State.hired.add(h.serviceId));
    updateBadges();
  } catch (e) { /* silent */ }

  // Load home page content
  await Promise.all([loadFeatured(), loadCategoryPills()]);

  // Hero search
  document.getElementById('hero-search-input')?.addEventListener('input', debounce((e) => {
    State.filters.search = e.target.value;
    if (State.ui.currentPage !== 'services') navigate('services');
    else applyFilters();
  }, 400));

  document.getElementById('hero-search-btn')?.addEventListener('click', () => {
    const q = document.getElementById('hero-search-input').value;
    State.filters.search = q;
    navigate('services');
  });

  // Nav search
  document.getElementById('nav-search-input')?.addEventListener('input', debounce((e) => {
    State.filters.search = e.target.value;
    if (State.ui.currentPage !== 'services') navigate('services');
    else applyFilters();
  }, 400));

  // Filter controls on services page
  document.getElementById('filter-sort')?.addEventListener('change', (e) => {
    State.filters.sort = e.target.value;
    applyFilters();
  });
  document.getElementById('filter-category')?.addEventListener('change', (e) => {
    State.filters.category = e.target.value;
    applyFilters();
    // Sync pills
    document.querySelectorAll('.cat-pill').forEach(p => {
      p.classList.toggle('active', p.dataset.cat === e.target.value);
    });
  });
  document.getElementById('filter-price')?.addEventListener('change', (e) => {
    const [min, max] = e.target.value.split('-');
    State.filters.minPrice = min || '';
    State.filters.maxPrice = max || '';
    applyFilters();
  });
  document.getElementById('filter-rating')?.addEventListener('change', (e) => {
    State.filters.minRating = e.target.value;
    applyFilters();
  });

  // Nav links
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => navigate(link.dataset.page));
  });
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.addEventListener('click', () => navigate(el.dataset.nav));
  });

  // Modals
  document.querySelectorAll('.modal-close, .modal-overlay').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target === el) {
        el.closest('.modal-overlay')?.classList.remove('open');
        if (el.classList.contains('modal-overlay')) el.classList.remove('open');
      }
    });
  });
  document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', e => e.stopPropagation()));

  document.getElementById('cancel-hire-btn')?.addEventListener('click', () => {
    document.getElementById('hire-modal').classList.remove('open');
  });

  // Drop zones (home + services page)
  initDropZones();
  initDropZoneEl('drop-save-services', 'save');
  initDropZoneEl('drop-hire-services', 'hire');

  // Start on home
  navigate('home');
}

function debounce(fn, delay) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
}

document.addEventListener('DOMContentLoaded', init);
