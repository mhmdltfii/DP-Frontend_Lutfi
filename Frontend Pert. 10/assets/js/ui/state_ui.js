// Modul Komponen Antarmuka: Loading State, Empty State, dan Error State (AgroManage)

export const renderLoadingState = (tbodyElement, colspan = 8) => {
  tbodyElement.innerHTML = `
    <tr>
      <td colspan="${colspan}">
        <section class="state-box loading-state" aria-live="polite">
          <span class="spinner" aria-hidden="true"></span>
          <p><strong>Memuat data lahan dari server AgroManage...</strong></p>
          <small>Menghubungi REST API Backend (Port 5000)</small>
        </section>
      </td>
    </tr>
  `;
};

export const renderEmptyState = (tbodyElement, searchQuery = '', onResetCallback = null, colspan = 8) => {
  const pesan = searchQuery
    ? `Tidak ditemukan data lahan atau tanaman dengan kata kunci "<strong>${searchQuery}</strong>".`
    : 'Belum ada data lahan dan tanaman yang tersimpan di dalam sistem.';

  tbodyElement.innerHTML = `
    <tr>
      <td colspan="${colspan}">
        <section class="state-box empty-state">
          <figure class="state-icon" aria-hidden="true">🌾</figure>
          <p class="state-title">Data Lahan Kosong (Empty State)</p>
          <p class="state-desc">${pesan}</p>
          ${searchQuery ? '<button type="button" id="btn-empty-reset" class="btn btn-secondary">Reset Pencarian</button>' : ''}
        </section>
      </td>
    </tr>
  `;

  if (searchQuery && typeof onResetCallback === 'function') {
    tbodyElement.querySelector('#btn-empty-reset')?.addEventListener('click', onResetCallback);
  }
};

export const renderErrorState = (tbodyElement, errorMessage, onRetryCallback, colspan = 8) => {
  tbodyElement.innerHTML = `
    <tr>
      <td colspan="${colspan}">
        <section class="state-box error-state" role="alert">
          <figure class="state-icon" aria-hidden="true">⚠️</figure>
          <p class="state-title">Gagal Mengambil Data Lahan dari Server!</p>
          <p class="state-desc">${errorMessage}</p>
          <button type="button" id="btn-retry-fetch" class="btn btn-retry">🔄 Coba Lagi (Retry)</button>
        </section>
      </td>
    </tr>
  `;

  // Mendaftarkan event listener secara aman di dalam ES Module (tanpa inline onclick)
  const retryBtn = tbodyElement.querySelector('#btn-retry-fetch');
  if (retryBtn && typeof onRetryCallback === 'function') {
    retryBtn.addEventListener('click', onRetryCallback);
  }
};