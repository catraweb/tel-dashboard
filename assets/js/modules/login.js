/**
 * Login Module — Modern Glassmorphism Login Page
 * Split-screen: branding left, glassmorphism form right
 */

import { login } from '../auth.js';
import { navigate } from '../router.js';
import { escapeHtml } from '../utils.js';

// Resolve the login background relative to this module's URL so it works
// regardless of the page URL (trailing slash, base path, etc.).
const AUTH_BG_URL = new URL('../../img/auth_bg.png', import.meta.url).href;

let loginForm = null;
let submitBtn = null;
let errorEl = null;
let usernameInput = null;
let passwordInput = null;

function cleanup() {
  loginForm?.removeEventListener('submit', handleSubmit);
  usernameInput?.removeEventListener('input', clearError);
  passwordInput?.removeEventListener('input', clearError);
}

async function handleSubmit(e) {
  e.preventDefault();
  const username = usernameInput?.value?.trim() ?? '';
  const password = passwordInput?.value ?? '';
  if (!username || !password) { showError('Username dan password wajib diisi'); return; }
  setLoading(true); clearError();
  try {
    // login() throws when credentials are rejected
    await login(username, password);
    navigate('/p2tl');
  } catch (err) { console.error('Login error:', err); showError(err.message || 'Terjadi kesalahan. Silakan coba lagi.'); }
  finally { setLoading(false); }
}

function setLoading(loading) {
  if (!submitBtn) return;
  submitBtn.disabled = loading;
  const btnText = submitBtn.querySelector('.btn-text');
  const btnLoader = submitBtn.querySelector('.btn-loader');
  if (btnText) btnText.style.display = loading ? 'none' : 'inline';
  if (btnLoader) btnLoader.style.display = loading ? 'inline-flex' : 'none';
}

function showError(message, isError = true) {
  if (!errorEl) return;
  errorEl.textContent = message;
  errorEl.style.display = message ? 'block' : 'none';
  errorEl.className = `form-error ${isError ? 'form-error--visible' : ''}`;
}

function clearError() {
  if (errorEl) { errorEl.textContent = ''; errorEl.style.display = 'none'; errorEl.className = 'form-error'; }
}

function getLoginHTML() {
  return `
    <div class="login-shell">
      <aside class="login-brand" aria-hidden="true">
        <div class="login-brand__bg" style="background-image: url('${AUTH_BG_URL}');"></div>
        <div class="login-brand__content">
          <div class="login-brand__logo"><lucide-icon name="zap" aria-hidden="true"></lucide-icon></div>
          <h1 class="login-brand__title">Monitoring P2TL SKW</h1>
          <p class="login-brand__subtitle">Dashboard VM Harian — Real-time Energy Transaction Monitoring</p>
          <div class="login-brand__features">
            <div class="login-brand__feature"><lucide-icon name="activity" aria-hidden="true"></lucide-icon><span>Real-time Data</span></div>
            <div class="login-brand__feature"><lucide-icon name="shield" aria-hidden="true"></lucide-icon><span>Secure Access</span></div>
            <div class="login-brand__feature"><lucide-icon name="bar-chart-2" aria-hidden="true"></lucide-icon><span>Analytics</span></div>
          </div>
        </div>
      </aside>
      <main class="login-form-wrapper">
        <div class="login-glass-card">
          <header class="login-form__header">
            <h2 class="login-form__title">Selamat Datang</h2>
            <p class="login-form__subtitle">Masuk untuk mengakses dashboard monitoring</p>
          </header>
          <form id="loginForm" class="login-form" novalidate>
            <div class="form-field">
              <label for="username" class="form-label">Username</label>
              <div class="form-input-wrapper"><span class="form-input-wrapper__icon" aria-hidden="true"><lucide-icon name="user" aria-hidden="true"></lucide-icon></span><input type="text" id="username" name="username" class="form-input" autocomplete="username" required placeholder="Masukkan username"></div>
            </div>
            <div class="form-field">
              <label for="password" class="form-label">Password</label>
              <div class="form-input-wrapper"><span class="form-input-wrapper__icon" aria-hidden="true"><lucide-icon name="lock" aria-hidden="true"></lucide-icon></span><input type="password" id="password" name="password" class="form-input" autocomplete="current-password" required placeholder="Masukkan password"></div>
            </div>
            <div class="form-field form-field--inline">
              <label class="form-checkbox"><input type="checkbox" id="rememberMe" name="rememberMe" value="1"><span class="form-checkbox__mark"><lucide-icon name="check" aria-hidden="true"></lucide-icon></span><span class="form-checkbox__text">Ingat saya</span></label>
            </div>
            <div id="loginError" class="form-error" role="alert" aria-live="polite"></div>
            <button type="submit" id="loginSubmit" class="btn btn-primary btn-lg login-form__submit"><span class="btn-text">Masuk</span><span class="btn-loader" aria-hidden="true"><lucide-icon name="loader" class="spin" aria-hidden="true"></lucide-icon></span></button>
          </form>
          <footer class="login-form__footer"><p class="login-form__version">v1.0.0 · PLN UP3 Singkawang</p><p class="login-form__copyright">&copy; 2025 P2TL SKW. All rights reserved.</p></footer>
        </div>
      </main>
    </div>
  `;
}

function bindEvents() {
  loginForm = document.getElementById('loginForm');
  submitBtn = document.getElementById('loginSubmit');
  errorEl = document.getElementById('loginError');
  usernameInput = document.getElementById('username');
  passwordInput = document.getElementById('password');
  loginForm?.addEventListener('submit', handleSubmit);
  usernameInput?.addEventListener('input', clearError);
  passwordInput?.addEventListener('input', clearError);
}

export function mount(container) {
  container.innerHTML = getLoginHTML();
  if (window.lucide) window.lucide.createIcons();
  bindEvents();
  setTimeout(() => usernameInput?.focus(), 100);
  return { destroy: cleanup };
}