/**
 * ==========================================================================
 * PARALLAX SCROLLING ENGINE - PORTAL WARGA RT 03 / RW 01 KRAMAS (REGATU)
 * GPU-accelerated (transform3d + CSS custom properties) with rAF throttling
 * ==========================================================================
 */

(function () {
  'use strict';

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function initParallaxScrolling() {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const hero = document.querySelector('.hero.hero-parallax');
    const heroSlides = hero ? hero.querySelector('.hero-slides') : null;
    const heroContent = hero ? hero.querySelector('.hero-content') : null;
    const heroScrollCue = hero ? hero.querySelector('.hero-scroll-cue') : null;
    const heroSearchResults = document.getElementById('heroSearchResults');

    const pageBanner = document.querySelector('.page-banner.page-banner-parallax');
    const pageBannerContent = pageBanner ? pageBanner.querySelector('.page-banner-content') : null;

    const bgLayers = Array.from(document.querySelectorAll('[data-parallax-bg]'));
    const speedLayers = Array.from(document.querySelectorAll('[data-parallax-speed]'));
    const depthLayers = Array.from(document.querySelectorAll('[data-parallax-depth]'));
    const slideImages = Array.from(document.querySelectorAll('.umkm-slide-image img'));

    if (
      !hero &&
      !pageBanner &&
      bgLayers.length === 0 &&
      speedLayers.length === 0 &&
      depthLayers.length === 0 &&
      slideImages.length === 0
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

    let rafId = null;

    function updateParallax() {
      rafId = null;
      const scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      const vw = window.innerWidth || document.documentElement.clientWidth || 1200;
      const isDesktop = vw > 992;
      const isMobile = vw <= 768;

      // 1. Hero multi-layer parallax
      if (hero) {
        const heroHeight = hero.offsetHeight || 600;
        const heroRect = hero.getBoundingClientRect();

        if (heroRect.bottom > -80 && heroRect.top < vh + 80) {
          const heroScroll = clamp(scrollY, 0, heroHeight * 1.25);
          const bgSpeed = isMobile ? 0.18 : 0.28;
          const contentSpeed = isMobile ? 0.06 : 0.12;
          const maxBgShift = heroHeight * 0.12;

          if (heroSlides) {
            const bgOffset = clamp(heroScroll * bgSpeed, 0, maxBgShift);
            heroSlides.style.setProperty('--hero-bg-y', `${bgOffset.toFixed(2)}px`);
          }

          if (heroContent) {
            const isSearchOpen =
              heroSearchResults && heroSearchResults.style.display !== 'none';
            const fadeRatio = isSearchOpen
              ? 1
              : clamp(1 - heroScroll / (heroHeight * 0.85), 0.18, 1);

            heroContent.style.setProperty('--hero-py', `${(heroScroll * contentSpeed).toFixed(2)}px`);
            heroContent.style.setProperty('--hero-opacity', fadeRatio.toFixed(3));
          }

          if (heroScrollCue) {
            const cueOpacity = clamp(1 - scrollY / 160, 0, 1);
            heroScrollCue.style.opacity = cueOpacity.toFixed(3);
            heroScrollCue.style.pointerEvents = cueOpacity < 0.1 ? 'none' : 'auto';
          }
        }
      }

      // 1b. Sub-page Banner Parallax (for Profil, Kegiatan Warga, Informasi, Galeri, Kontak)
      if (pageBanner && pageBannerContent) {
        const bannerRect = pageBanner.getBoundingClientRect();
        if (bannerRect.bottom > -80 && bannerRect.top < vh + 80) {
          const bannerHeight = pageBanner.offsetHeight || 260;
          const bannerScroll = clamp(scrollY, 0, bannerHeight * 1.4);
          const contentSpeed = isMobile ? 0.08 : 0.16;
          const fadeRatio = clamp(1 - bannerScroll / (bannerHeight * 1.15), 0.25, 1);

          pageBannerContent.style.setProperty('--banner-py', `${(bannerScroll * contentSpeed).toFixed(2)}px`);
          pageBannerContent.style.setProperty('--banner-opacity', fadeRatio.toFixed(3));
        }
      }

      // 2. Full-bleed Parallax Window Backgrounds
      bgLayers.forEach((el) => {
        const container = el.closest('[data-parallax-container]') || el.parentElement;
        if (!container) return;
        const rect = container.getBoundingClientRect();

        if (rect.bottom < -100 || rect.top > vh + 100) return;

        const speed = parseFloat(el.dataset.parallaxBg) || 0.25;
        // Normalized viewport progress: -0.5 (below) to +0.5 (above)
        const progress = (vh / 2 - (rect.top + rect.height / 2)) / (vh + rect.height);
        const isBanner = container.classList.contains('page-banner-parallax');
        const maxShift = isBanner ? (isMobile ? 28 : 48) : (isMobile ? 48 : 90);
        const multiplier = isBanner ? 380 : 320;
        const offset = clamp(progress * speed * multiplier, -maxShift, maxShift);

        el.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
      });

      // 3. Ambient Orbs & Speed Layers (uses CSS `translate` via --parallax-y)
      speedLayers.forEach((el) => {
        const container = el.closest('section, main, header') || el.parentElement;
        if (!container) return;
        const rect = container.getBoundingClientRect();

        if (rect.bottom < -120 || rect.top > vh + 120) return;

        const speed = parseFloat(el.dataset.parallaxSpeed) || 0.15;
        const progress = (vh / 2 - (rect.top + rect.height / 2)) / vh;
        const amp = isMobile ? 0.55 : 1;
        const offset = clamp(progress * speed * 180 * amp, -90, 90);

        el.style.setProperty('--parallax-y', `${offset.toFixed(2)}px`);
      });

      // 4. Desktop Depth Columns / Cards
      depthLayers.forEach((el) => {
        if (!isDesktop) {
          el.style.setProperty('--depth-y', '0px');
          return;
        }

        const rect = el.getBoundingClientRect();
        if ((rect.width === 0 && rect.height === 0) || rect.bottom < -120 || rect.top > vh + 120) return;

        const depth = parseFloat(el.dataset.parallaxDepth) || 0.05;
        const progress = (vh / 2 - (rect.top + rect.height / 2)) / vh;
        const offset = clamp(progress * depth * 220, -36, 36);

        el.style.setProperty('--depth-y', `${offset.toFixed(2)}px`);
      });

      // 5. Subtle Parallax inside Featured Activity Slide Images
      if (slideImages.length > 0) {
        const umkmSection = document.getElementById('foto-kegiatan');
        if (umkmSection) {
          const rect = umkmSection.getBoundingClientRect();
          if (rect.bottom >= -80 && rect.top <= vh + 80) {
            const progress = (vh / 2 - (rect.top + rect.height / 2)) / vh;
            const imgOffset = clamp(progress * 26, -22, 22);
            umkmSection.style.setProperty('--slide-img-y', `${imgOffset.toFixed(2)}px`);
          }
        }
      }
    }

    function requestTick() {
      if (rafId === null) {
        rafId = requestAnimationFrame(updateParallax);
      }
    }

    window.addEventListener('scroll', requestTick, { passive: true });
    window.addEventListener('resize', requestTick, { passive: true });

    // Recalculate when filter tabs change visible cards (e.g. Galeri)
    document.querySelectorAll('.filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        requestAnimationFrame(requestTick);
      });
    });

    // Initial calculation after layout settles
    requestTick();
    window.addEventListener('load', requestTick, { once: true });
  }

  window.initParallaxScrolling = initParallaxScrolling;

  document.addEventListener('DOMContentLoaded', initParallaxScrolling);
})();
