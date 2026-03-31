/* =====================================================================
   VAVH UNIFIED PLATFORM — management/dashboard.js
   Tab routing, dashboard render, tables, search, CSV export
   ===================================================================== */

/* Attach management nav click handlers — deferred to DOMContentLoaded */
function attachMgmtNavHandlers() {
  document.querySelectorAll('#nav-mgmt .nav-item').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
}

function switchTab(tab) {
  currentMgmtTab = tab; // persist so switching back from Finance restores the correct tab

  // Set active item + inject real indicator bar (avoids ::before repaint bug on file://)
  setNavActive('#nav-mgmt', `#nav-mgmt .nav-item[data-tab="${tab}"]`);

  const container = document.getElementById('mgmt-content');
  const title     = document.getElementById('mgmt-page-title');

  // Clear search on tab change
  const searchEl = document.getElementById('mgmt-search');
  if (searchEl) searchEl.value = '';

  // Close mobile sidebar
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.remove('open');

  if (tab === 'home') {
    title.innerText = 'Dashboard Overview';
    renderMgmtHome(container);
  } else if (tab === 'products') {
    title.innerText = 'Product List';
    renderTable(container, 'products', ['SKU','Name','Category','Price','Stock','Supplier'],
      `<button class="btn-primary-mgmt" onclick="openMgmtModal('product')">+ Add Product</button>`);
  } else if (tab === 'customers') {
    title.innerText = 'Customer Database';
    renderTable(container, 'customers', ['Name','Contact','Address'],
      `<button class="btn-primary-mgmt" onclick="openMgmtModal('customer')">+ Add Customer</button>`);
  } else if (tab === 'suppliers') {
    title.innerText = 'Supplier Network';
    renderTable(container, 'suppliers', ['Company','Contact','Designation','Phone','Address'],
      `<button class="btn-primary-mgmt" onclick="openMgmtModal('supplier')">+ Add Supplier</button>`);
  } else if (tab === 'orders') {
    title.innerText = 'Order Management';
    renderTable(container, 'orders', ['Order ID','Customer','Details','Total','Status'],
      `<button class="btn-primary-mgmt" onclick="openMgmtModal('order')">+ New Order</button>`);
  } else if (tab === 'sys-users') {
    if (currentUser && currentUser.role !== 'admin') return;
    title.innerText = 'System Users';
    renderSysUsersTable(container);
  } else if (tab === 'chat') {
    title.innerText = 'Messages & Chat';
    initializeChatData();
    renderChatView(container);
  }
}

/* ── Dashboard home ── */
function renderMgmtHome(container) {
  const p = Utils.getData('products');
  const o = Utils.getData('orders');
  const c = Utils.getData('customers');
  const lowStock = p.filter(x => parseInt(x.stock) < 5).length;

  container.innerHTML = `
    <div class="mgmt-stats-grid">
      <div class="mgmt-stat-card"><div class="mgmt-stat-icon"><i class="fas fa-box"></i></div><div><h3 style="font-size:1.6rem;font-weight:700">${p.length}</h3><p style="color:var(--text-muted-dark)">Total Products</p></div></div>
      <div class="mgmt-stat-card"><div class="mgmt-stat-icon"><i class="fas fa-shopping-cart"></i></div><div><h3 style="font-size:1.6rem;font-weight:700">${o.length}</h3><p style="color:var(--text-muted-dark)">Total Orders</p></div></div>
      <div class="mgmt-stat-card"><div class="mgmt-stat-icon"><i class="fas fa-users"></i></div><div><h3 style="font-size:1.6rem;font-weight:700">${c.length}</h3><p style="color:var(--text-muted-dark)">Customers</p></div></div>
      <div class="mgmt-stat-card" style="border-color:${lowStock > 0 ? '#ff6b6b' : 'inherit'}">
        <div class="mgmt-stat-icon" style="color:${lowStock > 0 ? '#ff6b6b' : 'inherit'}"><i class="fas fa-exclamation-triangle"></i></div>
        <div><h3 style="font-size:1.6rem;font-weight:700">${lowStock}</h3><p style="color:var(--text-muted-dark)">Low Stock Alerts</p></div>
      </div>
    </div>
    <div class="glass-panel" style="padding:25px;text-align:center;">
      <h2 style="margin-bottom:10px;">Welcome back, ${Utils.esc(currentUser.name)} 👋</h2>
      <p style="color:var(--text-muted-dark)">V.A.V.H Studio Unified Platform is active. Use the sidebar to navigate.</p>
    </div>`;
}

/* ── System Users table — reads from unified Auth store ── */
function renderSysUsersTable(container) {
  const users = Auth.getUsers();
  let html = `<div class="glass-panel" style="padding:20px;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <h3 style="font-size:1rem;font-weight:600;">System Users</h3>
      <div style="display:flex;gap:10px;">
        <button class="btn-primary-mgmt" onclick="openMgmtModal('user')">+ Create User</button>
        <button class="btn-export-mgmt" onclick="exportUsersCSV()"><i class="fas fa-download"></i> Export CSV</button>
      </div>
    </div>
    <div style="overflow-x:auto;"><table class="data-table"><thead><tr>
      <th>Name</th><th>Username</th><th>Email</th><th>Role</th><th>Designation</th><th>Actions</th>
    </tr></thead><tbody>`;

  if (users.length === 0) {
    html += `<tr><td colspan="6" style="text-align:center;padding:30px;color:var(--text-muted-dark)">No users found.</td></tr>`;
  }
  users.forEach(u => {
    const isMe    = currentUser && currentUser.id === u.id;
    const roleColor = u.role === 'admin' ? '#ffc107' : '#aecbb5';
    html += `<tr>
      <td><strong>${Utils.esc(u.name)}</strong>${isMe ? ' <span style="font-size:10px;background:rgba(76,175,80,0.3);color:#4caf50;padding:1px 6px;border-radius:8px;">You</span>' : ''}</td>
      <td style="color:var(--text-muted-dark)">@${Utils.esc(u.username)}</td>
      <td style="color:var(--text-muted-dark)">${Utils.esc(u.email || '—')}</td>
      <td><span class="status-badge" style="color:${roleColor};background:${u.role==='admin'?'rgba(255,193,7,0.2)':'rgba(174,203,181,0.2)'}">${Utils.esc(u.role)}</span></td>
      <td>${Utils.esc(u.designation || u.notes || '—')}</td>
      <td>
        <button class="action-btn edit-btn" onclick="openMgmtModal('user','${u.id}')"><i class="fas fa-edit"></i></button>
        ${!isMe ? `<button class="action-btn delete-btn" onclick="deleteItem('users','${u.id}')"><i class="fas fa-trash"></i></button>` : ''}
      </td>
    </tr>`;
  });

  html += `</tbody></table></div></div>`;
  container.innerHTML = html;
}

/* ── Export users CSV ── */
function exportUsersCSV() {
  const users = Auth.getUsers();
  if (!users.length) { showToast('No users to export!', true); return; }
  const keys = ['name','username','email','role','designation','createdAt'];
  let csv = keys.join(',') + '\n';
  users.forEach(u => { csv += keys.map(k => `"${String(u[k]||'').replace(/"/g,'""')}"`).join(',') + '\n'; });
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob); const a = document.createElement('a');
  a.href = url; a.download = `users_${Utils.today()}.csv`; a.click();
  URL.revokeObjectURL(url); showToast('Users exported!');
}

/* ── Generic table renderer ── */
function renderTable(container, type, cols, actionBtn) {
  const data = Utils.getData(type);
  let html = `<div class="glass-panel" style="padding:20px;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <h3 style="font-size:1rem;font-weight:600;">${type.charAt(0).toUpperCase() + type.slice(1)}</h3>
      <div style="display:flex;gap:10px;">
        ${actionBtn}
        <button class="btn-export-mgmt" onclick="exportToCSV('${type}')"><i class="fas fa-download"></i> Export CSV</button>
      </div>
    </div>
    <div style="overflow-x:auto;"><table class="data-table"><thead><tr>`;

  cols.forEach(c => html += `<th>${c}</th>`);
  html += `<th>Actions</th></tr></thead><tbody>`;

  if (data.length === 0) {
    html += `<tr><td colspan="${cols.length + 1}" style="text-align:center;padding:30px;color:var(--text-muted-dark)">No records found.</td></tr>`;
  }

  data.forEach(item => {
    html += `<tr>`;
    if (type === 'products') {
      html += `<td>${Utils.esc(item.sku)}</td><td>${Utils.esc(item.name)}</td><td>${Utils.esc(item.category)}</td><td>৳${item.price}</td>
        <td><span class="${parseInt(item.stock) < 5 ? 'status-badge alert-badge' : 'status-badge'}">${item.stock}</span></td><td>${Utils.esc(item.supplier || '—')}</td>`;
    } else if (type === 'customers') {
      html += `<td>${Utils.esc(item.name)}</td><td>${Utils.esc(item.contact)}</td><td>${Utils.esc(item.address)}</td>`;
    } else if (type === 'suppliers') {
      html += `<td><strong>${Utils.esc(item.company)}</strong></td><td>${Utils.esc(item.name)}</td><td>${Utils.esc(item.designation || '—')}</td><td>${Utils.esc(item.number)}</td><td>${Utils.esc(Utils.truncate(item.address || '', 30))}</td>`;
    } else if (type === 'orders') {
      const statusColor = item.status === 'Pending' ? '#ffc107' : item.status === 'Completed' ? '#4caf50' : '#ff6b6b';
      const statusBg = item.status === 'Pending' ? 'rgba(255,193,7,0.3)' : item.status === 'Completed' ? 'rgba(76,175,80,0.3)' : 'rgba(244,67,54,0.3)';
      html += `<td>${Utils.esc(item.id)}</td><td>${Utils.esc(item.customerName)}</td><td>${Utils.esc(item.productName)} (x${item.qty})</td><td>৳${item.total}</td>
        <td><span class="status-badge" style="background:${statusBg};color:${statusColor}">${Utils.esc(item.status)}</span></td>`;
    } else if (type === 'users') {
      html += `<td>${Utils.esc(item.name)}</td><td>${Utils.esc(item.email)}</td><td>${Utils.esc(item.role)}</td><td>${Utils.esc(item.designation || '—')}</td>`;
    }
    const typeKey = type === 'products' ? 'product' : type === 'users' ? 'user' : type.slice(0, -1);
    html += `<td>
      <button class="action-btn edit-btn" onclick="openMgmtModal('${typeKey}', '${item.id}')"><i class="fas fa-edit"></i></button>
      <button class="action-btn delete-btn" onclick="deleteItem('${type}', '${item.id}')"><i class="fas fa-trash"></i></button>
    </td></tr>`;
  });

  html += `</tbody></table></div></div>`;
  container.innerHTML = html;
}

/* ── Global search ── */
function handleGlobalSearch(query) {
  if (!query || !query.trim()) {
    const activeBtn = document.querySelector('#nav-mgmt .nav-item.active');
    const activeTab = activeBtn ? activeBtn.dataset.tab : 'home';
    switchTab(activeTab || 'home');
    return;
  }
  query = query.toLowerCase().trim();
  const container = document.getElementById('mgmt-content');

  const products  = Utils.getData('products').filter(p => p.name?.toLowerCase().includes(query) || p.sku?.toLowerCase().includes(query) || p.category?.toLowerCase().includes(query));
  const orders    = Utils.getData('orders').filter(o => o.id?.toLowerCase().includes(query) || o.customerName?.toLowerCase().includes(query) || o.productName?.toLowerCase().includes(query));
  const customers = Utils.getData('customers').filter(c => c.name?.toLowerCase().includes(query) || c.contact?.toLowerCase().includes(query));
  const suppliers = Utils.getData('suppliers').filter(s => s.company?.toLowerCase().includes(query) || s.name?.toLowerCase().includes(query));
  const users     = currentUser?.role === 'admin' ? Auth.getUsers().filter(u => u.name?.toLowerCase().includes(query) || u.username?.toLowerCase().includes(query) || u.email?.toLowerCase().includes(query)) : [];

  const total = products.length + orders.length + customers.length + suppliers.length + users.length;
  let html = `<div class="glass-panel" style="padding:22px;"><h3 style="color:var(--text-muted-dark);margin-bottom:16px;">Search: "<strong>${Utils.esc(query)}</strong>" — ${total} result${total !== 1 ? 's' : ''}</h3>`;

  if (total === 0) {
    html += `<div style="text-align:center;padding:40px;color:var(--text-muted-dark);"><i class="fas fa-search" style="font-size:2.5rem;opacity:0.3;margin-bottom:14px;display:block;"></i><p>No results found.</p></div>`;
  } else {
    if (products.length) html += renderSearchSection('Products', products, ['SKU','Name','Category','Price','Stock'], p => `<td>${p.sku}</td><td>${p.name}</td><td>${p.category}</td><td>৳${p.price}</td><td><span class="${parseInt(p.stock)<5?'status-badge alert-badge':'status-badge'}">${p.stock}</span></td><td><button class="action-btn edit-btn" onclick="openMgmtModal('product','${p.id}')"><i class="fas fa-edit"></i></button><button class="action-btn delete-btn" onclick="deleteItem('products','${p.id}')"><i class="fas fa-trash"></i></button></td>`);
    if (orders.length) html += renderSearchSection('Orders', orders, ['Order ID','Customer','Details','Total','Status'], o => `<td>${o.id}</td><td>${o.customerName}</td><td>${o.productName} (x${o.qty})</td><td>৳${o.total}</td><td><span class="status-badge">${o.status}</span></td><td><button class="action-btn edit-btn" onclick="openMgmtModal('order','${o.id}')"><i class="fas fa-edit"></i></button><button class="action-btn delete-btn" onclick="deleteItem('orders','${o.id}')"><i class="fas fa-trash"></i></button></td>`);
    if (customers.length) html += renderSearchSection('Customers', customers, ['Name','Contact','Address'], c => `<td>${c.name}</td><td>${c.contact}</td><td>${c.address}</td><td><button class="action-btn edit-btn" onclick="openMgmtModal('customer','${c.id}')"><i class="fas fa-edit"></i></button><button class="action-btn delete-btn" onclick="deleteItem('customers','${c.id}')"><i class="fas fa-trash"></i></button></td>`);
    if (suppliers.length) html += renderSearchSection('Suppliers', suppliers, ['Company','Contact','Phone'], s => `<td><strong>${s.company}</strong></td><td>${s.name}</td><td>${s.number}</td><td><button class="action-btn edit-btn" onclick="openMgmtModal('supplier','${s.id}')"><i class="fas fa-edit"></i></button><button class="action-btn delete-btn" onclick="deleteItem('suppliers','${s.id}')"><i class="fas fa-trash"></i></button></td>`);
    if (users.length) html += renderSearchSection('Users', users, ['Name','Username','Email','Role'], u => `<td><strong>${Utils.esc(u.name)}</strong></td><td>@${Utils.esc(u.username)}</td><td>${Utils.esc(u.email||'—')}</td><td>${Utils.esc(u.role)}</td><td><button class="action-btn edit-btn" onclick="openMgmtModal('user','${u.id}')"><i class="fas fa-edit"></i></button></td>`);
  }

  html += `</div>`;
  container.innerHTML = html;
}

function renderSearchSection(label, data, cols, rowFn) {
  let h = `<div style="margin-bottom:24px;"><h4 style="color:var(--accent-green);margin-bottom:10px;">${label} (${data.length})</h4><div style="overflow-x:auto;"><table class="data-table"><thead><tr>`;
  cols.forEach(c => h += `<th>${c}</th>`);
  h += `<th>Actions</th></tr></thead><tbody>`;
  data.forEach(item => h += `<tr>${rowFn(item)}</tr>`);
  return h + `</tbody></table></div></div>`;
}

/* ── CSV export ── */
function exportToCSV(type) {
  const data = Utils.getData(type);
  if (data.length === 0) { showToast('No data to export!', true); return; }
  const keys = Object.keys(data[0]);
  let csv = keys.join(',') + '\n';
  data.forEach(item => {
    csv += keys.map(k => {
      let v = item[k]; if (typeof v === 'string' && v.includes(',')) v = `"${v}"`;
      return v;
    }).join(',') + '\n';
  });
  const blob = new Blob([csv], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `${type}_${Utils.today()}.csv`; a.click();
  URL.revokeObjectURL(url);
  showToast('Export successful!');
}
