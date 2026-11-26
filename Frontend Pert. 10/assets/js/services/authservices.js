export class AuthService {
  constructor() {
    this.sessionKey = 'agri_user_session';
  }

  login(username, role = 'user') {
    const user = {
      username,
      role,
      loggedInAt: new Date().toISOString()
    };
    localStorage.setItem(this.sessionKey, JSON.stringify(user));
    console.log(`%c[AuthService] User berhasil login: ${username} (Role: ${role})`, 'color: #2e7d32; font-weight: bold;');
    return user;
  }

  logout() {
    const user = this.getUser();
    localStorage.removeItem(this.sessionKey);
    console.log(`%c[AuthService] User ${user ? user.username : ''} telah logout.`, 'color: #d32f2f; font-weight: bold;');
  }

  isLoggedIn() {
    const status = localStorage.getItem(this.sessionKey) !== null;
    console.log(`[AuthService] Status login: ${status ? 'Aktif' : 'Tidak'}`);
    return status;
  }

  getUser() {
    const data = localStorage.getItem(this.sessionKey);
    return data ? JSON.parse(data) : null;
  }

  getRole() {
    const user = this.getUser();
    return user ? user.role : null;
  }
}