import { getAuthToken, clearSessionAndRedirect } from './lahan_main/api_config.js';
import { loadLahanAsync, initLahanActions } from './lahan_main/lahan_module.js';

document.addEventListener('DOMContentLoaded', async () => {
  const path = window.location.pathname.toLowerCase();
  if (path.endsWith('login.html') || path.endsWith('index.html') || path.endsWith('/')) return;

  const isPublicLahanPage = path.endsWith('datalahan.html');
  if (!getAuthToken() && !isPublicLahanPage) {
    clearSessionAndRedirect();
    return;
  }

  const sidebar = document.getElementById('dashboard-sidebar') || document.getElementById('sidebar');
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const tabButtons = document.querySelectorAll('.tab-btn[data-tab]');
  const panels = document.querySelectorAll('.tab-panel');

  let petaniActionReady = false;
  let tanamanActionReady = false;

  if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener('click', () => {
      const isOpen = sidebar.classList.toggle('open');
      sidebarToggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  const switchTab = async (targetId) => {
    // Hapus riwayat console sebelumnya setiap kali berpindah tab
    console.clear();

    tabButtons.forEach((btn) => {
      const isTarget = btn.getAttribute('data-tab') === targetId;
      btn.classList.toggle('active', isTarget);
    });

    panels.forEach((panel) => {
      const isTarget = panel.id === targetId;
      panel.hidden = !isTarget;
      panel.style.display = isTarget ? 'block' : 'none';
      panel.classList.toggle('active', isTarget);
    });

    if (sidebar) sidebar.classList.remove('open');

    // Eksekusi HANYA untuk modul tab yang aktif
    if (targetId === 'panel-lahan') {
      await loadLahanAsync(true);
    } else if (targetId === 'panel-petani') {
      const { loadPetaniAsync, initPetaniActions } = await import('./lahan_main/petani_module.js');
      if (!petaniActionReady) {
        initPetaniActions();
        petaniActionReady = true;
      }
      await loadPetaniAsync(true);
    } else if (targetId === 'panel-tanaman') {
      const { loadTanamanAsync, initTanamanActions } = await import('./lahan_main/tanaman_module.js');
      if (!tanamanActionReady) {
        initTanamanActions();
        tanamanActionReady = true;
      }
      await loadTanamanAsync(true);
    }
  };

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', async (event) => {
      event.preventDefault();
      const targetId = btn.getAttribute('data-tab');
      if (targetId) await switchTab(targetId);
    });
  });

  const btnLogout = document.getElementById('btn-logout');
  if (btnLogout) {
    btnLogout.addEventListener('click', (event) => {
      event.preventDefault();
      clearSessionAndRedirect();
    });
  }

  initLahanActions();
  await switchTab('panel-lahan');
});