(function () {
  'use strict';

  var card = document.querySelector('[data-baby-card]');
  if (!card || card.dataset.babyInit) return;
  card.dataset.babyInit = '1';

  var canvas = card.querySelector('.baby-canvas');
  var termEl = card.querySelector('.baby-terminal');
  var ledBtn = card.querySelector('[data-baby-led]');
  var ledDot = card.querySelector('.baby-led-dot');
  var submitBtn = card.querySelector('.newsletter-submit');
  var emailInput = card.querySelector('.newsletter-input');
  if (!canvas || !termEl || !ledBtn) return;

  function blinkLed(ms) {
    if (!ledDot || reducedMotion) return;
    ledDot.classList.add('is-lit');
    setTimeout(function () { ledDot.classList.remove('is-lit'); }, ms || 140);
  }

  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var LINES = [
    'Finished successfully. (1.5B · 72h 42m)',
    'genesis.sim · drop #10,000 · prediction_error: 0.000',
    'poked thermostat (-2 deg). waiting for blanket rustle...',
    'held the red light 40s. you crept past anyway.',
    'duck.left_knee = FIXED (order still awaiting fulfillment)',
    'please subscribe. i will tell you if dan opens the door.'
  ];

  var state = {
    awake: false,
    playpen: false,
    visible: false,
    rafId: 0,
    lineIdx: -1,
    drops: 0,
    error: 1.0,
    w: 0,
    h: 0,
    dpr: 1,
    // 3D sphere physics (Genesis coordinates: y = height above floor, floor at y = 0)
    y: 2.4,
    vy: 0,
    x: 0,
    vx: 0,
    targetX: 0,
    targetY: 0,
    rotY: 0,
    rotX: 0.25,
    ripples: [],
    lastTime: 0,
    pokedBtn: false,
    typeTimer: 0
  };

  // Precompute unit geodesic wireframe (lat/lon rings for crisp, lightweight 3D projection)
  var LAT_STEPS = 7;
  var LON_STEPS = 12;
  var sphereRings = [];
  (function buildSphere() {
    var i, j, phi, theta, ring;
    for (i = 1; i < LAT_STEPS; i++) {
      phi = (Math.PI * i) / LAT_STEPS;
      ring = [];
      for (j = 0; j <= LON_STEPS; j++) {
        theta = (Math.PI * 2 * j) / LON_STEPS;
        ring.push([
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta)
        ]);
      }
      sphereRings.push(ring);
    }
    for (j = 0; j < LON_STEPS / 2; j++) {
      theta = (Math.PI * j) / (LON_STEPS / 2);
      ring = [];
      for (i = 0; i <= LAT_STEPS * 2; i++) {
        phi = (Math.PI * i) / (LAT_STEPS * 2) * 2;
        ring.push([
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta)
        ]);
      }
      sphereRings.push(ring);
    }
  })();

  function resize() {
    var rect = card.getBoundingClientRect();
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.w = Math.max(1, Math.round(rect.width));
    state.h = Math.max(1, Math.round(rect.height));
    canvas.width = Math.round(state.w * state.dpr);
    canvas.height = Math.round(state.h * state.dpr);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  }

  function typeLine(text) {
    if (state.typeTimer) clearInterval(state.typeTimer);
    termEl.hidden = false;
    if (reducedMotion) {
      termEl.textContent = '> ' + text;
      return;
    }
    var i = 0;
    termEl.textContent = '> ';
    state.typeTimer = setInterval(function () {
      i += 2;
      termEl.textContent = '> ' + text.slice(0, i);
      if (i >= text.length) {
        termEl.textContent = '> ' + text;
        clearInterval(state.typeTimer);
        state.typeTimer = 0;
      }
    }, 18);
  }

  function triggerPulse() {
    if (reducedMotion) return;
    card.classList.remove('is-pulsing');
    void card.offsetWidth;
    card.classList.add('is-pulsing');
  }

  function pokeButton() {
    if (reducedMotion || !submitBtn) return;
    submitBtn.classList.remove('is-poked');
    void submitBtn.offsetWidth;
    submitBtn.classList.add('is-poked');
  }

  function dropSphere(fromClick) {
    state.drops += 1;
    state.y = 2.6;
    state.vy = 0.2;
    if (fromClick) {
      state.vx = (Math.random() - 0.5) * 1.1;
      state.error = Math.max(0.001, 0.42 / Math.pow(state.drops, 0.7));
    } else {
      state.error = 0.42;
    }
  }

  function wake(interactive) {
    var firstWake = !state.awake;
    state.awake = true;
    if (interactive) state.playpen = true;
    card.classList.add('is-awake');
    if (state.playpen) card.classList.add('is-playpen');
    ledBtn.setAttribute('aria-expanded', state.playpen ? 'true' : 'false');

    resize();
    if (firstWake) {
      triggerPulse();
      dropSphere(false);
      setTimeout(pokeButton, 420);
      state.lineIdx = 0;
      typeLine(LINES[0]);
      setTimeout(function () {
        if (state.awake && state.lineIdx === 0) {
          state.lineIdx = 1;
          typeLine(LINES[1]);
        }
      }, 2800);
    } else if (interactive) {
      dropSphere(true);
      pokeButton();
      state.lineIdx = (state.lineIdx + 1) % LINES.length;
      typeLine(LINES[state.lineIdx]);
    }

    if (!reducedMotion && state.visible && !state.rafId) {
      state.lastTime = performance.now();
      state.rafId = requestAnimationFrame(loop);
    }
  }

  function project(x, y, z, cx, cy, scale) {
    // Simple perspective camera looking slightly down at the Genesis floor
    var camZ = 6.2;
    var camY = 1.05;
    var dz = camZ - z;
    if (dz < 0.5) dz = 0.5;
    var f = scale / dz;
    return [cx + x * f, cy - (y - camY) * f, f];
  }

  function drawWireSphere(sx, sy, sz, radius, rotX, rotY, strokeStyle, lineWidth, cx, cy, scale) {
    var cosY = Math.cos(rotY);
    var sinY = Math.sin(rotY);
    var cosX = Math.cos(rotX);
    var sinX = Math.sin(rotX);

    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;

    for (var r = 0; r < sphereRings.length; r++) {
      var ring = sphereRings[r];
      ctx.beginPath();
      for (var k = 0; k < ring.length; k++) {
        var pt = ring[k];
        // Rotate Y then X
        var x1 = pt[0] * cosY - pt[2] * sinY;
        var z1 = pt[0] * sinY + pt[2] * cosY;
        var y2 = pt[1] * cosX - z1 * sinX;
        var z2 = pt[1] * sinX + z1 * cosX;

        var p = project(sx + x1 * radius, sy + y2 * radius, sz + z2 * radius, cx, cy, scale);
        if (k === 0) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      }
      ctx.stroke();
    }
  }

  function drawFloorGrid(cx, cy, scale) {
    ctx.strokeStyle = 'rgba(249, 247, 243, 0.065)';
    ctx.lineWidth = 1;
    var i, p1, p2;
    for (i = -5; i <= 5; i++) {
      p1 = project(i * 0.9, 0, -3.5, cx, cy, scale);
      p2 = project(i * 0.9, 0, 2.2, cx, cy, scale);
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.stroke();
    }
    for (i = -3; i <= 2; i++) {
      p1 = project(-4.5, 0, i * 0.95, cx, cy, scale);
      p2 = project(4.5, 0, i * 0.95, cx, cy, scale);
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.stroke();
    }
  }

  function drawRipples(cx, cy, scale) {
    for (var i = state.ripples.length - 1; i >= 0; i--) {
      var rip = state.ripples[i];
      rip.r += 0.045;
      rip.a *= 0.94;
      if (rip.a < 0.02) {
        state.ripples.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = rip.calm
        ? 'rgba(110, 231, 160, ' + rip.a.toFixed(3) + ')'
        : 'rgba(242, 124, 110, ' + rip.a.toFixed(3) + ')';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (var j = 0; j <= 28; j++) {
        var ang = (Math.PI * 2 * j) / 28;
        var p = project(rip.x + Math.cos(ang) * rip.r, 0.01, Math.sin(ang) * rip.r, cx, cy, scale);
        if (j === 0) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      }
      ctx.stroke();
    }
  }

  function loop(now) {
    state.rafId = 0;
    if (!state.visible || !state.awake || document.hidden || reducedMotion) return;

    var dt = Math.min((now - state.lastTime) / 1000, 0.05);
    state.lastTime = now;

    // Gravity + damped bounce in Genesis floor
    var radius = 0.62;
    state.vy -= 6.8 * dt;
    state.y += state.vy * dt;

    // Gentle attraction toward pointer when playpen is active
    var desiredX = state.playpen ? state.targetX * 2.1 : Math.sin(now * 0.00045) * 1.65;
    state.vx += (desiredX - state.x) * 2.2 * dt;
    state.vx *= 0.92;
    state.x += state.vx * dt;

    if (state.y < radius) {
      state.y = radius;
      if (Math.abs(state.vy) > 0.35) {
        state.vy = -state.vy * 0.68;
        state.error = Math.max(0, state.error * 0.42);
        state.ripples.push({ x: state.x, r: 0.2, a: 0.75, calm: state.error < 0.05 });
        blinkLed(120);
      } else {
        state.vy = 0;
        state.error = 0;
      }
    }

    state.rotY += (0.55 + Math.abs(state.vx) * 0.6) * dt;
    state.rotX = 0.25 + (state.playpen ? state.targetY * 0.35 : Math.sin(now * 0.0007) * 0.14);

    ctx.clearRect(0, 0, state.w, state.h);

    var cx = state.w * 0.5;
    var cy = state.h * 0.64;
    var scale = Math.min(state.w, 620) * 0.92;

    drawFloorGrid(cx, cy, scale);
    drawRipples(cx, cy, scale);

    // Imagined rollout ghosts (the baby simulating 2 future timesteps ahead)
    if (state.playpen || Math.abs(state.vy) > 0.25) {
      var g;
      for (g = 1; g <= 2; g++) {
        var fdt = g * 0.12;
        var gy = Math.max(radius, state.y + state.vy * fdt - 0.5 * 6.8 * fdt * fdt);
        var gx = state.x + state.vx * fdt * 1.4;
        drawWireSphere(
          gx,
          gy,
          0,
          radius,
          state.rotX,
          state.rotY + g * 0.22,
          'rgba(64, 186, 234, ' + (0.22 / g).toFixed(3) + ')',
          0.85,
          cx,
          cy,
          scale
        );
      }
    }

    // Main Genesis sphere — transitions from warm vermilion surprise to calm emerald prediction
    var mainColor =
      state.error < 0.05
        ? 'rgba(110, 231, 160, 0.46)'
        : 'rgba(242, 124, 110, 0.56)';

    drawWireSphere(
      state.x,
      state.y,
      0,
      radius,
      state.rotX,
      state.rotY,
      mainColor,
      state.playpen ? 1.25 : 1.05,
      cx,
      cy,
      scale
    );

    // Draw predicted parabolic arc ahead of the sphere when falling or in playpen
    if (state.playpen || Math.abs(state.vy) > 0.25) {
      ctx.strokeStyle = 'rgba(64, 186, 234, 0.34)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      var simY = state.y;
      var simVy = state.vy;
      var simX = state.x;
      var simVx = state.vx;
      for (var step = 0; step <= 26; step++) {
        var ptArc = project(simX, simY, 0, cx, cy, scale);
        if (step === 0) ctx.moveTo(ptArc[0], ptArc[1]);
        else ctx.lineTo(ptArc[0], ptArc[1]);
        simVy -= 6.8 * 0.032;
        simY += simVy * 0.032;
        simX += simVx * 0.032;
        if (simY < radius) {
          simY = radius;
          simVy = -simVy * 0.68;
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Subtle bottom-left Genesis telemetry stamp when playpen is active
    if (state.playpen) {
      ctx.font = '10px "IBM Plex Mono", Menlo, monospace';
      ctx.fillStyle = 'rgba(110, 231, 160, 0.55)';
      ctx.fillText(
        'genesis.sim · drops:' + state.drops + ' · err:' + state.error.toFixed(3),
        14,
        state.h - 12
      );
    }

    state.rafId = requestAnimationFrame(loop);
  }

  // Click the blinking amber NAS drive LED to wake / poke / cycle hidden baby messages
  ledBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    wake(true);
  });

  // Clicking empty dark background of the card also drops a sphere once awake
  card.addEventListener('click', function (e) {
    if (e.target.closest('input, button, a, iframe, .cf-turnstile')) return;
    wake(true);
  });

  // Subtle 3D tilt + predictive cursor tracking when playpen is active
  card.addEventListener('pointermove', function (e) {
    var rect = card.getBoundingClientRect();
    var nx = (e.clientX - rect.left) / rect.width - 0.5;
    var ny = (e.clientY - rect.top) / rect.height - 0.5;
    state.targetX = nx;
    state.targetY = ny;
    if (state.playpen && !reducedMotion) {
      card.style.setProperty('--tilt-x', (-ny * 4.5).toFixed(2) + 'deg');
      card.style.setProperty('--tilt-y', (nx * 4.5).toFixed(2) + 'deg');
    }
  });

  card.addEventListener('pointerleave', function () {
    card.style.setProperty('--tilt-x', '0deg');
    card.style.setProperty('--tilt-y', '0deg');
  });

  // When the user focuses the email input, the baby reacts quietly
  if (emailInput) {
    emailInput.addEventListener('focus', function () {
      if (state.awake) {
        state.error = 0;
        typeLine('packet detected. prediction_error -> 0.000');
      }
    });
  }

  // Subtle one-time playful micro-poke on first Subscribe hover when awake (never blocks clicking)
  if (submitBtn) {
    submitBtn.addEventListener('pointerenter', function () {
      if (state.awake && !state.pokedBtn) {
        state.pokedBtn = true;
        pokeButton();
      }
    });
  }

  // Auto-awaken quietly once per session after the reader scrolls down to the newsletter card
  var autoTimer = 0;
  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        state.visible = entry.isIntersecting;
        if (entry.isIntersecting) {
          resize();
          if (state.awake && !reducedMotion && !state.rafId) {
            state.lastTime = performance.now();
            state.rafId = requestAnimationFrame(loop);
          } else if (!state.awake && !reducedMotion) {
            var alreadySeen = false;
            try {
              alreadySeen = sessionStorage.getItem('eek-baby-seen') === '1';
            } catch (e) {}
            if (!alreadySeen) {
              autoTimer = setTimeout(function () {
                if (state.visible && !state.awake) {
                  try {
                    sessionStorage.setItem('eek-baby-seen', '1');
                  } catch (e) {}
                  wake(false);
                }
              }, 1600);
            }
          }
        } else {
          if (autoTimer) {
            clearTimeout(autoTimer);
            autoTimer = 0;
          }
          if (state.rafId) {
            cancelAnimationFrame(state.rafId);
            state.rafId = 0;
          }
        }
      });
    },
    { threshold: 0.35 }
  );

  observer.observe(card);
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && state.visible && state.awake && !reducedMotion && !state.rafId) {
      state.lastTime = performance.now();
      state.rafId = requestAnimationFrame(loop);
    }
  });
})();
