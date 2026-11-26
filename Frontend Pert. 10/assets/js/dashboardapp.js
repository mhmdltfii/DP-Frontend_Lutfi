import { DataService } from './services/dataservices.js';

document.addEventListener('DOMContentLoaded', async () => {
  const path = window.location.pathname;
  const isLoggedIn = sessionStorage.getItem('isLoggedIn') === 'true';
  const role = sessionStorage.getItem('role');

  // 1. Proteksi Halaman Berdasarkan Login & Role
  if (path.includes('dashboard.html') || path.includes('tambah_data.html') || path.includes('catatan_laporan.html')) {
    if (!isLoggedIn) {
      window.location.href = 'login.html';
      return;
    }

    if (role === 'user' && (path.includes('dashboard.html') || path.includes('tambah_data.html'))) {
      window.location.href = 'catatan_laporan.html';
      return;
    }
  }

  initMobileNavbar();
  initLogoutHandler();

  const lahanForm = document.getElementById('lahanForm');
  const tableBody = document.getElementById('lahanTableBody');
  const searchInput = document.getElementById('searchInput');

  // 2. Render Tabel & Log Konsol
  if (tableBody) {
    await renderTable();
    renderUserReports();

    const pendingLogMessage = sessionStorage.getItem('pendingDashboardLog');
    if (pendingLogMessage) {
      await DataService.logDashboardOutput(pendingLogMessage);
      sessionStorage.removeItem('pendingDashboardLog');
    } else if (!path.includes('catatan_laporan.html') && role !== 'user') {
      await DataService.logDashboardOutput('Laporan Konsol Dashboard Utama');
    }
  }

  // 3. Logika Form Tambah & Edit Data Lahan (Admin)
  if (lahanForm) {
    const urlParams = new URLSearchParams(window.location.search);
    const editId = urlParams.get('id');

    if (editId) {
      const allData = await DataService.getAllData();
      const itemToEdit = allData.find(d => String(d.id) === String(editId));

      if (itemToEdit) {
        document.getElementById('lahanId').value = itemToEdit.id;
        document.getElementById('namaLahan').value = itemToEdit.namaLahan;
        document.getElementById('lokasi').value = itemToEdit.lokasi;
        document.getElementById('luas').value = itemToEdit.luas;
        document.getElementById('jenisTanaman').value = itemToEdit.jenisTanaman;
        document.getElementById('tanggalTanam').value = itemToEdit.tanggalTanam;
        document.getElementById('statusLahan').value = itemToEdit.statusLahan;

        const formTitle = document.getElementById('formTitle');
        const btnSubmit = document.getElementById('btnSubmit');
        if (formTitle) formTitle.textContent = `Ubah Data Lahan (${itemToEdit.id})`;
        if (btnSubmit) btnSubmit.textContent = 'Perbarui Data';

        updateLivePreview();
      }
    }

    lahanForm.addEventListener('input', updateLivePreview);

    lahanForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const namaLahan = document.getElementById('namaLahan').value.trim();
      const lokasi = document.getElementById('lokasi').value.trim();
      const luas = document.getElementById('luas').value.trim();
      const jenisTanaman = document.getElementById('jenisTanaman').value.trim();
      const tanggalTanam = document.getElementById('tanggalTanam').value.trim();
      const statusLahan = document.getElementById('statusLahan').value.trim();

      const textInputs = [namaLahan, lokasi, luas, jenisTanaman, tanggalTanam];
      const filledTextCount = textInputs.filter(val => val !== '').length;

      if (filledTextCount === 0) {
        showFeedbackNotification('Penambahan data wajib diisi', 'danger');
        return;
      }

      if (filledTextCount < textInputs.length) {
        showFeedbackNotification('Mohon lengkapi seluruh data lahan terlebih dahulu.', 'danger');
        return;
      }

      const item = {
        id: document.getElementById('lahanId').value || null,
        namaLahan,
        lokasi,
        luas,
        jenisTanaman,
        tanggalTanam,
        statusLahan
      };

      try {
        await DataService.saveData(item);

        const isEdit = !!item.id;
        const logText = isEdit
          ? `Pembaruan Data Lahan Berhasil Diperbarui: ${item.namaLahan}`
          : `Pembaruan Data Lahan Berhasil Ditambahkan: ${item.namaLahan}`;

        sessionStorage.setItem('pendingDashboardLog', logText);

        const feedbackMessage = isEdit ? 'Data Lahan berhasil diperbarui!' : 'Data Lahan berhasil disimpan!';
        showFeedbackNotification(feedbackMessage, 'success');

        setTimeout(() => {
          window.location.href = 'dashboard.html';
        }, 500);
      } catch (error) {
        showFeedbackNotification('Gagal menyimpan data ke server backend!', 'danger');
      }
    });
  }

  // 4. Pencarian Data Real-time
  if (searchInput) {
    searchInput.addEventListener('input', async (e) => {
      await renderTable(e.target.value);
    });
  }
});

// 5. Render Tabel Data Lahan
async function renderTable(searchKeyword = '') {
  const tbody = document.getElementById('lahanTableBody');
  if (!tbody) return;

  const filteredData = await DataService.searchData(searchKeyword);
  const allData = await DataService.getAllData();

  updateStatCards(allData);
  tbody.innerHTML = '';

  const path = window.location.pathname;
  const role = sessionStorage.getItem('role');
  const isDataLahanPage = path.includes('datalahan');
  const isUserPage = Boolean(document.getElementById('userLaporanBody')) || path.includes('catatan_laporan') || role === 'user';

  if (filteredData.length === 0) {
    const colSpan = isDataLahanPage ? 7 : 8;
    tbody.innerHTML = `<tr><td colspan="${colSpan}" style="text-align:center; padding: 1.5rem; color:#888;">Tidak ada data lahan yang ditemukan.</td></tr>`;
    return;
  }

  filteredData.forEach((item, index) => {
    const tr = document.createElement('tr');

    let badgeClass = 'badge-tanam';
    if (item.statusLahan === 'Siap Panen') badgeClass = 'badge-panen';
    if (item.statusLahan === 'Pengolahan Tanah') badgeClass = 'badge-olah';
    if (item.statusLahan === 'Status Bera') badgeClass = 'badge-bera';

    let actionTd = '';

    if (isUserPage) {
      actionTd = `
        <td>
          <section class="action-buttons">
            <button class="btn btn-primary btn-sm btn-lapor-lahan" data-id="${item.id}">Lapor Kondisi</button>
          </section>
        </td>`;
    } else if (!isDataLahanPage) {
      actionTd = `
        <td>
          <section class="action-buttons">
            <a href="tambah_data.html?id=${item.id}" class="btn btn-edit btn-sm" style="background-color: #f59e0b; color: white; text-decoration: none;">Edit</a>
            <button class="btn btn-danger btn-sm" data-id="${item.id}">Hapus</button>
          </section>
        </td>`;
    }

    tr.innerHTML = `
      <td><strong>${index + 1}</strong></td>
      <td>${item.namaLahan}</td>
      <td>${item.lokasi}</td>
      <td>${Number(item.luas).toLocaleString('id-ID')} m²</td>
      <td>${item.jenisTanaman}</td>
      <td>${item.tanggalTanam}</td>
      <td><span class="status-badge ${badgeClass}">${item.statusLahan}</span></td>
      ${actionTd}
    `;

    // Tombol Lapor Kondisi (catatan_laporan.html)
    if (isUserPage) {
      const btnLapor = tr.querySelector('.btn-lapor-lahan');
      if (btnLapor) {
        btnLapor.addEventListener('click', () => {
          showReportModal(item, async (kategori, catatan) => {
            saveUserReport(item, kategori, catatan);
            await DataService.logDashboardOutput(`Laporan Lapangan (${sessionStorage.getItem('user')}): ${item.namaLahan} - ${kategori}`);
            showFeedbackNotification(`Laporan kondisi untuk "${item.namaLahan}" berhasil dikirim!`, 'success');
            renderUserReports();
          });
        });
      }
    }

    // Tombol Hapus Lahan (dashboard.html)
    if (!isDataLahanPage && !isUserPage) {
      const btnDanger = tr.querySelector('.btn-danger');
      if (btnDanger) {
        btnDanger.addEventListener('click', () => {
          showDeleteConfirmation(`Apakah Anda yakin ingin menghapus data lahan "${item.namaLahan}" ini?`, async () => {
            try {
              await DataService.deleteData(item.id);
              await DataService.logDashboardOutput(`Penghapusan Data Lahan Berhasil: ${item.namaLahan}`);
              showFeedbackNotification(`Data lahan "${item.namaLahan}" berhasil dihapus.`, 'danger');
              await renderTable(searchKeyword);
            } catch (error) {
              showFeedbackNotification('Gagal menghapus data dari server backend!', 'danger');
            }
          });
        });
      }
    }

    tbody.appendChild(tr);
  });
}

// 6. Modal Form Laporan Lapangan (Khusus User Biasa)
function showReportModal(item, onSubmitReport) {
  let modalOverlay = document.getElementById('userReportModal');

  if (!modalOverlay) {
    modalOverlay = document.createElement('div');
    modalOverlay.id = 'userReportModal';
    modalOverlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0, 0, 0, 0.45); display: flex; align-items: center;
      justify-content: center; z-index: 10000;
    `;

    modalOverlay.innerHTML = `
      <div style="background: white; padding: 1.5rem; border-radius: 8px; max-width: 420px; width: 92%; box-shadow: 0 4px 15px rgba(0,0,0,0.2);">
        <h3 style="margin-bottom: 0.4rem; color: #1f2937; font-size: 1.15rem;">Laporan Kondisi Lahan</h3>
        <p id="reportLahanTitle" style="color: #15803d; font-weight: 600; font-size: 0.9rem; margin-bottom: 1rem;"></p>

        <label style="display: block; font-size: 0.85rem; font-weight: 600; margin-bottom: 0.35rem; color: #374151;">Kategori Laporan</label>
        <select id="reportKategori" style="width: 100%; padding: 0.55rem; border: 1px solid #ccc; border-radius: 4px; margin-bottom: 0.9rem;">
          <option value="Pertumbuhan Normal">Pertumbuhan Normal</option>
          <option value="Butuh Irigasi / Pengairan">Butuh Irigasi / Pengairan</option>
          <option value="Kendala Hama / Penyakit">Kendala Hama / Penyakit</option>
          <option value="Siap Panen">Siap Panen</option>
        </select>

        <label style="display: block; font-size: 0.85rem; font-weight: 600; margin-bottom: 0.35rem; color: #374151;">Catatan Lapangan</label>
        <textarea id="reportCatatan" rows="3" placeholder="Tuliskan kondisi tanaman atau kebutuhan lahan..." style="width: 100%;
        padding: 0.55rem; border: 1px solid #ccc; border-radius: 4px; margin-bottom: 1rem; font-family: inherit;"></textarea>

        <div style="display: flex; justify-content: flex-end; gap: 0.6rem;">
          <button id="btnCancelReport" class="btn btn-secondary" style="padding: 0.45rem 1rem;">Batal</button>
          <button id="btnSubmitReport" class="btn btn-primary" style="padding: 0.45rem 1rem;">Kirim Laporan</button>
        </div>
      </div>
    `;
    document.body.appendChild(modalOverlay);
  }

  document.getElementById('reportLahanTitle').textContent = `${item.namaLahan} (${item.lokasi})`;
  document.getElementById('reportCatatan').value = '';
  modalOverlay.style.display = 'flex';

  const btnSubmit = document.getElementById('btnSubmitReport');
  const btnCancel = document.getElementById('btnCancelReport');

  const handleSubmit = () => {
    const kategori = document.getElementById('reportKategori').value;
    const catatan = document.getElementById('reportCatatan').value.trim() || 'Tidak ada catatan tambahan.';
    modalOverlay.style.display = 'none';
    btnSubmit.removeEventListener('click', handleSubmit);
    btnCancel.removeEventListener('click', handleCancel);
    onSubmitReport(kategori, catatan);
  };

  const handleCancel = () => {
    modalOverlay.style.display = 'none';
    btnSubmit.removeEventListener('click', handleSubmit);
    btnCancel.removeEventListener('click', handleCancel);
  };

  btnSubmit.addEventListener('click', handleSubmit);
  btnCancel.addEventListener('click', handleCancel);
}

// 7. Penyimpanan & Render Riwayat Laporan User
function getUserReports() {
  const currentUser = sessionStorage.getItem('user') || 'guest';
  const raw = localStorage.getItem(`agri_reports_${currentUser}`);
  return raw ? JSON.parse(raw) : [];
}

function saveUserReport(item, kategori, catatan) {
  const currentUser = sessionStorage.getItem('user') || 'guest';
  const list = getUserReports();
  list.unshift({
    waktu: new Date().toLocaleString('id-ID'),
    namaLahan: item.namaLahan,
    kategori,
    catatan,
    status: 'Terkirim ke Admin'
  });
  localStorage.setItem(`agri_reports_${currentUser}`, JSON.stringify(list));
}

function renderUserReports() {
  const tbody = document.getElementById('userLaporanBody');
  if (!tbody) return;

  const list = getUserReports();
  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 1.25rem; color:#888;">Belum ada laporan lapangan yang dikirim.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(rep => `
    <tr>
      <td>${rep.waktu}</td>
      <td><strong>${rep.namaLahan}</strong></td>
      <td>${rep.kategori}</td>
      <td>${rep.catatan}</td>
      <td><span class="status-badge badge-panen">${rep.status}</span></td>
    </tr>
  `).join('');
}

// 8. Toggle Navigasi Mobile
function initMobileNavbar() {
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');

  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => navLinks.classList.toggle('active'));
    navLinks.querySelectorAll('.nav-link, .btn').forEach(link => {
      link.addEventListener('click', () => navLinks.classList.remove('active'));
    });
  }
}

// 9. Penanganan Tombol Logout / Keluar
function initLogoutHandler() {
  const logoutElements = document.querySelectorAll('a, button');
  logoutElements.forEach(element => {
    const text = element.textContent.trim().toLowerCase();
    const href = element.getAttribute('href') || '';

    if (text.includes('keluar') || text.includes('logout') || (href.includes('index.html') && element.classList.contains('btn-secondary'))) {
      element.addEventListener('click', (e) => {
        e.preventDefault();
        showFeedbackNotification('Sesi telah diakhiri. Mengalihkan ke halaman utama...', 'info');
        sessionStorage.clear();
        localStorage.removeItem('agri_user_session');
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 600);
      });
    }
  });
}

// 10. Live Preview Form Tambah/Edit Admin
function updateLivePreview() {
  const prevNama = document.getElementById('prevNamaLahan');
  if (!prevNama) return;

  document.getElementById('prevNamaLahan').textContent = document.getElementById('namaLahan').value || '-';
  document.getElementById('prevLokasi').textContent = document.getElementById('lokasi').value || '-';
  document.getElementById('prevLuas').textContent = document.getElementById('luas').value ? `${document.getElementById('luas').value} m²` : '-';
  document.getElementById('prevJenisTanaman').textContent = document.getElementById('jenisTanaman').value || '-';
  document.getElementById('prevTanggalTanam').textContent = document.getElementById('tanggalTanam').value || '-';
  document.getElementById('prevStatusLahan').textContent = document.getElementById('statusLahan').value || '-';
}

// 11. Pembaruan Kartu Statistik
function updateStatCards(dataList) {
  const totalUnit = document.getElementById('statTotalUnit');
  const totalLuas = document.getElementById('statTotalLuas');
  const masaTanam = document.getElementById('statMasaTanam');
  const siapPanen = document.getElementById('statSiapPanen');

  if (!totalUnit) return;

  const sumLuas = dataList.reduce((acc, curr) => acc + Number(curr.luas || 0), 0);
  const countMasaTanam = dataList.filter(d => d.statusLahan === 'Masa Tanam').length;
  const countSiapPanen = dataList.filter(d => d.statusLahan === 'Siap Panen').length;

  totalUnit.textContent = dataList.length;
  totalLuas.textContent = `${sumLuas.toLocaleString('id-ID')} m²`;
  if (masaTanam) masaTanam.textContent = countMasaTanam;
  if (siapPanen) siapPanen.textContent = countSiapPanen;
}

// 12. Modal Konfirmasi Hapus Kustom (Admin)
function showDeleteConfirmation(message, onConfirm) {
  let modalOverlay = document.getElementById('customDeleteModal');

  if (!modalOverlay) {
    modalOverlay = document.createElement('div');
    modalOverlay.id = 'customDeleteModal';
    modalOverlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0, 0, 0, 0.4); display: flex; align-items: center;
      justify-content: center; z-index: 10000;
    `;

    modalOverlay.innerHTML = `
      <div style="background: white; padding: 1.5rem; border-radius: 8px; max-width: 400px; width: 90%; text-align: center; box-shadow: 0 4px 15px rgba(0,0,0,0.2);">
        <h3 style="margin-bottom: 0.75rem; color: #1f2937; font-size: 1.1rem;">Konfirmasi Hapus</h3>
        <p id="deleteModalMessage" style="color: #4b5563; font-size: 0.9rem; margin-bottom: 1.25rem;"></p>
        <div style="display: flex; justify-content: center; gap: 0.75rem;">
          <button id="btnCancelDelete" class="btn btn-secondary" style="padding: 0.4rem 1rem;">Batal</button>
          <button id="btnConfirmDelete" class="btn btn-danger" style="padding: 0.4rem 1rem;">Hapus</button>
        </div>
      </div>
    `;
    document.body.appendChild(modalOverlay);
  }

  document.getElementById('deleteModalMessage').textContent = message;
  modalOverlay.style.display = 'flex';

  const btnConfirm = document.getElementById('btnConfirmDelete');
  const btnCancel = document.getElementById('btnCancelDelete');

  const handleConfirm = () => {
    modalOverlay.style.display = 'none';
    btnConfirm.removeEventListener('click', handleConfirm);
    btnCancel.removeEventListener('click', handleCancel);
    onConfirm();
  };

  const handleCancel = () => {
    modalOverlay.style.display = 'none';
    btnConfirm.removeEventListener('click', handleConfirm);
    btnCancel.removeEventListener('click', handleCancel);
  };

  btnConfirm.addEventListener('click', handleConfirm);
  btnCancel.addEventListener('click', handleCancel);
}

// 13. Notifikasi Feedback
function showFeedbackNotification(message, type = 'danger') {
  let feedbackBox = document.getElementById('formFeedbackMessage');

  if (!feedbackBox) {
    feedbackBox = document.createElement('div');
    feedbackBox.id = 'formFeedbackMessage';

    const targetContainer = document.getElementById('lahanForm')
      || document.querySelector('main.container');

    if (targetContainer) {
      targetContainer.prepend(feedbackBox);
    }
  }

  const bgColors = {
    danger: '#fee2e2',
    success: '#dcfce7',
    info: '#e0f2fe'
  };

  const textColors = {
    danger: '#b91c1c',
    success: '#15803d',
    info: '#0369a1'
  };

  const borderColors = {
    danger: '#fca5a5',
    success: '#86efac',
    info: '#7dd3fc'
  };

  feedbackBox.style.cssText = `
    margin-bottom: 1.25rem;
    padding: 0.75rem 1rem;
    border-radius: 6px;
    font-size: 0.9rem;
    font-weight: 600;
    text-align: center;
    background-color: ${bgColors[type] || bgColors.danger};
    color: ${textColors[type] || textColors.danger};
    border: 1px solid ${borderColors[type] || borderColors.danger};
    transition: all 0.3s ease;
  `;

  feedbackBox.textContent = message;
  feedbackBox.style.display = 'block';

  setTimeout(() => {
    if (feedbackBox) {
      feedbackBox.style.display = 'none';
    }
  }, 3500);
}