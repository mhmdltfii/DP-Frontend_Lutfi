import { AuthService } from './services/authservices.js';

const AUTH_LOGIN_URL = 'http://127.0.0.1:5000/api/v1/auth/login';

document.addEventListener('DOMContentLoaded', () => {
  const authService = new AuthService();
  const loginForm = document.getElementById('loginForm');
  const togglePassword = document.getElementById('togglePassword');
  const passwordInput = document.getElementById('password');

  if (togglePassword && passwordInput) {
    togglePassword.addEventListener('click', () => {
      const isPassword = passwordInput.getAttribute('type') === 'password';

      passwordInput.setAttribute('type', isPassword ? 'text' : 'password');
      togglePassword.textContent = isPassword ? '🙈' : '👁️';
      togglePassword.setAttribute('aria-label', isPassword ? 'Sembunyikan Password' : 'Tampilkan Password');
    });
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const usernameInput = document.getElementById('username')?.value.trim() || '';
      const passVal = passwordInput?.value.trim() || '';
      const errorElement = document.getElementById('errorMessage');
      const submitBtn = loginForm.querySelector('button[type="submit"]');

      if (!usernameInput || !passVal) {
        if (errorElement) {
          errorElement.textContent = 'Harap isi username dan password terlebih dahulu!';
          errorElement.style.display = 'block';
        }
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Memproses...';
      }

      try {
        const response = await fetch(AUTH_LOGIN_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({
            username: usernameInput,
            password: passVal
          })
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || 'Username atau password salah!');
        }

        // Ambil token & role dari struktur respons JWT backend Flask
        const token = result.access_token || result.data?.access_token;
        const userRole = result.role || result.user?.role || result.data?.role || (usernameInput.toLowerCase() === 'admin' ? 'admin' : 'user');

        if (!token) {
          throw new Error('Token autentikasi tidak diterima dari server.');
        }

        authService.login(usernameInput, passVal);
        sessionStorage.setItem('isLoggedIn', 'true');
        sessionStorage.setItem('access_token', token);
        sessionStorage.setItem('user', usernameInput);
        sessionStorage.setItem('role', userRole);

        if (errorElement) errorElement.style.display = 'none';

        if (userRole === 'admin') {
          window.location.href = 'dashboard.html';
        } else {
          window.location.href = 'catatan_laporan.html';
        }
      } catch (error) {
        console.error('[Login Error]', error);
        if (errorElement) {
          errorElement.textContent = error.message || 'Gagal terhubung ke server autentikasi!';
          errorElement.style.display = 'block';
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Masuk';
        }
      }
    });
  }
});