/* =====================================================================
   VAVH UNIFIED PLATFORM — finance/finance.js
   Finance navigation, dashboard, shared SVG icons
   ===================================================================== */

/* ── Page navigation ── */
function finNavigate(page) {
  currentFinPage = page;

  document.querySelectorAll('.fin-page').forEach(p => p.classList.remove('active'));
  const pg = document.getElementById('fin-page-' + page);
  if (pg) pg.classList.add('active');

  setNavActive('#nav-finance', `#nav-finance .nav-item[data-fin-page="${page}"]`);

  if      (page === 'dashboard')   FinDashboard.init();
  else if (page === 'investments') Investments.render();
  else if (page === 'expenses')    Expenses.render();
  else if (page === 'products')    FinProducts.render();
  else if (page === 'marketing')   Marketing.render();
  else if (page === 'reports')     renderReports();
  else if (page === 'settings')    loadSettings();
  else if (page === 'fin-users')   UserMgmt.render();

  if (currentUser && currentUser.role !== 'admin') {
    document.querySelectorAll('#module-finance .btn-del.btn-icon').forEach(el => el.style.display = 'none');
  }

  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.remove('open');
}

/* Attach finance nav handlers — deferred to DOMContentLoaded */
function attachFinanceNavHandlers() {
  document.querySelectorAll('#nav-finance .nav-item').forEach(btn => {
    btn.addEventListener('click', () => finNavigate(btn.dataset.finPage));
  });
}

/* ── Finance Dashboard ── */
const FinDashboard = {
  init() {
    const inv  = Utils.lsGet('investments'), exp = Utils.lsGet('expenses');
    const prod = Utils.lsGet('products'),    mkt = Utils.lsGet('marketing');
    const tI = Utils.sumBy(inv,'amount'), tE = Utils.sumBy(exp,'amount');
    const tP = Utils.sumBy(prod,'cost'),  tM = Utils.sumBy(mkt,'amount');
    const bal = tI - tE - tP - tM;

    ['stat-investment','stat-expenses','stat-products','stat-marketing','stat-balance'].forEach((id, i) => {
      const el = document.getElementById(id);
      if (el) el.textContent = Utils.formatCurrency([tI, tE, tP, tM, bal][i]);
    });

    const bc = document.getElementById('balance-change');
    if (bc) { bc.textContent = bal >= 0 ? '↑ Positive' : '↓ Negative'; bc.className = 'card-change ' + (bal >= 0 ? 'positive' : 'negative'); }

    const all = [
      ...inv.map(i  => ({ type:'investment', name:i.investorName,   amount:parseFloat(i.amount)||0,  date:i.date, label:'Investment', icon:'💼' })),
      ...exp.map(e  => ({ type:'expense',    name:e.employeeName,    amount:parseFloat(e.amount)||0,  date:e.date, label:Utils.truncate(e.reason||'Expense',20), icon:'📋' })),
      ...prod.map(p => ({ type:'product',    name:p.productName,     amount:parseFloat(p.cost)||0,    date:p.date, label:Utils.truncate(p.itemName||'Product',20), icon:'📦' })),
      ...mkt.map(m  => ({ type:'marketing',  name:m.platform,        amount:parseFloat(m.amount)||0,  date:m.date, label:Utils.truncate(m.campaignName||'Campaign',20), icon:'📢' }))
    ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);

    const rl = document.getElementById('recentList');
    if (rl) rl.innerHTML = all.length === 0
      ? '<div class="empty-state"><div class="empty-icon">📊</div><p>No transactions yet.</p></div>'
      : all.map(tx => `<li class="recent-item">
          <div class="tx-icon">${tx.icon}</div>
          <div class="tx-info"><div class="tx-name">${Utils.esc(tx.name)}</div><div class="tx-meta">${Utils.esc(tx.label)} · ${Utils.formatDate(tx.date)}</div></div>
          <div class="tx-amount ${tx.type==='investment'?'income':'expense'}">${tx.type==='investment'?'+':'-'}${Utils.formatCurrency(tx.amount)}</div>
        </li>`).join('');

    const total = tE + tP + tM || 1;
    const sb = document.getElementById('spendBreakdown');
    if (sb) sb.innerHTML = [
      { l:'Business Expenses', v:tE, c:'#ef4444' },
      { l:'Product Expenses',  v:tP, c:'#f59e0b' },
      { l:'Marketing & Ads',   v:tM, c:'#06b6d4' }
    ].map(b => `<div class="progress-wrap">
        <div class="progress-label"><span>${b.l}</span><span>${Utils.formatCurrency(b.v)} (${(b.v/total*100).toFixed(1)}%)</span></div>
        <div class="progress-bar"><div class="progress-fill" style="width:${Math.min(b.v/total*100,100)}%;background:${b.c}"></div></div>
      </div>`).join('');
  }
};

/* ── SVG icons for finance tables ── */
const EDIT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
const DEL_SVG  = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`;
