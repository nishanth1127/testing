document.addEventListener('DOMContentLoaded', () => {
  const root = document.documentElement;
  const themeToggle = document.getElementById('theme-toggle');
  const themeColorMeta = document.getElementById('theme-color-meta');
  const splash = document.getElementById('splash-screen');
  const splashSkip = document.getElementById('splash-skip');
  const mainContent = document.getElementById('main-content');
  const navToggle = document.querySelector('.nav-toggle');
  const siteNav = document.querySelector('.site-nav');
  const navLinks = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('main section[id]');
  const revealSections = document.querySelectorAll('.reveal');
  const yearEl = document.getElementById('current-year');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Dynamic copyright year
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // ========================================================================
  // Theme Toggle & Persistence
  // ========================================================================
  const applyTheme = (theme, persist = false) => {
    const isDark = theme === 'dark';
    root.setAttribute('data-theme', theme);

    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', isDark ? '#121A17' : '#F7F8F5');
    }

    if (themeToggle) {
      themeToggle.setAttribute('aria-pressed', String(isDark));
      themeToggle.setAttribute(
        'aria-label',
        isDark ? 'Switch to light theme' : 'Switch to dark theme'
      );
    }

    if (persist) {
      try {
        localStorage.setItem('portfolio-theme', theme);
      } catch (e) {
        // Ignore storage errors if blocked
      }
    }
  };

  // Sync toggle button attributes with initial theme set in <head>
  const initialTheme = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  applyTheme(initialTheme, false);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const current = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      applyTheme(current === 'dark' ? 'light' : 'dark', true);
    });
  }

  // Follow system theme changes only when no manual preference is saved
  const colorSchemeMedia = window.matchMedia('(prefers-color-scheme: dark)');
  colorSchemeMedia.addEventListener('change', (event) => {
    let saved = null;
    try {
      saved = localStorage.getItem('portfolio-theme');
    } catch (e) {
      saved = null;
    }
    if (saved !== 'dark' && saved !== 'light') {
      applyTheme(event.matches ? 'dark' : 'light', false);
    }
  });

  // ========================================================================
  // Splash Screen (First Visit Per Session)
  // ========================================================================
  if (splash && root.classList.contains('has-splash')) {
    let hasExited = false;
    let animDone = false;
    let windowLoaded = document.readyState === 'complete';
    let animTimer = null;
    let maxTimer = null;

    document.body.classList.add('splash-active');

    const cleanupSplash = () => {
      if (splash.parentNode) {
        splash.parentNode.removeChild(splash);
      }
      if (mainContent) {
        mainContent.focus({ preventScroll: true });
      }
    };

    const exitSplash = () => {
      if (hasExited) return;
      hasExited = true;

      clearTimeout(animTimer);
      clearTimeout(maxTimer);
      document.removeEventListener('keydown', onSplashKeyDown);

      try {
        sessionStorage.setItem('portfolio-splash-seen', '1');
      } catch (e) {
        // Ignore storage errors if blocked
      }

      document.body.classList.remove('splash-active');
      root.classList.add('splash-done');
      splash.classList.add('is-exiting');

      const exitDuration = prefersReducedMotion ? 420 : 700;
      let cleaned = false;
      const finish = () => {
        if (cleaned) return;
        cleaned = true;
        cleanupSplash();
      };

      splash.addEventListener('transitionend', finish, { once: true });
      setTimeout(finish, exitDuration);
    };

    const tryAutoExit = () => {
      if (animDone && windowLoaded) {
        exitSplash();
      }
    };

    const onSplashKeyDown = (event) => {
      if (event.key === 'Escape' || event.key === 'Enter') {
        event.preventDefault();
        exitSplash();
      }
    };

    document.addEventListener('keydown', onSplashKeyDown);

    if (splashSkip) {
      splashSkip.addEventListener('click', exitSplash);
    }

    const animDuration = prefersReducedMotion ? 400 : 2750;
    animTimer = setTimeout(() => {
      animDone = true;
      tryAutoExit();
    }, animDuration);

    if (!windowLoaded) {
      window.addEventListener(
        'load',
        () => {
          windowLoaded = true;
          tryAutoExit();
        },
        { once: true }
      );
    }

    // Hard cap at 4 seconds so the splash never blocks the page
    maxTimer = setTimeout(exitSplash, 4000);
  } else if (splash && splash.parentNode) {
    splash.parentNode.removeChild(splash);
  }

  // ========================================================================
  // Mobile Navigation Drawer
  // ========================================================================
  const setMenuOpen = (isOpen) => {
    if (!navToggle || !siteNav) return;
    navToggle.setAttribute('aria-expanded', String(isOpen));
    siteNav.classList.toggle('is-open', isOpen);
    document.body.classList.toggle('nav-open', isOpen);
  };

  if (navToggle && siteNav) {
    navToggle.addEventListener('click', () => {
      const isExpanded = navToggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isExpanded);
    });

    navLinks.forEach((link) => {
      link.addEventListener('click', () => {
        if (siteNav.classList.contains('is-open')) {
          setMenuOpen(false);
        }
      });
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && siteNav.classList.contains('is-open')) {
        setMenuOpen(false);
        navToggle.focus();
      }
    });

    const desktopMedia = window.matchMedia('(min-width: 960px)');
    desktopMedia.addEventListener('change', (event) => {
      if (event.matches && siteNav.classList.contains('is-open')) {
        setMenuOpen(false);
      }
    });
  }

  // ========================================================================
  // Active Navigation Link Highlighting (IntersectionObserver)
  // ========================================================================
  if ('IntersectionObserver' in window && sections.length > 0 && navLinks.length > 0) {
    const setActiveLink = (sectionId) => {
      navLinks.forEach((link) => {
        const isMatch = link.getAttribute('href') === `#${sectionId}`;
        link.classList.toggle('is-active', isMatch);
      });
    };

    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveLink(entry.target.id);
          }
        });
      },
      {
        rootMargin: '-35% 0px -55% 0px',
        threshold: 0,
      }
    );

    sections.forEach((section) => navObserver.observe(section));
  }

  // ========================================================================
  // One-Time Section Reveal on Scroll
  // ========================================================================
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealSections.forEach((section) => section.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    revealSections.forEach((section) => revealObserver.observe(section));
  }
});
