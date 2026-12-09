(function () {
  'use strict';

  var dataEl = document.getElementById('eek-tech-notes-data');
  var postBody = document.querySelector('.post-body');
  var host = document.getElementById('tn-popover-host');
  var toggleInput = document.getElementById('tn-toggle-input');
  if (!dataEl || !postBody || !host || !toggleInput) return;

  var notes;
  try {
    notes = JSON.parse(dataEl.textContent || '[]');
  } catch (e) {
    return;
  }
  if (!Array.isArray(notes) || notes.length === 0) return;

  var barHint = document.querySelector('[data-tn-hint]');
  var outroText = document.querySelector('[data-tn-outro-text]');
  var outroBtn = document.querySelector('[data-tn-outro-btn]');
  var dockFab = document.querySelector('[data-tn-fab]');
  var dockStepper = document.querySelector('[data-tn-stepper]');
  var dockStatus = document.querySelector('[data-tn-dock-status]');
  var dockPrev = document.querySelector('[data-tn-prev]');
  var dockNext = document.querySelector('[data-tn-next]');
  var dockOff = document.querySelector('[data-tn-off]');

  var supportsSwitch = 'switch' in HTMLInputElement.prototype;
  var supportsPopover = Object.prototype.hasOwnProperty.call(HTMLElement.prototype, 'popover');
  var supportsAnchor = window.CSS && CSS.supports && CSS.supports('position-area: block-start');
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Apply fallback switch styling & ARIA role when native <input type="checkbox" switch> is absent
  if (!supportsSwitch) {
    toggleInput.classList.add('tn-switch-fallback');
    toggleInput.setAttribute('role', 'switch');
  }

  // Conditionally load popover polyfill ONLY when native popover is unsupported
  if (!supportsPopover) {
    var s = document.createElement('script');
    s.type = 'module';
    s.src = 'https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js';
    document.head.appendChild(s);
  }

  var state = {
    enabled: false,
    activeIndex: -1,
    anchors: [],
    cards: [],
    hoverTimer: 0,
    closeTimer: 0,
    pinnedCard: null
  };

  function normalizeQuotes(str) {
    return str.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"');
  }

  function findTextMatch(root, phrase, targetOccurrence) {
    var needle = normalizeQuotes(phrase);
    var seen = 0;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        var parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (parent.closest('script, style, code, pre, a, button, .tn-anchor')) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    var node;
    while ((node = walker.nextNode())) {
      var hay = normalizeQuotes(node.nodeValue);
      var from = 0;
      while (true) {
        var idx = hay.indexOf(needle, from);
        if (idx === -1) break;
        seen += 1;
        if (seen === targetOccurrence) {
          return { node: node, start: idx, length: phrase.length };
        }
        from = idx + needle.length;
      }
    }
    return null;
  }

  function positionFallbackCard(card, trigger) {
    if (supportsAnchor || window.innerWidth <= 640) {
      card.classList.remove('tn-card-js-pos');
      card.style.left = '';
      card.style.top = '';
      return;
    }

    var rect = trigger.getBoundingClientRect();
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var pad = 12;

    card.classList.add('tn-card-js-pos');
    var cardW = Math.min(408, vw - pad * 2);
    var cardH = card.offsetHeight || 220;

    var left = rect.left + rect.width / 2 - cardW / 2;
    left = Math.max(pad, Math.min(left, vw - cardW - pad));

    var top = rect.top - cardH - 10;
    if (top < pad) {
      top = rect.bottom + 10;
    }
    if (top + cardH > vh - pad) {
      top = Math.max(pad, vh - cardH - pad);
    }

    card.style.left = Math.round(left) + 'px';
    card.style.top = Math.round(top) + 'px';
  }

  function closeAllCards(exceptCard) {
    state.cards.forEach(function (card) {
      if (card === exceptCard) return;
      try {
        if (card.matches(':popover-open')) {
          card.hidePopover();
        }
      } catch (e) {}
    });
  }

  function openNote(idx, opts) {
    var options = opts || {};
    var anchor = state.anchors[idx];
    var card = state.cards[idx];
    if (!anchor || !card) return;

    if (state.hoverTimer) {
      clearTimeout(state.hoverTimer);
      state.hoverTimer = 0;
    }
    if (state.closeTimer) {
      clearTimeout(state.closeTimer);
      state.closeTimer = 0;
    }

    state.activeIndex = idx;
    updateDockStatus();

    if (options.scroll) {
      anchor.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'center'
      });
    }

    var showCard = function () {
      closeAllCards(card);
      state.pinnedCard = options.pin ? card : null;
      try {
        if (!card.matches(':popover-open')) {
          card.showPopover({ source: anchor });
        }
      } catch (e) {
        try {
          if (!card.matches(':popover-open')) {
            card.showPopover();
          }
        } catch (err) {}
      }
      positionFallbackCard(card, anchor);
    };

    if (options.scroll && !reducedMotion) {
      setTimeout(showCard, 280);
    } else {
      showCard();
    }
  }

  function stepNote(delta) {
    var total = state.anchors.length;
    if (!total) return;
    var next;
    if (state.activeIndex < 0) {
      next = delta > 0 ? 0 : total - 1;
    } else {
      next = (state.activeIndex + delta + total) % total;
    }
    openNote(next, { scroll: true, pin: true });
  }

  function updateDockStatus() {
    if (!dockStatus) return;
    var total = state.anchors.length;
    if (state.activeIndex >= 0) {
      dockStatus.textContent = (state.activeIndex + 1) + ' / ' + total;
    } else {
      dockStatus.textContent = total + ' notes';
    }
  }

  function buildCard(note, idx, total) {
    var cardId = 'tn-card-' + note.id;
    var card = document.createElement('div');
    card.id = cardId;
    card.className = 'tn-card';
    card.setAttribute('popover', 'auto');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', note.title || 'Technical note');
    card.setAttribute('data-cat', note.category || 'tech');
    card.setAttribute('data-note-index', String(idx));

    var head = document.createElement('div');
    head.className = 'tn-card-head';

    var meta = document.createElement('div');
    meta.className = 'tn-card-meta';

    var badge = document.createElement('span');
    badge.className = 'tn-badge';
    badge.textContent = note.tag || 'NOTE';

    var num = document.createElement('span');
    num.className = 'tn-idx';
    num.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');

    meta.appendChild(badge);
    meta.appendChild(num);

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'tn-close';
    closeBtn.setAttribute('aria-label', 'Close note');
    closeBtn.textContent = '\u00d7';
    closeBtn.addEventListener('click', function () {
      state.pinnedCard = null;
      try {
        card.hidePopover();
      } catch (e) {}
      var trigger = state.anchors[idx];
      if (trigger) trigger.focus();
    });

    head.appendChild(meta);
    head.appendChild(closeBtn);

    var title = document.createElement('p');
    title.className = 'tn-card-title';
    title.textContent = note.title || '';

    var body = document.createElement('p');
    body.className = 'tn-card-body';
    body.textContent = note.body || '';

    card.appendChild(head);
    card.appendChild(title);
    card.appendChild(body);

    if (note.quote) {
      var quote = document.createElement('blockquote');
      quote.className = 'tn-card-quote';
      quote.textContent = note.quote;
      card.appendChild(quote);
    }

    if (Array.isArray(note.links) && note.links.length > 0) {
      var linksRow = document.createElement('div');
      linksRow.className = 'tn-card-links';
      note.links.forEach(function (linkItem) {
        if (!linkItem || !linkItem.url || !linkItem.label) return;
        if (!/^https?:\/\//i.test(linkItem.url)) return;
        var a = document.createElement('a');
        a.className = 'tn-card-link';
        a.href = linkItem.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = linkItem.label + ' \u2197';
        linksRow.appendChild(a);
      });
      if (linksRow.childNodes.length > 0) {
        card.appendChild(linksRow);
      }
    }

    var foot = document.createElement('div');
    foot.className = 'tn-card-foot';

    var src = document.createElement('span');
    src.className = 'tn-card-source';
    src.textContent = note.source || (Array.isArray(note.links) && note.links.length > 0 ? 'Sources linked above' : '');

    var nav = document.createElement('div');
    nav.className = 'tn-card-nav';

    var prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'tn-card-step';
    prevBtn.setAttribute('aria-label', 'Previous note');
    prevBtn.textContent = '\u2039';
    prevBtn.addEventListener('click', function () {
      stepNote(-1);
    });

    var nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'tn-card-step';
    nextBtn.setAttribute('aria-label', 'Next note');
    nextBtn.textContent = '\u203a';
    nextBtn.addEventListener('click', function () {
      stepNote(1);
    });

    nav.appendChild(prevBtn);
    nav.appendChild(nextBtn);
    foot.appendChild(src);
    foot.appendChild(nav);
    card.appendChild(foot);

    // WCAG 1.4.13 Hoverable: keep preview card open while pointer rests inside it
    if (canHover) {
      card.addEventListener('pointerenter', function () {
        if (state.closeTimer) {
          clearTimeout(state.closeTimer);
          state.closeTimer = 0;
        }
      });
      card.addEventListener('pointerleave', function () {
        if (state.pinnedCard === card) return;
        state.closeTimer = setTimeout(function () {
          try {
            if (card.matches(':popover-open')) card.hidePopover();
          } catch (e) {}
        }, 180);
      });
    }

    return card;
  }

  function mountNotes() {
    host.textContent = '';
    state.anchors = [];
    state.cards = [];

    var mountedItems = [];
    notes.forEach(function (note) {
      var m = findTextMatch(postBody, note.match, note.occurrence || 1);
      if (!m) return;

      var idx = mountedItems.length;
      var cardId = 'tn-card-' + note.id;
      var anchorToken = '--tn-a-' + idx;

      var range = document.createRange();
      range.setStart(m.node, m.start);
      range.setEnd(m.node, m.start + m.length);

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tn-anchor';
      btn.setAttribute('data-cat', note.category || 'tech');
      btn.setAttribute('data-num', String(idx + 1));
      btn.setAttribute('data-note-index', String(idx));
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', cardId);
      btn.style.anchorName = anchorToken;

      range.surroundContents(btn);
      mountedItems.push({ note: note, btn: btn, idx: idx, anchorToken: anchorToken });
    });

    var total = mountedItems.length;
    mountedItems.forEach(function (item) {
      var idx = item.idx;
      var btn = item.btn;
      var card = buildCard(item.note, idx, total);
      card.style.positionAnchor = item.anchorToken;
      host.appendChild(card);

      // Snapshot pinned state before native popover="auto" light-dismiss runs on pointerdown
      btn.addEventListener('pointerdown', function () {
        try {
          btn._wasPinnedOpen = state.pinnedCard === card && card.matches(':popover-open');
        } catch (err) {
          btn._wasPinnedOpen = false;
        }
      });

      // Click / tap / Enter reliably opens & pins this note (switching cleanly from any other open note)
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var wasPinned = Boolean(btn._wasPinnedOpen);
        btn._wasPinnedOpen = false;
        if (wasPinned) {
          state.pinnedCard = null;
          try {
            if (card.matches(':popover-open')) card.hidePopover();
          } catch (err) {}
          return;
        }
        openNote(idx, { scroll: false, pin: true });
      });

      // Desktop mouse hover preview (never fires on touch devices; clicking pins it open)
      if (canHover) {
        btn.addEventListener('pointerenter', function (e) {
          if (e.pointerType && e.pointerType !== 'mouse') return;
          if (state.closeTimer) {
            clearTimeout(state.closeTimer);
            state.closeTimer = 0;
          }
          if (state.pinnedCard && state.pinnedCard !== card) {
            return;
          }
          if (state.hoverTimer) clearTimeout(state.hoverTimer);
          var anyOpen = state.cards.some(function (c) {
            try {
              return c.matches(':popover-open');
            } catch (err) {
              return false;
            }
          });
          var delay = anyOpen ? 0 : 140;
          state.hoverTimer = setTimeout(function () {
            openNote(idx, { scroll: false, pin: false });
          }, delay);
        });

        btn.addEventListener('pointerleave', function (e) {
          if (e.pointerType && e.pointerType !== 'mouse') return;
          if (state.hoverTimer) {
            clearTimeout(state.hoverTimer);
            state.hoverTimer = 0;
          }
          if (state.pinnedCard === card) return;
          state.closeTimer = setTimeout(function () {
            try {
              if (card.matches(':popover-open')) card.hidePopover();
            } catch (err) {}
          }, 180);
        });
      }

      state.anchors.push(btn);
      state.cards.push(card);
    });
  }

  function unmountNotes() {
    if (state.hoverTimer) clearTimeout(state.hoverTimer);
    if (state.closeTimer) clearTimeout(state.closeTimer);
    state.pinnedCard = null;
    state.activeIndex = -1;
    closeAllCards(null);

    state.anchors.forEach(function (btn) {
      var parent = btn.parentNode;
      if (!parent) return;
      var text = document.createTextNode(btn.textContent || '');
      parent.replaceChild(text, btn);
      parent.normalize();
    });

    host.textContent = '';
    state.anchors = [];
    state.cards = [];
  }

  function syncUI() {
    toggleInput.checked = state.enabled;
    if (!supportsSwitch) {
      toggleInput.setAttribute('aria-checked', state.enabled ? 'true' : 'false');
    }
    postBody.classList.toggle('tn-active', state.enabled);

    if (barHint) {
      barHint.textContent = state.enabled
        ? (canHover ? 'Hover or click highlighted terms' : 'Tap any highlighted term')
        : 'Off by default for a clean read';
    }

    if (outroText && outroBtn) {
      if (state.enabled) {
        outroText.textContent =
          'Tech Notes are on (' + notes.length + ' annotations). Step through them with the corner control or switch them back off.';
        outroBtn.textContent = 'Turn off Tech Notes';
        outroBtn.setAttribute('data-active', 'true');
      } else {
        outroText.textContent =
          'Want to see which hardware, papers, and attacks are real vs. sci-fi? Turn on Tech Notes to inspect ' +
          notes.length +
          ' annotations.';
        outroBtn.textContent = 'Turn on Tech Notes';
        outroBtn.setAttribute('data-active', 'false');
      }
    }

    if (dockFab) dockFab.hidden = state.enabled;
    if (dockStepper) dockStepper.hidden = !state.enabled;
    updateDockStatus();
  }

  function setEnabled(next, opts) {
    var options = opts || {};
    if (next === state.enabled) return;
    state.enabled = next;

    if (next) {
      mountNotes();
    } else {
      unmountNotes();
    }
    syncUI();

    if (typeof window.gtag === 'function') {
      try {
        window.gtag('event', 'tech_notes_toggle', {
          enabled: next ? 'on' : 'off',
          source: options.source || 'bar'
        });
      } catch (e) {}
    }
  }

  // Capture-phase toggle listener keeps aria-expanded in sync for all popovers (Modern Web Guidance)
  document.addEventListener(
    'toggle',
    function (evt) {
      var target = evt.target;
      if (!target || !target.classList || !target.classList.contains('tn-card')) return;
      var idx = Number(target.getAttribute('data-note-index'));
      var trigger = state.anchors[idx];
      var isOpen = evt.newState === 'open';
      if (trigger) {
        trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        if (isOpen) {
          state.activeIndex = idx;
          updateDockStatus();
          positionFallbackCard(target, trigger);
        } else if (state.pinnedCard === target) {
          state.pinnedCard = null;
        }
      }
    },
    true
  );

  toggleInput.addEventListener('change', function () {
    setEnabled(toggleInput.checked, { source: 'bar' });
  });

  if (outroBtn) {
    outroBtn.addEventListener('click', function () {
      setEnabled(!state.enabled, { source: 'outro' });
    });
  }

  if (dockFab) {
    dockFab.addEventListener('click', function () {
      setEnabled(true, { source: 'fab' });
    });
  }

  if (dockPrev) {
    dockPrev.addEventListener('click', function () {
      stepNote(-1);
    });
  }

  if (dockNext) {
    dockNext.addEventListener('click', function () {
      stepNote(1);
    });
  }

  if (dockOff) {
    dockOff.addEventListener('click', function () {
      setEnabled(false, { source: 'dock' });
    });
  }

  // Recompute fallback placement on resize when a card is open
  window.addEventListener('resize', function () {
    if (!state.enabled || state.activeIndex < 0) return;
    var card = state.cards[state.activeIndex];
    var trigger = state.anchors[state.activeIndex];
    if (!card || !trigger) return;
    try {
      if (card.matches(':popover-open')) {
        positionFallbackCard(card, trigger);
      }
    } catch (e) {}
  });

  // Initialize cleanly OFF unless ?notes=1 is explicitly in the URL
  syncUI();
  try {
    var params = new URLSearchParams(window.location.search);
    if (params.get('notes') === '1' || params.get('notes') === 'on') {
      setEnabled(true, { source: 'url' });
    }
  } catch (e) {}
})();
