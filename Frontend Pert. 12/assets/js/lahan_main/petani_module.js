import { API_BASE, authFetch } from './api_config.js';

let petaniPage = 1;
const petaniPerPage = 5;
let petaniSearch = '';
let allPetaniCache = [];

const renderPetaniTable = (showLog = true) => {
  const petaniTbody = document.getElementById('petani-tbody');
  const pageInfoEl = document.getElementById('petani-page-info');
  const btnPrev = document.getElementById('btn-petani-prev');
  const btnNext = document.getElementById('btn-petani-next');
  if (!petaniTbody) return;

  const keyword = petaniSearch.toLowerCase();
  const filtered = keyword
    ? allPetaniCache.filter(
        (p) =>
          p.nama_petani.toLowerCase().includes(keyword) ||
          p.no_hp.toLowerCase().includes(keyword)
      )
    : allPetaniCache;

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / petaniPerPage));
  if (petaniPage > totalPages) petaniPage = totalPages;

  const startIdx = (petaniPage - 1) * petaniPerPage;
  const pageItems = filtered.slice(startIdx, startIdx + petaniPerPage);

  if (showLog) console.log('[AgroManage] Data Petani:', pageItems);

  if (pageInfoEl) {
    pageInfoEl.textContent = `Halaman ${petaniPage} dari ${totalPages} (Total: ${totalItems} petani)`;
  }
  if (btnPrev) btnPrev.disabled = petaniPage <= 1;
  if (btnNext) btnNext.disabled = petaniPage >= totalPages;

  if (pageItems.length === 0) {
    petaniTbody.innerHTML = '<tr><td colspan="4">Data petani tidak ditemukan.</td></tr>';
    return;
  }

  petaniTbody.innerHTML = pageItems.map((p, idx) => `
    <tr>
      <td>${startIdx + idx + 1}</td>
      <td><strong>${p.nama_petani}</strong></td>
      <td>${p.no_hp}</td>
      <td>
        <button type="button" class="btn btn-edit btn-edit-petani"
          data-id="${p.id}"
          data-nama="${p.nama_petani}"
          data-hp="${p.no_hp}">Edit</button>
        <button type="button" class="btn btn-danger btn-del-petani"
          data-id="${p.id}"
          data-nama="${p.nama_petani}">Hapus</button>
      </td>
    </tr>
  `).join('');
};

export const loadPetaniAsync = async (showLog = true) => {
  const petaniTbody = document.getElementById('petani-tbody');
  const selectPetani = document.getElementById('select-petani');

  try {
    const envelope = await authFetch(`${API_BASE}/petani`);
    const rawList = Array.isArray(envelope) ? envelope : (envelope.data || []);

    allPetaniCache = rawList.map((p) => ({
      id: p.id,
      nama_petani: p.nama_petani || '-',
      no_hp: p.kontak || '-'
    }));

    if (selectPetani) {
      selectPetani.innerHTML = '<option value="">-- Pilih Petani --</option>';
      allPetaniCache.forEach((p) => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.nama_petani;
        selectPetani.appendChild(opt);
      });
    }

    renderPetaniTable(showLog);
  } catch (err) {
    console.error('[Petani Error]', err);
    if (petaniTbody) {
      petaniTbody.innerHTML = `<tr><td colspan="4">Gagal memuat data petani: ${err.message}</td></tr>`;
    }
  }
};

export const initPetaniActions = () => {
  const formPetani = document.getElementById('form-data-petani');
  const searchForm = document.getElementById('search-petani-form');
  const petaniTbody = document.getElementById('petani-tbody');
  const btnPrev = document.getElementById('btn-petani-prev');
  const btnNext = document.getElementById('btn-petani-next');

  if (formPetani) {
    formPetani.addEventListener('submit', async (e) => {
      e.preventDefault();
      const feedback = document.getElementById('feedback-petani');
      const payload = {
        nama_petani: document.getElementById('nama-petani').value.trim(),
        kontak: document.getElementById('kontak-petani').value.trim(),
        alamat: '-'
      };

      try {
        const res = await authFetch(`${API_BASE}/petani`, {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        feedback.textContent = res.message || 'Data petani berhasil disimpan!';
        feedback.style.color = '#16a34a';
        formPetani.reset();
        await loadPetaniAsync(true);
      } catch (err) {
        feedback.textContent = err.message;
        feedback.style.color = '#dc2626';
      }
    });
  }

  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      petaniSearch = document.getElementById('search-petani-input').value.trim();
      petaniPage = 1;
      renderPetaniTable(true);
    });
  }

  if (btnPrev) {
    btnPrev.addEventListener('click', () => {
      if (petaniPage > 1) {
        petaniPage -= 1;
        renderPetaniTable(true);
      }
    });
  }

  if (btnNext) {
    btnNext.addEventListener('click', () => {
      petaniPage += 1;
      renderPetaniTable(true);
    });
  }

  if (petaniTbody) {
    petaniTbody.addEventListener('click', async (e) => {
      const editBtn = e.target.closest('.btn-edit-petani');
      if (editBtn) {
        const id = editBtn.getAttribute('data-id');
        const namaBaru = prompt('Edit Nama Petani:', editBtn.getAttribute('data-nama'));
        if (!namaBaru || !namaBaru.trim()) return;
        const hpBaru = prompt('Edit Nomor HP:', editBtn.getAttribute('data-hp'));
        if (!hpBaru || !hpBaru.trim()) return;

        try {
          await authFetch(`${API_BASE}/petani/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ nama_petani: namaBaru.trim(), kontak: hpBaru.trim() })
          });
          await loadPetaniAsync(true);
        } catch (err) {
          alert(err.message);
        }
        return;
      }

      const delBtn = e.target.closest('.btn-del-petani');
      if (delBtn) {
        const id = delBtn.getAttribute('data-id');
        const nama = delBtn.getAttribute('data-nama');
        if (!confirm(`Hapus data petani "${nama}"?`)) return;
        try {
          await authFetch(`${API_BASE}/petani/${id}`, { method: 'DELETE' });
          await loadPetaniAsync(true);
        } catch (err) {
          alert(err.message);
        }
      }
    });
  }
};