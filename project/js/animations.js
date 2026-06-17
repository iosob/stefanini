/**
 * Stefanini România — Animations Module
 * Hero stagger, scroll reveals, counters, timeline
 */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --- Intersection Observer for Reveals --- */
  function initReveal() {
    if (prefersReducedMotion) {
      document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .stagger-children').forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          const delay = entry.target.getAttribute('data-delay');
          if (delay) {
            entry.target.style.transitionDelay = delay + 'ms';
          }
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: '0px 0px -40px 0px'
    });

    document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .stagger-children').forEach(function (el) {
      observer.observe(el);
    });
  }

  /* --- Hero Stagger Animation --- */
  function initHeroStagger() {
    const hero = document.querySelector('.hero__content');
    if (!hero || prefersReducedMotion) return;

    const elements = hero.querySelectorAll('.hero-stagger');
    elements.forEach(function (el, i) {
      el.style.opacity = '0';
      el.style.transform = 'translateY(30px)';
      el.style.transition = 'opacity 0.7s cubic-bezier(0.4, 0, 0.2, 1), transform 0.7s cubic-bezier(0.4, 0, 0.2, 1)';
      el.style.transitionDelay = (0.15 + i * 0.12) + 's';

      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          el.style.opacity = '1';
          el.style.transform = 'translateY(0)';
        });
      });
    });
  }

  /* --- Animated Counters --- */
  function initCounters() {
    if (prefersReducedMotion) {
      document.querySelectorAll('[data-counter]').forEach(function (el) {
        el.textContent = el.getAttribute('data-counter') + (el.getAttribute('data-suffix') || '');
      });
      return;
    }

    const counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    document.querySelectorAll('[data-counter]').forEach(function (el) {
      counterObserver.observe(el);
    });
  }

  function animateCounter(el) {
    const target = parseInt(el.getAttribute('data-counter'), 10);
    const suffix = el.getAttribute('data-suffix') || '';
    const duration = 2000;
    const startTime = performance.now();

    function easeOutQuart(t) {
      return 1 - Math.pow(1 - t, 4);
    }

    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const current = Math.round(easeOutQuart(progress) * target);
      el.textContent = current + suffix;

      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }

    requestAnimationFrame(update);
  }

  /* --- Timeline Reveal --- */
  function initTimeline() {
    const items = document.querySelectorAll('.timeline__item');
    if (!items.length || prefersReducedMotion) {
      items.forEach(function (item) { item.classList.add('is-visible'); });
      return;
    }

    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '0';
          entry.target.style.transform = 'translateX(-20px)';
          entry.target.style.transition = 'opacity 0.6s ease, transform 0.6s ease';

          requestAnimationFrame(function () {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateX(0)';
          });

          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });

    items.forEach(function (item) {
      observer.observe(item);
    });
  }

  /* --- Smooth Parallax (subtle) --- */
  function initParallax() {
    const parallaxEls = document.querySelectorAll('[data-parallax]');
    if (!parallaxEls.length || prefersReducedMotion) return;

    window.addEventListener('scroll', function () {
      const scrollY = window.scrollY;
      parallaxEls.forEach(function (el) {
        const speed = parseFloat(el.getAttribute('data-parallax')) || 0.3;
        el.style.transform = 'translateY(' + (scrollY * speed) + 'px)';
      });
    }, { passive: true });
  }

  /* --- Button Ripple Effect --- */
  function initButtonEffects() {
    document.querySelectorAll('.btn--primary, .btn--secondary').forEach(function (btn) {
      btn.addEventListener('mouseenter', function () {
        btn.style.transition = 'transform 150ms, background 150ms, box-shadow 200ms';
      });
    });
  }

  /* --- Public API --- */
  window.StefaniniAnimations = {
    initReveal: initReveal,
    initCounters: initCounters,
    initHeroStagger: initHeroStagger,
    initTimeline: initTimeline
  };

  /* --- Init --- */
  document.addEventListener('DOMContentLoaded', function () {
    initHeroStagger();
    initReveal();
    initCounters();
    initTimeline();
    initParallax();
    initButtonEffects();
  });
})();
