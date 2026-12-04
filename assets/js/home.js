/* Shared by the two landing pages: index.html (developer) and video.html (AI video creator). */
(function () {
  var root = document.documentElement;
  var toggle = document.getElementById('themeToggle');
  var iconSun = document.getElementById('iconSun');
  var iconMoon = document.getElementById('iconMoon');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function syncIcon() {
    var isDark = root.getAttribute('data-theme') === 'dark';
    iconSun.style.display = isDark ? 'none' : 'block';
    iconMoon.style.display = isDark ? 'block' : 'none';
    toggle.setAttribute('aria-pressed', isDark ? 'true' : 'false');
  }
  syncIcon();

  toggle.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    syncIcon();
  });

  // scroll reveal
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    // Sweep what's already on screen at load and mark it in-view directly,
    // using the real viewport rather than the shrunk observation root above
    // -- otherwise anything sitting in that root's excluded margin never
    // satisfies the threshold and stays invisible forever.
    revealEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) {
        el.classList.add('in-view');
      } else {
        io.observe(el);
      }
    });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in-view'); });
  }
  clearTimeout(window.__revealFailsafe);

  // ---------- mobile menu ----------
  var burger = document.getElementById('navBurger');
  var mobileMenu = document.getElementById('mobileMenu');
  var mobileMenuClose = document.getElementById('mobileMenuClose');
  if (burger && mobileMenu && mobileMenuClose) {
    function onMenuKeydown(e) { if (e.key === 'Escape') closeMenu(); }
    function openMenu() {
      mobileMenu.hidden = false;
      requestAnimationFrame(function () { mobileMenu.classList.add('is-open'); });
      burger.setAttribute('aria-expanded', 'true');
      var firstLink = mobileMenu.querySelector('a');
      if (firstLink) firstLink.focus();
      document.addEventListener('keydown', onMenuKeydown);
    }
    function closeMenu() {
      mobileMenu.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
      burger.focus();
      document.removeEventListener('keydown', onMenuKeydown);
      setTimeout(function () { mobileMenu.hidden = true; }, reduceMotion ? 0 : 300);
    }
    burger.addEventListener('click', openMenu);
    mobileMenuClose.addEventListener('click', closeMenu);
    mobileMenu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeMenu); });
  }

  // ---------- reading progress, back-to-top: one rAF-throttled scroll listener ----------
  var progressBar = document.getElementById('readingProgress');
  var backToTop = document.getElementById('backToTop');
  var headerEl = document.querySelector('header.site');
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var scrollTop = window.scrollY || document.documentElement.scrollTop;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(100, Math.max(0, (scrollTop / max) * 100)) : 0;
      if (progressBar) progressBar.style.width = pct + '%';
      if (backToTop) backToTop.classList.toggle('is-visible', scrollTop > 600);
      if (headerEl) headerEl.classList.toggle('is-floating', scrollTop > 8);
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (backToTop) {
    backToTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  // ---------- contact: copy email to clipboard ----------
  // mailto: fails for visitors with no default mail client, so the address
  // also sits as plain selectable text with copy as a convenience. A denied
  // or unsupported clipboard is a silent no-op: the text is right there.
  var copyEmailBtn = document.getElementById('copyEmailBtn');
  if (copyEmailBtn) {
    var copyEmailLabel = copyEmailBtn.querySelector('.copy-email-label');
    var copyEmailStatus = document.getElementById('copyEmailStatus');
    var copyResetTimer = null;
    copyEmailBtn.addEventListener('click', async function () {
      var email = copyEmailBtn.getAttribute('data-email');
      try {
        await navigator.clipboard.writeText(email);
        copyEmailBtn.classList.add('is-copied');
        if (copyEmailLabel) copyEmailLabel.textContent = 'Copied';
        if (copyEmailStatus) copyEmailStatus.textContent = 'Email address copied';
        clearTimeout(copyResetTimer);
        copyResetTimer = setTimeout(function () {
          copyEmailBtn.classList.remove('is-copied');
          if (copyEmailLabel) copyEmailLabel.textContent = 'Copy';
          if (copyEmailStatus) copyEmailStatus.textContent = '';
        }, 1600);
      } catch (e) {
        // clipboard denied or unsupported -- silent no-op, see comment above
      }
    });
  }

  // ---------- nav: solid background once the orange card has gone ----------
  // Watches the hero card itself, with the root's top edge pushed down by
  // the header's height: while any of the card is still behind the header,
  // the header stays transparent on it; once the card's bottom edge has
  // passed under the header, the header takes the page background.
  var siteNav = document.querySelector('header.site');
  var heroCard = document.querySelector('.hero-card');
  if (siteNav && heroCard && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      siteNav.classList.toggle('is-scrolled', !entries[0].isIntersecting);
    }, { threshold: 0, rootMargin: '-' + siteNav.offsetHeight + 'px 0px 0px 0px' }).observe(heroCard);
  } else if (siteNav) {
    siteNav.classList.add('is-scrolled');
  }

  // ---------- web stack: one-shot entry tilt ----------
  var stackTilt = document.getElementById('stackTilt');
  if (stackTilt) {
    if (!reduceMotion && 'IntersectionObserver' in window) {
      var tiltIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            stackTilt.classList.add('in-view');
            tiltIO.unobserve(entry.target);
          }
        });
      }, { threshold: 0.3 });
      tiltIO.observe(stackTilt);
    } else {
      stackTilt.classList.add('in-view');
    }
  }

  // ---------- videos: one at a time ----------
  var soloVideos = document.querySelectorAll('video[data-solo]');
  soloVideos.forEach(function (v) {
    v.addEventListener('play', function () {
      soloVideos.forEach(function (other) { if (other !== v && !other.paused) other.pause(); });
    });
  });
})();
