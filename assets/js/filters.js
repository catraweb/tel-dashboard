/**
 * Filters Module — Date picker, mode select, debounced callbacks
 */

import { debounce, generateId } from './utils.js';

const DEFAULT_MODES = ['BEYOND', 'KPI'];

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

  let debounceTimer = null;
  const debouncedChange = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      if (typeof opts.onChange === 'function') {
        opts.onChange(currentDate, currentMode);
      }
    }, opts.debounce);
  };

  const dateId = `filter-date-${generateId()}`;
  const modeId = `filter-mode-${generateId()}`;

  const wrapper = document.createElement('div');
  wrapper.className = 'filter-controls';
  wrapper.style.display = 'flex';
  wrapper.style.gap = '8px';
  wrapper.style.alignItems = 'center';
  wrapper.style.flexWrap = 'wrap';

  const dateLabel = document.createElement('label');
  dateLabel.htmlFor = dateId;
  dateLabel.className = 'form-label';
  dateLabel.textContent = 'Tanggal';

  const dateInput = document.createElement('input');
  dateInput.type = 'date';
  dateInput.id = dateId;
  dateInput.className = 'form-input';
  dateInput.value = currentDate;
  dateInput.setAttribute('aria-label', 'Tanggal');

  const modeLabel = document.createElement('label');
  modeLabel.htmlFor = modeId;
  modeLabel.className = 'form-label';
  modeLabel.textContent = 'Mode';

  const modeSelect = document.createElement('select');
  modeSelect.id = modeId;
  modeSelect.className = 'form-select';
  opts.modes.forEach(m => {
    const option = document.createElement('option');
    option.value = m;
    option.textContent = m;
    modeSelect.appendChild(option);
  });
  modeSelect.value = currentMode;

  const handleDateChange = () => { currentDate = dateInput.value; debouncedChange(); };
  const handleModeChange = () => { currentMode = modeSelect.value; debouncedChange(); };

  dateInput.addEventListener('change', handleDateChange);
  modeSelect.addEventListener('change', handleModeChange);

  wrapper.append(dateLabel, dateInput, modeLabel, modeSelect);
  el.appendChild(wrapper);

  return {
    destroy() {
      dateInput.removeEventListener('change', handleDateChange);
      modeSelect.removeEventListener('change', handleModeChange);
      if (debounceTimer) clearTimeout(debounceTimer);
      wrapper.remove();
    },
    setDate(date) { currentDate = date; dateInput.value = date; },
    setMode(mode) { currentMode = mode; modeSelect.value = mode; },
    getValues: () => ({ date: currentDate, mode: currentMode }),
    getElements: () => ({ dateInput, modeSelect, wrapper }),
  };
}

export function createFilterBar(options = {}) {
  const { date, mode, modes = DEFAULT_MODES, onChange, debounce: debounceMs = 300, extraControls = [] } = options;

  const bar = document.createElement('div');
  bar.className = 'filter-bar';

  let currentDate = date;
  let currentMode = mode;

  let debounceTimer = null;
  const debouncedChange = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      if (typeof onChange === 'function') {
        onChange(currentDate, currentMode);
      }
    }, debounceMs);
  };

  const dateId = `filter-bar-date-${generateId()}`;
  const modeId = `filter-bar-mode-${generateId()}`;

  const dateLabel = document.createElement('label');
  dateLabel.htmlFor = dateId;
  dateLabel.className = 'form-label';
  dateLabel.textContent = 'Tanggal:';

  const dateInput = document.createElement('input');
  dateInput.type = 'date';
  dateInput.id = dateId;
  dateInput.className = 'form-input';
  dateInput.value = currentDate;

  const handleDateChange = () => { currentDate = dateInput.value; debouncedChange(); };
  dateInput.addEventListener('change', handleDateChange);

  const modeLabel = document.createElement('label');
  modeLabel.htmlFor = modeId;
  modeLabel.className = 'form-label';
  modeLabel.textContent = 'Mode:';

  const modeSelect = document.createElement('select');
  modeSelect.id = modeId;
  modeSelect.className = 'form-select';
  modes.forEach(m => {
    const o = document.createElement('option');
    o.value = m;
    o.textContent = m;
    modeSelect.appendChild(o);
  });
  modeSelect.value = currentMode;

  const handleModeChange = () => { currentMode = modeSelect.value; debouncedChange(); };
  modeSelect.addEventListener('change', handleModeChange);

  bar.append(dateLabel, dateInput, modeLabel, modeSelect, ...(Array.isArray(extraControls) ? extraControls : []));

  return {
    element: bar,
    destroy() {
      dateInput.removeEventListener('change', handleDateChange);
      modeSelect.removeEventListener('change', handleModeChange);
      if (debounceTimer) clearTimeout(debounceTimer);
      bar.remove();
    },
    setDate(d) { currentDate = d; dateInput.value = d; },
    setMode(m) { currentMode = m; modeSelect.value = m; },
    getValues: () => ({ date: currentDate, mode: currentMode }),
  };
}