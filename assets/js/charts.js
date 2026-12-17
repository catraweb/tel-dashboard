/**
 * Charts Module — Chart.js factory, config, helpers
 */

let defaultOptions = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { display: true, position: 'top', labels: { usePointStyle: true, padding: 16, font: { family: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif', size: 12 }, color: '#64748b' } },
    tooltip: { backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderWidth: 1, borderRadius: 8, padding: 12, titleFont: { family: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif', size: 13, weight: '600' }, bodyFont: { family: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif', size: 12 }, bodyColor: '#0f172a', titleColor: '#0f172a', displayColors: true, boxPadding: 6, usePointStyle: true },
  },
  scales: { x: { grid: { display: false, drawBorder: false }, ticks: { color: '#64748b', font: { size: 11 }, maxRotation: 0, autoSkip: true, maxTicksLimit: 12 }, border: { display: false } }, y: { grid: { color: '#e2e8f0', drawBorder: false }, ticks: { color: '#64748b', font: { size: 11 }, callback: v => typeof v === 'number' ? v.toLocaleString('id-ID') : v }, border: { display: false }, beginAtZero: true } },
  animation: { duration: 300, easing: 'easeOutQuart' },
  hover: { animationDuration: 150 },
};

export function createChart(ctx, config) {
  if (!ctx || typeof Chart === 'undefined') { console.warn('Chart.js not loaded'); return null; }
  const canvas = ctx instanceof HTMLCanvasElement ? ctx : ctx.canvas;
  const context = ctx instanceof CanvasRenderingContext2D ? ctx : canvas.getContext('2d');
  if (!context) { console.warn('Could not get 2D context'); return null; }
  
  const mergedOptions = deepMerge(defaultOptions, config.options || {});
  const chartConfig = { type: config.type || 'line', data: config.data || { labels: [], datasets: [] }, options: mergedOptions };
  
  try { return new Chart(context, chartConfig); } catch (error) { console.error('Chart creation failed:', error); return null; }
}

export function updateChart(chart, data) {
  if (!chart) return;
  if (data.labels) chart.data.labels = data.labels;
  if (data.datasets) {
    chart.data.datasets = data.datasets.map((ds, i) => ({ ...chart.data.datasets[i], ...ds, borderColor: ds.borderColor || chart.data.datasets[i]?.borderColor, backgroundColor: ds.backgroundColor || chart.data.datasets[i]?.backgroundColor }));
  }
  chart.update('active');
}

export function destroyChart(chart) { if (chart && typeof chart.destroy === 'function') chart.destroy(); }

export function generateColors(count) {
  const colors = [];
  for (let i = 0; i < count; i++) {
    const hue = (i * 137.508) % 360;
    colors.push({ borderColor: `hsl(${hue}, 70%, 45%)`, backgroundColor: `hsla(${hue}, 70%, 45%, 0.15)`, pointBackgroundColor: `hsl(${hue}, 70%, 45%)`, pointBorderColor: '#ffffff', pointBorderWidth: 2, pointRadius: 4, pointHoverRadius: 6, tension: 0.25 });
  }
  return colors;
}

export function createLineChartConfig(headers, rows, options = {}) {
  if (!headers?.length || !rows?.length) return { labels: [], datasets: [] };
  const labelKey = headers[0];
  const labels = rows.map(r => String(r[labelKey] ?? ''));
  const numericKeys = headers.slice(1).filter(h => rows.some(r => typeof r[h] === 'number' && !Number.isNaN(r[h])));
  const colorPalette = generateColors(numericKeys.length);
  const datasets = numericKeys.map((key, idx) => ({ label: key, data: rows.map(r => (typeof r[key] === 'number' ? r[key] : Number(r[key]) || 0)), ...colorPalette[idx] }));
  return { type: options.type || 'line', data: { labels, datasets }, options: { ...defaultOptions, ...options, plugins: { ...defaultOptions.plugins, ...options.plugins, legend: { ...defaultOptions.plugins.legend, display: numericKeys.length > 1, ...options.plugins?.legend } } } };
}

export function createBarChartConfig(headers, rows, options = {}) {
  const config = createLineChartConfig(headers, rows, { ...options, type: 'bar' });
  config.options = { ...config.options, scales: { ...config.options.scales, y: { ...config.options.scales.y, beginAtZero: true } } };
  return config;
}

function deepMerge(target, source) {
  const result = { ...target };
  for (const key of Object.keys(source)) {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      result[key] = deepMerge(target[key] || {}, source[key]);
    } else { result[key] = source[key]; }
  }
  return result;
}

export function setDefaultOptions(options) { defaultOptions = deepMerge(defaultOptions, options); }
export function getDefaultOptions() { return { ...defaultOptions }; }

export function resizeCharts(charts) { charts.forEach(chart => { if (chart && typeof chart.resize === 'function') chart.resize(); }); }