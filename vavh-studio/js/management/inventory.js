/* =====================================================================
   VAVH UNIFIED PLATFORM — management/inventory.js
   CRUD modals, form submissions, orders, profile
   ===================================================================== */

function openMgmtModal(type, id = null) {
  currentEditId = id;
  const overlay = document.getElementById('mgmt-modal-overlay');
  const modal   = document.getElementById('mgmt-generic-modal');
  const profile = document.getElementById('mgmt-profile-modal');
  const chatMod = document.getElementById('mgmt-chat-modal');
  overlay.classList.remove('hidden');
  modal.classList.remove('hidden');
  profile.classList.add('hidden');
  chatMod.classList.add('hidden');

  const body  = document.getElementById('mgmt-modal-body');
  const title = document.getElementById('mgmt-modal-title');
  let data = {};
  if (id) data = Utils.getData(type === 'product' ? 'products' : type === 'order' ? 'orders' : type + 's').find(i => i.id === id) || {};
  // Users live in the unified Auth store, not the management prefix store
  if (type === 'user' && id) data = Auth.getUsers().find(i => i.id === id) || {};

  if (type === 'product') {
    title.innerText = id ? 'Edit Product' : 'New Product';
    const suppliers = Utils.getData('suppliers').map(s => `<option value="${Utils.esc(s.company)}">${Utils.esc(s.company)}</option>`).join('');
    body.innerHTML = `
      <form onsubmit="handleFormSubmit(event, 'products')">
        <div class="form-grid">
          <div><label class="form-label-mgmt">Name *</label><input type="text" name="name" class="form-input-mgmt" value="${Utils.esc(data.name||'')}" required></div>
          <div><label class="form-label-mgmt">SKU *</label><input type="text" name="sku" class="form-input-mgmt" value="${Utils.esc(data.sku||'')}" required></div>
          <div><label class="form-label-mgmt">Category *</label><input type="text" name="category" class="form-input-mgmt" value="${Utils.esc(data.category||'')}" required></div>
          <div><label class="form-label-mgmt">Price (৳) *</label><input type="number" step="0.01" name="price" class="form-input-mgmt" value="${data.price||''}" required></div>
          <div><label class="form-label-mgmt">Stock *</label><input type="number" name="stock" class="form-input-mgmt" value="${data.stock||''}" required></div>
          <div><label class="form-label-mgmt">Supplier</label><select name="supplier" class="form-input-mgmt"><option value="">Select</option>${suppliers}</select></div>
        </div>
        <button class="btn-primary-mgmt" style="margin-top:16px;width:100%">${id ? 'Update Product' : 'Add Product'}</button>
      </form>`;
    if (data.supplier) setTimeout(() => { const sel = body.querySelector('select[name="supplier"]'); if (sel) sel.value = data.supplier; }, 0);
  } else if (type === 'supplier') {
    title.innerText = id ? 'Edit Supplier' : 'New Supplier';
    body.innerHTML = `
      <form onsubmit="handleFormSubmit(event, 'suppliers')">
        <div class="form-grid">
          <div><label class="form-label-mgmt">Company *</label><input type="text" name="company" class="form-input-mgmt" value="${Utils.esc(data.company||'')}" required></div>
          <div><label class="form-label-mgmt">Contact Person *</label><input type="text" name="name" class="form-input-mgmt" value="${Utils.esc(data.name||'')}" required></div>
          <div><label class="form-label-mgmt">Designation</label><input type="text" name="designation" class="form-input-mgmt" value="${Utils.esc(data.designation||'')}"></div>
          <div><label class="form-label-mgmt">Phone *</label><input type="text" name="number" class="form-input-mgmt" value="${Utils.esc(data.number||'')}" required></div>
          <div class="full-width"><label class="form-label-mgmt">Address</label><input type="text" name="address" class="form-input-mgmt" value="${Utils.esc(data.address||'')}"></div>
          <div class="full-width"><label class="form-label-mgmt">Comments</label><textarea name="comments" class="form-input-mgmt">${Utils.esc(data.comments||'')}</textarea></div>
        </div>
        <button class="btn-primary-mgmt" style="margin-top:16px;width:100%">${id ? 'Update Supplier' : 'Add Supplier'}</button>
      </form>`;
  } else if (type === 'customer') {
    title.innerText = id ? 'Edit Customer' : 'New Customer';
    body.innerHTML = `
      <form onsubmit="handleFormSubmit(event, 'customers')">
        <div class="form-grid">
          <div class="full-width"><label class="form-label-mgmt">Name *</label><input type="text" name="name" class="form-input-mgmt" value="${Utils.esc(data.name||'')}" required></div>
          <div class="full-width"><label class="form-label-mgmt">Phone *</label><input type="text" name="contact" class="form-input-mgmt" value="${Utils.esc(data.contact||'')}" required></div>
          <div class="full-width"><label class="form-label-mgmt">Address</label><textarea name="address" class="form-input-mgmt">${Utils.esc(data.address||'')}</textarea></div>
        </div>
        <button class="btn-primary-mgmt" style="margin-top:16px;width:100%">${id ? 'Update Customer' : 'Add Customer'}</button>
      </form>`;
  } else if (type === 'user') {
    title.innerText = id ? 'Edit User' : 'New User';
    body.innerHTML = `
      <form onsubmit="handleFormSubmit(event, 'users')">
        <div class="form-grid">
          <div><label class="form-label-mgmt">Full Name *</label><input type="text" name="name" class="form-input-mgmt" value="${Utils.esc(data.name||'')}" required></div>
          <div><label class="form-label-mgmt">Username *</label><input type="text" name="username" class="form-input-mgmt" value="${Utils.esc(data.username||'')}" required></div>
          <div><label class="form-label-mgmt">Email *</label><input type="email" name="email" class="form-input-mgmt" value="${Utils.esc(data.email||'')}" required></div>
          <div><label class="form-label-mgmt">Password ${id ? '(leave blank to keep current)' : '*'}</label><input type="password" name="password" class="form-input-mgmt" placeholder="${id ? 'Leave blank to keep current' : 'Enter password'}" ${id ? '' : 'required'}></div>
          <div><label class="form-label-mgmt">Role</label><select name="role" class="form-input-mgmt"><option value="user" ${data.role==='user'?'selected':''}>User</option><option value="admin" ${data.role==='admin'?'selected':''}>Admin</option></select></div>
          <div><label class="form-label-mgmt">Designation *</label><input type="text" name="designation" class="form-input-mgmt" value="${Utils.esc(data.designation||'')}" required></div>
        </div>
        <button class="btn-primary-mgmt" style="margin-top:16px;width:100%">${id ? 'Update User' : 'Create User'}</button>
      </form>`;
  } else if (type === 'order') {
    if (id) {
      // Edit: change status only
      title.innerText = 'Edit Order Status';
      body.innerHTML = `
        <form onsubmit="handleEditOrder(event,'${id}')">
          <div class="form-grid">
            <div class="full-width"><label class="form-label-mgmt">Order ID</label><input class="form-input-mgmt" value="${Utils.esc(data.id||'')}" disabled style="opacity:.6"></div>
            <div class="full-width"><label class="form-label-mgmt">Customer</label><input class="form-input-mgmt" value="${Utils.esc(data.customerName||'')}" disabled style="opacity:.6"></div>
            <div class="full-width"><label class="form-label-mgmt">Product</label><input class="form-input-mgmt" value="${Utils.esc(data.productName||'')} (x${data.qty||1})" disabled style="opacity:.6"></div>
            <div class="full-width"><label class="form-label-mgmt">Total</label><input class="form-input-mgmt" value="৳${data.total||0}" disabled style="opacity:.6"></div>
            <div class="full-width"><label class="form-label-mgmt">Status *</label>
              <select name="status" class="form-input-mgmt" required>
                <option value="Pending" ${data.status==='Pending'?'selected':''}>Pending</option>
                <option value="Completed" ${data.status==='Completed'?'selected':''}>Completed</option>
                <option value="Cancelled" ${data.status==='Cancelled'?'selected':''}>Cancelled</option>
              </select>
            </div>
          </div>
          <button class="btn-primary-mgmt" style="margin-top:16px;width:100%">Update Order Status</button>
        </form>`;
    } else {
      // New order
      const products  = Utils.getData('products');
      const customers = Utils.getData('customers');
      const prodOpts  = products.map(p => `<option value="${p.id}" data-n="${Utils.esc(p.name)}" data-p="${p.price}">${Utils.esc(p.name)} (${Utils.esc(p.sku)}) — ৳${p.price}</option>`).join('');
      const custOpts  = customers.map(c => `<option value="${Utils.esc(c.name)}">${Utils.esc(c.name)} (${Utils.esc(c.contact)})</option>`).join('');
      title.innerText = 'New Order';
      body.innerHTML = `
        <form onsubmit="handleOrderSubmit(event)">
          <div class="form-grid">
            <div class="full-width"><label class="form-label-mgmt">Product *</label><select id="ord-prod" name="productId" class="form-input-mgmt" required><option value="">Select Product</option>${prodOpts}</select></div>
            <div><label class="form-label-mgmt">Quantity *</label><input type="number" name="qty" class="form-input-mgmt" min="1" value="1" required></div>
            <div class="full-width"><label class="form-label-mgmt">Customer *</label>
              <div style="display:flex;gap:8px;">
                <select id="ord-cust" name="customer" class="form-input-mgmt" style="flex:1"><option value="">Select Customer</option>${custOpts}</select>
                <button type="button" class="btn-primary-mgmt" style="padding:8px 12px;white-space:nowrap;font-size:12px;" onclick="openCreateCustomerModal()">+ New</button>
              </div>
            </div>
          </div>
          <button class="btn-primary-mgmt" style="margin-top:16px;width:100%">Create Order</button>
        </form>`;
    }
  }
}

function closeMgmtModal() {
  document.getElementById('mgmt-modal-overlay').classList.add('hidden');
}

function openProfile() {
  if (!currentUser) return;
  const overlay = document.getElementById('mgmt-modal-overlay');
  overlay.classList.remove('hidden');
  document.getElementById('mgmt-generic-modal').classList.add('hidden');
  document.getElementById('mgmt-chat-modal').classList.add('hidden');
  document.getElementById('mgmt-profile-modal').classList.remove('hidden');
  document.getElementById('prof-name').value        = currentUser.name || '';
  document.getElementById('prof-designation').value = currentUser.designation || currentUser.notes || '';
  document.getElementById('prof-pass').value        = '';
  const avatarEl = document.getElementById('preview-avatar');
  if (currentUser.avatar && currentUser.avatar.startsWith('data:')) {
    avatarEl.src = currentUser.avatar;
  } else {
    const initials = (currentUser.name || 'U')[0].toUpperCase();
    avatarEl.src = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='90' height='90'><rect width='90' height='90' rx='45' fill='%234caf50'/><text x='45' y='58' text-anchor='middle' font-size='36' font-family='sans-serif' fill='white'>${initials}</text></svg>`;
  }
}

/* ── CRUD submit handler ── */
function handleFormSubmit(e, type) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const newItem  = Object.fromEntries(formData.entries());

  const tabAfter = { products:'products', suppliers:'suppliers', customers:'customers', users:'sys-users', orders:'orders' };

  if (type === 'users') {
    const name     = newItem.name?.trim();
    const username = newItem.username?.trim().toLowerCase();
    const password = newItem.password;
    const role     = newItem.role || 'user';
    const desig    = newItem.designation?.trim() || '';

    if (!name || !username) { showToast('Name and username are required!', true); return; }

    let users = Auth.getUsers();
    if (users.find(u => u.username === username && u.id !== currentEditId)) {
      showToast('Username already taken!', true); return;
    }

    if (currentEditId) {
      users = users.map(u => u.id !== currentEditId ? u : { ...u, name, username, role, designation: desig, notes: desig, ...(password ? { password } : {}) });
      Auth.saveUsers(users);
      currentEditId = null;
      closeMgmtModal();
      showToast('✓ User Updated');
    } else {
      if (!password || password.length < 4) { showToast('Password required (min 4 chars)!', true); return; }
      users.push({ id: Utils.uid(), name, username, password, role, designation: desig, notes: desig, createdAt: new Date().toISOString() });
      Auth.saveUsers(users);
      closeMgmtModal();
      showToast('✓ User Created');
    }
    setTimeout(() => switchTab('sys-users'), 200);
    return;
  }

  let list = Utils.getData(type);

  if (currentEditId) {
    const idx = list.findIndex(i => i.id === currentEditId);
    if (idx > -1) {
      list[idx] = { ...list[idx], ...newItem };
      Utils.saveData(type, list);
      currentEditId = null;
      closeMgmtModal();
      showToast('✓ Updated Successfully');
      if (type === 'suppliers') window.dispatchEvent(new CustomEvent('vavh-suppliers-updated'));
      setTimeout(() => switchTab(tabAfter[type] || 'home'), 200);
    }
  } else {
    newItem.id = Utils.uid();
    list.push(newItem);
    Utils.saveData(type, list);
    closeMgmtModal();
    showToast('✓ Created Successfully');
    if (type === 'suppliers') window.dispatchEvent(new CustomEvent('vavh-suppliers-updated'));
    setTimeout(() => switchTab(tabAfter[type] || 'home'), 200);
  }
}

function deleteItem(type, id) {
  if (!confirm('Delete this item? This cannot be undone.')) return;
  const tabAfter = { products:'products', suppliers:'suppliers', customers:'customers', users:'sys-users', orders:'orders' };

  if (type === 'users') {
    if (currentUser && currentUser.id === id) { showToast('Cannot delete your own account!', true); return; }
    Auth.saveUsers(Auth.getUsers().filter(u => u.id !== id));
  } else {
    Utils.saveData(type, Utils.getData(type).filter(i => i.id !== id));
  }
  showToast('Item deleted');
  switchTab(tabAfter[type] || 'home');
}

function handleEditOrder(e, orderId) {
  e.preventDefault();
  const status = new FormData(e.target).get('status');
  let orders = Utils.getData('orders');
  const idx = orders.findIndex(o => o.id === orderId);
  if (idx > -1) {
    orders[idx].status = status;
    orders[idx].updatedAt = new Date().toISOString();
    Utils.saveData('orders', orders);
    closeMgmtModal();
    showToast('Order status updated!');
    switchTab('orders');
  }
}

function handleOrderSubmit(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const select   = document.getElementById('ord-prod');
  const custSel  = document.getElementById('ord-cust');

  if (!custSel.value) { showToast('Please select a customer!', true); return; }

  const opt  = select.options[select.selectedIndex];
  const qty  = parseInt(formData.get('qty'));
  const pId  = formData.get('productId');

  let products = Utils.getData('products');
  const pIdx  = products.findIndex(p => p.id === pId);

  if (pIdx === -1) { showToast('Product not found!', true); return; }
  if (parseInt(products[pIdx].stock) < qty) { showToast('Insufficient stock! Available: ' + products[pIdx].stock, true); return; }

  products[pIdx].stock = parseInt(products[pIdx].stock) - qty;
  Utils.saveData('products', products);

  const existingOrders = Utils.getData('orders');
  const maxNum = existingOrders.reduce((max, o) => {
    const n = parseInt((o.id || '').replace('ID', '')) || 0;
    return n > max ? n : max;
  }, 0);
  const orderId = 'ID' + String(maxNum + 1).padStart(4, '0');

  const order = {
    id: orderId, customerName: custSel.value,
    productName: opt.getAttribute('data-n'), qty,
    total: (parseFloat(opt.getAttribute('data-p')) * qty).toFixed(2),
    status: 'Pending', createdAt: new Date().toISOString()
  };

  existingOrders.unshift(order);
  Utils.saveData('orders', existingOrders);
  closeMgmtModal();
  showToast('Order Created: ' + orderId);
  switchTab('orders');
}

/* ── Quick customer creation from order modal ── */
function openCreateCustomerModal() {
  const overlay = document.getElementById('mgmt-modal-overlay');
  document.getElementById('mgmt-generic-modal').classList.add('hidden');
  let existing = document.getElementById('quick-cust-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'quick-cust-modal';
  modal.className = 'modal-box-mgmt';
  modal.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:2000;width:400px;';
  modal.innerHTML = `
    <div class="modal-header-mgmt"><h3>Create New Customer</h3><button type="button" class="modal-close-btn" onclick="document.getElementById('quick-cust-modal').remove()"><i class="fas fa-times"></i></button></div>
    <form onsubmit="handleQuickCustomerCreate(event)">
      <label class="form-label-mgmt">Name *</label>
      <input type="text" id="qc-name" class="form-input-mgmt" placeholder="Customer name" required style="margin-bottom:10px;">
      <label class="form-label-mgmt">Phone *</label>
      <input type="text" id="qc-phone" class="form-input-mgmt" placeholder="Phone number" required style="margin-bottom:10px;">
      <label class="form-label-mgmt">Address</label>
      <textarea id="qc-addr" class="form-input-mgmt" placeholder="Address (optional)" style="margin-bottom:14px;height:70px;"></textarea>
      <div style="display:flex;gap:10px;">
        <button type="submit" class="btn-primary-mgmt" style="flex:1">Create &amp; Select</button>
        <button type="button" class="btn-export-mgmt" style="flex:1" onclick="document.getElementById('quick-cust-modal').remove()">Cancel</button>
      </div>
    </form>`;
  overlay.appendChild(modal);
  document.getElementById('qc-name').focus();
}

function handleQuickCustomerCreate(e) {
  e.preventDefault();
  const name    = document.getElementById('qc-name').value.trim();
  const contact = document.getElementById('qc-phone').value.trim();
  const address = document.getElementById('qc-addr').value.trim();
  if (!name || !contact) { showToast('Name and phone required!', true); return; }

  const customers = Utils.getData('customers');
  if (customers.find(c => c.name.toLowerCase() === name.toLowerCase())) { showToast('Customer already exists!', true); return; }

  const newCustomer = { id: Utils.uid(), name, contact, address: address || 'N/A' };
  customers.push(newCustomer);
  Utils.saveData('customers', customers);

  const sel = document.getElementById('ord-cust');
  if (sel) { const opt = document.createElement('option'); opt.value = name; opt.textContent = name; opt.selected = true; sel.appendChild(opt); }

  document.getElementById('quick-cust-modal').remove();
  document.getElementById('mgmt-generic-modal').classList.remove('hidden');
  showToast('Customer created and selected!');
}

/* ── Profile update ── */
function previewImage(input) {
  if (input.files && input.files[0]) {
    const reader = new FileReader();
    reader.onload = e => document.getElementById('preview-avatar').src = e.target.result;
    reader.readAsDataURL(input.files[0]);
  }
}

function handleProfileUpdate(e) {
  e.preventDefault();
  if (!currentUser) return;
  const name   = document.getElementById('prof-name').value.trim();
  const desig  = document.getElementById('prof-designation').value.trim();
  const pass   = document.getElementById('prof-pass').value;
  const rawSrc = document.getElementById('preview-avatar').src;
  const avatar = rawSrc.startsWith('data:') ? rawSrc : (currentUser.avatar || '');

  if (!name) { showToast('Name cannot be empty!', true); return; }

  let users = Auth.getUsers();
  const idx = users.findIndex(u => u.id === currentUser.id);
  if (idx > -1) {
    users[idx].name        = name;
    users[idx].designation = desig;
    users[idx].notes       = desig;
    users[idx].avatar      = avatar;
    if (pass) users[idx].password = pass;
    Auth.saveUsers(users);
    currentUser = users[idx];
    Auth.setSession(currentUser);
    Auth.updateSidebarUser(currentUser);
    closeMgmtModal();
    showToast('Profile updated!');
  }
}
