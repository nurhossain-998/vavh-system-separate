/* =====================================================================
   VAVH UNIFIED PLATFORM — finance/expenses.js
   Investments, Business Expenses, Product Expenses, Marketing
   ===================================================================== */

/* ── Investments ── */
const Investments = {
  KEY: 'investments', sortKey: 'date', sortDir: 'desc', editId: null,
  getData()    { return Utils.lsGet(this.KEY); },
  saveData(d)  { Utils.lsSet(this.KEY, d); },

  getInvestorNames() { return [...new Set(this.getData().map(d => d.investorName).filter(Boolean))].sort((a,b) => a.localeCompare(b)); },

  initAutocomplete() {
    const input    = document.getElementById('investorNameInput');
    const dropdown = document.getElementById('investorDropdown');
    if (!input || !dropdown) return;
    if (this._autoCloseHandler) {
      document.removeEventListener('click', this._autoCloseHandler);
    }
    let focusIdx = -1;

    const show = (q = '') => {
      const names = this.getInvestorNames();
      const list  = q ? names.filter(n => n.toLowerCase().includes(q.toLowerCase())) : names;
      if (!list.length) { dropdown.classList.remove('open'); return; }
      dropdown.innerHTML = list.map((n, i) => {
        const entries = this.getData().filter(d => d.investorName === n);
        const total   = Utils.sumBy(entries, 'amount');
        return `<div class="investor-option" data-name="${Utils.esc(n)}" data-idx="${i}">
          <div class="inv-avatar">${n[0].toUpperCase()}</div>
          <div><div>${Utils.esc(n)}</div><div class="inv-meta">${entries.length} investment${entries.length!==1?'s':''} · ${Utils.formatCurrency(total)}</div></div>
        </div>`;
      }).join('');
      focusIdx = -1; dropdown.classList.add('open');
      dropdown.querySelectorAll('.investor-option').forEach(opt => {
        opt.addEventListener('mousedown', e => { e.preventDefault(); input.value = opt.dataset.name; dropdown.classList.remove('open'); });
      });
    };

    input.addEventListener('input',  () => show(input.value));
    input.addEventListener('focus',  () => show(input.value));
    input.addEventListener('keydown', e => {
      const opts = dropdown.querySelectorAll('.investor-option');
      if (e.key === 'ArrowDown')   { e.preventDefault(); focusIdx = Math.min(focusIdx+1, opts.length-1); opts.forEach((o,i) => o.classList.toggle('focused', i===focusIdx)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); focusIdx = Math.max(focusIdx-1, 0); opts.forEach((o,i) => o.classList.toggle('focused', i===focusIdx)); }
      else if (e.key === 'Enter' && focusIdx >= 0) { e.preventDefault(); input.value = opts[focusIdx].dataset.name; dropdown.classList.remove('open'); }
      else if (e.key === 'Escape') dropdown.classList.remove('open');
    });
    this._autoCloseHandler = e => {
      if (!document.getElementById('investorComboWrap')?.contains(e.target)) {
        dropdown.classList.remove('open');
      }
    };
    document.addEventListener('click', this._autoCloseHandler);
  },

  openForm(record = null) {
    this.editId = record ? record.id : null;
    const form = document.getElementById('investmentForm');
    document.getElementById('inv-modalTitle').textContent = record ? 'Edit Investment' : 'Add New Investment';
    if (record) { form.investorName.value = record.investorName||''; form.amount.value = record.amount||''; form.date.value = record.date||''; form.method.value = record.method||'Cash'; form.notes.value = record.notes||''; }
    else { form.reset(); form.date.value = Utils.today(); }
    FU.openModal('investmentModal');
    this.initAutocomplete();
    setTimeout(() => document.getElementById('investorNameInput').focus(), 60);
  },

  saveRecord() {
    const form = document.getElementById('investmentForm');
    const rec  = { id: this.editId||Utils.uid(), investorName: form.investorName.value.trim(), amount: parseFloat(form.amount.value)||0, date: form.date.value, method: form.method.value, notes: form.notes.value.trim() };
    if (!rec.investorName || !rec.amount || !rec.date) { FU.toast('Please fill in all required fields.', 'error'); return; }
    let data = this.getData();
    if (this.editId) { data = data.map(d => d.id === this.editId ? rec : d); FU.toast('Investment updated!', 'success'); }
    else { data.push(rec); FU.toast('Investment added!', 'success'); }
    this.saveData(data); FU.closeModal('investmentModal'); this.render(); SheetsSync.autoSync('investments');
  },

  editById(id) { const r = this.getData().find(d => d.id === id); if (r) this.openForm(r); },
  deleteRecord(id) {
    const data = this.getData(), item = data.find(d => d.id === id);
    if (!item || !Utils.confirmDelete(item.investorName)) return;
    this.saveData(data.filter(d => d.id !== id)); FU.toast('Deleted.', 'info'); this.render(); SheetsSync.autoSync('investments');
  },

  render() {
    const all = this.getData(), total = Utils.sumBy(all, 'amount');
    document.getElementById('inv-totalCount').textContent = all.length + ' records';
    document.getElementById('inv-totalAmount').textContent = Utils.formatCurrency(total);
    let data = [...all];
    const s = document.getElementById('inv-search')?.value.toLowerCase() || '';
    if (s) data = data.filter(d => d.investorName?.toLowerCase().includes(s) || d.method?.toLowerCase().includes(s) || d.notes?.toLowerCase().includes(s));
    data = Utils.sortTable(data, this.sortKey, this.sortDir);
    document.getElementById('inv-tableBody').innerHTML = data.length === 0
      ? `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">💼</div><p>No investments found.</p></div></td></tr>`
      : data.map(d => `<tr>
          <td><span class="fw-600">${Utils.esc(d.investorName)}</span></td>
          <td><span class="currency color-success">${Utils.formatCurrency(d.amount)}</span></td>
          <td class="td-muted">${Utils.formatDate(d.date)}</td>
          <td><span class="badge ${Utils.paymentBadge(d.method)}">${Utils.esc(d.method)}</span></td>
          <td class="td-muted">${Utils.esc(Utils.truncate(d.notes||'—', 40))}</td>
          <td><div class="td-actions">
            <button class="btn btn-sm btn-sec btn-icon" onclick="Investments.editById('${d.id}')">${EDIT_SVG}</button>
            <button class="btn btn-sm btn-del btn-icon" onclick="Investments.deleteRecord('${d.id}')">${DEL_SVG}</button>
          </div></td>
        </tr>`).join('');
  }
};

/* ── Expenses ── */
const Expenses = {
  KEY: 'expenses', sortKey: 'date', sortDir: 'desc', editId: null, pendingFile: null,
  getData()   { return Utils.lsGet(this.KEY); },
  saveData(d) { Utils.lsSet(this.KEY, d); },

  openForm(record = null) {
    this.editId = record ? record.id : null; this.pendingFile = null;
    const form = document.getElementById('expenseForm');
    document.getElementById('exp-modalTitle').textContent = record ? 'Edit Expense' : 'Add Business Expense';
    document.getElementById('exp-fileName').textContent = '';
    if (record) { form.employeeName.value = record.employeeName||''; form.amount.value = record.amount||''; form.date.value = record.date||''; form.reason.value = record.reason||''; this.pendingFile = record.attachment||null; if (record.attachment) document.getElementById('exp-fileName').textContent = ' ' + record.attachment; }
    else { form.reset(); form.date.value = Utils.today(); }
    FU.openModal('expenseModal'); form.employeeName.focus();
  },

  saveRecord() {
    const form = document.getElementById('expenseForm');
    const rec  = { id: this.editId||Utils.uid(), employeeName: form.employeeName.value.trim(), amount: parseFloat(form.amount.value)||0, date: form.date.value, reason: form.reason.value.trim(), attachment: this.pendingFile||'' };
    if (!rec.employeeName || !rec.amount || !rec.date) { FU.toast('Please fill in all required fields.', 'error'); return; }
    let data = this.getData();
    if (this.editId) { data = data.map(d => d.id === this.editId ? rec : d); FU.toast('Expense updated!', 'success'); }
    else { data.push(rec); FU.toast('Expense added!', 'success'); }
    this.saveData(data); FU.closeModal('expenseModal'); this.render(); SheetsSync.autoSync('expenses');
  },

  editById(id)    { const r = this.getData().find(d => d.id === id); if (r) this.openForm(r); },
  deleteRecord(id) {
    const data = this.getData(), item = data.find(d => d.id === id);
    if (!item || !Utils.confirmDelete(item.employeeName)) return;
    this.saveData(data.filter(d => d.id !== id)); FU.toast('Deleted.', 'info'); this.render(); SheetsSync.autoSync('expenses');
  },

  render() {
    const all = this.getData(), total = Utils.sumBy(all, 'amount');
    document.getElementById('exp-totalCount').textContent = all.length + ' records';
    document.getElementById('exp-totalAmount').textContent = Utils.formatCurrency(total);
    let data = [...all];
    const s = document.getElementById('exp-search')?.value.toLowerCase() || '';
    if (s) data = data.filter(d => d.employeeName?.toLowerCase().includes(s) || d.reason?.toLowerCase().includes(s));
    data = Utils.sortTable(data, this.sortKey, this.sortDir);
    document.getElementById('exp-tableBody').innerHTML = data.length === 0
      ? `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">📋</div><p>No expenses found.</p></div></td></tr>`
      : data.map(d => `<tr>
          <td><span class="fw-600">${Utils.esc(d.employeeName)}</span></td>
          <td><span class="currency color-danger">${Utils.formatCurrency(d.amount)}</span></td>
          <td class="td-muted">${Utils.formatDate(d.date)}</td>
          <td>${Utils.esc(Utils.truncate(d.reason||'—',40))}</td>
          <td>${d.attachment ? `<span class="badge badge-blue">${Utils.esc(Utils.truncate(d.attachment,20))}</span>` : '<span class="td-muted">—</span>'}</td>
          <td><div class="td-actions">
            <button class="btn btn-sm btn-sec btn-icon" onclick="Expenses.editById('${d.id}')">${EDIT_SVG}</button>
            <button class="btn btn-sm btn-del btn-icon" onclick="Expenses.deleteRecord('${d.id}')">${DEL_SVG}</button>
          </div></td>
        </tr>`).join('');
  }
};

/* ── Finance Products ── */
const FinProducts = {
  KEY: 'products', sortKey: 'date', sortDir: 'desc', editId: null,
  getData()   { return Utils.lsGet(this.KEY); },
  saveData(d) { Utils.lsSet(this.KEY, d); },

  openForm(record = null) {
    this.editId = record ? record.id : null;
    const form = document.getElementById('productForm');
    document.getElementById('prod-modalTitle').textContent = record ? 'Edit Product Expense' : 'Add Product Expense';
    if (record) { form.productName.value = record.productName||''; form.itemName.value = record.itemName||''; form.quantity.value = record.quantity||''; form.cost.value = record.cost||''; form.date.value = record.date||''; }
    else { form.reset(); form.date.value = Utils.today(); }
    FinProducts.refreshSupplierDropdown(record ? record.supplier||'' : '');
    FU.openModal('productModal'); form.productName.focus();
  },

  refreshSupplierDropdown(currentValue = '') {
    const sel = document.getElementById('fin-supplier-select');
    const customInput = document.getElementById('fin-supplier-custom');
    if (!sel) return;
    const mgmtSuppliers = Utils.getData('suppliers');
    sel.innerHTML = '<option value="">— Select supplier —</option>';
    mgmtSuppliers.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.company;
      opt.textContent = s.company + (s.name ? ` (${s.name})` : '');
      sel.appendChild(opt);
    });
    if (currentValue) {
      const match = mgmtSuppliers.find(s => s.company === currentValue);
      if (match) { sel.value = currentValue; if (customInput) customInput.value = ''; }
      else { sel.value = ''; if (customInput) customInput.value = currentValue; }
    } else {
      if (customInput) customInput.value = '';
    }
  },

  getSupplierValue() {
    const sel = document.getElementById('fin-supplier-select');
    const custom = document.getElementById('fin-supplier-custom');
    if (sel && sel.value) return sel.value;
    if (custom && custom.value.trim()) return custom.value.trim();
    return '';
  },

  openQuickSupplier() {
    const overlay = document.createElement('div');
    overlay.id = 'fin-quick-supplier-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.55);z-index:9999;display:flex;align-items:center;justify-content:center;';
    overlay.innerHTML = `
      <div style="background:#fff;border-radius:14px;padding:28px;width:380px;max-width:95vw;box-shadow:0 20px 60px rgba(0,0,0,0.25);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;">
          <h3 style="font-size:16px;font-weight:600;color:#0f1117;">Add New Supplier</h3>
          <button onclick="document.getElementById('fin-quick-supplier-overlay').remove()" style="background:none;border:none;font-size:20px;cursor:pointer;color:#6b7280;">&times;</button>
        </div>
        <label style="display:block;font-size:12px;font-weight:500;color:#6b7280;margin-bottom:5px;">Company Name *</label>
        <input type="text" id="fqs-company" class="form-control" placeholder="e.g. Dhaka Fabric House" style="margin-bottom:10px;">
        <label style="display:block;font-size:12px;font-weight:500;color:#6b7280;margin-bottom:5px;">Contact Person</label>
        <input type="text" id="fqs-name" class="form-control" placeholder="Contact name" style="margin-bottom:10px;">
        <label style="display:block;font-size:12px;font-weight:500;color:#6b7280;margin-bottom:5px;">Phone</label>
        <input type="text" id="fqs-phone" class="form-control" placeholder="Phone number" style="margin-bottom:18px;">
        <div style="display:flex;gap:10px;">
          <button onclick="FinProducts.saveQuickSupplier()" style="flex:1;padding:10px;background:#5b6af5;color:#fff;border:none;border-radius:8px;cursor:pointer;font-family:Poppins,sans-serif;font-weight:500;">Save &amp; Select</button>
          <button onclick="document.getElementById('fin-quick-supplier-overlay').remove()" style="flex:1;padding:10px;background:#f3f4f6;color:#374151;border:none;border-radius:8px;cursor:pointer;font-family:Poppins,sans-serif;">Cancel</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    document.getElementById('fqs-company').focus();
  },

  saveQuickSupplier() {
    const company = (document.getElementById('fqs-company').value || '').trim();
    const name    = (document.getElementById('fqs-name').value || '').trim();
    const number  = (document.getElementById('fqs-phone').value || '').trim();
    if (!company) { FU.toast('Company name is required.', 'error'); return; }
    const suppliers = Utils.getData('suppliers');
    if (suppliers.find(s => s.company.toLowerCase() === company.toLowerCase())) { FU.toast('Supplier already exists!', 'error'); return; }
    const newSupplier = { id: Utils.uid(), company, name: name||'—', number: number||'—', designation: '', address: '', comments: '' };
    suppliers.push(newSupplier);
    Utils.saveData('suppliers', suppliers);
    document.getElementById('fin-quick-supplier-overlay').remove();
    FU.toast('Supplier added and selected!', 'success');
    FinProducts.refreshSupplierDropdown(company);
  },

  saveRecord() {
    const form = document.getElementById('productForm');
    const rec  = { id: this.editId||Utils.uid(), productName: form.productName.value.trim(), itemName: form.itemName.value.trim(), supplier: FinProducts.getSupplierValue(), quantity: parseFloat(form.quantity.value)||0, cost: parseFloat(form.cost.value)||0, date: form.date.value };
    if (!rec.productName || !rec.itemName || !rec.cost || !rec.date) { FU.toast('Please fill in all required fields.', 'error'); return; }
    let data = this.getData();
    if (this.editId) { data = data.map(d => d.id === this.editId ? rec : d); FU.toast('Updated!', 'success'); }
    else { data.push(rec); FU.toast('Product expense added!', 'success'); }
    this.saveData(data); FU.closeModal('productModal'); this.render(); SheetsSync.autoSync('products');
  },

  editById(id)    { const r = this.getData().find(d => d.id === id); if (r) this.openForm(r); },
  deleteRecord(id) {
    const data = this.getData(), item = data.find(d => d.id === id);
    if (!item || !Utils.confirmDelete(item.productName)) return;
    this.saveData(data.filter(d => d.id !== id)); FU.toast('Deleted.', 'info'); this.render(); SheetsSync.autoSync('products');
  },

  render() {
    const all = this.getData(), total = Utils.sumBy(all, 'cost');
    document.getElementById('prod-totalCount').textContent = all.length + ' records';
    document.getElementById('prod-totalAmount').textContent = Utils.formatCurrency(total);
    const totals = {};
    all.forEach(d => { totals[d.productName] = (totals[d.productName] || 0) + (parseFloat(d.cost) || 0); });
    const se = document.getElementById('productSummary');
    if (se) se.innerHTML = Object.keys(totals).length === 0
      ? '<p style="font-size:13px;color:var(--text-muted)">Product totals will appear here.</p>'
      : Object.entries(totals).map(([n, v]) => `<span class="product-total-badge" style="margin:3px">${Utils.esc(n)}: ${Utils.formatCurrency(v)}</span>`).join('');
    let data = [...all];
    const s = document.getElementById('prod-search')?.value.toLowerCase() || '';
    if (s) data = data.filter(d => d.productName?.toLowerCase().includes(s) || d.itemName?.toLowerCase().includes(s) || d.supplier?.toLowerCase().includes(s));
    data = Utils.sortTable(data, this.sortKey, this.sortDir);
    document.getElementById('prod-tableBody').innerHTML = data.length === 0
      ? `<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">📦</div><p>No product expenses found.</p></div></td></tr>`
      : data.map(d => `<tr>
          <td><span class="fw-600">${Utils.esc(d.productName)}</span></td>
          <td>${Utils.esc(d.itemName)}</td>
          <td class="td-muted">${Utils.esc(d.supplier||'—')}</td>
          <td>${d.quantity||'—'}</td>
          <td><span class="currency color-warning">${Utils.formatCurrency(d.cost)}</span></td>
          <td class="td-muted">${Utils.formatDate(d.date)}</td>
          <td><div class="td-actions">
            <button class="btn btn-sm btn-sec btn-icon" onclick="FinProducts.editById('${d.id}')">${EDIT_SVG}</button>
            <button class="btn btn-sm btn-del btn-icon" onclick="FinProducts.deleteRecord('${d.id}')">${DEL_SVG}</button>
          </div></td>
        </tr>`).join('');
  }
};

/* ── Marketing ── */
const Marketing = {
  KEY: 'marketing', sortKey: 'date', sortDir: 'desc', editId: null,
  getData()   { return Utils.lsGet(this.KEY); },
  saveData(d) { Utils.lsSet(this.KEY, d); },

  openForm(record = null) {
    this.editId = record ? record.id : null;
    const form = document.getElementById('marketingForm');
    document.getElementById('mkt-modalTitle').textContent = record ? 'Edit Marketing Record' : 'Add Marketing / Ad Cost';
    if (record) { form.platform.value = record.platform||'Facebook'; form.campaignName.value = record.campaignName||''; form.amount.value = record.amount||''; form.date.value = record.date||''; form.transactionId.value = record.transactionId||''; form.notes.value = record.notes||''; }
    else { form.reset(); form.date.value = Utils.today(); }
    FU.openModal('marketingModal'); form.platform.focus();
  },

  saveRecord() {
    const form = document.getElementById('marketingForm');
    const rec  = { id: this.editId||Utils.uid(), platform: form.platform.value, campaignName: form.campaignName.value.trim(), amount: parseFloat(form.amount.value)||0, date: form.date.value, transactionId: form.transactionId.value.trim(), notes: form.notes.value.trim() };
    if (!rec.platform || !rec.amount || !rec.date) { FU.toast('Please fill in all required fields.', 'error'); return; }
    let data = this.getData();
    if (this.editId) { data = data.map(d => d.id === this.editId ? rec : d); FU.toast('Updated!', 'success'); }
    else { data.push(rec); FU.toast('Campaign added!', 'success'); }
    this.saveData(data); FU.closeModal('marketingModal'); this.render(); SheetsSync.autoSync('marketing');
  },

  editById(id)    { const r = this.getData().find(d => d.id === id); if (r) this.openForm(r); },
  deleteRecord(id) {
    const data = this.getData(), item = data.find(d => d.id === id);
    if (!item || !Utils.confirmDelete(item.campaignName || item.platform)) return;
    this.saveData(data.filter(d => d.id !== id)); FU.toast('Deleted.', 'info'); this.render(); SheetsSync.autoSync('marketing');
  },

  render() {
    const all = this.getData(), total = Utils.sumBy(all, 'amount');
    document.getElementById('mkt-totalCount').textContent = all.length + ' records';
    document.getElementById('mkt-totalAmount').textContent = Utils.formatCurrency(total);
    const pt = {};
    all.forEach(d => { pt[d.platform] = (pt[d.platform] || 0) + (parseFloat(d.amount) || 0); });
    const pe = document.getElementById('platformSummary');
    if (pe) pe.innerHTML = Object.keys(pt).length === 0
      ? '<p style="font-size:13px;color:var(--text-muted)">Platform spending will appear here.</p>'
      : Object.entries(pt).map(([p, v]) => `<span class="badge ${Utils.platformBadge(p)}" style="margin:3px">${Utils.esc(p)}: ${Utils.formatCurrency(v)}</span>`).join('');
    let data = [...all];
    const s = document.getElementById('mkt-search')?.value.toLowerCase() || '';
    if (s) data = data.filter(d => d.platform?.toLowerCase().includes(s) || d.campaignName?.toLowerCase().includes(s) || d.transactionId?.toLowerCase().includes(s));
    data = Utils.sortTable(data, this.sortKey, this.sortDir);
    document.getElementById('mkt-tableBody').innerHTML = data.length === 0
      ? `<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">📢</div><p>No marketing records found.</p></div></td></tr>`
      : data.map(d => `<tr>
          <td><span class="badge ${Utils.platformBadge(d.platform)}">${Utils.esc(d.platform)}</span></td>
          <td><span class="fw-600">${Utils.esc(d.campaignName||'—')}</span></td>
          <td><span class="currency color-accent">${Utils.formatCurrency(d.amount)}</span></td>
          <td class="td-muted">${Utils.formatDate(d.date)}</td>
          <td class="td-muted">${Utils.esc(d.transactionId||'—')}</td>
          <td class="td-muted">${Utils.esc(Utils.truncate(d.notes||'—',30))}</td>
          <td><div class="td-actions">
            <button class="btn btn-sm btn-sec btn-icon" onclick="Marketing.editById('${d.id}')">${EDIT_SVG}</button>
            <button class="btn btn-sm btn-del btn-icon" onclick="Marketing.deleteRecord('${d.id}')">${DEL_SVG}</button>
          </div></td>
        </tr>`).join('');
  }
};
