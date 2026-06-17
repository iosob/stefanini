/**
 * Stefanini România — Admin Panel Module
 * Auth, session, CMS, analytics dashboard
 */

(function () {
  'use strict';

  const STORAGE_KEYS = {
    AUTH: 'stefanini_auth',
    CONTENT: 'stefanini_content',
    ANALYTICS: 'stefanini_analytics',
    SESSION: 'stefanini_session'
  };

  const SESSION_TIMEOUT = 30 * 60 * 1000;
  const SESSION_WARNING = 5 * 60 * 1000;
  const DEFAULT_EMAIL = 'admin@company.com';
  const DEFAULT_PASSWORD = 'Admin2026!';

  let sessionTimer = null;
  let warningTimer = null;

  /* --- Crypto: Password Hashing (PBKDF2 + fallback pentru file://) --- */
  function generateId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  }

  function generateSalt() {
    var arr = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(arr);
    else for (var i = 0; i < 16; i++) arr[i] = Math.floor(Math.random() * 256);
    return Array.from(arr).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  function fallbackHash(password, saltHex) {
    var str = saltHex + ':' + password;
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16) +
           (4294967296 * (2097151 & h1) + (h2 >>> 0)).toString(16);
  }

  async function hashPassword(password, saltHex) {
    saltHex = saltHex || generateSalt();

    if (typeof crypto !== 'undefined' && crypto.subtle) {
      var saltBytes = new Uint8Array(saltHex.match(/.{2}/g).map(function (h) { return parseInt(h, 16); }));
      var encoder = new TextEncoder();
      var keyMaterial = await crypto.subtle.importKey(
        'raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']
      );
      var hashBuffer = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
        keyMaterial, 256
      );
      return {
        hash: Array.from(new Uint8Array(hashBuffer)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join(''),
        salt: saltHex,
        method: 'pbkdf2'
      };
    }

    return { hash: fallbackHash(password, saltHex), salt: saltHex, method: 'fallback' };
  }

  async function verifyPassword(password, storedHash, storedSalt, method) {
    if (method === 'fallback' || !crypto.subtle) {
      return fallbackHash(password, storedSalt) === storedHash;
    }
    var saltBytes = new Uint8Array(storedSalt.match(/.{2}/g).map(function (h) { return parseInt(h, 16); }));
    var result = await hashPassword(password, storedSalt);
    return result.hash === storedHash;
  }

  /* --- Auth Storage --- */
  function getAuthData() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.AUTH);
      if (stored) return JSON.parse(stored);
    } catch (e) { /* ignore */ }
    return null;
  }

  async function initAuthDefaults() {
    var auth = getAuthData();
    var needsReset = !auth || (!crypto.subtle && auth.method === 'pbkdf2');

    if (needsReset) {
      var hashed = await hashPassword(DEFAULT_PASSWORD);
      localStorage.setItem(STORAGE_KEYS.AUTH, JSON.stringify({
        email: DEFAULT_EMAIL,
        passwordHash: hashed.hash,
        salt: hashed.salt,
        method: hashed.method || 'pbkdf2',
        isFirstLogin: true
      }));
    }
  }

  /* --- Session Management --- */
  function createSession() {
    const session = {
      token: generateId(),
      createdAt: Date.now(),
      expiresAt: Date.now() + SESSION_TIMEOUT
    };
    sessionStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
    startSessionTimers();
    return session;
  }

  function getSession() {
    try {
      const stored = sessionStorage.getItem(STORAGE_KEYS.SESSION);
      if (!stored) return null;
      const session = JSON.parse(stored);
      if (Date.now() > session.expiresAt) {
        destroySession();
        return null;
      }
      return session;
    } catch (e) {
      return null;
    }
  }

  function destroySession() {
    sessionStorage.removeItem(STORAGE_KEYS.SESSION);
    clearSessionTimers();
  }

  function refreshSession() {
    const session = getSession();
    if (session) {
      session.expiresAt = Date.now() + SESSION_TIMEOUT;
      sessionStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
      resetSessionTimers();
    }
  }

  function startSessionTimers() {
    resetSessionTimers();
  }

  function resetSessionTimers() {
    clearSessionTimers();
    warningTimer = setTimeout(showSessionWarning, SESSION_TIMEOUT - SESSION_WARNING);
    sessionTimer = setTimeout(function () {
      destroySession();
      window.location.href = 'admin-login.html?expired=1';
    }, SESSION_TIMEOUT);
  }

  function clearSessionTimers() {
    if (sessionTimer) clearTimeout(sessionTimer);
    if (warningTimer) clearTimeout(warningTimer);
    hideSessionWarning();
  }

  function showSessionWarning() {
    let warning = document.querySelector('.session-warning');
    if (!warning) {
      warning = document.createElement('div');
      warning.className = 'session-warning';
      warning.innerHTML = 'Sesiunea expiră în 5 minute. <button class="btn-admin btn-admin--sm" style="margin-left:1rem;background:#fff;color:#D97706" id="extend-session">Prelungește</button>';
      document.body.appendChild(warning);
      document.getElementById('extend-session').addEventListener('click', function () {
        refreshSession();
        showAdminToast('Sesiune prelungită cu succes.');
      });
    }
    warning.classList.add('is-visible');
  }

  function hideSessionWarning() {
    const warning = document.querySelector('.session-warning');
    if (warning) warning.classList.remove('is-visible');
  }

  function requireAuth() {
    if (!getSession()) {
      window.location.href = 'admin-login.html';
      return false;
    }
    return true;
  }

  /* --- Login Page --- */
  function initLogin() {
    if (getSession()) {
      window.location.href = 'admin-dashboard.html';
      return;
    }

    const form = document.getElementById('login-form');
    const errorEl = document.getElementById('login-error');
    const urlParams = new URLSearchParams(window.location.search);

    if (urlParams.get('expired') === '1' && errorEl) {
      errorEl.textContent = 'Sesiunea a expirat. Autentificați-vă din nou.';
      errorEl.classList.add('is-visible');
    }

    if (!form) return;

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const email = form.email.value.trim();
      const password = form.password.value;
      const auth = getAuthData();

      if (!auth) {
        showLoginError('Eroare de configurare. Reîncărcați pagina.');
        return;
      }

      const validEmail = email === auth.email;
      const validPassword = await verifyPassword(password, auth.passwordHash, auth.salt, auth.method);

      if (validEmail && validPassword) {
        createSession();
        if (auth.isFirstLogin) {
          sessionStorage.setItem('stefanini_first_login', '1');
        }
        window.location.href = 'admin-dashboard.html';
      } else {
        showLoginError('Email sau parolă incorectă.');
      }
    });
  }

  function showLoginError(msg) {
    const errorEl = document.getElementById('login-error');
    if (errorEl) {
      errorEl.textContent = msg;
      errorEl.classList.add('is-visible');
    }
  }

  /* --- Dashboard --- */
  function initDashboard() {
    if (!requireAuth()) return;

    document.addEventListener('click', refreshSession);
    document.addEventListener('keydown', refreshSession);

    initSidebar();
    initPanels();
    loadDashboardStats();
    loadContentForms();
    checkFirstLogin();
  }

  function initSidebar() {
    const navItems = document.querySelectorAll('.admin-nav-item[data-panel]');
    navItems.forEach(function (item) {
      item.addEventListener('click', function () {
        const panelId = item.getAttribute('data-panel');
        navItems.forEach(function (n) { n.classList.remove('is-active'); });
        item.classList.add('is-active');

        document.querySelectorAll('.admin-panel').forEach(function (p) {
          p.classList.remove('is-active');
        });
        const panel = document.getElementById('panel-' + panelId);
        if (panel) panel.classList.add('is-active');

        const title = item.textContent.trim();
        const headerTitle = document.querySelector('.admin-header__title');
        if (headerTitle) headerTitle.textContent = title;
      });
    });

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        destroySession();
        window.location.href = 'admin-login.html';
      });
    }

    const sidebarToggle = document.getElementById('sidebar-toggle');
    const sidebar = document.querySelector('.admin-sidebar');
    if (sidebarToggle && sidebar) {
      sidebarToggle.addEventListener('click', function () {
        sidebar.classList.toggle('is-open');
      });
    }
  }

  function initPanels() {
    const firstPanel = document.querySelector('.admin-panel');
    if (firstPanel) firstPanel.classList.add('is-active');
  }

  /* --- Analytics Dashboard --- */
  function loadDashboardStats() {
    const analytics = getAnalytics();

    setStatValue('stat-visitors', analytics.totalVisits || 0);
    setStatValue('stat-pageviews', Object.values(analytics.pageViews || {}).reduce(function (a, b) { return a + b; }, 0));
    setStatValue('stat-timespent', formatTime(analytics.totalTimeSpent || 0));
    setStatValue('stat-pages', Object.keys(analytics.pageViews || {}).length);

    renderVisitorsChart(analytics.dailyVisits || {});
    renderPagesChart(analytics.pageViews || {});
    renderActivityFeed(analytics.recentActivity || []);
  }

  function setStatValue(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function formatTime(seconds) {
    if (seconds < 60) return seconds + 's';
    if (seconds < 3600) return Math.round(seconds / 60) + ' min';
    return Math.round(seconds / 3600) + ' ore';
  }

  function getAnalytics() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.ANALYTICS);
      if (stored) return JSON.parse(stored);
    } catch (e) { /* ignore */ }
    return { totalVisits: 0, pageViews: {}, dailyVisits: {}, totalTimeSpent: 0, recentActivity: [] };
  }

  function renderVisitorsChart(dailyVisits) {
    const canvas = document.getElementById('visitors-chart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const padding = { top: 20, right: 20, bottom: 40, left: 50 };
    const chartW = w - padding.left - padding.right;
    const chartH = h - padding.top - padding.bottom;

    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(d.toISOString().split('T')[0]);
    }

    const values = days.map(function (d) { return dailyVisits[d] || 0; });
    const maxVal = Math.max.apply(null, values.concat([1]));

    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = '#EEF1F6';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padding.top + (chartH / 4) * i;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(w - padding.right, y);
      ctx.stroke();
    }

    const gradient = ctx.createLinearGradient(0, padding.top, 0, h - padding.bottom);
    gradient.addColorStop(0, 'rgba(0, 87, 255, 0.15)');
    gradient.addColorStop(1, 'rgba(0, 87, 255, 0)');

    ctx.beginPath();
    values.forEach(function (val, i) {
      const x = padding.left + (chartW / (values.length - 1)) * i;
      const y = padding.top + chartH - (val / maxVal) * chartH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(padding.left + chartW, padding.top + chartH);
    ctx.lineTo(padding.left, padding.top + chartH);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.beginPath();
    ctx.strokeStyle = '#0057FF';
    ctx.lineWidth = 2;
    values.forEach(function (val, i) {
      const x = padding.left + (chartW / (values.length - 1)) * i;
      const y = padding.top + chartH - (val / maxVal) * chartH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    values.forEach(function (val, i) {
      const x = padding.left + (chartW / (values.length - 1)) * i;
      const y = padding.top + chartH - (val / maxVal) * chartH;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#0057FF';
      ctx.fill();
    });

    ctx.fillStyle = '#6B7C93';
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'center';
    days.forEach(function (d, i) {
      const x = padding.left + (chartW / (days.length - 1)) * i;
      const label = d.split('-').slice(1).join('/');
      ctx.fillText(label, x, h - 10);
    });
  }

  function renderPagesChart(pageViews) {
    const canvas = document.getElementById('pages-chart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const entries = Object.entries(pageViews).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 5);

    if (!entries.length) {
      ctx.fillStyle = '#6B7C93';
      ctx.font = '14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Nu există date încă', w / 2, h / 2);
      return;
    }

    const maxVal = entries[0][1];
    const barHeight = 28;
    const gap = 12;
    const startY = 30;
    const labelWidth = 120;

    entries.forEach(function (entry, i) {
      const y = startY + i * (barHeight + gap);
      const barW = ((w - labelWidth - 60) / maxVal) * entry[1];

      ctx.fillStyle = '#6B7C93';
      ctx.font = '12px Inter, sans-serif';
      ctx.textAlign = 'left';
      const pageName = entry[0].replace('.html', '').replace('index', 'Acasă');
      ctx.fillText(pageName, 10, y + barHeight / 2 + 4);

      ctx.fillStyle = '#EEF1F6';
      ctx.beginPath();
      ctx.roundRect(labelWidth, y, w - labelWidth - 50, barHeight, 4);
      ctx.fill();

      ctx.fillStyle = '#0057FF';
      ctx.beginPath();
      ctx.roundRect(labelWidth, y, Math.max(barW, 4), barHeight, 4);
      ctx.fill();

      ctx.fillStyle = '#0B1220';
      ctx.textAlign = 'right';
      ctx.fillText(entry[1], w - 10, y + barHeight / 2 + 4);
    });
  }

  function renderActivityFeed(activities) {
    const list = document.getElementById('activity-feed');
    if (!list) return;

    if (!activities.length) {
      list.innerHTML = '<li class="activity-item"><div><div class="activity-item__text">Nu există activitate recentă</div></div></li>';
      return;
    }

    list.innerHTML = activities.slice(0, 10).map(function (a) {
      const time = new Date(a.timestamp).toLocaleString('ro-RO');
      return '<li class="activity-item"><div class="activity-item__dot"></div><div>' +
        '<div class="activity-item__text">' + escapeHtml(a.action) + ' — ' + escapeHtml(a.page || '') + '</div>' +
        '<div class="activity-item__time">' + time + '</div></div></li>';
    }).join('');
  }

  /* --- Content Management --- */
  function getContent() {
    if (window.StefaniniCMS) {
      return window.StefaniniCMS.getContent();
    }
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.CONTENT);
      if (stored) return JSON.parse(stored);
    } catch (e) { /* ignore */ }
    return {};
  }

  function saveContent(partial) {
    const current = getContent();
    const merged = deepMerge(current, partial);
    localStorage.setItem(STORAGE_KEYS.CONTENT, JSON.stringify(merged));
    logActivity('Conținut actualizat');
    showAdminToast('Modificările au fost salvate!', 'success');
  }

  function deepMerge(target, source) {
    for (const key in source) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        target[key] = target[key] || {};
        deepMerge(target[key], source[key]);
      } else {
        target[key] = source[key];
      }
    }
    return target;
  }

  function loadContentForms() {
    const content = getContent();

    populateForm('hero-form', content.hero);
    populateForm('contact-form-admin', content.contact);
    populateForm('social-form', content.social);
    populateSEOForm(content.seo);
    renderServicesEditor(content.services);
    renderTestimonialsEditor(content.testimonials);

    bindFormSave('hero-form', function (data) { saveContent({ hero: data }); });
    bindFormSave('contact-form-admin', function (data) { saveContent({ contact: data }); });
    bindFormSave('social-form', function (data) { saveContent({ social: data }); });

    const seoForm = document.getElementById('seo-form');
    if (seoForm) {
      seoForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const seo = {};
        seoForm.querySelectorAll('[data-seo-page]').forEach(function (input) {
          const page = input.getAttribute('data-seo-page');
          const field = input.getAttribute('data-seo-field');
          seo[page] = seo[page] || {};
          seo[page][field] = input.value;
        });
        saveContent({ seo: seo });
      });
    }
  }

  function populateForm(formId, data) {
    const form = document.getElementById(formId);
    if (!form || !data) return;

    Object.keys(data).forEach(function (key) {
      const input = form.querySelector('[name="' + key + '"]');
      if (input) input.value = data[key];
    });
  }

  function populateSEOForm(seo) {
    if (!seo) return;
    document.querySelectorAll('[data-seo-page]').forEach(function (input) {
      const page = input.getAttribute('data-seo-page');
      const field = input.getAttribute('data-seo-field');
      if (seo[page] && seo[page][field]) {
        input.value = seo[page][field];
      }
    });
  }

  function bindFormSave(formId, callback) {
    const form = document.getElementById(formId);
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const formData = new FormData(form);
      const data = {};
      formData.forEach(function (value, key) { data[key] = value; });
      callback(data);
    });
  }

  function renderServicesEditor(services) {
    const container = document.getElementById('services-editor');
    if (!container) return;

    container.innerHTML = (services || []).map(function (s, i) {
      return '<div class="item-editor" data-index="' + i + '">' +
        '<div class="item-editor__header"><span class="item-editor__title">Serviciu ' + (i + 1) + '</span></div>' +
        '<div class="admin-form-group"><label>Titlu</label><input type="text" class="service-title" value="' + escapeHtml(s.title) + '"></div>' +
        '<div class="admin-form-group"><label>Descriere</label><textarea class="service-desc">' + escapeHtml(s.description) + '</textarea></div>' +
        '</div>';
    }).join('');

    const saveBtn = document.getElementById('save-services');
    if (saveBtn) {
      saveBtn.onclick = function () {
        const updated = [];
        container.querySelectorAll('.item-editor').forEach(function (el, i) {
          updated.push({
            id: services[i].id,
            icon: services[i].icon,
            title: el.querySelector('.service-title').value,
            description: el.querySelector('.service-desc').value
          });
        });
        saveContent({ services: updated });
      };
    }
  }

  function renderTestimonialsEditor(testimonials) {
    const container = document.getElementById('testimonials-editor');
    if (!container) return;

    container.innerHTML = (testimonials || []).map(function (t, i) {
      return '<div class="item-editor" data-index="' + i + '">' +
        '<div class="item-editor__header"><span class="item-editor__title">Testimonial ' + (i + 1) + '</span></div>' +
        '<div class="admin-form-row">' +
        '<div class="admin-form-group"><label>Metrică</label><input type="text" class="test-metric" value="' + escapeHtml(t.metric) + '"></div>' +
        '<div class="admin-form-group"><label>Autor</label><input type="text" class="test-author" value="' + escapeHtml(t.author) + '"></div>' +
        '</div>' +
        '<div class="admin-form-group"><label>Citat</label><textarea class="test-quote">' + escapeHtml(t.quote) + '</textarea></div>' +
        '<div class="admin-form-group"><label>Funcție</label><input type="text" class="test-role" value="' + escapeHtml(t.role) + '"></div>' +
        '</div>';
    }).join('');

    const saveBtn = document.getElementById('save-testimonials');
    if (saveBtn) {
      saveBtn.onclick = function () {
        const updated = [];
        container.querySelectorAll('.item-editor').forEach(function (el) {
          updated.push({
            metric: el.querySelector('.test-metric').value,
            quote: el.querySelector('.test-quote').value,
            author: el.querySelector('.test-author').value,
            role: el.querySelector('.test-role').value
          });
        });
        saveContent({ testimonials: updated });
      };
    }
  }

  /* --- Settings (First Login / Password Change) --- */
  function checkFirstLogin() {
    if (sessionStorage.getItem('stefanini_first_login') === '1') {
      sessionStorage.removeItem('stefanini_first_login');
      showAdminToast('Bine ați venit! Vă recomandăm să schimbați datele de autentificare în Setări.');
      const settingsNav = document.querySelector('[data-panel="settings"]');
      if (settingsNav) settingsNav.click();
    }

    const settingsForm = document.getElementById('settings-form');
    if (settingsForm) {
      const auth = getAuthData();
      if (auth) {
        settingsForm.querySelector('[name="email"]').value = auth.email;
      }

      settingsForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const newEmail = settingsForm.email.value.trim();
        const newPassword = settingsForm.password.value;
        const confirmPassword = settingsForm.confirmPassword.value;
        const auth = getAuthData();

        if (newPassword && newPassword !== confirmPassword) {
          showAdminToast('Parolele nu coincid.');
          return;
        }

        if (newPassword && newPassword.length < 8) {
          showAdminToast('Parola trebuie să aibă minim 8 caractere.');
          return;
        }

        const updated = { email: newEmail, isFirstLogin: false };

        if (newPassword) {
          const hashed = await hashPassword(newPassword);
          updated.passwordHash = hashed.hash;
          updated.salt = hashed.salt;
          updated.method = hashed.method || 'pbkdf2';
        } else {
          updated.passwordHash = auth.passwordHash;
          updated.salt = auth.salt;
        }

        localStorage.setItem(STORAGE_KEYS.AUTH, JSON.stringify(updated));
        showAdminToast('Setări salvate cu succes!', 'success');
        settingsForm.password.value = '';
        settingsForm.confirmPassword.value = '';
      });
    }
  }

  /* --- Utilities --- */
  function logActivity(action) {
    const analytics = getAnalytics();
    analytics.recentActivity.unshift({
      action: action,
      page: 'admin',
      timestamp: Date.now()
    });
    if (analytics.recentActivity.length > 50) {
      analytics.recentActivity = analytics.recentActivity.slice(0, 50);
    }
    localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(analytics));
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function showAdminToast(message, type) {
    let toast = document.querySelector('.admin-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'admin-toast';
      toast.setAttribute('role', 'status');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.className = 'admin-toast' + (type ? ' admin-toast--' + type : '');
    toast.classList.add('is-visible');
    setTimeout(function () { toast.classList.remove('is-visible'); }, 3500);
  }

  /* --- Init based on page --- */
  document.addEventListener('DOMContentLoaded', async function () {
    const path = window.location.pathname;

    await initAuthDefaults();

    if (path.includes('admin-login')) {
      initLogin();
    } else if (path.includes('admin-dashboard')) {
      initDashboard();
      window.addEventListener('resize', debounce(loadDashboardStats, 250));
    }
  });

  function debounce(fn, delay) {
    let timer;
    return function () {
      clearTimeout(timer);
      timer = setTimeout(fn, delay);
    };
  }
})();
