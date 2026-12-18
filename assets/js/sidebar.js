/**
 * Sidebar Module — Navigation, collapse, mobile drawer
 */

import { cn } from './utils.js';
import { getUser } from './auth.js';

const STORAGE_KEY = 'p2tl_sidebar_collapsed';
const SIDEBAR_OPEN_CLASS = 'is-open';
const COLLAPSED_CLASS = 'sidebar-collapsed';

let modules = [];
let activeModuleId = null;
let isCollapsed = false;
let sidebarEl = null;
let backdropEl = null;
let appShellEl = null;
let toggleBtn = null;

/**
 * Initialize sidebar
 * @param {Object} options
 * @param {Array} options.modules - Module definitions [{ id, label, icon, roles }]
 * @param {string} options.activeId - Initially active module ID
 * @param {Function} options.onNavigate - Callback when module clicked
 */
export function initSidebar({ modules: modList, activeId, onNavigate }) {
  // Filter modules by user role
  const user = getUser();
  modules = modList.filter(mod => {
    if (!mod.roles) return true;
    if (!user?.role) return false;
    return mod.roles.includes(user.role);
  });
  
  activeModuleId = activeId;
  
  sidebarEl = document.getElementById('sidebar');
  backdropEl = document.getElementById('sidebarBackdrop');
  appShellEl = document.querySelector('.app-shell');
  toggleBtn = document.getElementById('sidebarToggle');
  
  if (!sidebarEl) {
    console.warn('Sidebar element not found');
    return;
  }
  
  // Guard: toggleBtn may not exist on login page
  if (!toggleBtn) {
    console.debug('Sidebar toggle button not found (expected on login page)');
  }
  
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored !== null) isCollapsed = stored === 'true';
  
  renderSidebar();
  bindEvents();
  applyCollapsedState();
  
  if (activeModuleId) setActiveModule(activeModuleId);
  
  handleResize();
  window.addEventListener('resize', debounce(handleResize, 150));
}

/**
 * Render sidebar HTML
 */
function renderSidebar() {
  if (!sidebarEl) return;
  
  const navHtml = modules.filter(m => !m.hidden).map(renderModuleSection).join('');
  
  sidebarEl.innerHTML = `
    <div class="sidebar-brand" data-tooltip="${escapeHtml(modules.find(m => m.id === 'p2tl')?.label || 'Dashboard')}">
      <div class="sidebar-brand__icon"><lucide-icon name="zap" aria-hidden="true"></lucide-icon></div>
      <div class="sidebar-brand__text">
        <span class="sidebar-brand__name">Monitoring P2TL</span>
        <span class="sidebar-brand__subtitle">SKW Dashboard</span>
      </div>
    </div>
    <nav class="sidebar-nav" role="navigation" aria-label="Menu utama">${navHtml}</nav>
    <div class="sidebar-footer">
      <div class="sidebar-user dropdown" id="userDropdown">
        <div class="sidebar-user__avatar" aria-hidden="true"><lucide-icon name="user" aria-hidden="true"></lucide-icon></div>
        <div class="sidebar-user__info">
          <span class="sidebar-user__name" id="sidebarUserName">User</span>
          <span class="sidebar-user__role" id="sidebarUserRole">viewer</span>
        </div>
        <lucide-icon name="chevron-down" class="sidebar-user__chevron" aria-hidden="true"></lucide-icon>
        <div class="dropdown-menu" role="menu">
          <button class="dropdown-item" data-action="profile" role="menuitem"><lucide-icon name="user" class="dropdown-item__icon" aria-hidden="true"></lucide-icon>Profil</button>
          <button class="dropdown-item" data-action="settings" role="menuitem"><lucide-icon name="settings" class="dropdown-item__icon" aria-hidden="true"></lucide-icon>Pengaturan</button>
          <div class="dropdown-divider"></div>
          <button class="dropdown-item danger" data-action="logout" role="menuitem"><lucide-icon name="log-out" class="dropdown-item__icon" aria-hidden="true"></lucide-icon>Keluar</button>
        </div>
      </div>
    </div>
  `;
  
  if (window.lucide) window.lucide.createIcons();
}

/**
 * Render module section
 */
function renderModuleSection(module) {
  const items = Array.isArray(module.children) && module.children.length > 0
    ? module.children.map(child => renderNavItem(child, module.id)).join('')
    : renderNavItem(module);
  
  if (module.children) {
    return `<div class="sidebar-section" data-module="${escapeHtml(module.id)}"><span class="sidebar-section__label">${escapeHtml(module.label)}</span>${items}</div>`;
  }
  return items;
}

/**
 * Render navigation item
 */
/**
 * Bind event listeners
 */
function bindEvents() {
  sidebarEl.addEventListener('click', (e) => {
    const item = e.target.closest('.sidebar-item');
    if (item) {
      e.preventDefault();
      const moduleId = item.dataset.module;
      setActiveModule(moduleId);
      if (typeof onNavigate === 'function') onNavigate(moduleId);
    }
  });
  
  if (toggleBtn) toggleBtn.addEventListener('click', toggleCollapse);
  
  const menuBtn = document.getElementById('mobileMenuBtn');
  if (menuBtn) menuBtn.addEventListener('click', toggleMobileDrawer);
  
  if (backdropEl) backdropEl.addEventListener('click', closeMobileDrawer);
  
  const userDropdown = document.getElementById('userDropdown');
  if (userDropdown) {
    const trigger = userDropdown.querySelector('.sidebar-user');
    const menu = userDropdown.querySelector('.dropdown-menu');
    
    trigger?.addEventListener('click', (e) => { e.stopPropagation(); userDropdown.classList.toggle('is-open'); });
    
    menu?.addEventListener('click', (e) => {
      const item = e.target.closest('.dropdown-item');
      if (item) {
        const action = item.dataset.action;
        userDropdown.classList.remove('is-open');
        handleUserAction(action);
      }
    });
    
    document.addEventListener('click', (e) => {
      if (!userDropdown.contains(e.target)) userDropdown.classList.remove('is-open');
    });
  }
  
  sidebarEl.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeMobileDrawer();
      document.getElementById('userDropdown')?.classList.remove('is-open');
    }
  });
}

function handleUserAction(action) {
  switch (action) {
    case 'logout': window.dispatchEvent(new CustomEvent('p2tl:logout')); break;
    case 'profile': window.dispatchEvent(new CustomEvent('p2tl:profile')); break;
    case 'settings': window.dispatchEvent(new CustomEvent('p2tl:settings')); break;
  }
}

/**
 * Set active module
 */
export function setActiveModule(moduleId) {
  activeModuleId = moduleId;
  sidebarEl?.querySelectorAll('.sidebar-item').forEach(item => {
    const isActive = item.dataset.module === moduleId;
    item.classList.toggle('is-active', isActive);
    item.setAttribute('aria-current', isActive ? 'page' : 'false');
  });
  closeMobileDrawer();
}

/**
 * Toggle sidebar collapse
 */
export function toggleCollapse() {
  isCollapsed = !isCollapsed;
  localStorage.setItem(STORAGE_KEY, isCollapsed);
  applyCollapsedState();
}

function applyCollapsedState() {
  if (!appShellEl) return;
  appShellEl.classList.toggle(COLLAPSED_CLASS, isCollapsed);
  if (toggleBtn) {
    const icon = toggleBtn.querySelector('lucide-icon');
    if (icon) icon.setAttribute('name', isCollapsed ? 'chevron-right' : 'chevron-left');
    toggleBtn.setAttribute('aria-label', isCollapsed ? 'Perluas sidebar' : 'Collapse sidebar');
  }
}

function toggleMobileDrawer() {
  const isOpen = sidebarEl?.classList.toggle(SIDEBAR_OPEN_CLASS);
  backdropEl?.classList.toggle('is-visible', isOpen);
  document.body.style.overflow = isOpen ? 'hidden' : '';
}

function closeMobileDrawer() {
  sidebarEl?.classList.remove(SIDEBAR_OPEN_CLASS);
  backdropEl?.classList.remove('is-visible');
  document.body.style.overflow = '';
}

function handleResize() {
  const isMobile = window.innerWidth <= 768;
  if (!isMobile) closeMobileDrawer();
}

export function updateUserInfo(user) {
  const nameEl = document.getElementById('sidebarUserName');
  const roleEl = document.getElementById('sidebarUserRole');
  if (nameEl && user?.username) nameEl.textContent = user.username;
  if (roleEl && user?.role) roleEl.textContent = user.role;
}

export function getCollapsedState() { return isCollapsed; }

function debounce(fn, delay) { let timeoutId; return (...args) => { clearTimeout(timeoutId); timeoutId = setTimeout(() => fn(...args), delay); }; }

function escapeHtml(str) { if (str === null || str === undefined) return ''; return String(str).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;'); }
function renderNavItem(item, parentId = null) {
  const id = parentId ? `${parentId}.${item.id}` : item.id;
  const isActive = activeModuleId === id;
  const badge = item.badge ? `<span class="sidebar-item__badge">${escapeHtml(item.badge)}</span>` : '';
  
  return `<a href="#" class="sidebar-item ${isActive ? 'is-active' : ''}" data-module="${escapeHtml(id)}" role="menuitem" aria-current="${isActive ? 'page' : 'false'}"><span class="sidebar-item__icon" aria-hidden="true"><lucide-icon name="${escapeHtml(item.icon)}" aria-hidden="true"></lucide-icon></span><span class="sidebar-item__label">${escapeHtml(item.label)}</span>${badge}</a>`;
}