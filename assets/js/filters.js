/**
 * Filters Module — Date picker, mode select, debounced callbacks
 */

import { debounce } from './utils.js';

const DEFAULT_MODES = ['BEYOND', 'KPI'];

/**
 * Render filter controls
 * @param {HTMLElement|string} container - Container element or selector
 * @param {Object} options
 * @param {string} options.date - Current date value (YYYY-MM-DD)
 * @param {string} options.mode - Current mode value
 * @param {Array} options.modes - Available modes
 * @param {Function} options.onChange - Callback(date, mode)
 * @param {number} options.debounce - Debounce ms (default 300)
 * @returns {Object} { destroy, setDate, setMode, getValues }
 */
export function renderFilters(container, options = {}) {
  const opts = {
    date: '',
    mode: 'BEYOND',
    modes: DEFAULT_MODES,
    onChange: () => {},
    debounce: 300,
    ...options,
  };
  
  const el = typeof container === 'string' ? document.querySelector(container) : container;
  if (!el) { console.warn('Filter container not found'); return null; }
  
  let currentDate = opts.date;
  let currentMode = opts.mode;
  let debouncedChange = debounce(() => opts.onChange(currentDate, currentMode), opts.debounce);
  
  // Create elements
  const wrapper = document.createElement('div');
  wrapper.className = 'filter-controls';
  wrapper.style.display = 'flex';
  wrapper.style.gap = '8px';
  wrapper.style.alignItems = 'center';
  wrapper.style.flexWrap = 'wrap';
  
  // Date input
  const dateInput = document.createElement('input');
  dateInput.type = 'date';
  dateInput.id = 'filterDate';
  dateInput.value = currentDate;
  dateInput.setAttribute('aria-label', 'Tanggal');
  dateInput.style.padding = '8px 10px';
  dateInput.style.borderRadius = '8px';
  dateInput.style.border = '1px solid #cbd5e1';
  dateInput.style.background = '#fff';
  dateInput.style.fontSize = '14px';
  
  // Mode select
  const modeSelect = document.createElement('select');
  modeSelect.id = 'filterMode';
  modeSelect.setAttribute('aria-label', 'Mode');
  modeSelect.style.padding = '8px 10px';
  modeSelect.style.borderRadius = '8px';
  modeSelect.style.border = '1px solid #cbd5e1';
  modeSelect.style.background = '#fff';
  modeSelect.style.fontSize = '14px';
  
  opts.modes.forEach(m => {
    const option = document.createElement('option');
    option.value = m;
    option.textContent = m;
    modeSelect.appendChild(option);
  });
  modeSelect.value = currentMode;
  
  // Event listeners
  dateInput.addEventListener('change', () => {
    currentDate = dateInput.value;
    debouncedChange();
  });
  
  modeSelect.addEventListener('change', () => {
    currentMode = modeSelect.value;
    debouncedChange();
  });
  
  wrapper.appendChild(dateInput);
  wrapper.appendChild(modeSelect);
  el.appendChild(wrapper);
  
  return {
    destroy() {
      dateInput.removeEventListener('change', debouncedChange);
      modeSelect.removeEventListener('change', debouncedChange);
      wrapper.remove();
    },
    setDate(date) { currentDate = date; dateInput.value = date; },
    setMode(mode) { currentMode = mode; modeSelect.value = mode; },
    getValues() ({ date: currentDate, mode: currentMode }),
    getElements() ({ dateInput, modeSelect, wrapper }),
  };
}

/**
 * Create filter bar with additional controls
 * @param {Object} options
 * @returns {HTMLElement}
 */
export function createFilterBar(options = {}) {
  const { date, mode, modes = DEFAULT_MODES, onChange, debounce: debounceMs = 300, extraControls = [] } = options;
  
  const bar = document.createElement('div');
  bar.className = 'filter-bar';
  bar.style.display = 'flex';
  bar.style.gap = '12px';
  bar.style.alignItems = 'center';
  bar.style.flexWrap = 'wrap';
  bar.style.padding = '12px 16px';
  bar.style.background = '#fff';
  bar.style.border = '1px solid #e2e8f0';
  bar.style.borderRadius = '8px';
  bar.style.marginBottom = '16px';
  
  let currentDate = date;
  let currentMode = mode;
  let debouncedChange = debounce(() => onChange(currentDate, currentMode), debounceMs);
  
  // Date
  const dateLabel = document.createElement('label');
  dateLabel.htmlFor = 'filterDateBar';
  dateLabel.textContent = 'Tanggal:';
  dateLabel.style.fontSize = '13px';
  dateLabel.style.fontWeight = '600';
  dateLabel.style.color = '#0f172a';
  
  const dateInput = document.createElement('input');
  dateInput.type = 'date';
  dateInput.id = 'filterDateBar';
  dateInput.value = currentDate;
  dateInput.style.padding = '8px 10px';
  dateInput.style.borderRadius = '8px';
  dateInput.style.border = '1px solid #cbd5e1';
  dateInput.style.background = '#fff';
  dateInput.style.fontSize = '14px';
  dateInput.addEventListener('change', () => { currentDate = dateInput.value; debouncedChange(); });
  
  // Mode
  const modeLabel = document.createElement('label');
  modeLabel.htmlFor = 'filterModeBar';
  modeLabel.textContent = 'Mode:';
  modeLabel.style.fontSize = '13px';
  modeLabel.style.fontWeight = '600';
  modeLabel.style.color = '#0f172a';
  
  const modeSelect = document.createElement('select');
  modeSelect.id = 'filterModeBar';
  modeSelect.style.padding = '8px 10px';
  modeSelect.style.borderRadius = '8px';
  modeSelect.style.border = '1px solid #cbd5e1';
  modeSelect.style.background = '#fff';
  modeSelect.style.fontSize = '14px';
  modes.forEach(m => { const o = document.createElement('option'); o.value = m; o.textContent = m; modeSelect.appendChild(o); });
  modeSelect.value = currentMode;
  modeSelect.addEventListener('change', () => { currentMode = modeSelect.value; debouncedChange(); });
  
  bar.append(dateLabel, dateInput, modeLabel, modeSelect, ...extraControls);
  
  return {
    element: bar,
    destroy() { bar.remove(); },
    setDate(d) { currentDate = d; dateInput.value = d; },
    setMode(m) { currentMode = m; modeSelect.value = m; },
    getValues() ({ date: currentDate, mode: currentMode }),
  };
}