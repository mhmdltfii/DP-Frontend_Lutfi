const STORAGE_KEYS = {
  LAST_SEARCH: 'agromanage_last_search',
  PER_PAGE: 'agromanage_per_page'
};

// 1. Fungsi Persistensi State ke localStorage (Aman dengan try-catch)
export const saveSearchPreference = (keyword) => {
  try {
    localStorage.setItem(STORAGE_KEYS.LAST_SEARCH, keyword.trim());
  } catch (err) {
    console.warn('[Storage Warning] Gagal menyimpan kata kunci pencarian:', err.message);
  }
};

export const loadSearchPreference = () => {
  try {
    return localStorage.getItem(STORAGE_KEYS.LAST_SEARCH) || '';
  } catch {
    return '';
  }
};

export const savePerPagePreference = (perPageValue) => {
  try {
    localStorage.setItem(STORAGE_KEYS.PER_PAGE, String(perPageValue));
  } catch (err) {
    console.warn('[Storage Warning] Gagal menyimpan preferensi paginasi:', err.message);
  }
};

export const loadPerPagePreference = (defaultLimit = 5) => {
  try {
    const saved = Number(localStorage.getItem(STORAGE_KEYS.PER_PAGE));
    return [5, 10, 20].includes(saved) ? saved : defaultLimit;
  } catch {
    return defaultLimit;
  }
};

// 2. Helper Validasi Per Kolom Input
const setFieldValidity = (inputEl, errorEl, errorMessage) => {
  if (!inputEl) return true;
  if (errorMessage) {
    inputEl.classList.add('input-invalid');
    inputEl.setAttribute('aria-invalid', 'true');
    if (errorEl) errorEl.textContent = errorMessage;
    return false;
  }
  inputEl.classList.remove('input-invalid');
  inputEl.removeAttribute('aria-invalid');
  if (errorEl) errorEl.textContent = '';
  return true;
};

// 3. Validasi Menyeluruh Formulir Transaksi Multi-Tabel (Lahan + Tanaman)
export const validateTransactionForm = (fields) => {
  const {
    namaLahanInput,
    jenisTanamanInput,
    lokasiInput,
    luasInput,
    namaLahanErr,
    jenisTanamanErr,
    lokasiErr,
    luasErr
  } = fields;

  const isNamaLahanValid = setFieldValidity(
    namaLahanInput,
    namaLahanErr,
    namaLahanInput.value.trim().length < 3
      ? 'Nama blok lahan wajib diisi minimal 3 karakter.'
      : ''
  );

  const isTanamanValid = setFieldValidity(
    jenisTanamanInput,
    jenisTanamanErr,
    jenisTanamanInput.value.trim().length < 3
      ? 'Jenis tanaman wajib diisi minimal 3 karakter.'
      : ''
  );

  const isLokasiValid = setFieldValidity(
    lokasiInput,
    lokasiErr,
    lokasiInput.value.trim().length < 3
      ? 'Lokasi lahan wajib diisi minimal 3 karakter.'
      : ''
  );

  const numericLuas = Number(luasInput.value);
  const isLuasValid = setFieldValidity(
    luasInput,
    luasErr,
    !luasInput.value || Number.isNaN(numericLuas) || numericLuas < 1
      ? 'Luas lahan wajib berupa angka minimal 1 m².'
      : ''
  );

  // Arahkan fokus ke kolom pertama yang gagal validasi
  if (!isNamaLahanValid) namaLahanInput.focus();
  else if (!isTanamanValid) jenisTanamanInput.focus();
  else if (!isLokasiValid) lokasiInput.focus();
  else if (!isLuasValid) luasInput.focus();

  return isNamaLahanValid && isTanamanValid && isLokasiValid && isLuasValid;
};

// 4. Higher-Order Function: Debounce Utility untuk Optimasi Live Search
export const debounce = (callbackFn, delayMs = 400) => {
  let timerId = null;
  return (...args) => {
    if (timerId) clearTimeout(timerId);
    timerId = setTimeout(() => {
      callbackFn(...args);
    }, delayMs);
  };
};