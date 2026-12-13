/* NRRS shared API helper (demo: no auth, fixed demo identities live on the server). */
(function () {
  var API_BASE = 'https://oracleapex.com/ords/abobakr/nrrs';
  var TIMEOUT_MS = 20000; // free hosting can be slow (once 8.7 s)

  function friendly(status, body) {
    if (body && body.error) return body.error;
    if (status === 400) return 'Invalid request.';
    if (status === 404) return 'Not found.';
    if (status === 409) return 'This action is not allowed in the current state (already taken / already processed).';
    return 'Server error (' + status + '). Please try again.';
  }

  async function request(method, path, body) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS);
    var opts = { method: method, signal: ctrl.signal, headers: {} };
    if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
    var res;
    try {
      res = await fetch(API_BASE + path, opts);
    } catch (e) {
      var msg = e.name === 'AbortError'
        ? 'The server took too long to respond. Please try again.'
        : 'Cannot reach the server. Check your internet connection and try again.';
      var err = new Error(msg); err.status = 0; throw err;
    } finally { clearTimeout(timer); }
    var data = null;
    try { data = await res.json(); } catch (e) { /* empty body */ }
    if (!res.ok) { var er = new Error(friendly(res.status, data)); er.status = res.status; throw er; }
    return data;
  }

  // Reads every page of a collection. Asks for up to 1000 rows per request (verified on /seats: one request
  // instead of two). If the server ignored the limit, it keeps paging, 4 pages at a time.
  async function getAll(path) {
    var sep = path.indexOf('?') >= 0 ? '&' : '?';
    var base = /[?&]limit=/.test(path) ? path : path + sep + 'limit=1000';
    var first = await request('GET', base);
    var all = (first.items || []).slice();
    if (!first.hasMore) return all;
    var step = first.limit || all.length || 25;
    var offset = step, done = false;
    while (!done) {
      var offs = [offset, offset + step, offset + 2 * step, offset + 3 * step];
      var pages = await Promise.all(offs.map(function (o) { return request('GET', base + '&offset=' + o); }));
      for (var i = 0; i < pages.length; i++) {
        all.push.apply(all, pages[i].items || []);
        if (!pages[i].hasMore) { done = true; break; }
      }
      offset += 4 * step;
    }
    return all;
  }

  var items = function (json) { return (json && json.items) || []; };

  // ---- formatting ----
  var fmtTime = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
  var fmtDate = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
  var fmtDateTime = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric',
                                                      hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
  function safe(f, v) { if (!v) return '—'; var d = new Date(v); return isNaN(d) ? '—' : f.format(d); }

  // ---- role (demo only, no login) ----
  var ROLES = ['Citizen', 'Employee', 'Admin'];
  function getRole() { try { var r = localStorage.getItem('nrrs_role'); return ROLES.indexOf(r) >= 0 ? r : 'Citizen'; } catch (e) { return 'Citizen'; } }
  function setRole(r) { try { localStorage.setItem('nrrs_role', r); } catch (e) {} }

  // ---- tiny UI helpers for loading / error states ----
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  var ui = {
    esc: esc,
    loading: function (el, text) {
      el.innerHTML = '<div class="flex items-center gap-gutter-sm p-gutter-lg text-light-on-surface-variant text-body-md">' +
        '<span class="material-symbols-outlined animate-spin">progress_activity</span><span>' + esc(text || 'Loading…') + '</span></div>';
    },
    error: function (el, message, retry) {
      el.innerHTML = '<div class="p-gutter-lg rounded-md bg-light-error-container text-light-on-error-container text-body-md flex flex-wrap items-center gap-gutter-md">' +
        '<span class="material-symbols-outlined">error</span><span>' + esc(message) + '</span>' +
        (retry ? '<button type="button" class="nrrs-retry px-gutter-md py-gutter-xs rounded border border-light-error text-light-error text-label-md">Try again</button>' : '') + '</div>';
      if (retry) el.querySelector('.nrrs-retry').addEventListener('click', retry);
    }
  };

  window.NRRS = {
    API_BASE: API_BASE, ROLES: ROLES, ui: ui, items: items,
    getRole: getRole, setRole: setRole,
    get: function (p) { return request('GET', p); },
    getAll: getAll,
    post: function (p, b) { return request('POST', p, b); },
    fmt: {
      time: function (v) { return safe(fmtTime, v); },
      date: function (v) { return safe(fmtDate, v); },
      dateTime: function (v) { return safe(fmtDateTime, v); },
      egp: function (n) { return (n === null || n === undefined) ? '—' : Number(n).toLocaleString('en-US') + ' EGP'; }
    },
    api: {
      stations: function () { return request('GET', '/stations'); },
      trips: function () { return request('GET', '/trips'); },
      tripStops: function (id) { return request('GET', '/trips/' + id + '/stops'); },
      seats: function (id, from, to) { return request('GET', '/trips/' + id + '/seats/' + from + '/' + to); },
      fare: function (id, from, to) { return request('GET', '/trips/' + id + '/fare/' + from + '/' + to); },
      dashboard: function () { return request('GET', '/dashboard'); },
      reports: function () { return request('GET', '/reports'); },
      bookings: function (userId) {
        return request('GET', '/bookings' + (userId ? '?q=' + encodeURIComponent(JSON.stringify({ user_id: userId })) : ''));
      },
      createBooking: function (b) { return request('POST', '/bookings', b); },
      confirmBooking: function (id) { return request('POST', '/bookings/' + id + '/confirm'); },
      cancelBooking: function (id) { return request('POST', '/bookings/' + id + '/cancel'); }
    }
  };
})();
