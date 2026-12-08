/**
 * ============================================================================
 * js/auth.js — Role-Based Access & Authentication (Front-End Prototype)
 * ============================================================================
 * SECURITY ARCHITECTURE NOTICE:
 * This module implements client-side authentication using localStorage/sessionStorage
 * strictly for front-end demonstration purposes. Client-side storage is NOT secure
 * for production systems.
 *
 * In a production environment, replace this logic with server-side authentication
 * (Node.js + Express, PostgreSQL/MongoDB, Firebase Auth, or Supabase) using HTTP-only
 * secure cookies, hashed passwords (bcrypt/Argon2), and server-enforced RBAC middleware.
 * ============================================================================
 */

const AuthService = (() => {
  const SESSION_KEY = 'lagosluxe_creator_session';

  // Separated creator credentials (never rendered in customer-facing HTML)
  const CREATOR_ACCOUNT = Object.freeze({
    email: 'admin@lagosluxe.ng',
    username: 'creator',
    password: 'LagosCreator2026!',
    role: 'creator',
    displayName: 'Store Creator'
  });

  function login(identifier, password) {
    const cleanId = String(identifier || '').trim().toLowerCase();
    const cleanPass = String(password || '');

    if (!cleanId || !cleanPass) {
      return { success: false, message: 'Please enter both your email/username and password.' };
    }

    const isValidUser =
      cleanId === CREATOR_ACCOUNT.email.toLowerCase() ||
      cleanId === CREATOR_ACCOUNT.username.toLowerCase();

    if (isValidUser && cleanPass === CREATOR_ACCOUNT.password) {
      const sessionPayload = {
        role: CREATOR_ACCOUNT.role,
        displayName: CREATOR_ACCOUNT.displayName,
        email: CREATOR_ACCOUNT.email,
        loggedInAt: new Date().toISOString()
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(sessionPayload));
      return { success: true };
    }

    return { success: false, message: 'Invalid creator credentials. Please try again.' };
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function isCreatorAuthenticated() {
    const session = getSession();
    return Boolean(session && session.role === 'creator');
  }

  // Route guard for admin-only pages
  function requireCreatorAccess() {
    if (!isCreatorAuthenticated()) {
      window.location.replace('login.html');
      return false;
    }
    return true;
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY);
    window.location.href = 'login.html';
  }

  return {
    login,
    getSession,
    isCreatorAuthenticated,
    requireCreatorAccess,
    logout
  };
})();