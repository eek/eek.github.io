---
title: Unsubscribe
layout: page
permalink: /newsletter/unsubscribe/
noindex: true
---

<div class="newsletter-flow" id="unsub-box" role="status" aria-live="polite">
  <p>Loading unsubscribe options...</p>
</div>

<script>
(function () {
  var box = document.getElementById('unsub-box');
  var hash = window.location.hash.replace(/^#/, '');
  var params = new URLSearchParams(hash);
  var token = params.get('t') || '';

  var apiBase = (location.hostname === '127.0.0.1' || location.hostname === 'localhost')
    ? 'http://127.0.0.1:8788'
    : '';

  if (!token) {
    box.innerHTML = '<p><strong>No unsubscribe token found.</strong></p><p>Use the unsubscribe link from the footer of any newsletter email, or write to <a href="mailto:hello@eek.ro">hello@eek.ro</a>.</p>';
    return;
  }

  box.innerHTML =
    '<p>Click below to permanently delete your email address from the eek.ro newsletter list.</p>' +
    '<p><button type="button" id="unsub-confirm-btn" class="copy-btn">Unsubscribe me</button></p>';

  var btn = document.getElementById('unsub-confirm-btn');
  btn.addEventListener('click', function () {
    btn.disabled = true;
    btn.textContent = 'Unsubscribing...';
    fetch(apiBase + '/api/unsubscribe-confirm', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: token }),
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
      .then(function (res) {
        if (res.ok && res.data && res.data.ok) {
          if (window.history && window.history.replaceState) {
            window.history.replaceState(null, '', window.location.pathname);
          }
          box.innerHTML =
            '<p><strong>You\'ve been unsubscribed.</strong></p>' +
            '<p>Your email address has been deleted from the database. You can always re-subscribe later if you change your mind.</p>' +
            '<p><a href="/">Back to eek.ro &raquo;</a></p>';
        } else {
          box.innerHTML =
            '<p><strong>That unsubscribe link is no longer valid</strong> (you may already be unsubscribed).</p>' +
            '<p>If you still receive anything, reply to <a href="mailto:hello@eek.ro">hello@eek.ro</a> and I\'ll remove you manually.</p>';
        }
      })
      .catch(function () {
        btn.disabled = false;
        btn.textContent = 'Unsubscribe me';
      });
  });
})();
</script>
