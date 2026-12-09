(function () {
  'use strict';

  var CONSENT_KEY = 'eek_cookie_consent';
  var postBody = document.querySelector('article.post .post-body');
  if (!postBody || typeof IntersectionObserver !== 'function') return;

  var slug = (location.pathname || '/').replace(/^\/+|\/+$/g, '') || 'home';
  var titleEl = document.querySelector('article.post h1');
  var postTitle = titleEl ? titleEl.textContent.trim() : document.title;

  function hasConsent() {
    try {
      return localStorage.getItem(CONSENT_KEY) === 'accepted' && typeof window.gtag === 'function';
    } catch (e) {
      return false;
    }
  }

  // Track active visible-tab reading seconds (pauses when tab is backgrounded)
  var engagedMs = 0;
  var visibleSince = document.visibilityState === 'visible' ? Date.now() : 0;

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') {
      visibleSince = Date.now();
    } else if (visibleSince) {
      engagedMs += Date.now() - visibleSince;
      visibleSince = 0;
    }
  });

  function getEngagedSeconds() {
    var total = engagedMs + (visibleSince ? Date.now() - visibleSince : 0);
    return Math.max(0, Math.round(total / 1000));
  }

  // Place invisible zero-layout sentinel markers at 25%, 50%, 75%, and 100% of .post-body
  var blocks = Array.prototype.filter.call(postBody.children, function (el) {
    return el.nodeType === 1 && el.offsetHeight > 0;
  });
  if (!blocks.length) return;

  var totalHeight = blocks.reduce(function (sum, el) { return sum + el.offsetHeight; }, 0) || 1;
  var milestones = [25, 50, 75, 100];
  var sent = {};
  var pending = [];
  var completedSent = false;

  function emit(percent) {
    if (sent[percent]) return;
    if (!hasConsent()) {
      if (pending.indexOf(percent) === -1) pending.push(percent);
      return;
    }
    sent[percent] = true;
    var sec = getEngagedSeconds();
    window.gtag('event', 'article_progress', {
      post_slug: slug,
      post_title: postTitle,
      percent_read: percent,
      engaged_seconds: sec
    });
    if (percent === 100 && !completedSent && sec >= 15) {
      completedSent = true;
      window.gtag('event', 'article_complete', {
        post_slug: slug,
        post_title: postTitle,
        engaged_seconds: sec
      });
    }
  }

  // Flush any milestones reached right before/as the visitor accepted cookies
  window.addEventListener('eek:consent-accepted', function () {
    if (!pending.length) return;
    var queue = pending.slice();
    pending.length = 0;
    queue.forEach(emit);
  });

  function makeSentinel(pct) {
    var s = document.createElement('span');
    s.setAttribute('aria-hidden', 'true');
    s.dataset.readMilestone = String(pct);
    s.style.cssText = 'display:block;height:0;width:0;overflow:hidden;pointer-events:none;';
    return s;
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var pct = Number(entry.target.dataset.readMilestone);
      if (pct) {
        emit(pct);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0 });

  var cum = 0;
  var nextIdx = 0;
  for (var i = 0; i < blocks.length && nextIdx < milestones.length - 1; i++) {
    cum += blocks[i].offsetHeight;
    var ratio = (cum / totalHeight) * 100;
    while (nextIdx < milestones.length - 1 && ratio >= milestones[nextIdx]) {
      var sentinel = makeSentinel(milestones[nextIdx]);
      blocks[i].insertAdjacentElement('afterend', sentinel);
      observer.observe(sentinel);
      nextIdx += 1;
    }
  }

  // Always attach the 100% sentinel right at the end of .post-body (before Disqus/newsletter)
  var endSentinel = makeSentinel(100);
  postBody.appendChild(endSentinel);
  observer.observe(endSentinel);
})();
