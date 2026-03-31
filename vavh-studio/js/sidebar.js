/* =====================================================================
   VAVH UNIFIED PLATFORM — SIDEBAR.JS
   Module switching, nav indicator, mobile sidebar toggle
   ===================================================================== */

/* ── Indicator bar helper ────────────────────────────────────────────────
   Uses a real <span> instead of ::before so it always repaints correctly
   when the parent <nav> is toggled between display:none and display:block.
   ──────────────────────────────────────────────────────────────────── */
function setNavActive(navSelector, itemSelector) {
  // Remove active + indicator from every item in this nav
  document.querySelectorAll(navSelector + ' .nav-item').forEach(el => {
    el.classList.remove('active');
    const existing = el.querySelector('.nav-indicator');
    if (existing) existing.remove();
  });
  if (!itemSelector) return;

  const target = document.querySelector(itemSelector);
  if (!target) return;

  // Force the browser to flush any pending layout/paint before we inject.
  // Reading offsetHeight triggers a synchronous reflow — this guarantees the
  // parent nav is fully "visible" in the render tree before appendChild fires,
  // which fixes the file:// repaint bug on Chromium-based browsers.
  const nav = target.closest('nav') || document.querySelector(navSelector);
  if (nav) void nav.offsetHeight;

  target.classList.add('active');
  const bar = document.createElement('span');
  bar.className = 'nav-indicator';
  target.appendChild(bar);
}

function switchModule(mod) {
  currentModule = mod;

  // Update module tab buttons
  document.getElementById('tab-mgmt').classList.toggle('active', mod === 'mgmt');
  document.getElementById('tab-finance').classList.toggle('active', mod === 'finance');

  // Clear ALL indicator bars and active states from BOTH navs
  setNavActive('#nav-mgmt', null);
  setNavActive('#nav-finance', null);

  // Show correct nav (must happen BEFORE switchTab/finNavigate so indicator renders into visible DOM)
  document.getElementById('nav-mgmt').style.display = mod === 'mgmt' ? '' : 'none';
  document.getElementById('nav-finance').style.display = mod === 'finance' ? '' : 'none';

  // Show correct module view
  document.getElementById('module-mgmt').classList.toggle('active', mod === 'mgmt');
  document.getElementById('module-finance').classList.toggle('active', mod === 'finance');

  // Defer active-setting to next animation frame so the browser commits
  // the display:none -> display:block change before we inject the indicator span.
  // This is the critical fix for file:// protocol where paint batching differs.
  requestAnimationFrame(() => {
    if (mod === 'mgmt') {
      switchTab(currentMgmtTab || 'home');
    } else {
      finNavigate(currentFinPage || 'dashboard');
    }
  });
}

/* ── Mobile sidebar toggle ── */
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebar-overlay').classList.toggle('open');
}
