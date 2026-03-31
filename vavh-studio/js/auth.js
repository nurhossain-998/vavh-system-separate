/* =====================================================================
   VAVH UNIFIED PLATFORM — AUTH.JS
   Unified authentication for both modules
   ===================================================================== */

const Auth = {
  /* Initialise default admin if no users exist */
  initDefaults() {
    const users = this.getUsers();
    if (!users.length) {
      this.saveUsers([{
        id: 'USR01', username: 'admin', name: 'VAVH Admin',
        email: 'admin@vavh.studio', password: 'admin',
        role: 'admin', designation: 'System Owner',
        avatar: '', createdAt: new Date().toISOString()
      }]);
    }
  },

  getUsers()       { return Utils.lsGet(AUTH_KEY); },
  saveUsers(users) { Utils.lsSet(AUTH_KEY, users); },

  getCurrentUser() {
    try { const r = sessionStorage.getItem(SESS_KEY); return r ? JSON.parse(r) : null; } catch { return null; }
  },
  setSession(user) { sessionStorage.setItem(SESS_KEY, JSON.stringify(user)); },
  clearSession()   { sessionStorage.removeItem(SESS_KEY); },

  login() {
    const id  = document.getElementById('login-identifier').value.trim();
    const pwd = document.getElementById('login-password').value;
    const err = document.getElementById('login-error');
    err.classList.remove('show');

    if (!id || !pwd) {
      err.textContent = 'Please enter your credentials.';
      err.classList.add('show');
      return;
    }

    const users = this.getUsers();
    // Support login by email, username, or full name
    const user = users.find(u =>
      (u.email === id || u.username === id || u.name === id) && u.password === pwd
    );

    if (!user) {
      err.textContent = 'Invalid credentials. Please try again.';
      err.classList.add('show');
      document.getElementById('login-password').value = '';
      return;
    }

    this.setSession(user);
    currentUser = user;
    this.onLoginSuccess(user);
  },

  logout() {
    if (!confirm('Sign out?')) return;
    this.clearSession();
    currentUser = null;
    document.getElementById('app-shell').style.display = 'none';
    document.getElementById('app-shell').classList.remove('visible');
    document.getElementById('login-screen').style.display = 'flex';
    document.getElementById('login-identifier').value = '';
    document.getElementById('login-password').value = '';
  },

  onLoginSuccess(user) {
    document.getElementById('login-screen').style.display = 'none';
    const shell = document.getElementById('app-shell');
    shell.style.display = 'flex';
    shell.classList.add('visible');
    this.applyRolePermissions(user);
    this.updateSidebarUser(user);
    switchModule('mgmt');
    FU.toast('Welcome back, ' + user.name + '!', 'success');
  },

  checkSession() {
    this.initDefaults();
    const user = this.getCurrentUser();
    if (user) {
      currentUser = user;
      this.onLoginSuccess(user);
    } else {
      document.getElementById('login-screen').style.display = 'flex';
    }
  },

  applyRolePermissions(user) {
    const isAdmin = user.role === 'admin';
    document.querySelectorAll('.admin-only').forEach(el => el.style.display = isAdmin ? '' : 'none');
    if (!isAdmin) {
      // Hide delete buttons in finance module
      setTimeout(() => {
        document.querySelectorAll('#module-finance .btn-del.btn-icon').forEach(el => el.style.display = 'none');
      }, 100);
    }
  },

  updateSidebarUser(user) {
    const avatarEl = document.getElementById('sidebar-avatar');
    const nameEl   = document.getElementById('sidebar-user-name');
    const roleEl   = document.getElementById('sidebar-user-role');
    if (avatarEl) {
      if (user.avatar && user.avatar.startsWith('data:')) {
        avatarEl.innerHTML = `<img src="${user.avatar}" alt="">`;
      } else {
        avatarEl.innerHTML = (user.name || user.username || '?')[0].toUpperCase();
      }
    }
    if (nameEl) nameEl.textContent = user.name || user.username;
    if (roleEl) roleEl.textContent = user.designation || (user.role === 'admin' ? 'Administrator' : 'User');
  }
};
