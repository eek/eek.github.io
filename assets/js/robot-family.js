(function () {
  'use strict';

  var header = document.querySelector('header.main-header');
  if (!header) return;

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  var dadSvg = header.querySelector('[data-header-logo]');
  var dadEyeL = dadSvg && dadSvg.querySelector('[data-eye-l]');
  var dadEyeR = dadSvg && dadSvg.querySelector('[data-eye-r]');
  var dadBrow = dadSvg && dadSvg.querySelector('.dad-brow');

  var runnerBtn = header.querySelector('[data-mini-bot="runner"]');
  var bonkerBtn = header.querySelector('[data-mini-bot="bonker"]');
  var sitterBtn = header.querySelector('[data-mini-bot="sitter"]');
  var homeLink = header.querySelector('.nav-home-link');

  var titleLink = header.querySelector('.site-title-link');
  var titleChars = [];
  var babyTargetChar = null;

  // Frame-lock baby's mallet swing, spark, bob, and 'b' recoil to the exact same clock!
  function syncBabyBonk() {
    if (reduceMotion || !bonkerBtn || !babyTargetChar || typeof bonkerBtn.getAnimations !== 'function') return;
    requestAnimationFrame(function () {
      var armEl = bonkerBtn.querySelector('.bonker-arm');
      var sparkEl = bonkerBtn.querySelector('.bonk-impact');
      var els = [bonkerBtn, armEl, sparkEl, babyTargetChar].filter(Boolean);
      var refTime = document.timeline ? document.timeline.currentTime : null;
      for (var j = 0; j < els.length; j++) {
        var anims = els[j].getAnimations();
        for (var a = 0; a < anims.length; a++) {
          var name = anims[a].animationName || '';
          if (name === 'botBabySwing' || name === 'botBabyBob' || name === 'botBonkSpark' || name === 'charBabyTap') {
            if (refTime !== null) {
              anims[a].startTime = refTime;
            } else {
              anims[a].currentTime = 0;
            }
          }
        }
      }
    });
  }

  // Split "Eek's Lab" into inline-block spans (preserving clean screen-reader label)
  // so 5yo bonks 'E' (left) and 1.5yo baby bonks 'b' (right) with 100% spatial accuracy!
  if (titleLink && !reduceMotion) {
    var text = titleLink.textContent.trim();
    titleLink.setAttribute('aria-label', text);
    titleLink.textContent = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      var span = document.createElement('span');
      span.className = 'title-char';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = ch === ' ' ? '\u00a0' : ch;
      titleLink.appendChild(span);
      if (ch !== ' ') titleChars.push(span);
    }
    // Tag the last letter ('b' of "Eek's Lab") and lock its clock to baby's mallet swing
    if (titleChars.length) {
      babyTargetChar = titleChars[titleChars.length - 1];
      babyTargetChar.classList.add('is-baby-target');
      syncBabyBonk();
    }
  }

  function bonkChar(idx) {
    if (!titleChars.length || reduceMotion) return;
    if (idx < 0 || idx >= titleChars.length) return;
    var span = titleChars[idx];
    span.classList.remove('is-bonked');
    void span.offsetWidth;
    span.classList.add('is-bonked');
    setTimeout(function () {
      span.classList.remove('is-bonked');
    }, 620);
  }

  // Pause continuous header animations automatically whenever header scrolls off-screen
  if (typeof IntersectionObserver === 'function') {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var wasOff = header.classList.contains('is-offscreen');
        header.classList.toggle('is-offscreen', !entry.isIntersecting);
        if (wasOff && entry.isIntersecting) syncBabyBonk();
      });
    }, { threshold: 0 });
    io.observe(header);
  }

  // --- Shared-midpoint smooth eye-tracking (Dad + runner + baby; sitter stays looking left!) ---
  var tracked = [];
  header.querySelectorAll('[data-track-robot]').forEach(function (svg) {
    var elL = svg.querySelector('[data-eye-l]');
    var elR = svg.querySelector('[data-eye-r]');
    if (!elL || !elR) return;
    var vb = (svg.getAttribute('viewBox') || '0 0 1000 600').split(/\s+/).map(Number);
    var cxL = Number(elL.getAttribute('cx'));
    var cyL = Number(elL.getAttribute('cy'));
    var cxR = Number(elR.getAttribute('cx'));
    var cyR = Number(elR.getAttribute('cy'));
    tracked.push({
      svg: svg,
      isDad: svg.getAttribute('data-track-robot') === 'dad',
      elL: elL,
      elR: elR,
      vb: vb,
      midX: (cxL + cxR) * 0.5,
      midY: (cyL + cyR) * 0.5
    });
  });

  var dadOverrideUntil = 0;
  var dadGlanceTimer = 0;

  function setDadGlance(nx, ny, durationMs) {
    if (!dadEyeL || !dadEyeR) return;
    dadOverrideUntil = performance.now() + durationMs;
    dadEyeL.setAttribute('transform', 'translate(' + (nx * 21).toFixed(2) + ' ' + (ny * 19).toFixed(2) + ')');
    dadEyeR.setAttribute('transform', 'translate(' + (nx * 22).toFixed(2) + ' ' + (ny * 20).toFixed(2) + ')');
    if (dadBrow) dadBrow.classList.add('is-visible');
    if (dadGlanceTimer) clearTimeout(dadGlanceTimer);
    dadGlanceTimer = setTimeout(function () {
      if (dadBrow) dadBrow.classList.remove('is-visible');
      dadOverrideUntil = 0;
    }, durationMs);
  }

  if (finePointer && !reduceMotion && tracked.length) {
    var lastX = 0, lastY = 0, rafId = 0;

    function updateEyes() {
      rafId = 0;
      if (header.classList.contains('is-offscreen')) return;

      var now = performance.now();
      for (var k = 0; k < tracked.length; k++) {
        var tBot = tracked[k];
        if (tBot.isDad && now < dadOverrideUntil) continue;
        var rect = tBot.svg.getBoundingClientRect();
        if (!rect.width) continue;
        var svgX = tBot.vb[0] + (lastX - rect.left) * (tBot.vb[2] / rect.width);
        var svgY = tBot.vb[1] + (lastY - rect.top) * (tBot.vb[3] / rect.height);
        var dx = svgX - tBot.midX;
        var dy = svgY - tBot.midY;
        var dist = Math.hypot(dx, dy);
        var ease = dist > 0.001 ? dist / (dist + 340) : 0;
        var nx = dist > 0.001 ? (dx / dist) * ease : 0;
        var ny = dist > 0.001 ? (dy / dist) * ease : 0;
        tBot.elL.setAttribute('transform', 'translate(' + (nx * 21).toFixed(2) + ' ' + (ny * 19).toFixed(2) + ')');
        tBot.elR.setAttribute('transform', 'translate(' + (nx * 22).toFixed(2) + ' ' + (ny * 20).toFixed(2) + ')');
      }
    }

    window.addEventListener('pointermove', function (e) {
      lastX = e.clientX;
      lastY = e.clientY;
      if (!rafId) rafId = requestAnimationFrame(updateEyes);
    }, { passive: true });

    document.documentElement.addEventListener('mouseleave', function () {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      for (var k = 0; k < tracked.length; k++) {
        tracked[k].elL.removeAttribute('transform');
        tracked[k].elR.removeAttribute('transform');
      }
    });
  }

  // --- Spatially accurate click antics! ---
  var runnerBusy = false;
  if (runnerBtn) {
    runnerBtn.addEventListener('click', function () {
      if (reduceMotion || runnerBusy) return;
      runnerBusy = true;
      runnerBtn.classList.remove('is-turbo');
      void runnerBtn.offsetWidth;
      runnerBtn.classList.add('is-turbo');
      // Dad glances down-left at 5yo; 5yo bonks the 'E' (index 0, right beside him!)
      setDadGlance(-0.82, 0.72, 1050);
      setTimeout(function () { bonkChar(0); }, 290);
      setTimeout(function () { bonkChar(1); }, 350);
      setTimeout(function () {
        runnerBtn.classList.remove('is-turbo');
        runnerBusy = false;
      }, 1100);
    });
  }

  var bonkerBusy = false;
  if (bonkerBtn) {
    bonkerBtn.addEventListener('click', function () {
      if (reduceMotion || bonkerBusy) return;
      bonkerBusy = true;
      bonkerBtn.classList.remove('is-megabonk');
      void bonkerBtn.offsetWidth;
      bonkerBtn.classList.add('is-megabonk');
      // Dad glances down-right at baby; baby MEGA BONKS 'b', rippling into 'a' and 'L'!
      setDadGlance(0.85, 0.72, 1150);
      var last = titleChars.length - 1;
      setTimeout(function () { bonkChar(last); }, 380);
      setTimeout(function () { bonkChar(last - 1); }, 450);
      setTimeout(function () { bonkChar(last - 2); }, 520);
      setTimeout(function () {
        bonkerBtn.classList.remove('is-megabonk');
        bonkerBusy = false;
        syncBabyBonk();
      }, 1200);
    });
  }

  var sitterBusy = false;
  if (sitterBtn) {
    sitterBtn.addEventListener('click', function () {
      if (reduceMotion || sitterBusy) return;
      sitterBusy = true;
      sitterBtn.classList.remove('is-hopping');
      void sitterBtn.offsetWidth;
      sitterBtn.classList.add('is-hopping');
      // Dad glances down-left toward Home; the Home link right beneath him bounces!
      setDadGlance(-0.55, 0.95, 900);
      if (homeLink) {
        setTimeout(function () {
          homeLink.classList.remove('is-bounced');
          void homeLink.offsetWidth;
          homeLink.classList.add('is-bounced');
          setTimeout(function () { homeLink.classList.remove('is-bounced'); }, 580);
        }, 420);
      }
      setTimeout(function () {
        sitterBtn.classList.remove('is-hopping');
        sitterBusy = false;
      }, 900);
    });
  }
})();
