/**
 * Stefanini România — Main Application Module
 * Content management, analytics, navigation, forms
 */

(function () {
  'use strict';

  const STORAGE_KEYS = {
    CONTENT: 'stefanini_content',
    ANALYTICS: 'stefanini_analytics'
  };

  const SESSION_TIMEOUT = 30 * 60 * 1000;

  /* --- Default Content (Romanian) --- */
  const DEFAULT_CONTENT = {
    hero: {
      badge: 'Consultanță IT globală · AI First',
      title: 'Transformăm afaceri prin tehnologie <em>inteligentă</em>',
      description: 'Cu peste 35 de ani de experiență internațională, Stefanini oferă soluții enterprise personalizate pentru companii din România și Republica Moldova.',
      ctaPrimary: 'Solicită consultanță',
      ctaSecondary: 'Explorează serviciile',
      stat1Value: '104',
      stat1Label: 'Țări cu prezență globală',
      stat2Value: '35+',
      stat2Label: 'Ani de experiență',
      stat3Value: '250+',
      stat3Label: 'Proiecte AI livrate'
    },
    stats: [
      { value: '1300', suffix: '+', label: 'Clienți activi la nivel global' },
      { value: '14', suffix: '', label: 'Ani medii de parteneriat' },
      { value: '100', suffix: '', label: 'Top companii tech mondial' },
      { value: '250', suffix: '+', label: 'Proiecte centrate pe AI' }
    ],
    services: [
      {
        id: 'tech',
        title: 'Tehnologie & Inovație',
        description: 'Soluții AI, cloud computing, infrastructură hibridă, UX și dezvoltare de produse digitale.',
        icon: 'cpu'
      },
      {
        id: 'ops',
        title: 'Operațiuni & Automatizare',
        description: 'Automatizare inteligentă, analiză predictivă, self-service și eficiență industrială.',
        icon: 'settings'
      },
      {
        id: 'data',
        title: 'Date & Analitică',
        description: 'Arhitectură de date, inginerie, guvernanță, data science și transformare bazată pe date.',
        icon: 'chart'
      },
      {
        id: 'security',
        title: 'Securitate Cibernetică',
        description: 'Protecție aplicații, cloud, OT/IoT, date și infrastructură cu monitorizare continuă.',
        icon: 'shield'
      },
      {
        id: 'manufacturing',
        title: 'Manufacturing & Industry 4.0',
        description: 'Inginerie, automatizare, date și AI pentru optimizarea proceselor industriale și supply chain.',
        icon: 'factory'
      },
      {
        id: 'fintech',
        title: 'FinTech & Digital Banking',
        description: 'Plăți, securitate și canale digitale alimentate de tehnologie și AI.',
        icon: 'bank'
      }
    ],
    testimonials: [
      {
        metric: '80%',
        quote: 'Ford și Stefanini au co-creat o platformă digitală de programare cu focus AI-First, transformând o experiență analogică într-una fluidă.',
        author: 'Maria Popescu',
        role: 'Director Digital, Automotive'
      },
      {
        metric: '27%',
        quote: 'Cu IoT și AI, Stefanini a automatizat monitorizarea mediului în Amazon, cu date în timp real și alerte inteligente.',
        author: 'Andrei Rusu',
        role: 'VP Operations, Resurse Naturale'
      },
      {
        metric: '84%',
        quote: 'Un retailer de lux a accelerat suportul tehnic și a ridicat experiența utilizatorului cu un portal adaptiv și asistent virtual omnichannel.',
        author: 'Elena Ciobanu',
        role: 'CTO, Retail Premium'
      }
    ],
    contact: {
      email: 'contact@stefanini.ro',
      phone: '+40 21 123 4567',
      phoneMd: '+373 22 123 456',
      address: 'București, România — Str. Barbu Văcărescu 313-315',
      addressMd: 'Chișinău, Moldova — bd. Ștefan cel Mare 162',
      hours: 'Luni – Vineri, 09:00 – 18:00'
    },
    social: {
      linkedin: 'https://linkedin.com/company/stefanini',
      twitter: 'https://twitter.com/stefanini',
      youtube: 'https://youtube.com/stefanini',
      facebook: 'https://facebook.com/stefanini'
    },
    seo: {
      home: {
        title: 'Stefanini România | Consultanță IT Enterprise & Soluții AI',
        description: 'Stefanini Group — partenerul tău de încredere pentru transformare digitală, cloud, AI și securitate cibernetică în România și Moldova.'
      },
      about: {
        title: 'Despre Noi | Stefanini România — 35+ Ani de Excelență IT',
        description: 'Descoperă istoria, valorile și echipa Stefanini. Peste 104 țări, 1300+ clienți și leadership în inteligență artificială aplicată.'
      },
      services: {
        title: 'Servicii IT | Cloud, AI, Cybersecurity & Dezvoltare Software',
        description: 'Servicii IT enterprise complete: tehnologie, operațiuni, date, securitate cibernetică, manufacturing și FinTech.'
      },
      solutions: {
        title: 'Soluții Enterprise | Transformare Digitală & Industry 4.0',
        description: 'Soluții personalizate pentru banking, retail, automotive, energie și producție. Rezultate măsurabile, implementare rapidă.'
      },
      careers: {
        title: 'Cariere | Alătură-te Echipei Stefanini România & Moldova',
        description: 'Oportunități de carieră în IT, AI, cloud și consultanță. Cultură incluzivă, proiecte internaționale, dezvoltare continuă.'
      },
      contact: {
        title: 'Contact | Stefanini România & Moldova',
        description: 'Contactează echipa Stefanini pentru consultanță IT, oferte personalizate sau parteneriate. Birouri în București și Chișinău.'
      }
    }
  };

  /* --- Storage Utilities --- */
  function getContent() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.CONTENT);
      if (stored) {
        return deepMerge(JSON.parse(JSON.stringify(DEFAULT_CONTENT)), JSON.parse(stored));
      }
    } catch (e) {
      console.warn('Eroare la citirea conținutului:', e);
    }
    return JSON.parse(JSON.stringify(DEFAULT_CONTENT));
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

  /* --- Analytics Tracking --- */
  function trackPageView() {
    const analytics = getAnalytics();
    const page = window.location.pathname.split('/').pop() || 'index.html';
    const today = new Date().toISOString().split('T')[0];

    analytics.totalVisits = (analytics.totalVisits || 0) + 1;
    analytics.pageViews[page] = (analytics.pageViews[page] || 0) + 1;

    if (!analytics.dailyVisits[today]) {
      analytics.dailyVisits[today] = 0;
    }
    analytics.dailyVisits[today]++;

    analytics.recentActivity.unshift({
      action: 'Vizualizare pagină',
      page: page,
      timestamp: Date.now()
    });

    if (analytics.recentActivity.length > 50) {
      analytics.recentActivity = analytics.recentActivity.slice(0, 50);
    }

    analytics.sessionStart = analytics.sessionStart || Date.now();
    localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(analytics));
  }

  function trackTimeSpent() {
    const startTime = Date.now();
    window.addEventListener('beforeunload', function () {
      const analytics = getAnalytics();
      const timeSpent = Math.round((Date.now() - startTime) / 1000);
      analytics.totalTimeSpent = (analytics.totalTimeSpent || 0) + timeSpent;
      localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(analytics));
    });
  }

  function getAnalytics() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.ANALYTICS);
      if (stored) return JSON.parse(stored);
    } catch (e) { /* ignore */ }
    return {
      totalVisits: 0,
      pageViews: {},
      dailyVisits: {},
      totalTimeSpent: 0,
      recentActivity: []
    };
  }

  /* --- Apply Dynamic Content --- */
  function applyContent() {
    const content = getContent();

    document.querySelectorAll('[data-content]').forEach(function (el) {
      const path = el.getAttribute('data-content').split('.');
      let value = content;
      for (const key of path) {
        value = value && value[key];
      }
      if (value !== undefined && value !== null) {
        if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
          el.value = value;
        } else if (el.hasAttribute('data-html')) {
          el.innerHTML = value;
        } else {
          el.textContent = value;
        }
      }
    });

    applySEO(content.seo);
    renderServices(content.services);
    renderTestimonials(content.testimonials);
    renderStats(content.stats);
    applyContact(content.contact, content.social);
  }

  function applySEO(seo) {
    const page = detectPage();
    const pageSeo = seo[page];
    if (!pageSeo) return;

    document.title = pageSeo.title;
    setMeta('description', pageSeo.description);
    setMeta('og:title', pageSeo.title, 'property');
    setMeta('og:description', pageSeo.description, 'property');
    setMeta('twitter:title', pageSeo.title);
    setMeta('twitter:description', pageSeo.description);
  }

  function setMeta(name, content, attr) {
    attr = attr || 'name';
    let el = document.querySelector('meta[' + attr + '="' + name + '"]');
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, name);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  }

  function detectPage() {
    const path = window.location.pathname;
    if (path.includes('despre-noi')) return 'about';
    if (path.includes('servicii')) return 'services';
    if (path.includes('solutii')) return 'solutions';
    if (path.includes('cariere')) return 'careers';
    if (path.includes('contact')) return 'contact';
    return 'home';
  }

  function renderServices(services) {
    const container = document.getElementById('services-grid');
    if (!container || !services) return;

    const icons = {
      cpu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 9h6v6H9z"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M1 9h3M1 15h3M20 9h3M20 15h3"/></svg>',
      settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>',
      chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>',
      shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
      factory: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 20h20M5 20V8l5 4V8l5 4V4h4v16"/></svg>',
      bank: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3"/></svg>'
    };

    container.innerHTML = services.map(function (s, i) {
      return '<article class="card reveal" data-delay="' + (i * 80) + '">' +
        '<div class="card__icon" aria-hidden="true">' + (icons[s.icon] || icons.cpu) + '</div>' +
        '<h3 class="card__title">' + escapeHtml(s.title) + '</h3>' +
        '<p class="card__desc">' + escapeHtml(s.description) + '</p>' +
        '<a href="servicii.html" class="card__link">Află mai multe <span aria-hidden="true">→</span></a>' +
        '</article>';
    }).join('');

    if (window.StefaniniAnimations) {
      window.StefaniniAnimations.initReveal();
    }
  }

  function renderTestimonials(testimonials) {
    const container = document.getElementById('testimonials-grid');
    if (!container || !testimonials) return;

    container.innerHTML = testimonials.map(function (t, i) {
      const initials = t.author.split(' ').map(function (n) { return n[0]; }).join('');
      return '<article class="testimonial reveal" data-delay="' + (i * 100) + '">' +
        '<div class="testimonial__metric" data-counter="' + parseInt(t.metric) + '" data-suffix="' + (t.metric.includes('%') ? '%' : '') + '">0</div>' +
        '<blockquote class="testimonial__quote">„' + escapeHtml(t.quote) + '"</blockquote>' +
        '<footer class="testimonial__author">' +
        '<div class="testimonial__avatar" aria-hidden="true">' + escapeHtml(initials) + '</div>' +
        '<div><div class="testimonial__name">' + escapeHtml(t.author) + '</div>' +
        '<div class="testimonial__role">' + escapeHtml(t.role) + '</div></div>' +
        '</footer></article>';
    }).join('');

    if (window.StefaniniAnimations) {
      window.StefaniniAnimations.initReveal();
      window.StefaniniAnimations.initCounters();
    }
  }

  function renderStats(stats) {
    const container = document.getElementById('stats-bar');
    if (!container || !stats) return;

    container.innerHTML = stats.map(function (s, i) {
      return '<div class="stats-bar__item reveal" data-delay="' + (i * 80) + '">' +
        '<div class="stats-bar__number" data-counter="' + s.value + '" data-suffix="' + (s.suffix || '') + '">0</div>' +
        '<div class="stats-bar__text">' + escapeHtml(s.label) + '</div></div>';
    }).join('');

    if (window.StefaniniAnimations) {
      window.StefaniniAnimations.initReveal();
      window.StefaniniAnimations.initCounters();
    }
  }

  function applyContact(contact, social) {
    if (!contact) return;

    document.querySelectorAll('[data-contact]').forEach(function (el) {
      const key = el.getAttribute('data-contact');
      if (contact[key]) {
        if (el.tagName === 'A') {
          if (key === 'email') el.href = 'mailto:' + contact[key];
          else if (key === 'phone') el.href = 'tel:' + contact[key].replace(/\s/g, '');
          else el.textContent = contact[key];
        } else {
          el.textContent = contact[key];
        }
      }
    });

    if (social) {
      Object.keys(social).forEach(function (key) {
        const el = document.querySelector('[data-social="' + key + '"]');
        if (el && social[key]) el.href = social[key];
      });
    }
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  /* --- Navigation --- */
  function initNavigation() {
    const header = document.querySelector('.header');
    const toggle = document.querySelector('.nav-toggle');
    const nav = document.querySelector('.nav');

    if (header) {
      window.addEventListener('scroll', function () {
        header.classList.toggle('is-scrolled', window.scrollY > 20);
      }, { passive: true });
    }

    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        const isOpen = nav.classList.toggle('is-open');
        toggle.classList.toggle('is-open', isOpen);
        toggle.setAttribute('aria-expanded', isOpen);
        document.body.style.overflow = isOpen ? 'hidden' : '';
      });

      nav.querySelectorAll('.nav__link').forEach(function (link) {
        link.addEventListener('click', function () {
          nav.classList.remove('is-open');
          toggle.classList.remove('is-open');
          toggle.setAttribute('aria-expanded', 'false');
          document.body.style.overflow = '';
        });
      });
    }

    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav__link').forEach(function (link) {
      const href = link.getAttribute('href');
      if (href === currentPage || (currentPage === '' && href === 'index.html')) {
        link.classList.add('is-active');
        link.setAttribute('aria-current', 'page');
      }
    });
  }

  /* --- Contact Form --- */
  function initContactForm() {
    const form = document.getElementById('contact-form');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const btn = form.querySelector('[type="submit"]');
      const originalText = btn.textContent;
      btn.textContent = 'Se trimite...';
      btn.disabled = true;

      setTimeout(function () {
        showToast('Mesajul a fost trimis cu succes! Vă vom contacta în curând.');
        form.reset();
        btn.textContent = originalText;
        btn.disabled = false;
      }, 1200);
    });
  }

  /* --- Solutions Tabs --- */
  function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    if (!tabBtns.length) return;

    tabBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const target = btn.getAttribute('data-tab');
        tabBtns.forEach(function (b) {
          b.classList.remove('is-active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('is-active');
        btn.setAttribute('aria-selected', 'true');

        document.querySelectorAll('.tab-panel').forEach(function (panel) {
          panel.classList.toggle('is-active', panel.id === target);
        });
      });
    });
  }

  /* --- Toast --- */
  function showToast(message) {
    let toast = document.querySelector('.toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('is-visible');
    setTimeout(function () { toast.classList.remove('is-visible'); }, 4000);
  }

  /* --- Image Fallback --- */
  function initImageFallbacks() {
    document.querySelectorAll('img[data-fallback]').forEach(function (img) {
      img.addEventListener('error', function () {
        img.src = img.getAttribute('data-fallback');
        img.alt = img.alt || 'Imagine alternativă';
      });
    });
  }

  /* --- Public API --- */
  window.StefaniniCMS = {
    getContent: getContent,
    getAnalytics: getAnalytics,
    DEFAULT_CONTENT: DEFAULT_CONTENT,
    STORAGE_KEYS: STORAGE_KEYS
  };

  /* --- Init --- */
  document.addEventListener('DOMContentLoaded', function () {
    trackPageView();
    trackTimeSpent();
    applyContent();
    initNavigation();
    initContactForm();
    initTabs();
    initImageFallbacks();
  });
})();
