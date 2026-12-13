import { AuthService } from './services/authservices.js';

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
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const usernameInput = document.getElementById('username')?.value.trim().toLowerCase() || '';
      const passVal = passwordInput?.value.trim() || '';
      const errorElement = document.getElementById('errorMessage');

      if (!usernameInput || !passVal) {
        if (errorElement) {
          errorElement.textContent = 'Harap isi username dan password terlebih dahulu!';
          errorElement.style.display = 'block';
        }
        return;
      }

      if (usernameInput === 'admin' && passVal === 'admin') {
        authService.login('admin', 'admin');
        sessionStorage.setItem('isLoggedIn', 'true');
        sessionStorage.setItem('user', 'admin');
        sessionStorage.setItem('role', 'admin');

        if (errorElement) errorElement.style.display = 'none';
        window.location.href = 'dashboard.html';
      } else if (usernameInput === 'user' && passVal === 'user') {
        authService.login('user', 'user');
        sessionStorage.setItem('isLoggedIn', 'true');
        sessionStorage.setItem('user', 'user');
        sessionStorage.setItem('role', 'user');

        if (errorElement) errorElement.style.display = 'none';
        window.location.href = 'catatan_laporan.html';
      } else {
        if (errorElement) {
          errorElement.textContent = 'Username atau password salah!';
          errorElement.style.display = 'block';
        }
      }
    });
  }
});