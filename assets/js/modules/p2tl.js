/**
 * P2TL Module — VM Harian Dashboard
 * Migrated from original index.html logic
 */

import { apiGetData } from '../api.js';
import { getToken } from '../auth.js';
import { createChart, destroyChart, createLineChartConfig } from '../charts.js';
import { renderTable, updateTable } from '../tables.js';
import { renderFilters } from '../filters.js';
import { formatDateTime, escapeHtml } from '../utils.js';

let chartInstance = null;
let tableInstance = null;
let filterControls = null;
let statusEl = null;
let userBadgeEl = null;
let refreshBtn = null;
let currentDate = '';
let currentMode = 'BEYOND';
let isLoading = false;

/**
 * Mount P2TL module
 * @param {HTMLElement} container - Mount container
 * @param {Object} deps - Dependencies { api, auth, charts, tables, filters, utils }
 * @returns {Object} { destroy }
 */
export function mount(container, deps = {}) {
  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-header__title">Dashboard VM Harian</h1>
        <p class="page-header__subtitle">Monitoring P2TL SKW — Tab VM HARIAN</p>
      </div>
      <div class="page-header__actions">
        <button id="refreshBtn" class="btn btn-secondary btn-sm" type="button">
          <lucide-icon name="refresh-cw" aria-hidden="true"></lucide-icon>
          Refresh
        </button>
      </div>
    </div>
    
    <div class="filter-bar" id="filterBar"></div>
    
    <div id="statusText" class="text-sm text-muted mb-4">Menyiapkan data...</div>
    
    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Grafik VM Harian</h2>
      </div>
      <div class="card-body">
        <div class="chart-wrapper" id="chartWrapper">
          <canvas id="vmChart"></canvas>
        </div>
      </div>
    </div>
    
    <div class="card mt-4">
      <div class="card-header">
        <h2 class="card-title">Tabel Data VM Harian</h2>
      </div>
      <div class="card-body">
        <div id="tableContainer" class="table-container"></div>
      </div>
    </div>
  `;
  
  // Initialize Lucide icons
  if (window.lucide) window.lucide.createIcons();
  
  // Get elements
  statusEl = document.getElementById('statusText');
  refreshBtn = document.getElementById('refreshBtn');
  userBadgeEl = document.getElementById('userBadge');
  
  // Render filters
  filterControls = renderFilters('#filterBar', {
    date: '',
    mode: 'BEYOND',
    modes: ['BEYOND', 'KPI'],
    debounce: 300,
    onChange: (date, mode) => {
      currentDate = date;
      currentMode = mode;
      loadData();
    },
  });
  
  // Bind refresh button
  refreshBtn?.addEventListener('click', () => loadData(true));
  
  // Initial load
  loadData();
  
  // Return cleanup function
  return {
    destroy() {
      if (chartInstance) destroyChart(chartInstance);
      if (filterControls) filterControls.destroy();
      if (refreshBtn) refreshBtn.removeEventListener('click', loadData);
      chartInstance = null;
      tableInstance = null;
      filterControls = null;
    },
  };
}

/**
 * Load VM Harian data from API
 * @param {boolean} forceRefresh - Skip cache
 */
async function loadData(forceRefresh = false) {
  if (isLoading) return;
  
  const token = getToken();
  if (!token) {
    showError('Sesi berakhir. Silakan login kembali.');
    return;
  }
  
  isLoading = true;
  setLoadingState(true);
  statusEl.textContent = 'Memperbarui data VM HARIAN...';
  
  try {
    const data = await apiGetData(token, currentDate || undefined, currentMode || undefined);
    
    if (data.unauthorized) {
      showError('Sesi berakhir atau tidak valid. Silakan login kembali.');
      window.dispatchEvent(new CustomEvent('p2tl:logout'));
      return;
    }
    
    if (!data.ok) {
      throw new Error(data.error || 'Gagal mengambil data');
    }
    
    // Update filters from server response
    if (data.filters?.date && /^\d{4}-\d{2}-\d{2}$/.test(data.filters.date)) {
      currentDate = data.filters.date;
      filterControls?.setDate(currentDate);
    }
    if (data.filters?.mode) {
      currentMode = data.filters.mode;
      filterControls?.setMode(currentMode);
    }
    
    // Render table
    if (data.mainTable) {
      const { headers, rows } = data.mainTable;
      if (tableInstance) {
        updateTable(tableInstance, headers, rows);
      } else {
        tableInstance = renderTable('#tableContainer', headers, rows);
      }
    }
    
    // Render chart
    if (data.mainTable) {
      const { headers, rows } = data.mainTable;
      const config = createLineChartConfig(headers, rows);
      const canvas = document.getElementById('vmChart');
      if (canvas) {
        if (chartInstance) destroyChart(chartInstance);
        chartInstance = createChart(canvas, config);
      }
    }
    
    // Update status
    const waktu = data.updatedAt ? formatDateTime(data.updatedAt) : formatDateTime(new Date());
    statusEl.textContent = `Mode: ${data.filters?.mode || '-'} | Tanggal: ${data.filters?.date || '-'} | Diperbarui: ${waktu} WIB`;
    
  } catch (error) {
    console.error('Load data error:', error);
    const errMsg = error instanceof Error ? error.message : 'Unknown error';
    statusEl.textContent = `Error: ${errMsg}`;
    
    // Try toast first, fallback to inline error display
    showToast('Gagal memuat data: ' + errMsg, 'error');
    
    // Fallback: show error in main content if toast container not ready
    setTimeout(() => {
      const toastContainer = document.getElementById('toastContainer');
      if (toastContainer && toastContainer.children.length === 0) {
        const mainContentEl = document.getElementById('mainContent');
        if (mainContentEl) {
          mainContentEl.innerHTML = `
          <div class="empty-state">
            <lucide-icon name="alert-triangle" class="empty-state__icon" aria-hidden="true"></lucide-icon>
            <h3 class="empty-state__title">Gagal memuat data</h3>
            <p class="empty-state__description">${escapeHtml(errMsg)}</p>
            <button class="btn btn-primary mt-4" onclick="location.reload()">Coba Lagi</button>
          </div>
        `;
          if (window.lucide) window.lucide.createIcons();
        }
      }
    }, 1000);
  } finally {
    isLoading = false;
    setLoadingState(false);
  }
}

function setLoadingState(loading) {
  if (refreshBtn) {
    refreshBtn.disabled = loading;
    refreshBtn.innerHTML = loading
      ? '<lucide-icon name="loader" class="spin" aria-hidden="true"></lucide-icon> Memuat...'
      : '<lucide-icon name="refresh-cw" aria-hidden="true"></lucide-icon> Refresh';
    if (window.lucide) window.lucide.createIcons();
  }
}

function showError(message) {
  statusEl.textContent = message;
  showToast(message, 'error');
}

function showToast(message, type = 'info') {
  // Dispatch custom event for toast system
  window.dispatchEvent(new CustomEvent('p2tl:toast', { detail: { message, type } }));
}