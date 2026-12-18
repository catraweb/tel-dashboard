/**
 * App Entry Point — Bootstrap, routing, module loading
 */

import { initAuth, getSession, getUser, logout, onAuthChange } from './auth.js';
import { initRouter, navigate, onRouteChange, dispatch } from './router.js';
import { initSidebar, setActiveModule, updateUserInfo } from './sidebar.js';
import { mount as mountP2TL } from './modules/p2tl.js';
import { mount as mountHarmet } from './modules/harmet.js';
import { mount as mountAMR } from './modules/amr.js';
import { mount as mountBPBL } from './modules/bpbl.js';
import { mount as mountLogin } from './modules/login.js';
import { cn } from './utils.js';

const MODULES = {
  p2tl: { id: 'p2tl', label: 'P2TL VM Harian', icon: 'activity', roles: ['viewer', 'admin'], mount: mountP2TL },
  harmet: { id: 'harmet', label: 'Harmet', icon: 'zap', roles: ['viewer', 'admin'], mount: mountHarmet },
  amr: { id: 'amr', label: 'AMR', icon: 'cpu', roles: ['viewer', 'admin'], mount: mountAMR },
  bpbl: { id: 'bpbl', label: 'BPBL', icon: 'shield', roles: ['viewer', 'admin'], mount: mountBPBL },
  login: { id: 'login', label: 'Login', icon: 'log-in', public: true, mount: mountLogin },
};

const MODULE_ORDER = ['p2tl', 'harmet', 'amr', 'bpbl'];

let currentModule = null;
let currentModuleInstance = null;
let mainContentEl = null;
let headerEl = null;
let toastContainer = null;
let authInitialized = false;
let shellInitialized = false;

export async function bootstrap() {
  if (document.readyState === 'loading') {
    await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve));
  }

  mainContentEl = document.getElementById('mainContent');
  headerEl = document.getElementById('header');
  toastContainer = document.getElementById('toastContainer');

  // Show loading state while verifying auth
  showAuthLoading();

  // Initialize auth and verify token with backend (fail-closed)
  const session = await initAuth();
  
  hideAuthLoading();
  
  // Register auth/route/toast listeners regardless of auth state.
  // The app shell (header/sidebar) is initialized later via ensureShell()
  // only when a verified session exists.
  onAuthChange(handleAuthChange);
  window.addEventListener('p2tl:logout', handleLogout);
  window.addEventListener('p2tl:toast', (e) => showToast(e.detail.message, e.detail.type));

  // Build routes - include login as public
  const routes = {};
  MODULE_ORDER.forEach(id => { const mod = MODULES[id]; if (mod) routes[`/${id}`] = { module: id, roles: mod.roles }; });
  routes['/login'] = { module: 'login', public: true };
  routes['/'] = { module: 'p2tl', roles: ['viewer', 'admin'] };

  // Initialize router
  initRouter(routes);
  onRouteChange(handleRouteChange);

  // Initialize the app shell (header/sidebar) ONLY after auth is verified.
  // While unauthenticated the shell stays hidden (shell-pending class,
  // see index.html and assets/css/layout.css).
  if (session) {
    ensureShell();
  }

  // Process any route already present in the URL (e.g., #/p2tl) so the
  // auth/role guards in handleRouteChange run for the initial route too.
  dispatch();

  // Ensure hash exists - use navigate() so router handles it properly
  // Default to /login if not authenticated, auth guard in handleRouteChange will redirect
  if (!window.location.hash) {
    const isAuthed = !!getUser();
    navigate(isAuthed ? '/p2tl' : '/login');
  }

  authInitialized = true;
  console.log('App bootstrap complete');
}

function showAuthLoading() {
  if (mainContentEl) {
    mainContentEl.innerHTML = `
      <div class="flex items-center justify-center" style="min-height: 200px;">
        <div class="spinner spinner-lg"></div>
      </div>
    `;
  }
}

function hideAuthLoading() {
  // Remove the loading spinner from main content.
  // The active route (if any) will render its own content.
  if (mainContentEl) mainContentEl.innerHTML = '';
}

function ensureShell() {
  if (shellInitialized) return;
  const user = getUser();
  if (!user) return;
  shellInitialized = true;
  // Remove the pending-shell class so the shell (sidebar/header) becomes visible
  document.querySelector('.app-shell')?.classList.remove('shell-pending');
  // Render header after auth check (header needs user info)
  renderHeader();
  // Update user info in header if authenticated
  updateUserInfo(user);
  // Initialize sidebar (modules filtered by user role)
  const sidebarModules = MODULE_ORDER.map(id => MODULES[id]).filter(Boolean);
  initSidebar({ modules: sidebarModules, activeId: 'p2tl', onNavigate: handleModuleNavigate });
}

async function handleLogout() {
  await logout();
  navigate('/login');
}

function renderHeader() {
  if (!headerEl) return;
  headerEl.innerHTML = `
    <div class="header-left">
      <button id="mobileMenuBtn" class="header-menu-btn" aria-label="Toggle menu" aria-expanded="false"><lucide-icon name="menu" aria-hidden="true"></lucide-icon></button>
      <button id="sidebarToggle" class="header-menu-btn" aria-label="Collapse sidebar" aria-expanded="true"><lucide-icon name="chevron-left" aria-hidden="true"></lucide-icon></button>
      <nav class="header-breadcrumb" aria-label="Breadcrumb">
        <span class="header-breadcrumb__item"><lucide-icon name="home" aria-hidden="true"></lucide-icon></span>
        <span class="header-breadcrumb__separator" aria-hidden="true">/</span>
        <span class="header-breadcrumb__current" id="breadcrumbCurrent">Dashboard</span>
      </nav>
    </div>
    <div class="header-right">
      <div class="header-actions">
        <div class="dropdown" id="headerUserDropdown">
          <button class="btn btn-ghost btn-icon" aria-label="User menu" aria-expanded="false"><lucide-icon name="user" aria-hidden="true"></lucide-icon></button>
          <div class="dropdown-menu" role="menu">
            <button class="dropdown-item" data-action="profile" role="menuitem"><lucide-icon name="user" class="dropdown-item__icon" aria-hidden="true"></lucide-icon>Profil</button>
            <button class="dropdown-item" data-action="settings" role="menuitem"><lucide-icon name="settings" class="dropdown-item__icon" aria-hidden="true"></lucide-icon>Pengaturan</button>
            <div class="dropdown-divider"></div>
            <button class="dropdown-item danger" data-action="logout" role="menuitem"><lucide-icon name="log-out" class="dropdown-item__icon" aria-hidden="true"></lucide-icon>Keluar</button>
          </div>
        </div>
      </div>
    </div>
  `;
  if (window.lucide) window.lucide.createIcons();

  const dropdown = document.getElementById('headerUserDropdown');
  if (dropdown) {
    const trigger = dropdown.querySelector('.btn');
    const menu = dropdown.querySelector('.dropdown-menu');
    trigger?.addEventListener('click', (e) => { e.stopPropagation(); dropdown.classList.toggle('is-open'); trigger.setAttribute('aria-expanded', dropdown.classList.contains('is-open')); });
    menu?.addEventListener('click', (e) => { const item = e.target.closest('.dropdown-item'); if (item) { const action = item.dataset.action; dropdown.classList.remove('is-open'); trigger.setAttribute('aria-expanded', 'false'); handleHeaderAction(action); } });
    document.addEventListener('click', (e) => { if (!dropdown.contains(e.target)) { dropdown.classList.remove('is-open'); trigger?.setAttribute('aria-expanded', 'false'); } });
  }

  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  if (mobileMenuBtn) { mobileMenuBtn.addEventListener('click', () => { const sidebar = document.getElementById('sidebar'); const backdrop = document.getElementById('sidebarBackdrop'); const isOpen = sidebar?.classList.toggle('is-open'); backdrop?.classList.toggle('is-visible', isOpen); mobileMenuBtn.setAttribute('aria-expanded', isOpen); document.body.style.overflow = isOpen ? 'hidden' : ''; }); }
}

async function handleHeaderAction(action) {
  switch (action) {
    case 'logout': await logout(); break;
    case 'profile': console.log('Profile clicked'); break;
    case 'settings': console.log('Settings clicked'); break;
  }
}

function handleAuthChange(event) {
  if (event.type === 'login') {
    updateUserInfo(event.user);
    // Make sure the app shell (header/sidebar) is initialized for the new session
    ensureShell();
    // If on login page, redirect to default module
    if (window.location.hash === '#/login') navigate('/p2tl');
  } else if (event.type === 'logout') {
    if (currentModuleInstance) { currentModuleInstance.destroy(); currentModuleInstance = null; currentModule = null; }
    // Reset shell state so a subsequent login re-initializes it
    shellInitialized = false;
    // Navigation handled by handleLogout; for cross-tab logout ensure we end on login
    if (window.location.hash !== '#/login') navigate('/login');
  }
}
async function handleRouteChange(route) {
  if (!route) { navigate('/login'); return; }
  const moduleId = route.module;
  const moduleDef = MODULES[moduleId];
  if (!moduleDef) { console.warn('Unknown module:', moduleId); navigate('/login'); return; }

  const user = getUser();
  const isPublic = moduleDef.public === true;

  // Auth guard: redirect to login if not public and not authenticated
  if (!isPublic && !user) {
    navigate('/login');
    return;
  }

  // Role guard
  if (!isPublic) {
    const userRole = user?.role || 'viewer';
    if (!moduleDef.roles.includes(userRole)) {
      showToast('Akses ditolak: Anda tidak memiliki izin untuk mengakses modul ini', 'error');
      navigate('/p2tl');
      return;
    }
  }

  // Handle login page layout via app-shell class (CSS handles hiding sidebar/header)
  const appShell = document.querySelector('.app-shell');
  const isLoginPage = moduleId === 'login';
  appShell?.classList.toggle('login-page', isLoginPage);

  // Sidebar/header visibility handled by CSS .app-shell.login-page .sidebar { display: none }
  // But we also need to ensure they're shown on non-login pages
  if (!isLoginPage) {
    document.getElementById('sidebar')?.classList.remove('hidden');
    document.getElementById('header')?.classList.remove('hidden');
  }

  if (moduleId !== 'login') setActiveModule(moduleId);
  updateBreadcrumb(moduleDef.label);
  await loadModule(moduleId, route.params);
}

async function loadModule(moduleId, params = {}) {
  if (currentModuleInstance) { currentModuleInstance.destroy(); currentModuleInstance = null; }
  const moduleDef = MODULES[moduleId];
  if (!moduleDef || !moduleDef.mount) { console.error('Module not found or missing mount:', moduleId); return; }
  if (mainContentEl) { mainContentEl.innerHTML = `<div class="flex items-center justify-center" style="min-height: 200px;"><div class="spinner"></div></div>`; }
  try { currentModuleInstance = moduleDef.mount(mainContentEl, { params }); currentModule = moduleId; }
  catch (error) { console.error('Module mount error:', error); if (mainContentEl) { mainContentEl.innerHTML = `<div class="empty-state"><lucide-icon name="alert-triangle" class="empty-state__icon" aria-hidden="true"></lucide-icon><h3 class="empty-state__title">Gagal memuat modul</h3><p class="empty-state__description">${escapeHtml(error.message)}</p></div>`; if (window.lucide) window.lucide.createIcons(); } }
}

function handleModuleNavigate(moduleId) { navigate(`/${moduleId}`); }

function updateBreadcrumb(label) { const currentEl = document.getElementById('breadcrumbCurrent'); if (currentEl) currentEl.textContent = label; }

function showToast(message, type = 'info') {
  if (!toastContainer) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`; toast.setAttribute('role', 'alert'); toast.setAttribute('aria-live', 'polite');
  const icons = { success: 'check-circle', error: 'alert-circle', warning: 'alert-triangle', info: 'info' };
  toast.innerHTML = `<span class="toast-icon" aria-hidden="true"><lucide-icon name="${icons[type] || 'info'}" aria-hidden="true"></lucide-icon></span><div class="toast-content"><p class="toast-message">${escapeHtml(message)}</p></div><button class="toast-close" aria-label="Tutup"><lucide-icon name="x" aria-hidden="true"></lucide-icon></button>`;
  toastContainer.appendChild(toast);
  if (window.lucide) window.lucide.createIcons();
  setTimeout(() => { toast.classList.add('removing'); toast.addEventListener('animationend', () => toast.remove()); }, 5000);
  toast.querySelector('.toast-close')?.addEventListener('click', () => { toast.classList.add('removing'); toast.addEventListener('animationend', () => toast.remove()); });
}

function escapeHtml(str) { if (str === null || str === undefined) return ''; return String(str).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;'); }

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}