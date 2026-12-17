/**
 * AMR Module — Placeholder
 */

export function mount(container) {
  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-header__title">AMR</h1>
        <p class="page-header__subtitle">Modul AMR - Coming Soon</p>
      </div>
    </div>
    <div class="card">
      <div class="card-body">
        <div class="empty-state">
          <lucide-icon name="cpu" class="empty-state__icon" aria-hidden="true"></lucide-icon>
          <h3 class="empty-state__title">Modul AMR</h3>
          <p class="empty-state__description">Fitur Automatic Meter Reading sedang dalam pengembangan. Silakan hubungi tim pengembang untuk informasi lebih lanjut.</p>
        </div>
      </div>
    </div>
  `;
  
  if (window.lucide) window.lucide.createIcons();
  
  return { destroy() {} };
}