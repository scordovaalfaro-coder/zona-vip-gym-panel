// ==========================================================
//  app.js — Cliente API para sistema interno ZONA VIP GYM
// ==========================================================

// API_BASE relativo - el backend sirve tanto el frontend como las APIs en el mismo puerto
const API_BASE = '/api';
const TOKEN_KEY = 'zvg_token';

function getToken() { return localStorage.getItem(TOKEN_KEY); }
function setToken(t) { localStorage.setItem(TOKEN_KEY, t); }
function clearToken() { localStorage.removeItem(TOKEN_KEY); }

const api = {
  // === AUTH ===
  login: async (email, password) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return res.json();
  },

  me: async () => {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { 'Authorization': `Bearer ${getToken()}` }
    });
    return res.json();
  },

  changePassword: async (actual, nueva) => {
    const res = await fetch(`${API_BASE}/auth/change-password`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
      body: JSON.stringify({ actual, nueva })
    });
    return res.json();
  },

  // === CLASES ===
  getClasses: async () => {
    const res = await fetch(`${API_BASE}/classes`, {
      headers: { 'Authorization': `Bearer ${getToken()}` }
    });
    return res.json();
  },

  createClass: async (data) => {
    const res = await fetch(`${API_BASE}/classes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  deleteClass: async (id) => {
    const res = await fetch(`${API_BASE}/classes/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${getToken()}` }
    });
    return res.json();
  },

  // === MATRÍCULAS / SOCIOS ===
  getMemberships: async () => {
    const res = await fetch(`${API_BASE}/memberships`, {
      headers: { 'Authorization': `Bearer ${getToken()}` }
    });
    return res.json();
  },

  getFinanzas: async () => {
    const res = await fetch(`${API_BASE}/memberships/finanzas`, {
      headers: { 'Authorization': `Bearer ${getToken()}` }
    });
    return res.json();
  },

  createMembership: async (data) => {
    const res = await fetch(`${API_BASE}/memberships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  renewMembership: async (id, data) => {
    const res = await fetch(`${API_BASE}/memberships/${id}/renew`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  deleteMembership: async (id) => {
    const res = await fetch(`${API_BASE}/memberships/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${getToken()}` }
    });
    return res.json();
  },

  // === EXTRAS ===
  getExtras: async () => {
    const res = await fetch(`${API_BASE}/extras`, {
      headers: { 'Authorization': `Bearer ${getToken()}` }
    });
    return res.json();
  },

  createExtra: async (data) => {
    const res = await fetch(`${API_BASE}/extras`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  deleteExtra: async (id) => {
    const res = await fetch(`${API_BASE}/extras/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${getToken()}` }
    });
    return res.json();
  }
};

// ===== Helpers compartidos =====
async function requireSession() {
  const token = getToken();
  if (!token) { window.location.href = 'login.html'; return null; }
  try {
    const user = await api.me();
    if (user.error || user.role !== 'admin') {
      clearToken();
      window.location.href = 'login.html';
      return null;
    }
    setupLogout();
    return user;
  } catch (err) {
    clearToken();
    window.location.href = 'login.html';
    return null;
  }
}

function setupLogout() {
  const btn = document.getElementById('btn-logout');
  if (btn) {
    btn.addEventListener('click', () => {
      if (confirm('¿Cerrar sesión?')) {
        clearToken();
        window.location.href = 'login.html';
      }
    });
  }
}

function formatDate(d) {
  if (!d) return '—';
  const date = new Date(d + (d.length === 10 ? 'T00:00:00' : ''));
  if (isNaN(date.getTime())) return d;
  return date.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatPrice(n) {
  return Number(n || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1024 / 1024).toFixed(2) + ' MB';
}

function tagClass(estado) {
  return {
    'activa': 'tag-green', 'activo': 'tag-green', 'confirmada': 'tag-green', 'completado': 'tag-green',
    'pendiente': 'tag-orange', 'mantenimiento': 'tag-orange',
    'vencida': 'tag-red', 'vencido': 'tag-red', 'cancelada': 'tag-red',
  }[estado] || 'tag-gray';
}

function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  if (!t) return;
  t.className = 'toast toast--' + type;
  t.innerHTML = (type === 'success' ? '✓ ' : type === 'error' ? '✕ ' : '') + msg;
  t.hidden = false;
  requestAnimationFrame(() => t.classList.add('is-visible'));
  setTimeout(() => {
    t.classList.remove('is-visible');
    setTimeout(() => t.hidden = true, 300);
  }, 3500);
}
