/**
 * Tables Module — Render, sort, format
 */

import { escapeHtml, formatNumber } from './utils.js';

const DEFAULT_OPTIONS = { sortable: true, striped: true, stickyHeader: true, emptyMessage: 'Tidak ada data pada rentang tabel ini.', numberColumns: 'auto' };

export function renderTable(container, headers, rows, options = {}) {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const el = typeof container === 'string' ? document.querySelector(container) : container;
  if (!el) { console.warn('Table container not found'); return null; }
  
  el.innerHTML = '';
  if (!headers?.length || !rows?.length) { el.innerHTML = `<div class="table-empty">${escapeHtml(opts.emptyMessage)}</div>`; return null; }
  
  let numericKeys = [];
  if (opts.numberColumns === 'auto') numericKeys = headers.slice(1).filter(h => rows.some(r => typeof r[h] === 'number' && !Number.isNaN(r[h])));
  else if (Array.isArray(opts.numberColumns)) numericKeys = opts.numberColumns;
  else if (opts.numberColumns === true) numericKeys = headers;
  
  const table = document.createElement('table');
  table.className = 'table' + (opts.striped ? ' table-striped' : '') + (opts.stickyHeader ? ' table-sticky' : '');
  
  const thead = document.createElement('thead');
  const headerRow = document.createElement('tr');
  headers.forEach((header, idx) => {
    const th = document.createElement('th');
    th.textContent = header;
    th.style.width = idx === 0 ? '200px' : '140px';
    if (numericKeys.includes(header)) th.classList.add('num');
    if (opts.sortable) { th.style.cursor = 'pointer'; th.setAttribute('data-sort', header); th.addEventListener('click', () => handleSort(table, header, numericKeys)); }
    headerRow.appendChild(th);
  });
  thead.appendChild(headerRow);
  table.appendChild(thead);
  
  const tbody = document.createElement('tbody');
  rows.forEach(row => {
    const tr = document.createElement('tr');
    headers.forEach(header => {
      const td = document.createElement('td');
      const value = row[header] ?? '';
      if (numericKeys.includes(header) && typeof value === 'number' && !Number.isNaN(value)) { td.classList.add('num'); td.textContent = formatNumber(value); }
      else { td.textContent = value === null || value === undefined ? '' : String(value); }
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  el.appendChild(table);
  return table;
}

function handleSort(table, column, numericKeys) {
  const tbody = table.querySelector('tbody'); if (!tbody) return;
  const rows = Array.from(tbody.querySelectorAll('tr'));
  const headerIndex = Array.from(table.querySelectorAll('th')).findIndex(th => th.getAttribute('data-sort') === column); if (headerIndex === -1) return;
  const th = table.querySelectorAll('th')[headerIndex];
  const isAsc = !th.classList.contains('sort-asc');
  table.querySelectorAll('th').forEach(h => h.classList.remove('sort-asc', 'sort-desc'));
  th.classList.add(isAsc ? 'sort-asc' : 'sort-desc');
  const isNumeric = numericKeys.includes(column);
  rows.sort((a, b) => { const aVal = a.children[headerIndex]?.textContent ?? ''; const bVal = b.children[headerIndex]?.textContent ?? ''; if (isNumeric) { const aNum = parseFloat(aVal.replace(/[.,]/g, '')) || 0; const bNum = parseFloat(bVal.replace(/[.,]/g, '')) || 0; return isAsc ? aNum - bNum : bNum - aNum; } return isAsc ? String(aVal).localeCompare(String(bVal), 'id', { numeric: true }) : String(bVal).localeCompare(String(aVal), 'id', { numeric: true }); });
  rows.forEach(row => tbody.appendChild(row));
}

export function updateTable(table, headers, rows, options = {}) {
  if (!table) return; const opts = { ...DEFAULT_OPTIONS, ...options }; const tbody = table.querySelector('tbody'); const thead = table.querySelector('thead'); if (!tbody || !thead) return;
  let numericKeys = []; if (opts.numberColumns === 'auto') numericKeys = headers.slice(1).filter(h => rows.some(r => typeof r[h] === 'number' && !Number.isNaN(r[h]))); else if (Array.isArray(opts.numberColumns)) numericKeys = opts.numberColumns;
  if (thead.rows[0].cells.length !== headers.length) { thead.rows[0].innerHTML = ''; headers.forEach((header, idx) => { const th = document.createElement('th'); th.textContent = header; if (numericKeys.includes(header)) th.classList.add('num'); if (opts.sortable) { th.style.cursor = 'pointer'; th.setAttribute('data-sort', header); th.addEventListener('click', () => handleSort(table, header, numericKeys)); } thead.rows[0].appendChild(th); }); }
  tbody.innerHTML = ''; rows.forEach(row => { const tr = document.createElement('tr'); headers.forEach(header => { const td = document.createElement('td'); const value = row[header] ?? ''; if (numericKeys.includes(header) && typeof value === 'number' && !Number.isNaN(value)) { td.classList.add('num'); td.textContent = formatNumber(value); } else { td.textContent = value === null || value === undefined ? '' : String(value); } tr.appendChild(td); }); tbody.appendChild(tr); });
}

export function destroyTable(table) { if (table && table.parentElement) table.parentElement.removeChild(table); }