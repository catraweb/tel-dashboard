/**
 * Harmet Module — Placeholder
 */

export function mount(container) {
  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-header__title">Harmet</h1>
        <p class="page-header__subtitle">Modul Harmet - Coming Soon</p>
      </div>
    </div>
    <div class="card">
      <div class="card-body">
        <div class="empty-state">
          <lucide-icon name="zap" class="empty-state__icon" aria-hidden="true"></lucide-icon>
          <h3 class="empty-state__title">Modul Harmet</h3>
          <p class="empty-state__description">Fitur monitoring Harmet sedang dalam pengembangan. Silakan hubungi tim pengembang untuk informasi lebih lanjut.</p>
        </div>
      </div>
    </div>
  `;
  
  if (window.lucide) window.lucide.createIcons();
  
  return { destroy() {} };
}