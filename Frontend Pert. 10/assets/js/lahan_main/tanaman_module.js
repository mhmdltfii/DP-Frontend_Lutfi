import { API_BASE, authFetch } from './api_config.js';

const STORAGE_TANAMAN_KEY = 'agromanage_master_tanaman';
let cachedItems = [];
let allTanamanRekap = [];
let tanamanPage = 1;
const tanamanPerPage = 5;
let tanamanSearch = '';

const getCustomTanaman = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_TANAMAN_KEY)) || [];
  } catch {
    return [];
  }
};

const saveCustomTanaman = (list) => {
  localStorage.setItem(STORAGE_TANAMAN_KEY, JSON.stringify([...new Set(list)]));
};

// Sinkronkan <select id="jenis-tanaman"> pada form Data Lahan dari data backend + tanaman baru
const syncSelectTanamanLahan = () => {
  const selectJenisTanaman = document.getElementById('jenis-tanaman');
  if (!selectJenisTanaman) return;

  const nilaiSebelumnya = selectJenisTanaman.value;
  selectJenisTanaman.innerHTML = '<option value="">-- Pilih Jenis Tanaman --</option>';

  allTanamanRekap.forEach((row) => {
    if (!row.komoditas || row.komoditas === 'Belum Ditanam') return;
    const opt = document.createElement('option');
    opt.value = row.komoditas;
    opt.textContent = row.komoditas;
    selectJenisTanaman.appendChild(opt);
  });

  if (nilaiSebelumnya) {
    selectJenisTanaman.value = nilaiSebelumnya;
  }
};

const renderTanamanTable = (showLog = true) => {
  const tanamanTbody = document.getElementById('tanaman-tbody');
  const pageInfoEl = document.getElementById('tanaman-page-info');
  const btnPrev = document.getElementById('btn-tanaman-prev');
  const btnNext = document.getElementById('btn-tanaman-next');
  if (!tanamanTbody) return;

  const keyword = tanamanSearch.toLowerCase();
  const filtered = keyword
    ? allTanamanRekap.filter((row) => row.komoditas.toLowerCase().includes(keyword))
    : allTanamanRekap;

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / tanamanPerPage));
  if (tanamanPage > totalPages) tanamanPage = totalPages;

  const startIdx = (tanamanPage - 1) * tanamanPerPage;
  const pageItems = filtered.slice(startIdx, startIdx + tanamanPerPage);

  if (showLog) console.log('[AgroManage] Data Tanaman:', pageItems);

  if (pageInfoEl) {
    pageInfoEl.textContent = `Halaman ${tanamanPage} dari ${totalPages} (Total: ${totalItems} komoditas)`;
  }
  if (btnPrev) btnPrev.disabled = tanamanPage <= 1;
  if (btnNext) btnNext.disabled = tanamanPage >= totalPages;

  if (pageItems.length === 0) {
    tanamanTbody.innerHTML = '<tr><td colspan="5">Data tanaman tidak ditemukan.</td></tr>';
    return;
  }

  tanamanTbody.innerHTML = pageItems.map((row, idx) => `
    <tr>
      <td>${startIdx + idx + 1}</td>
      <td><span class="badge">${row.komoditas}</span></td>
      <td>${row.jumlah_blok} blok</td>
      <td>${row.total_luas_m2.toLocaleString('id-ID')} m²</td>
      <td>
        <button type="button" class="btn btn-edit btn-edit-tanaman" data-komoditas="${row.komoditas}">Edit</button>
        <button type="button" class="btn btn-danger btn-del-tanaman" data-komoditas="${row.komoditas}">Hapus</button>
      </td>
    </tr>
  `).join('');
};

export const loadTanamanAsync = async (showLog = true) => {
  const tanamanTbody = document.getElementById('tanaman-tbody');
  if (tanamanTbody) {
    tanamanTbody.innerHTML = '<tr><td colspan="5">Memuat data tanaman...</td></tr>';
  }

  try {
    const envelope = await authFetch(`${API_BASE}?page=1&per_page=100&search=`);
    cachedItems = Array.isArray(envelope) ? envelope : (envelope.data || []);

    const mapTanaman = {};

    // Masukkan komoditas baru yang tersimpan dari form Data Tanaman
    getCustomTanaman().forEach((nama) => {
      const bersih = nama.trim();
      if (bersih && !mapTanaman[bersih]) {
        mapTanaman[bersih] = { komoditas: bersih, jumlah_blok: 0, total_luas_m2: 0 };
      }
    });

    // Gabungkan rekap komoditas dari data backend
    cachedItems.forEach((item) => {
      const jenis = (item.jenisTanaman || item.jenis_tanaman || 'Belum Ditanam').trim();
      if (!mapTanaman[jenis]) {
        mapTanaman[jenis] = { komoditas: jenis, jumlah_blok: 0, total_luas_m2: 0 };
      }
      mapTanaman[jenis].jumlah_blok += 1;
      mapTanaman[jenis].total_luas_m2 += Number(item.luas || 0);
    });

    allTanamanRekap = Object.values(mapTanaman);
    syncSelectTanamanLahan();
    renderTanamanTable(showLog);
  } catch (err) {
    console.error('[Tanaman Error]', err);
    if (tanamanTbody) {
      tanamanTbody.innerHTML = `<tr><td colspan="5">Gagal memuat data tanaman: ${err.message}</td></tr>`;
    }
  }
};

export const initTanamanActions = () => {
  const formTanaman = document.getElementById('form-data-tanaman');
  const searchForm = document.getElementById('search-tanaman-form');
  const tanamanTbody = document.getElementById('tanaman-tbody');
  const btnPrev = document.getElementById('btn-tanaman-prev');
  const btnNext = document.getElementById('btn-tanaman-next');

  if (formTanaman) {
    formTanaman.addEventListener('submit', async (e) => {
      e.preventDefault();
      const feedback = document.getElementById('feedback-tanaman');
      const jenisTanaman = document.getElementById('input-jenis-tanaman').value.trim();

      if (jenisTanaman.length < 3) {
        feedback.textContent = 'Jenis tanaman minimal 3 karakter.';
        feedback.style.color = '#dc2626';
        return;
      }

      const sudahAda = allTanamanRekap.some(
        (row) => row.komoditas.toLowerCase() === jenisTanaman.toLowerCase()
      );
      if (sudahAda) {
        feedback.textContent = `Komoditas "${jenisTanaman}" sudah terdaftar!`;
        feedback.style.color = '#d97706';
        return;
      }

      const customList = getCustomTanaman();
      customList.push(jenisTanaman);
      saveCustomTanaman(customList);

      feedback.textContent = `Komoditas "${jenisTanaman}" berhasil ditambahkan!`;
      feedback.style.color = '#16a34a';
      formTanaman.reset();
      await loadTanamanAsync(true);
    });
  }

  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      tanamanSearch = document.getElementById('search-tanaman-input').value.trim();
      tanamanPage = 1;
      renderTanamanTable(true);
    });
  }

  if (btnPrev) {
    btnPrev.addEventListener('click', () => {
      if (tanamanPage > 1) {
        tanamanPage -= 1;
        renderTanamanTable(true);
      }
    });
  }

  if (btnNext) {
    btnNext.addEventListener('click', () => {
      tanamanPage += 1;
      renderTanamanTable(true);
    });
  }

  if (tanamanTbody) {
    tanamanTbody.addEventListener('click', async (e) => {
      const editBtn = e.target.closest('.btn-edit-tanaman');
      if (editBtn) {
        const lama = editBtn.getAttribute('data-komoditas');
        const baru = prompt(`Ubah komoditas "${lama}" menjadi:`, lama);
        if (!baru || !baru.trim()) return;
        const namaBaru = baru.trim();

        const updatedCustom = getCustomTanaman().map((k) =>
          k.toLowerCase() === lama.toLowerCase() ? namaBaru : k
        );
        saveCustomTanaman(updatedCustom);

        const targets = cachedItems.filter(
          (i) => (i.jenisTanaman || i.jenis_tanaman || 'Belum Ditanam') === lama
        );

        try {
          await Promise.all(
            targets.map((l) =>
              authFetch(`${API_BASE}/${l.id}`, {
                method: 'PUT',
                body: JSON.stringify({ jenisTanaman: namaBaru })
              })
            )
          );
          await loadTanamanAsync(true);
        } catch (err) {
          alert(err.message);
        }
        return;
      }

      const delBtn = e.target.closest('.btn-del-tanaman');
      if (delBtn) {
        const komoditas = delBtn.getAttribute('data-komoditas');
        if (!confirm(`Hapus komoditas "${komoditas}" dari daftar lahan?`)) return;

        const filteredCustom = getCustomTanaman().filter(
          (k) => k.toLowerCase() !== komoditas.toLowerCase()
        );
        saveCustomTanaman(filteredCustom);

        const targets = cachedItems.filter(
          (i) => (i.jenisTanaman || i.jenis_tanaman || 'Belum Ditanam') === komoditas
        );

        try {
          await Promise.all(
            targets.map((l) =>
              authFetch(`${API_BASE}/${l.id}`, {
                method: 'PUT',
                body: JSON.stringify({ jenisTanaman: 'Belum Ditanam' })
              })
            )
          );
          await loadTanamanAsync(true);
        } catch (err) {
          alert(err.message);
        }
      }
    });
  }
};