(function () {
  'use strict';

  var CONSENT_KEY = 'eek_cookie_consent';
  var dialog = document.getElementById('eek-cookie-dialog');
  if (!dialog || typeof dialog.showModal !== 'function') return;

  var stage = dialog.querySelector('.ck-stage');
  var statusEl = dialog.querySelector('[data-cookie-status]');
  var acceptBtn = dialog.querySelector('[data-cookie-accept]');
  var declineBtn = dialog.querySelector('[data-cookie-decline]');
  var cookieEl = dialog.querySelector('[data-cookie-tap]');
  var mascotSvg = dialog.querySelector('.ck-mascot');
  var crumbCanvas = dialog.querySelector('.ck-crumbs');

  // All 4 family eye pairs in the cookie SVG (each tracks from its own head midpoint -> zero cross-eyed jump!)
  var eyePairs = [
    {
      l: dialog.querySelector('[data-ck-eye-group="dad-l"]'),
      r: dialog.querySelector('[data-ck-eye-group="dad-r"]'),
      midX: 499, midY: 193.5, maxX: 21, maxY: 19
    },
    {
      l: dialog.querySelector('[data-ck-eye-group="5yo-l"]'),
      r: dialog.querySelector('[data-ck-eye-group="5yo-r"]'),
      midX: 130, midY: 397, maxX: 22, maxY: 20
    },
    {
      l: dialog.querySelector('[data-ck-eye-group="3yo-l"]'),
      r: dialog.querySelector('[data-ck-eye-group="3yo-r"]'),
      midX: 933, midY: 432, maxX: 24, maxY: 22
    },
    {
      l: dialog.querySelector('[data-ck-eye-group="baby-l"]'),
      r: dialog.querySelector('[data-ck-eye-group="baby-r"]'),
      midX: 700, midY: 500, maxX: 26, maxY: 24
    }
  ].filter(function (p) { return p.l && p.r; });

  var reducedMotionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  function isReducedMotion() {
    return !!(reducedMotionQuery && reducedMotionQuery.matches);
  }

  var LINES = {
    idle: '> baked in bucharest \u00b7 100% choco-chip \u00b7 0% ad-tech',
    happy: '> yes!! still warm (before the tiny crew grabs it).',
    sad: '> fair enough! the tiny crew will eat it (analytics off).',
    nom: '> CRUNCH! nom nom. thank you, enjoy the read!',
    declined: '> zero analytics cookies set. happy reading!',
    taps: [
      '> still hot! hit the big button before they steal it.',
      '> 7 chocolate chips (well, 6 now), 0 ad trackers.',
      '> beep boop. freshly compiled in bucharest.'
    ]
  };

  var tapCount = 0;
  var busy = false;
  var crumbRaf = 0;
  var openedAt = 0;

  function clearCrumbs() {
    if (crumbRaf) {
      cancelAnimationFrame(crumbRaf);
      crumbRaf = 0;
    }
    if (!crumbCanvas) return;
    var ctx = crumbCanvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, crumbCanvas.width, crumbCanvas.height);
    }
  }

  // --- Consent persistence ---
  function getConsent() {
    try {
      var val = localStorage.getItem(CONSENT_KEY);
      return val === 'accepted' || val === 'declined' ? val : null;
    } catch (e) {
      return null;
    }
  }

  function saveConsent(choice) {
    try {
      localStorage.setItem(CONSENT_KEY, choice);
    } catch (e) {}
    if (choice === 'accepted' && typeof window.__eekEnableAnalytics === 'function') {
      window.__eekEnableAnalytics();
    } else if (choice === 'declined' && typeof window.__eekDisableAnalytics === 'function') {
      window.__eekDisableAnalytics();
    }
  }

  // --- Modern top-layer exit animation fallback (for Firefox / Safari) ---
  var supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS || !window.CSS.supports || !window.CSS.supports('transition-behavior', 'allow-discrete') || !document.body) {
      return false;
    }
    var probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return !!(window.CSS && window.CSS.supports && window.CSS.supports('overlay', 'auto') && canTransitionDisplay());
  }

  function closeTopLayer(returnVal) {
    if (!dialog.open) return;
    if (!supportsTopLayerExit()) {
      dialog.setAttribute('data-closing', '');
      var anims = typeof dialog.getAnimations === 'function' ? dialog.getAnimations({ subtree: true }) : [];
      if (anims.length > 0) {
        Promise.race([
          Promise.allSettled(anims.map(function (a) { return a.finished; })),
          new Promise(function (resolve) { setTimeout(resolve, 600); })
        ]).then(function () {
          if (!dialog.hasAttribute('data-closing')) return;
          dialog.removeAttribute('data-closing');
          dialog.close(returnVal || '');
        });
        return;
      }
      dialog.removeAttribute('data-closing');
    }
    dialog.close(returnVal || '');
  }

  // --- Robot mood & commentary ---
  function setMood(mood, line) {
    if (stage) stage.setAttribute('data-mood', mood);
    if (statusEl && line) statusEl.textContent = line;
  }

  function setIdleText() {
    var existing = getConsent();
    if (existing === 'accepted') {
      setMood('idle', '> current choice: cookie accepted (analytics on)');
    } else if (existing === 'declined') {
      setMood('idle', '> current choice: no cookie (analytics off)');
    } else {
      setMood('idle', LINES.idle);
    }
  }

  // --- Smooth pointer eye tracking for all 4 robots (shared midpoint gaze per head -> zero cross-eyed jump) ---
  function moveEyes(clientX, clientY) {
    if (isReducedMotion() || !mascotSvg || !eyePairs.length || busy) return;
    var rect = mascotSvg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    var svgX = -100 + (clientX - rect.left) * (1290 / rect.width);
    var svgY = 15 + (clientY - rect.top) * (660 / rect.height);

    for (var i = 0; i < eyePairs.length; i++) {
      var pair = eyePairs[i];
      var dx = svgX - pair.midX;
      var dy = svgY - pair.midY;
      var dist = Math.hypot(dx, dy);
      var t = dist > 0.001 ? dist / (dist + 300) : 0;
      var ox = dist > 0.001 ? ((dx / dist) * pair.maxX * t).toFixed(2) : '0';
      var oy = dist > 0.001 ? ((dy / dist) * pair.maxY * t).toFixed(2) : '0';
      var tf = 'translate(' + ox + ' ' + oy + ')';
      pair.l.setAttribute('transform', tf);
      pair.r.setAttribute('transform', tf);
    }
  }

  function resetEyes() {
    for (var i = 0; i < eyePairs.length; i++) {
      eyePairs[i].l.removeAttribute('transform');
      eyePairs[i].r.removeAttribute('transform');
    }
  }

  function onPointerMove(e) {
    moveEyes(e.clientX, e.clientY);
  }

  // --- Crisp cookie-crumb burst physics on Accept / cookie tap ---
  function burstCrumbs(originX, originY, count) {
    if (isReducedMotion() || !crumbCanvas) return;
    var ctx = crumbCanvas.getContext('2d');
    if (!ctx) return;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth;
    var h = window.innerHeight;
    crumbCanvas.width = Math.round(w * dpr);
    crumbCanvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var colors = ['#ecc07b', '#d59449', '#a86827', '#3f2314', '#da4939', '#6ee7a0'];
    var particles = [];
    for (var i = 0; i < count; i++) {
      var angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      var speed = 2.6 + Math.random() * 5.8;
      particles.push({
        x: originX + (Math.random() - 0.5) * 18,
        y: originY + (Math.random() - 0.5) * 18,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.4,
        size: 3 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        color: colors[i % colors.length],
        alpha: 1,
        chip: i % 3 === 0
      });
    }

    if (crumbRaf) cancelAnimationFrame(crumbRaf);
    var start = performance.now();

    function tick(now) {
      var elapsed = now - start;
      ctx.clearRect(0, 0, w, h);
      var alive = false;

      for (var j = 0; j < particles.length; j++) {
        var p = particles[j];
        p.vy += 0.24;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        p.alpha = Math.max(0, 1 - elapsed / 680);
        if (p.alpha <= 0.02) continue;
        alive = true;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.chip) {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size * 0.5, -p.size * 0.4, p.size, p.size * 0.8);
        }
        ctx.restore();
      }

      if (alive && elapsed < 720) {
        crumbRaf = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
        crumbRaf = 0;
      }
    }

    crumbRaf = requestAnimationFrame(tick);
  }

  var disqusEl = document.getElementById('disqus_thread');

  function lockDisqusHeight() {
    if (!disqusEl) return;
    var h = disqusEl.getBoundingClientRect().height;
    if (h > 0) disqusEl.style.minHeight = Math.round(h) + 'px';
  }

  function unlockDisqusHeight() {
    if (disqusEl) disqusEl.style.minHeight = '';
  }

  // --- Dialog lifecycle ---
  function openBanner() {
    if (dialog.open) return;
    busy = false;
    openedAt = performance.now();
    clearCrumbs();
    lockDisqusHeight();
    dialog.removeAttribute('data-closing');
    resetEyes();
    setIdleText();
    dialog.showModal();
    dialog.addEventListener('pointermove', onPointerMove, { passive: true });
  }

  function handleAccept(e) {
    if (e) e.preventDefault();
    if (busy) return;
    busy = true;
    saveConsent('accepted');
    setMood('nom', LINES.nom);

    if (isReducedMotion()) {
      closeTopLayer('accept');
      return;
    }

    // Burst crumbs right from the cookie SVG position
    var originX = window.innerWidth * 0.5;
    var originY = window.innerHeight * 0.36;
    if (cookieEl) {
      var r = cookieEl.getBoundingClientRect();
      if (r.width > 0) {
        originX = r.left + r.width * 0.65;
        originY = r.top + r.height * 0.45;
      }
    }
    burstCrumbs(originX, originY, 36);

    setTimeout(function () {
      closeTopLayer('accept');
    }, 460);
  }

  function handleDecline(e) {
    if (e) e.preventDefault();
    if (busy) return;
    busy = true;
    saveConsent('declined');
    setMood('sad', LINES.declined);

    if (isReducedMotion()) {
      closeTopLayer('decline');
      return;
    }

    setTimeout(function () {
      closeTopLayer('decline');
    }, 180);
  }

  // Hover & keyboard focus-visible reactions (so initial autofocus keeps the clean idle greeting)
  function isKeyboardFocus(el) {
    try { return el.matches(':focus-visible'); } catch (e) { return false; }
  }

  if (acceptBtn) {
    acceptBtn.addEventListener('pointerenter', function () {
      if (!busy) setMood('happy', LINES.happy);
    });
    acceptBtn.addEventListener('focus', function () {
      if (!busy && performance.now() - openedAt > 150 && isKeyboardFocus(acceptBtn)) {
        setMood('happy', LINES.happy);
      }
    });
    acceptBtn.addEventListener('pointerleave', function () {
      if (!busy) setIdleText();
    });
    acceptBtn.addEventListener('blur', function () {
      if (!busy) setIdleText();
    });
    acceptBtn.addEventListener('click', handleAccept);
  }

  if (declineBtn) {
    declineBtn.addEventListener('pointerenter', function () {
      if (!busy) setMood('sad', LINES.sad);
    });
    declineBtn.addEventListener('focus', function () {
      if (!busy && isKeyboardFocus(declineBtn)) setMood('sad', LINES.sad);
    });
    declineBtn.addEventListener('pointerleave', function () {
      if (!busy) setIdleText();
    });
    declineBtn.addEventListener('blur', function () {
      if (!busy) setIdleText();
    });
    declineBtn.addEventListener('click', handleDecline);
  }

  // Fun Easter egg: clicking the cookie itself before choosing
  if (cookieEl) {
    cookieEl.addEventListener('click', function () {
      if (busy) return;
      var line = LINES.taps[tapCount % LINES.taps.length];
      tapCount += 1;
      setMood('happy', line);
      var r = cookieEl.getBoundingClientRect();
      if (r.width > 0) {
        burstCrumbs(r.left + r.width * 0.5, r.top + r.height * 0.5, 7);
      }
    });
  }

  // Intercept native Esc / cancel -> record polite decline & animate exit cleanly
  dialog.addEventListener('cancel', function (e) {
    e.preventDefault();
    if (!busy) {
      busy = true;
      if (!getConsent()) saveConsent('declined');
      closeTopLayer('decline');
    }
  });

  // Clean up on close & reset returnValue per native <dialog> best practice
  dialog.addEventListener('close', function () {
    dialog.removeEventListener('pointermove', onPointerMove);
    clearCrumbs();
    unlockDisqusHeight();
    dialog.returnValue = '';
    busy = false;
  });

  // Re-open trigger in footer (lets readers change preference or enjoy the robot again)
  document.querySelectorAll('[data-open-cookie-banner]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openBanner();
    });
  });

  // Auto-open on first visit (skip transactional confirm/unsubscribe pages)
  var path = location.pathname || '';
  var isTransactional = path.indexOf('/newsletter/confirm') === 0 || path.indexOf('/newsletter/unsubscribe') === 0;

  if (!isTransactional && !getConsent()) {
    // Open once DOM layout is ready so @starting-style entry transition fires smoothly
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        requestAnimationFrame(openBanner);
      }, { once: true });
    } else {
      requestAnimationFrame(openBanner);
    }
  }
})();
