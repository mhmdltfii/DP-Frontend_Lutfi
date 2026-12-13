import { API_BASE, authFetch } from './api_config.js';
import {
  renderLoadingState,
  renderEmptyState,
  renderErrorState
} from '../ui/state_ui.js';
import {
  saveSearchPreference,
  loadSearchPreference,
  savePerPagePreference,
  loadPerPagePreference,
  validateTransactionForm,
  debounce
} from '../storage_validator.js';

let currentPage = 1;
let perPage = loadPerPagePreference(5);
let currentSearch = loadSearchPreference();

const LAHAN_CACHE_KEY = 'agromanage_lahan_cache';

const getTbodyElement = () =>
  document.getElementById('lahan-tbody') || document.getElementById('lahanTableBody');

const getSearchElement = () =>
  document.getElementById('search-input') || document.getElementById('searchInput');

const isTableBodyMode = () => Boolean(document.getElementById('lahanTableBody'));
const hasLaporanHistory = () => Boolean(document.getElementById('userLaporanBody'));

const isPublicDataLahanPage = () => {
  const path = window.location.pathname.toLowerCase();
  return (
    path.includes('datalahan') ||
    Boolean(
      document.getElementById('lahanTableBody') &&
      !document.getElementById('userLaporanBody') &&
      !document.getElementById('form-data-lahan')
    )
  );
};

const getStoredToken = () =>
  localStorage.getItem('agromanage_token') ||
  localStorage.getItem('access_token') ||
  localStorage.getItem('token');

const fetchPublicLahan = async (url) => {
  const token = getStoredToken();
  if (!token) {
    return null;
  }

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    }
  });
  if (!response.ok) return null;
  return response.json();
};

export const resetSearchFilter = async () => {
  const searchInput = getSearchElement();
  const perPageSelect = document.getElementById('per-page-select');
  currentSearch = '';
  perPage = 5;
  currentPage = 1;
  saveSearchPreference('');
  savePerPagePreference(5);
  if (searchInput) searchInput.value = '';
  if (perPageSelect) perPageSelect.value = '5';
  await loadLahanAsync(true);
};

const updateLaporanStats = (items, totalItems) => {
  const statUnit = document.getElementById('statTotalUnit');
  const statLuas = document.getElementById('statTotalLuas');
  const statTanam = document.getElementById('statMasaTanam');
  const statPanen = document.getElementById('statSiapPanen');
  if (!statUnit) return;

  const totalLuas = items.reduce((sum, item) => sum + Number(item.luas || 0), 0);
  const masaTanam = items.filter((i) =>
    (i.statusLahan || i.status || 'Masa Tanam').toLowerCase().includes('tanam')
  ).length;
  const siapPanen = items.filter((i) =>
    (i.statusLahan || i.status || '').toLowerCase().includes('panen')
  ).length;

  statUnit.textContent = totalItems ?? items.length;
  if (statLuas) statLuas.textContent = `${totalLuas.toLocaleString('id-ID')} m²`;
  if (statTanam) statTanam.textContent = masaTanam;
  if (statPanen) statPanen.textContent = siapPanen;
};

const renderUserLaporanHistory = () => {
  const laporanBody = document.getElementById('userLaporanBody');
  if (!laporanBody) return;
  const saved = JSON.parse(localStorage.getItem('agromanage_user_laporan') || '[]');
  if (saved.length === 0) {
    laporanBody.innerHTML = '<tr><td colspan="5">Belum ada catatan laporan lapangan yang dikirim.</td></tr>';
    return;
  }
  laporanBody.innerHTML = saved.map((row) => `
    <tr>
      <td>${row.waktu}</td>
      <td>${row.blok}</td>
      <td><span class="badge">${row.kategori}</span></td>
      <td>${row.catatan}</td>
      <td>${row.status}</td>
    </tr>
  `).join('');
};

const renderLahanRows = (tbodyEl, items, colSpan, startOffset = 0) => {
  if (items.length === 0) {
    renderEmptyState(tbodyEl, currentSearch, resetSearchFilter, colSpan);
    return;
  }

  tbodyEl.innerHTML = '';
  items.forEach((item, index) => {
    const nama = item.namaLahan || item.nama_lahan || '-';
    const tanaman = item.jenisTanaman || item.jenis_tanaman || 'Belum Ditanam';
    const tr = document.createElement('tr');

    if (isTableBodyMode()) {
      const nomor = startOffset + index + 1;
      const laporanCell = hasLaporanHistory()
        ? `<td><button type="button" class="btn btn-primary btn-lapor-kondisi" data-nama="${nama}">+ Lapor</button></td>`
        : '';

      tr.innerHTML = `
        <td>${nomor}</td>
        <td><strong>${nama}</strong></td>
        <td>${item.lokasi || '-'}</td>
        <td>${Number(item.luas || 0).toLocaleString('id-ID')} m²</td>
        <td><span class="badge">${tanaman}</span></td>
        <td>${item.tanggalTanam || item.tanggal_tanam || item.created_at || '-'}</td>
        <td>${item.statusLahan || item.status || 'Masa Tanam'}</td>
        ${laporanCell}
      `;
    } else {
      tr.innerHTML = `
        <td><strong>#${item.id}</strong></td>
        <td>${nama}</td>
        <td><span class="badge">${tanaman}</span></td>
        <td>${item.lokasi || '-'}</td>
        <td>${Number(item.luas || 0).toLocaleString('id-ID')} m²</td>
        <td>
          <button type="button" class="btn btn-edit btn-edit-lahan"
            data-id="${item.id}"
            data-nama="${nama}"
            data-tanaman="${tanaman}"
            data-lokasi="${item.lokasi || ''}"
            data-luas="${item.luas || 0}">Edit</button>
          <button type="button" class="btn btn-danger btn-del-lahan" data-id="${item.id}">Hapus</button>
        </td>
      `;
    }
    tbodyEl.appendChild(tr);
  });
};

const renderFromLocalCache = (tbodyEl, pageInfoEl, btnPrev, btnNext, keyword, colSpan) => {
  const cached = JSON.parse(localStorage.getItem(LAHAN_CACHE_KEY) || '[]');
  console.log('[AgroManage] Data Lahan:', cached);

  const filtered = keyword
    ? cached.filter((item) => {
        const nama = (item.namaLahan || item.nama_lahan || '').toLowerCase();
        const lokasi = (item.lokasi || '').toLowerCase();
        const tanaman = (item.jenisTanaman || item.jenis_tanaman || '').toLowerCase();
        return nama.includes(keyword) || lokasi.includes(keyword) || tanaman.includes(keyword);
      })
    : cached;

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  if (currentPage > totalPages) currentPage = totalPages;

  const startIndex = (currentPage - 1) * perPage;
  const pagedItems = filtered.slice(startIndex, startIndex + perPage);

  if (pageInfoEl) {
    pageInfoEl.textContent = keyword
      ? `Hasil pencarian: ${totalItems} item ditemukan`
      : `Halaman ${currentPage} dari ${totalPages} (Total: ${totalItems} item)`;
  }
  if (btnPrev) btnPrev.disabled = currentPage <= 1;
  if (btnNext) btnNext.disabled = currentPage >= totalPages;

  updateLaporanStats(filtered, totalItems);
  renderLahanRows(tbodyEl, pagedItems, colSpan, startIndex);
};

const syncFullCacheFromServer = async () => {
  try {
    const fetcher = isPublicDataLahanPage() ? fetchPublicLahan : authFetch;
    const allEnvelope = await fetcher(`${API_BASE}?page=1&per_page=100`);
    if (!allEnvelope) return;
    const allItems = Array.isArray(allEnvelope) ? allEnvelope : (allEnvelope.data || []);
    if (allItems.length > 0) {
      localStorage.setItem(LAHAN_CACHE_KEY, JSON.stringify(allItems));
    }
  } catch {
    // Abaikan jika gagal menyegarkan cache penuh
  }
};

export const loadLahanAsync = async (showLog = true) => {
  const tbodyEl = getTbodyElement();
  const pageInfoEl = document.getElementById('page-info');
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  if (!tbodyEl) return;

  const colSpan = isTableBodyMode() ? (hasLaporanHistory() ? 8 : 7) : 6;
  renderLoadingState(tbodyEl, colSpan);
  if (btnPrev) btnPrev.disabled = true;
  if (btnNext) btnNext.disabled = true;

  const keyword = currentSearch.trim().toLowerCase();

  try {
    const query = new URLSearchParams({
      page: keyword ? 1 : currentPage,
      per_page: keyword ? 100 : perPage
    });

    const fetcher = isPublicDataLahanPage() ? fetchPublicLahan : authFetch;
    const envelope = await fetcher(`${API_BASE}?${query.toString()}`);

    if (!envelope && isPublicDataLahanPage()) {
      renderFromLocalCache(tbodyEl, pageInfoEl, btnPrev, btnNext, keyword, colSpan);
      return;
    }

    let items = Array.isArray(envelope) ? envelope : (envelope.data || []);
    const meta = envelope.pagination || null;

    console.log('[AgroManage] Data Lahan:', items);

    syncFullCacheFromServer();

    if (keyword) {
      items = items.filter((item) => {
        const nama = (item.namaLahan || item.nama_lahan || '').toLowerCase();
        const lokasi = (item.lokasi || '').toLowerCase();
        const tanaman = (item.jenisTanaman || item.jenis_tanaman || '').toLowerCase();
        return nama.includes(keyword) || lokasi.includes(keyword) || tanaman.includes(keyword);
      });
    }

    if (pageInfoEl) {
      if (keyword) {
        pageInfoEl.textContent = `Hasil pencarian: ${items.length} item ditemukan`;
        if (btnPrev) btnPrev.disabled = true;
        if (btnNext) btnNext.disabled = true;
      } else if (meta) {
        pageInfoEl.textContent = `Halaman ${meta.current_page} dari ${meta.total_pages || 1} (Total: ${meta.total_items} item)`;
        if (btnPrev) btnPrev.disabled = meta.current_page <= 1;
        if (btnNext) btnNext.disabled = meta.current_page >= meta.total_pages;
      }
    }

    if (isTableBodyMode()) {
      updateLaporanStats(items, keyword ? items.length : meta?.total_items);
      if (hasLaporanHistory()) renderUserLaporanHistory();
    }

    const startOffset = keyword ? 0 : (currentPage - 1) * perPage;
    renderLahanRows(tbodyEl, items, colSpan, startOffset);
  } catch (err) {
    if (isPublicDataLahanPage()) {
      renderFromLocalCache(tbodyEl, pageInfoEl, btnPrev, btnNext, keyword, colSpan);
      return;
    }

    console.error('[Lahan Error]', err);
    if (pageInfoEl) pageInfoEl.textContent = 'Koneksi terputus';
    renderErrorState(tbodyEl, err.message, () => loadLahanAsync(true), colSpan);
  }
};

export const initLahanActions = () => {
  const formLahan = document.getElementById('form-data-lahan');
  const searchInput = getSearchElement();
  const perPageSelect = document.getElementById('per-page-select');
  const btnReset = document.getElementById('btn-reset');
  const btnSubmitEl = document.getElementById('btn-submit-lahan');
  const feedbackEl = document.getElementById('feedback-lahan');
  const tbodyEl = getTbodyElement();
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');

  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');
  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
  }

  if (searchInput) searchInput.value = currentSearch;
  if (perPageSelect) perPageSelect.value = String(perPage);

  if (formLahan) {
    formLahan.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (feedbackEl) feedbackEl.textContent = '';

      const isValid = validateTransactionForm({
        namaLahanInput: document.getElementById('nama-lahan'),
        jenisTanamanInput: document.getElementById('jenis-tanaman'),
        lokasiInput: document.getElementById('lokasi-lahan'),
        luasInput: document.getElementById('luas-lahan'),
        namaLahanErr: document.getElementById('nama-lahan-error'),
        jenisTanamanErr: document.getElementById('jenis-tanaman-error'),
        lokasiErr: document.getElementById('lokasi-lahan-error'),
        luasErr: document.getElementById('luas-lahan-error')
      });

      if (!isValid) return;

      if (btnSubmitEl) {
        btnSubmitEl.disabled = true;
        btnSubmitEl.textContent = 'Menyimpan...';
      }

      const petaniVal = document.getElementById('select-petani')?.value;
      const payload = {
        petani_id: petaniVal ? Number(petaniVal) : null,
        namaLahan: document.getElementById('nama-lahan').value.trim(),
        jenisTanaman: document.getElementById('jenis-tanaman').value.trim(),
        lokasi: document.getElementById('lokasi-lahan').value.trim(),
        luas: Number(document.getElementById('luas-lahan').value)
      };

      try {
        const res = await authFetch(`${API_BASE}/transaction-demo`, {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        const newId = res?.data?.id ? ` (ID #${res.data.id})` : '';
        if (feedbackEl) {
          feedbackEl.style.color = '#15803d';
          feedbackEl.textContent = `✔ ${res.message || 'Transaksi lahan berhasil disimpan'}${newId}`;
        }
        formLahan.reset();
        currentPage = 1;
        await loadLahanAsync(true);
      } catch (err) {
        if (feedbackEl) {
          feedbackEl.style.color = '#b91c1c';
          feedbackEl.textContent = `✖ Gagal: ${err.message}`;
        }
      } finally {
        if (btnSubmitEl) {
          btnSubmitEl.disabled = false;
          btnSubmitEl.textContent = 'Simpan Transaksi (POST)';
        }
      }
    });
  }

  if (searchInput) {
    const handleDebouncedSearch = debounce((keyword) => {
      currentSearch = keyword;
      saveSearchPreference(currentSearch);
      currentPage = 1;
      loadLahanAsync(true);
    }, 400);

    searchInput.addEventListener('input', (event) => {
      handleDebouncedSearch(event.target.value);
    });
  }

  if (perPageSelect) {
    perPageSelect.addEventListener('change', (event) => {
      perPage = Number(event.target.value);
      savePerPagePreference(perPage);
      currentPage = 1;
      loadLahanAsync(true);
    });
  }

  if (btnReset) btnReset.addEventListener('click', resetSearchFilter);
  if (btnPrev) {
    btnPrev.addEventListener('click', () => {
      if (currentPage > 1) {
        currentPage -= 1;
        loadLahanAsync(true);
      }
    });
  }
  if (btnNext) {
    btnNext.addEventListener('click', () => {
      currentPage += 1;
      loadLahanAsync(true);
    });
  }

  if (tbodyEl) {
    tbodyEl.addEventListener('click', async (event) => {
      const laporBtn = event.target.closest('.btn-lapor-kondisi');
      if (laporBtn) {
        const blok = laporBtn.getAttribute('data-nama');
        const kategori = prompt(`Kategori laporan untuk ${blok} (Hama / Irigasi / Panen / Pupuk):`, 'Kondisi Tanaman');
        if (!kategori || !kategori.trim()) return;
        const catatan = prompt(`Masukkan catatan kondisi lapangan untuk ${blok}:`);
        if (!catatan || !catatan.trim()) return;

        const saved = JSON.parse(localStorage.getItem('agromanage_user_laporan') || '[]');
        saved.unshift({
          waktu: new Date().toLocaleString('id-ID'),
          blok,
          kategori: kategori.trim(),
          catatan: catatan.trim(),
          status: 'Terkirim'
        });
        localStorage.setItem('agromanage_user_laporan', JSON.stringify(saved));
        renderUserLaporanHistory();
        return;
      }

      const editBtn = event.target.closest('.btn-edit-lahan');
      if (editBtn) {
        const id = editBtn.getAttribute('data-id');
        const namaBaru = prompt('Edit Nama Lahan:', editBtn.getAttribute('data-nama'));
        if (!namaBaru || !namaBaru.trim()) return;
        const tanamanBaru = prompt('Edit Jenis Tanaman:', editBtn.getAttribute('data-tanaman'));
        if (!tanamanBaru || !tanamanBaru.trim()) return;
        const lokasiBaru = prompt('Edit Lokasi Lahan:', editBtn.getAttribute('data-lokasi'));
        if (!lokasiBaru || !lokasiBaru.trim()) return;
        const luasBaru = prompt('Edit Luas Lahan (m²):', editBtn.getAttribute('data-luas'));
        if (!luasBaru || Number(luasBaru) <= 0) return;

        try {
          await authFetch(`${API_BASE}/${id}`, {
            method: 'PUT',
            body: JSON.stringify({
              namaLahan: namaBaru.trim(),
              jenisTanaman: tanamanBaru.trim(),
              lokasi: lokasiBaru.trim(),
              luas: Number(luasBaru)
            })
          });
          await loadLahanAsync(true);
        } catch (err) {
          alert(`Gagal memperbarui: ${err.message}`);
        }
        return;
      }

      const delBtn = event.target.closest('.btn-del-lahan');
      if (delBtn) {
        const id = delBtn.getAttribute('data-id');
        if (!confirm(`Hapus data lahan ID #${id}?`)) return;
        try {
          await authFetch(`${API_BASE}/${id}`, { method: 'DELETE' });
          await loadLahanAsync(true);
        } catch (err) {
          alert(`Gagal menghapus: ${err.message}`);
        }
      }
    });
  }
};