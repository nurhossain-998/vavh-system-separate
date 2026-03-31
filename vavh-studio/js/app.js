/* =====================================================================
   VAVH UNIFIED PLATFORM — APP.JS
   Shared constants, utilities, and entry point
   ===================================================================== */

const MGMT_KEY = 'vavh_studio_v3';       // management module localStorage prefix
const AUTH_KEY  = 'vavh_unified_users';   // shared users store
const SESS_KEY  = 'vavh_unified_session'; // shared session store

let currentUser = null;       // currently logged-in user object
let currentEditId = null;     // management module: id of item being edited
let currentChatId = null;     // management module: active chat id
let currentModule = 'mgmt';   // 'mgmt' | 'finance'
let currentFinPage = 'dashboard'; // active finance page
let currentMgmtTab = 'home';  // tracks active management tab across module switches

/* =====================================================================
   SHARED UTILITIES — merged best implementations from both files
   ===================================================================== */
const Utils = {
  /* ── LocalStorage ── */
  lsGet(k)   { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : []; } catch { return []; } },
  lsSet(k, d) { try { localStorage.setItem(k, JSON.stringify(d)); } catch(e) { console.warn('lsSet error', e); } },

  /* ── Management data helpers ── */
  getData(key)     { return Utils.lsGet(`${MGMT_KEY}_${key}`); },
  saveData(key, d) { localStorage.setItem(`${MGMT_KEY}_${key}`, JSON.stringify(d)); },

  /* ── ID generation ── */
  uid() { return Date.now().toString(36) + Math.random().toString(36).substr(2); },
  today() { return new Date().toISOString().split('T')[0]; },

  /* ── Formatting ── */
  formatCurrency(n) {
    const v = parseFloat(n) || 0;
    return '৳' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  },
  formatDate(d) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  },
  truncate(s, l = 30) { const t = String(s || ''); return t.length > l ? t.slice(0, l) + '…' : t; },
  sumBy(arr, k)      { return arr.reduce((a, i) => a + (parseFloat(i[k]) || 0), 0); },

  /* ── HTML escape (XSS prevention) ── */
  esc(s) {
    const d = document.createElement('div');
    d.textContent = String(s || '');
    return d.innerHTML;
  },

  /* ── Sorting ── */
  sortTable(data, key, dir) {
    return [...data].sort((a, b) => {
      let va = a[key], vb = b[key];
      if (!isNaN(parseFloat(va)) && !isNaN(parseFloat(vb))) { va = parseFloat(va); vb = parseFloat(vb); }
      else { va = String(va || '').toLowerCase(); vb = String(vb || '').toLowerCase(); }
      if (va < vb) return dir === 'asc' ? -1 : 1;
      if (va > vb) return dir === 'asc' ? 1 : -1;
      return 0;
    });
  },

  /* ── Badge helpers ── */
  platformBadge(p) {
    return ({ Facebook:'badge-blue', Google:'badge-red', TikTok:'badge-gray', YouTube:'badge-red', Instagram:'badge-purple', Twitter:'badge-cyan', LinkedIn:'badge-blue' })[p] || 'badge-gray';
  },
  paymentBadge(m) {
    return ({ Cash:'badge-green', Bank:'badge-blue', 'Mobile Banking':'badge-purple' })[m] || 'badge-gray';
  },

  /* ── Confirm delete ── */
  confirmDelete(n) { return confirm(`Delete "${n}"? This cannot be undone.`); },
};

/* ── Finance modal helpers (namespaced to avoid clashing with mgmt) ── */
const FU = {
  openModal(id)  { const e = document.getElementById(id); if (e) { e.classList.add('open'); document.body.style.overflow = 'hidden'; } },
  closeModal(id) { const e = document.getElementById(id); if (e) { e.classList.remove('open'); document.body.style.overflow = ''; } },

  toast(msg, type = 'info') {
    const c = document.querySelector('.toast-container');
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.innerHTML = `<span>${type === 'success' ? '✓' : type === 'error' ? '✗' : 'ℹ'}</span><span>${Utils.esc(msg)}</span>`;
    c.appendChild(t);
    setTimeout(() => { t.classList.add('removing'); setTimeout(() => t.remove(), 250); }, 3000);
  }
};

/* ── Management toast ── */
function showToast(msg, isError = false) {
  const toast = document.getElementById('toast-mgmt');
  toast.innerText = msg;
  toast.style.background = isError ? '#ff6b6b' : '#4caf50';
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 2800);
}

/* =====================================================================
   ENTRY POINT — everything that touches the DOM waits for it to be ready
   ===================================================================== */
document.addEventListener('DOMContentLoaded', () => {

  // ── Nav handler attachment ──────────────────────────────────────────
  attachMgmtNavHandlers();
  attachFinanceNavHandlers();

  // ── Finance form submissions ────────────────────────────────────────
  document.getElementById('investmentForm').addEventListener('submit', e => { e.preventDefault(); Investments.saveRecord(); });
  document.getElementById('expenseForm').addEventListener('submit',    e => { e.preventDefault(); Expenses.saveRecord(); });
  document.getElementById('productForm').addEventListener('submit',    e => { e.preventDefault(); FinProducts.saveRecord(); });
  document.getElementById('marketingForm').addEventListener('submit',  e => { e.preventDefault(); Marketing.saveRecord(); });
  document.getElementById('userForm').addEventListener('submit',       e => { e.preventDefault(); UserMgmt.save(); });

  // ── Finance search inputs ───────────────────────────────────────────
  document.getElementById('inv-search').addEventListener('input', () => Investments.render());
  document.getElementById('exp-search').addEventListener('input', () => Expenses.render());
  document.getElementById('prod-search').addEventListener('input', () => FinProducts.render());
  document.getElementById('mkt-search').addEventListener('input',  () => Marketing.render());

  // ── Finance table sort headers ──────────────────────────────────────
  applySortHeaders('inv',  Investments);
  applySortHeaders('exp',  Expenses);
  applySortHeaders('prod', FinProducts);
  applySortHeaders('mkt',  Marketing);

  // ── Attachment file input ───────────────────────────────────────────
  document.getElementById('attachmentInput').addEventListener('change', e => {
    const f = e.target.files[0]; const el = document.getElementById('exp-fileName');
    if (f) { Expenses.pendingFile = f.name; if (el) el.textContent = ' ' + f.name; }
    else   { Expenses.pendingFile = null;   if (el) el.textContent = ''; }
  });

  // ── Mobile sidebar overlay ──────────────────────────────────────────
  document.getElementById('sidebar-overlay').addEventListener('click', () => {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-overlay').classList.remove('open');
  });

  // ── Login keyboard shortcuts ────────────────────────────────────────
  document.getElementById('login-password').addEventListener('keydown', e => {
    if (e.key === 'Enter') Auth.login();
  });
  document.getElementById('login-identifier').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('login-password').focus();
  });

  // ── Management modal — close on overlay click ───────────────────────
  document.getElementById('mgmt-modal-overlay').addEventListener('click', function(e) {
    if (e.target === this) closeMgmtModal();
  });

  // ── Bootstrap auth / session check ─────────────────────────────────
  Auth.checkSession();
});

// Finance table sort header helper
function applySortHeaders(selector, module) {
  document.querySelectorAll(`th[data-sort="${selector}"]`).forEach(th => {
    th.addEventListener('click', () => {
      const k = th.dataset.key;
      module.sortDir = module.sortKey === k && module.sortDir === 'asc' ? 'desc' : 'asc';
      module.sortKey = k;
      document.querySelectorAll(`th[data-sort="${selector}"]`).forEach(h => {
        h.classList.toggle('sorted', h.dataset.key === k);
        const icon = h.querySelector('span');
        if (icon) icon.textContent = h.dataset.key === k ? (module.sortDir === 'asc' ? '↑' : '↓') : '↕';
      });
      module.render();
    });
  });
}

// Sync Finance supplier dropdown whenever Management suppliers are created/updated
window.addEventListener('vavh-suppliers-updated', () => {
  const modal = document.getElementById('productModal');
  if (modal && modal.classList.contains('open')) {
    FinProducts.refreshSupplierDropdown(FinProducts.getSupplierValue());
  }
});
