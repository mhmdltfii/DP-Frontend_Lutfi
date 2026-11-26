const API_BASE_URL = 'http://127.0.0.1:5000/api/v1/admin/lahan';

function mapFromBackend(item, index) {
  const fallbackId = `LHN-${String(index + 1).padStart(2, '0')}`;
  return {
    id: item.id || item.kode_lahan || fallbackId,
    petaniId: item.petani_id || 1,
    namaLahan: item.nama_lahan || item.namaLahan || '-',
    lokasi: item.lokasi || '-',
    luas: Number(item.luas_lahan || item.luas || 0),
    jenisTanaman: item.jenis_tanaman || item.jenisTanaman || '-',
    tanggalTanam: item.tanggal_tanam || item.tanggalTanam || '-',
    statusLahan: item.status_lahan || item.statusLahan || 'Masa Tanam'
  };
}

function mapToBackend(item) {
  return {
    petani_id: Number(item.petaniId || 1),
    nama_lahan: item.namaLahan,
    lokasi: item.lokasi,
    luas_lahan: Number(item.luas),
    jenis_tanaman: item.jenisTanaman,
    tanggal_tanam: item.tanggalTanam,
    status_lahan: item.statusLahan
  };
}

export const DataService = {
  async getAllData() {
    try {
      console.log('1. Mencoba fetch ke:', API_BASE_URL);
      const response = await fetch(API_BASE_URL);
      console.log('2. Status HTTP dari Flask:', response.status);

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      const result = await response.json();
      console.log('3. JSON Mentah dari Backend:', result);

      // Cek berbagai kemungkinan struktur JSON dari Flask
      let rawList = [];
      if (Array.isArray(result)) {
        rawList = result;
      } else if (Array.isArray(result.data)) {
        rawList = result.data;
      } else if (result.data && Array.isArray(result.data.lahan)) {
        rawList = result.data.lahan;
      } else if (Array.isArray(result.lahan)) {
        rawList = result.lahan;
      }

      console.log('4. Array yang terbaca:', rawList);
      return rawList.map((item, idx) => mapFromBackend(item, idx));
    } catch (e) {
      console.error('ERROR FETCH CORS:', e);
      return [];
    }
  },

  async saveData(item) {
    const payload = mapToBackend(item);
    const isEdit = Boolean(item.id);
    const url = isEdit ? `${API_BASE_URL}/${item.id}` : API_BASE_URL;
    const method = isEdit ? 'PUT' : 'POST';

    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Gagal menyimpan data! Status: ${response.status}`);
    }
    return await response.json();
  },

  async deleteData(id) {
    const response = await fetch(`${API_BASE_URL}/${id}`, {
      method: 'DELETE'
    });
    if (!response.ok) {
      throw new Error(`Gagal menghapus data! Status: ${response.status}`);
    }
    return await response.json();
  },

  async searchData(keyword) {
    const list = await this.getAllData();
    if (!keyword) return list;
    const kw = keyword.toLowerCase();
    return list.filter(item =>
      (item.namaLahan && item.namaLahan.toLowerCase().includes(kw)) ||
      (item.lokasi && item.lokasi.toLowerCase().includes(kw)) ||
      (item.jenisTanaman && item.jenisTanaman.toLowerCase().includes(kw)) ||
      (item.statusLahan && item.statusLahan.toLowerCase().includes(kw))
    );
  },

  async logDashboardOutput(actionTitle = 'Monitoring Sistem Data Lahan') {
    const list = await this.getAllData();
    const totalLuas = list.reduce((acc, curr) => acc + Number(curr.luas || 0), 0);

    console.log(`=== ${actionTitle} ===`);
    list.forEach(item => {
      console.log(`[ID: ${item.id}] ${item.namaLahan} | Luas: ${Number(item.luas).toLocaleString('id-ID')} m² | Komoditas: ${item.jenisTanaman} | Status: ${item.statusLahan}`);
    });
    console.log('Hasil Rekapitulasi:', {
      totalLahan: list.length,
      totalAreaSquareMeters: totalLuas,
      systemStatus: 'Active'
    });
  }
};