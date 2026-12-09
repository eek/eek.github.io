---
title: Confirm subscription
layout: page
permalink: /newsletter/confirm/
noindex: true
---

<div class="newsletter-flow" id="confirm-box" role="status" aria-live="polite">
  <p>Confirming your subscription...</p>
</div>

<script>
(function () {
  var box = document.getElementById('confirm-box');
  var hash = window.location.hash.replace(/^#/, '');
  var params = new URLSearchParams(hash);
  var token = params.get('t') || '';
  if (hash && window.history && window.history.replaceState) {
    window.history.replaceState(null, '', window.location.pathname);
  }

  var apiBase = (location.hostname === '127.0.0.1' || location.hostname === 'localhost')
    ? 'http://127.0.0.1:8788'
    : '';

  if (!token) {
    box.innerHTML = '<p><strong>Missing confirmation token.</strong></p><p>Open the link directly from your confirmation email, or sign up again at the bottom of any post.</p><p><a href="/">Back to eek.ro &raquo;</a></p>';
    return;
  }

  fetch(apiBase + '/api/confirm', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ token: token }),
  })
    .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
    .then(function (res) {
      if (res.ok && res.data && res.data.ok) {
        box.innerHTML =
          '<p><strong>You\'re subscribed!</strong></p>' +
          '<p>Thanks for confirming. I\'ll only write when a new technical note, experiment, or sci-fi part goes live.</p>' +
          '<p><a href="/sci-fi/">Browse Sci-Fi &raquo;</a> &middot; <a href="/">Home &raquo;</a></p>';
      } else {
        box.innerHTML =
          '<p><strong>This confirmation link has expired or was already used.</strong></p>' +
          '<p>Links stay valid for 48 hours. If you still want to join, just submit your email again on any post.</p>' +
          '<p><a href="/">Back to eek.ro &raquo;</a></p>';
      }
    })
    .catch(function () {
      box.innerHTML = '<p><strong>Could not reach the server.</strong> Please refresh this page in a moment to try again.</p>';
    });
})();
</script>
