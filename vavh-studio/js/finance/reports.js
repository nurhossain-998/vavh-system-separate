/* =====================================================================
   VAVH UNIFIED PLATFORM — finance/reports.js
   Reports, User Management, CSV Exporter, Google Sheets Sync, Settings
   ===================================================================== */

/* ── Reports ── */
function renderReports() {
  const sections = [
    { key:'investments', label:'Investments',        amtKey:'amount' },
    { key:'expenses',    label:'Business Expenses',  amtKey:'amount' },
    { key:'products',    label:'Product Expenses',   amtKey:'cost'   },
    { key:'marketing',   label:'Marketing & Ads',    amtKey:'amount' }
  ];
  const tbody = document.getElementById('rep-summaryTable');
  if (tbody) tbody.innerHTML = sections.map(s => {
    const d = Utils.lsGet(s.key), t = Utils.sumBy(d, s.amtKey);
    const last = [...d].sort((a, b) => new Date(b.date) - new Date(a.date))[0];
    return `<tr><td>${s.label}</td><td><span class="badge badge-blue">${d.length} records</span></td><td><span class="currency fw-600">${Utils.formatCurrency(t)}</span></td><td class="td-muted">${last ? Utils.formatDate(last.date) : '—'}</td></tr>`;
  }).join('');
}

function clearSection(key, label) {
  if (confirm(`Delete all ${label} data? This cannot be undone.`)) {
    localStorage.removeItem(key); FU.toast(`${label} cleared.`, 'info'); renderReports();
  }
}

function clearAllFinance() {
  if (confirm('Delete ALL financial data? This is permanent!')) {
    ['investments','expenses','products','marketing'].forEach(k => localStorage.removeItem(k));
    FU.toast('All financial data cleared.', 'info'); renderReports();
  }
}

/* ── User Management (finance module) ── */
const UserMgmt = {
  editId: null,

  openCreate() {
    this.editId = null;
    document.getElementById('userModalTitle').textContent = 'Create New User';
    document.getElementById('uFormSubmitBtn').textContent = 'Create User';
    document.getElementById('uFormName').value = '';
    document.getElementById('uFormUsername').value = '';
    document.getElementById('uFormPassword').value = '';
    document.getElementById('uFormPassword').placeholder = 'Min 6 characters';
    document.getElementById('uFormRole').value = 'user';
    document.getElementById('uFormNotes').value = '';
    FU.openModal('userModal');
    document.getElementById('uFormName').focus();
  },

  openEdit(user) {
    this.editId = user.id;
    document.getElementById('userModalTitle').textContent = 'Edit User';
    document.getElementById('uFormSubmitBtn').textContent = 'Save Changes';
    document.getElementById('uFormName').value     = user.name || '';
    document.getElementById('uFormUsername').value = user.username || '';
    document.getElementById('uFormPassword').value = '';
    document.getElementById('uFormPassword').placeholder = 'Leave blank to keep current';
    document.getElementById('uFormRole').value     = user.role || 'user';
    document.getElementById('uFormNotes').value    = user.notes || user.designation || '';
    FU.openModal('userModal');
  },

  editById(id) { const u = Auth.getUsers().find(u => u.id === id); if (u) this.openEdit(u); },

  save() {
    const name     = document.getElementById('uFormName').value.trim();
    const username = document.getElementById('uFormUsername').value.trim().toLowerCase();
    const password = document.getElementById('uFormPassword').value;
    const role     = document.getElementById('uFormRole').value;
    const notes    = document.getElementById('uFormNotes').value.trim();

    if (!name || !username) { FU.toast('Name and username are required.', 'error'); return; }
    if (!this.editId && password.length < 6) { FU.toast('Password must be at least 6 characters.', 'error'); return; }

    let users = Auth.getUsers();
    if (users.find(u => u.username === username && u.id !== this.editId)) { FU.toast('Username already taken.', 'error'); return; }

    if (this.editId) {
      users = users.map(u => u.id !== this.editId ? u : { ...u, name, username, role, notes, designation: notes, ...(password ? { password } : {}) });
      FU.toast('User updated successfully.', 'success');
    } else {
      users.push({ id: Utils.uid(), username, password, name, role, notes, designation: notes, createdAt: new Date().toISOString() });
      FU.toast('User created successfully!', 'success');
    }

    Auth.saveUsers(users);
    FU.closeModal('userModal');
    this.render();
  },

  deleteUser(id) {
    if (currentUser && currentUser.id === id) { FU.toast('You cannot delete your own account.', 'error'); return; }
    const users = Auth.getUsers();
    const user  = users.find(u => u.id === id);
    if (!user) return;
    if (!confirm(`Delete user "${user.name}"? This cannot be undone.`)) return;
    Auth.saveUsers(users.filter(u => u.id !== id));
    FU.toast('User deleted.', 'info');
    this.render();
  },

  render() {
    const users   = Auth.getUsers();
    const current = currentUser;
    document.getElementById('um-totalUsers').textContent    = users.length;
    document.getElementById('um-totalAdmins').textContent   = users.filter(u => u.role === 'admin').length;
    document.getElementById('um-totalStandard').textContent = users.filter(u => u.role === 'user').length;
    const container = document.getElementById('userListContainer');
    if (!container) return;
    container.innerHTML = users.map(u => {
      const isMe    = current && current.id === u.id;
      const isAdmin = u.role === 'admin';
      return `<div class="admin-user-card">
        <div class="admin-avatar">${(u.name || u.username)[0].toUpperCase()}</div>
        <div class="admin-user-info">
          <div class="admin-user-name">${Utils.esc(u.name)} ${isMe ? '<span class="badge badge-blue" style="font-size:10px">You</span>' : ''}</div>
          <div class="admin-user-meta">@${Utils.esc(u.username)}${u.notes ? ' · ' + Utils.esc(u.notes) : ''} · Created ${Utils.formatDate(u.createdAt)}</div>
        </div>
        <span class="role-badge ${isAdmin ? 'admin' : 'user'}" style="margin-right:12px">${isAdmin ? 'Admin' : 'User'}</span>
        <div class="td-actions">
          <button class="btn btn-sm btn-sec btn-icon" onclick="UserMgmt.editById('${u.id}')">${EDIT_SVG}</button>
          ${!isMe ? `<button class="btn btn-sm btn-del btn-icon" onclick="UserMgmt.deleteUser('${u.id}')">${DEL_SVG}</button>` : ''}
        </div>
      </div>`;
    }).join('');
  }
};

/* ── CSV Exporter ── */
const Exporter = {
  toCSV(data, cols) {
    if (!data || data.length === 0) return '';
    const h    = cols.map(c => `"${c.label}"`).join(',');
    const rows = data.map(r => cols.map(c => { let v = r[c.key] !== undefined ? r[c.key] : ''; v = String(v).replace(/"/g, '""'); return `"${v}"`; }).join(','));
    return [h, ...rows].join('\r\n');
  },
  download(csv, filename) {
    if (!csv) { FU.toast('No data to export.', 'error'); return; }
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename || 'export.csv'; a.style.display = 'none';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 100);
    FU.toast(`Exported ${filename}`, 'success');
  },
  exportInvestments() { this.download(this.toCSV(Utils.lsGet('investments'), [{key:'investorName',label:'Investor Name'},{key:'amount',label:'Amount'},{key:'date',label:'Date'},{key:'method',label:'Payment Method'},{key:'notes',label:'Notes'}]), 'investments.csv'); },
  exportExpenses()    { this.download(this.toCSV(Utils.lsGet('expenses'),    [{key:'employeeName',label:'Employee Name'},{key:'amount',label:'Amount'},{key:'date',label:'Date'},{key:'reason',label:'Reason'},{key:'attachment',label:'Attachment'}]), 'business_expenses.csv'); },
  exportProducts()    { this.download(this.toCSV(Utils.lsGet('products'),    [{key:'productName',label:'Product Name'},{key:'itemName',label:'Item/Material'},{key:'supplier',label:'Supplier'},{key:'quantity',label:'Quantity'},{key:'cost',label:'Cost'},{key:'date',label:'Date'}]), 'product_expenses.csv'); },
  exportMarketing()   { this.download(this.toCSV(Utils.lsGet('marketing'),   [{key:'platform',label:'Platform'},{key:'campaignName',label:'Campaign'},{key:'amount',label:'Amount'},{key:'date',label:'Date'},{key:'transactionId',label:'Transaction ID'},{key:'notes',label:'Notes'}]), 'marketing_costs.csv'); },
  exportAll() {
    const inv = Utils.lsGet('investments'), exp = Utils.lsGet('expenses'), prod = Utils.lsGet('products'), mkt = Utils.lsGet('marketing');
    let csv = '=== INVESTMENTS ===\r\n' + (this.toCSV(inv, [{key:'investorName',label:'Investor Name'},{key:'amount',label:'Amount'},{key:'date',label:'Date'},{key:'method',label:'Payment Method'},{key:'notes',label:'Notes'}])||'"No data"');
    csv += '\r\n\r\n=== BUSINESS EXPENSES ===\r\n' + (this.toCSV(exp, [{key:'employeeName',label:'Employee Name'},{key:'amount',label:'Amount'},{key:'date',label:'Date'},{key:'reason',label:'Reason'},{key:'attachment',label:'Attachment'}])||'"No data"');
    csv += '\r\n\r\n=== PRODUCT EXPENSES ===\r\n' + (this.toCSV(prod, [{key:'productName',label:'Product Name'},{key:'itemName',label:'Item/Material'},{key:'supplier',label:'Supplier'},{key:'quantity',label:'Quantity'},{key:'cost',label:'Cost'},{key:'date',label:'Date'}])||'"No data"');
    csv += '\r\n\r\n=== MARKETING & AD COSTS ===\r\n' + (this.toCSV(mkt, [{key:'platform',label:'Platform'},{key:'campaignName',label:'Campaign'},{key:'amount',label:'Amount'},{key:'date',label:'Date'},{key:'transactionId',label:'Transaction ID'},{key:'notes',label:'Notes'}])||'"No data"');
    this.download(csv, 'vavh_finance_full_export.csv');
  }
};

/* ── Google Sheets Sync ── */
const SheetsSync = {
  KEY: 'vavh_sheets_settings',
  getSettings()    { try { const r = localStorage.getItem(this.KEY); return r ? JSON.parse(r) : {}; } catch { return {}; } },
  saveSettings(s)  { localStorage.setItem(this.KEY, JSON.stringify(s)); },
  isConfigured()   { const s = this.getSettings(); return !!(s.spreadsheetId && s.accessToken); },
  getAuth()        { const s = this.getSettings(); return { spreadsheetId: s.spreadsheetId, token: s.accessToken }; },

  async apiRequest(method, path, body = null) {
    const { token } = this.getAuth();
    if (!token) throw new Error('No access token. Go to Settings.');
    const opts = { method, headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' } };
    if (body) opts.body = JSON.stringify(body);
    const res  = await fetch(`https://sheets.googleapis.com/v4/spreadsheets${path}`, opts);
    const data = await res.json();
    if (!res.ok) { if (res.status === 401) throw new Error('Token expired. Please refresh in Settings.'); throw new Error(data?.error?.message || `API error ${res.status}`); }
    return data;
  },

  async ensureSheet(title) {
    const { spreadsheetId } = this.getAuth();
    const info = await this.apiRequest('GET', `/${spreadsheetId}`);
    const ex   = info.sheets?.find(s => s.properties.title === title);
    if (ex) return ex.properties.sheetId;
    const res = await this.apiRequest('POST', `/${spreadsheetId}:batchUpdate`, { requests: [{ addSheet: { properties: { title } } }] });
    return res.replies[0].addSheet.properties.sheetId;
  },

  async writeSheet(title, headers, rows) {
    const { spreadsheetId } = this.getAuth();
    await this.ensureSheet(title);
    await this.apiRequest('PUT', `/${spreadsheetId}/values/${encodeURIComponent(title + '!A1')}?valueInputOption=USER_ENTERED`, { values: [headers, ...rows] });
    const sheetId = await this.ensureSheet(title);
    await this.apiRequest('POST', `/${spreadsheetId}:batchUpdate`, { requests: [{ repeatCell: { range: { sheetId, startRowIndex: 0, endRowIndex: 1 }, cell: { userEnteredFormat: { backgroundColor: { red: 0.357, green: 0.416, blue: 0.961 }, textFormat: { foregroundColor: { red: 1, green: 1, blue: 1 }, bold: true } } }, fields: 'userEnteredFormat(backgroundColor,textFormat)' } }] }).catch(() => {});
  },

  async syncInvestments() {
    const d = Utils.lsGet('investments');
    const investors = [...new Set(d.map(r => r.investorName).filter(Boolean))];
    const rows = [];
    investors.forEach(name => {
      const entries = d.filter(r => r.investorName === name);
      entries.forEach((r, i) => rows.push([i === 0 ? name : '', r.amount, r.date, r.method, r.notes || '']));
      rows.push(['', '', '', '', '']);
    });
    await this.writeSheet('Investments', ['Investor Name', 'Amount (৳)', 'Date', 'Payment Method', 'Notes'], rows);
  },
  async syncExpenses()  { const d = Utils.lsGet('expenses');  await this.writeSheet('Business Expenses',  ['Employee Name','Amount (৳)','Date','Reason','Attachment'], d.map(r => [r.employeeName, r.amount, r.date, r.reason, r.attachment||''])); },
  async syncProducts()  { const d = Utils.lsGet('products');  await this.writeSheet('Product Expenses',   ['Product Name','Item/Material','Supplier','Quantity','Cost (৳)','Purchase Date'], d.map(r => [r.productName, r.itemName, r.supplier||'', r.quantity, r.cost, r.date])); },
  async syncMarketing() { const d = Utils.lsGet('marketing'); await this.writeSheet('Marketing & Ads',    ['Platform','Campaign','Amount (৳)','Date','Transaction ID','Notes'], d.map(r => [r.platform, r.campaignName||'', r.amount, r.date, r.transactionId||'', r.notes||''])); },

  async syncAll(showToast = true) {
    if (!this.isConfigured()) { FU.toast('Google Sheets not configured. Go to Settings.', 'error'); return false; }
    if (showToast) FU.toast('Syncing to Google Sheets…', 'info');
    try {
      await this.syncInvestments(); await this.syncExpenses(); await this.syncProducts(); await this.syncMarketing();
      const s = this.getSettings(); s.lastSync = new Date().toISOString(); this.saveSettings(s);
      if (showToast) FU.toast('Synced to Google Sheets!', 'success');
      this.updateSyncUI(); return true;
    } catch (err) { FU.toast('Sync failed: ' + err.message, 'error'); return false; }
  },

  async autoSync(section) {
    if (!this.isConfigured()) return;
    const s = this.getSettings(); if (!s.autoSync) return;
    try {
      if (section === 'investments') await this.syncInvestments();
      else if (section === 'expenses')  await this.syncExpenses();
      else if (section === 'products')  await this.syncProducts();
      else if (section === 'marketing') await this.syncMarketing();
      const cfg = this.getSettings(); cfg.lastSync = new Date().toISOString(); this.saveSettings(cfg);
      FU.toast('Auto-synced!', 'success'); this.updateSyncUI();
    } catch (err) { FU.toast('Auto-sync failed: ' + err.message, 'error'); }
  },

  updateSyncUI() {
    const s = this.getSettings();
    document.querySelectorAll('.last-sync-time').forEach(el => el.textContent = s.lastSync ? 'Last: ' + new Date(s.lastSync).toLocaleTimeString() : 'Never');
    document.querySelectorAll('.sync-status-dot').forEach(d => d.style.background = s.lastSync ? '#22c55e' : '#9ca3af');
  },

  async testConnection() {
    const { spreadsheetId } = this.getAuth();
    if (!spreadsheetId) throw new Error('No Spreadsheet ID.');
    const info = await this.apiRequest('GET', `/${spreadsheetId}?fields=properties.title`);
    return info.properties?.title || 'Untitled';
  }
};

/* ── Settings ── */
function loadSettings() {
  const s = SheetsSync.getSettings();
  if (s.spreadsheetId) document.getElementById('spreadsheetId').value = s.spreadsheetId;
  if (s.accessToken)   document.getElementById('accessToken').value   = s.accessToken;
  document.getElementById('autoSyncToggle').checked = !!s.autoSync;
  const lt = document.getElementById('lastSyncTime'); if (lt) lt.textContent = s.lastSync ? new Date(s.lastSync).toLocaleString() : 'Never';
  if (s.spreadsheetId) { const l = document.getElementById('sheetLink'); if (l) l.href = `https://docs.google.com/spreadsheets/d/${s.spreadsheetId}/edit`; }
  if (s.sheetTitle) { const sn = document.getElementById('sheetName'); if (sn) sn.textContent = s.sheetTitle; }
  updateStatusCard(s.connected, s.sheetTitle);
  SheetsSync.updateSyncUI();
}

function updateStatusCard(connected, title) {
  const t = document.getElementById('statusText'), m = document.getElementById('statusMeta'), c = document.getElementById('statusCard');
  if (connected) { if (t) t.textContent = 'Connected'; if (m) m.textContent = title || 'Google Sheets'; if (c) c.style.borderTop = '3px solid var(--success)'; }
  else { if (t) t.textContent = 'Not Connected'; if (m) m.textContent = 'Configure below'; if (c) c.style.borderTop = ''; }
}

async function testConnection() {
  const id    = document.getElementById('spreadsheetId').value.trim();
  const token = document.getElementById('accessToken').value.trim();
  const el    = document.getElementById('tokenStatus');
  if (!id || !token) { el.className = 'token-status bad'; el.textContent = ' Please enter both fields.'; return; }
  SheetsSync.saveSettings({ ...SheetsSync.getSettings(), spreadsheetId: id, accessToken: token });
  el.className = 'token-status none'; el.textContent = '⏳ Testing…';
  try {
    const title = await SheetsSync.testConnection();
    el.className = 'token-status ok'; el.textContent = ` Connected! Sheet: "${title}"`;
    const s = SheetsSync.getSettings(); s.sheetTitle = title; s.connected = true; SheetsSync.saveSettings(s);
    updateStatusCard(true, title);
  } catch (err) { el.className = 'token-status bad'; el.textContent = ` ${err.message}`; updateStatusCard(false); }
}

function saveCredentials() {
  const id = document.getElementById('spreadsheetId').value.trim(), token = document.getElementById('accessToken').value.trim();
  if (!id || !token) { FU.toast('Please fill both fields.', 'error'); return; }
  SheetsSync.saveSettings({ ...SheetsSync.getSettings(), spreadsheetId: id, accessToken: token });
  FU.toast('Settings saved!', 'success');
}

function clearCredentials() {
  if (!confirm('Clear Google Sheets credentials?')) return;
  SheetsSync.saveSettings({});
  document.getElementById('spreadsheetId').value = ''; document.getElementById('accessToken').value = '';
  document.getElementById('tokenStatus').className = 'token-status none'; document.getElementById('tokenStatus').textContent = ' Not tested yet';
  updateStatusCard(false); FU.toast('Credentials cleared.', 'info');
}

function toggleAutoSync(cb) { const s = SheetsSync.getSettings(); s.autoSync = cb.checked; SheetsSync.saveSettings(s); FU.toast(cb.checked ? 'Auto-sync enabled!' : 'Auto-sync disabled.', 'info'); }

async function manualSync() {
  if (!SheetsSync.isConfigured()) { FU.toast('Please configure Google Sheets credentials first.', 'error'); return; }
  const btn = document.getElementById('btnSyncNow'); if (btn) { btn.textContent = '⏳ Syncing…'; btn.disabled = true; }
  await SheetsSync.syncAll(true);
  if (btn) { btn.innerHTML = '<i class="fas fa-sync"></i> Sync Now'; btn.disabled = false; }
  loadSettings();
}
