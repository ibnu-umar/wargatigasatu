/**
 * ==========================================================================
 * PARALLAX SCROLLING ENGINE - PORTAL WARGA RT 03 / RW 01 KRAMAS (REGATU)
 * GPU-accelerated (transform3d + CSS custom properties), batched reads/writes,
 * and adaptive lightweight mode for 2GB-RAM smartphones.
 * ==========================================================================
 */

(function () {
  'use strict';

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function isLowMemoryDevice() {
    const mem = navigator.deviceMemory;
    const cores = navigator.hardwareConcurrency;
    const saveData = navigator.connection && navigator.connection.saveData;
    const isSmallScreen = (window.innerWidth || 1200) <= 768;

    if (saveData) return true;
    if (typeof mem === 'number' && mem <= 2) return true;
    if (isSmallScreen && typeof cores === 'number' && cores <= 4) return true;
    return false;
  }

  function initParallaxScrolling() {
    const lowPerf = isLowMemoryDevice();
    if (lowPerf) {
      document.documentElement.classList.add('low-perf-device');
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const hero = document.querySelector('.hero.hero-parallax');
    const heroSlides = hero ? hero.querySelector('.hero-slides') : null;
    const heroContent = hero ? hero.querySelector('.hero-content') : null;
    const heroScrollCue = hero ? hero.querySelector('.hero-scroll-cue') : null;
    const heroSearchResults = document.getElementById('heroSearchResults');

    const pageBanner = document.querySelector('.page-banner.page-banner-parallax');
    const pageBannerContent = pageBanner ? pageBanner.querySelector('.page-banner-content') : null;

    const bgItems = Array.from(document.querySelectorAll('[data-parallax-bg]')).map((el) => ({
      el,
      container: el.closest('[data-parallax-container]') || el.parentElement,
      speed: parseFloat(el.dataset.parallaxBg) || 0.25,
      isBanner: !!(el.closest('[data-parallax-container]') || el.parentElement)?.classList.contains('page-banner-parallax'),
      lastOffset: null
    }));

    const speedItems = Array.from(document.querySelectorAll('[data-parallax-speed]')).map((el) => ({
      el,
      container: el.closest('section, main, header') || el.parentElement,
      speed: parseFloat(el.dataset.parallaxSpeed) || 0.15,
      lastOffset: null
    }));

    const depthItems = Array.from(document.querySelectorAll('[data-parallax-depth]')).map((el) => ({
      el,
      depth: parseFloat(el.dataset.parallaxDepth) || 0.05,
      lastOffset: null
    }));

    const umkmSection = document.getElementById('foto-kegiatan');
    const hasSlideImages = umkmSection && umkmSection.querySelector('.umkm-slide-image img');

    if (
      !hero &&
      !pageBanner &&
      bgItems.length === 0 &&
      speedItems.length === 0 &&
      depthItems.length === 0 &&
      !hasSlideImages
    ) {
      return;
    }

    // Smooth scroll action for Hero Scroll Cue button
    if (heroScrollCue) {
      heroScrollCue.addEventListener('click', () => {
        const target =
          document.getElementById('KETUA RT') ||
          (hero ? hero.nextElementSibling : null);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }

    let vw = window.innerWidth || document.documentElement.clientWidth || 1200;
    let vh = window.innerHeight || document.documentElement.clientHeight || 800;
    let heroHeight = hero ? hero.offsetHeight || 600 : 600;
    let bannerHeight = pageBanner ? pageBanner.offsetHeight || 260 : 260;

    function updateMetrics() {
      vw = window.innerWidth || document.documentElement.clientWidth || 1200;
      vh = window.innerHeight || document.documentElement.clientHeight || 800;
      if (hero) heroHeight = hero.offsetHeight || 600;
      if (pageBanner) bannerHeight = pageBanner.offsetHeight || 260;
    }

    let rafId = null;
    let lastCueHidden = null;

    function updateParallax() {
      rafId = null;
      const scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
      const isDesktop = vw > 992 && !lowPerf;
      const isMobile = vw <= 768;

      // =====================================================
      // PASS 1: BATCHED DOM READS (Zero Layout Thrashing)
      // =====================================================
      const heroRect = hero ? hero.getBoundingClientRect() : null;
      const isSearchOpen = !!(heroSearchResults && heroSearchResults.style.display !== 'none');
      const bannerRect = (pageBanner && pageBannerContent) ? pageBanner.getBoundingClientRect() : null;

      // Read bg container rects (deduplicate shared containers)
      const bgReads = bgItems.map((item) => {
        if (!item.container) return null;
        return item.container.getBoundingClientRect();
      });

      // Only compute speed layers on desktop (on mobile/low-RAM they stay static for smooth 60fps)
      const speedReads = isDesktop
        ? speedItems.map((item) => (item.container ? item.container.getBoundingClientRect() : null))
        : null;

      const depthReads = isDesktop
        ? depthItems.map((item) => item.el.getBoundingClientRect())
        : null;

      const umkmRect = (hasSlideImages && isDesktop) ? umkmSection.getBoundingClientRect() : null;

      // =====================================================
      // PASS 2: BATCHED DOM WRITES (GPU transform / CSS vars)
      // =====================================================

      // 1. Hero multi-layer parallax
      if (hero && heroRect && heroRect.bottom > -80 && heroRect.top < vh + 80) {
        const heroScroll = clamp(scrollY, 0, heroHeight * 1.25);
        const bgSpeed = isMobile ? 0.14 : 0.26;
        const contentSpeed = isMobile ? 0.05 : 0.12;
        const maxBgShift = heroHeight * 0.12;

        if (heroSlides) {
          const bgOffset = clamp(heroScroll * bgSpeed, 0, maxBgShift);
          heroSlides.style.setProperty('--hero-bg-y', `${bgOffset.toFixed(1)}px`);
        }

        if (heroContent) {
          const fadeRatio = isSearchOpen
            ? 1
            : clamp(1 - heroScroll / (heroHeight * 0.85), 0.18, 1);

          heroContent.style.setProperty('--hero-py', `${(heroScroll * contentSpeed).toFixed(1)}px`);
          heroContent.style.setProperty('--hero-opacity', fadeRatio.toFixed(2));
        }

        if (heroScrollCue) {
          const cueOpacity = clamp(1 - scrollY / 160, 0, 1);
          const cueHidden = cueOpacity < 0.1;
          heroScrollCue.style.opacity = cueOpacity.toFixed(2);
          if (cueHidden !== lastCueHidden) {
            lastCueHidden = cueHidden;
            heroScrollCue.style.pointerEvents = cueHidden ? 'none' : 'auto';
          }
        }
      }

      // 1b. Sub-page Banner Parallax
      if (pageBanner && pageBannerContent && bannerRect && bannerRect.bottom > -80 && bannerRect.top < vh + 80) {
        const bannerScroll = clamp(scrollY, 0, bannerHeight * 1.4);
        const contentSpeed = isMobile ? 0.06 : 0.14;
        const fadeRatio = clamp(1 - bannerScroll / (bannerHeight * 1.15), 0.25, 1);

        pageBannerContent.style.setProperty('--banner-py', `${(bannerScroll * contentSpeed).toFixed(1)}px`);
        pageBannerContent.style.setProperty('--banner-opacity', fadeRatio.toFixed(2));
      }

      // 2. Full-bleed Parallax Window Backgrounds
      for (let i = 0; i < bgItems.length; i++) {
        const rect = bgReads[i];
        if (!rect || rect.bottom < -100 || rect.top > vh + 100) continue;

        const item = bgItems[i];
        const progress = (vh / 2 - (rect.top + rect.height / 2)) / (vh + rect.height);
        const maxShift = item.isBanner ? (isMobile ? 22 : 46) : (isMobile ? 32 : 84);
        const multiplier = item.isBanner ? 340 : 300;
        const offset = Math.round(clamp(progress * item.speed * multiplier, -maxShift, maxShift) * 10) / 10;

        if (offset !== item.lastOffset) {
          item.lastOffset = offset;
          item.el.style.transform = `translate3d(0, ${offset}px, 0)`;
        }
      }

      // 3. Ambient Orbs & Speed Layers (Desktop only)
      if (speedReads) {
        for (let i = 0; i < speedItems.length; i++) {
          const rect = speedReads[i];
          if (!rect || rect.bottom < -120 || rect.top > vh + 120) continue;

          const item = speedItems[i];
          const progress = (vh / 2 - (rect.top + rect.height / 2)) / vh;
          const offset = Math.round(clamp(progress * item.speed * 180, -85, 85) * 10) / 10;

          if (offset !== item.lastOffset) {
            item.lastOffset = offset;
            item.el.style.setProperty('--parallax-y', `${offset}px`);
          }
        }
      }

      // 4. Desktop Depth Columns / Cards
      if (depthReads) {
        for (let i = 0; i < depthItems.length; i++) {
          const rect = depthReads[i];
          if ((rect.width === 0 && rect.height === 0) || rect.bottom < -120 || rect.top > vh + 120) continue;

          const item = depthItems[i];
          const progress = (vh / 2 - (rect.top + rect.height / 2)) / vh;
          const offset = Math.round(clamp(progress * item.depth * 220, -34, 34) * 10) / 10;

          if (offset !== item.lastOffset) {
            item.lastOffset = offset;
            item.el.style.setProperty('--depth-y', `${offset}px`);
          }
        }
      } else {
        for (let i = 0; i < depthItems.length; i++) {
          const item = depthItems[i];
          if (item.lastOffset !== 0) {
            item.lastOffset = 0;
            item.el.style.setProperty('--depth-y', '0px');
          }
        }
      }

      // 5. Subtle Parallax inside Featured Activity Slide Images (Desktop)
      if (umkmRect && umkmRect.bottom >= -80 && umkmRect.top <= vh + 80) {
        const progress = (vh / 2 - (umkmRect.top + umkmRect.height / 2)) / vh;
        const imgOffset = clamp(progress * 24, -20, 20);
        umkmSection.style.setProperty('--slide-img-y', `${imgOffset.toFixed(1)}px`);
      }
    }

    function requestTick() {
      if (rafId === null) {
        rafId = requestAnimationFrame(updateParallax);
      }
    }

    function onResize() {
      updateMetrics();
      requestTick();
    }

    window.addEventListener('scroll', requestTick, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    // Recalculate when filter tabs change visible cards (e.g. Galeri)
    document.querySelectorAll('.filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        requestAnimationFrame(requestTick);
      });
    });

    // Initial calculation after layout settles
    updateMetrics();
    requestTick();
    window.addEventListener('load', () => {
      updateMetrics();
      requestTick();
    }, { once: true });
  }

  window.initParallaxScrolling = initParallaxScrolling;

  document.addEventListener('DOMContentLoaded', initParallaxScrolling);
})();
