/* NRRS shared API helper. Demo-level login: no password and no token (see NRRS.auth). */
(function () {
  var API_BASE = 'https://oracleapex.com/ords/abobakr/nrrs';
  var TIMEOUT_MS = 20000; // free hosting can be slow (once 8.7 s)

  function friendly(status, body) {
    if (body && body.error) return body.error;
    if (status === 400) return 'Invalid request.';
    if (status === 401) return 'Sign-in failed. Check your details and the selected account type.';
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

  // ---- session (demo-level login: NO password, NO token; the server trusts what the client sends) ----
  var ROLES = ['Citizen', 'Employee', 'Admin'];
  var SESSION_KEY = 'nrrs_session';
  var ROLE_MAP = { CITIZEN: 'Citizen', CUSTOMER: 'Citizen', EMPLOYEE: 'Employee', ADMIN: 'Admin' };
  var HOME = { Citizen: 'index.html', Employee: 'bookings.html', Admin: 'dashboard.html' };
  var PAGE_ROLE = { 'seats.html': 'Citizen', 'my-bookings.html': 'Citizen', 'bookings.html': 'Employee',
                    'dashboard.html': 'Admin', 'employees.html': 'Admin', 'stations.html': 'Admin', 'trips.html': 'Admin' };

  function parseSession(raw) {
    try {
      var s = JSON.parse(raw || 'null');
      if (s && Number(s.user_id) > 0 && ROLES.indexOf(s.role) >= 0) return s;
    } catch (e) {}
    return null;
  }
  function readSession() {
    var s = null;
    try { s = parseSession(localStorage.getItem(SESSION_KEY)); } catch (e) {}
    if (!s) { try { s = parseSession(sessionStorage.getItem(SESSION_KEY)); } catch (e) {} }
    return s;
  }
  function writeSession(s) {
    var raw = JSON.stringify(s);
    try { localStorage.setItem(SESSION_KEY, raw); } catch (e) {}
    try { sessionStorage.setItem(SESSION_KEY, raw); } catch (e) {} // fallback if localStorage is blocked
  }
  function clearSession() {
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
  }
  function getRole() { var s = readSession(); return s ? s.role : null; }
  function uid() { var s = readSession(); return s ? s.user_id : undefined; }
  function pageFile() { return location.pathname.split('/').pop() || 'index.html'; }

  // Only same-site page names are accepted as a return address (blocks open redirects).
  function safeNext(next, role) {
    if (next && /^[A-Za-z0-9_-]+\.html(\?[A-Za-z0-9_=&.%-]*)?$/.test(next)) {
      var f = next.split('?')[0], need = PAGE_ROLE[f];
      if (f !== 'login.html' && (!need || need === role)) return next;
    }
    return HOME[role];
  }
  function finish(r, requested) {
    var role = ROLE_MAP[String((r && r.role) || '').toUpperCase()] || requested;
    var s = { user_id: Number(r && r.user_id), role: role,
              name: String((r && (r.name || r.username)) || ''), username: String((r && r.username) || '') };
    var err;
    if (!(s.user_id > 0) || ROLES.indexOf(role) < 0) {
      err = new Error('Unexpected reply from the server. Please try again.'); err.status = 0; throw err;
    }
    writeSession(s);
    if (!readSession()) {
      err = new Error('Your browser is blocking site storage, so the sign-in could not be saved. Allow site data for this site and try again.');
      err.status = 0; throw err;
    }
    return s;
  }
  var auth = {
    session: readSession,
    login: async function (role, identifier) {
      var r = await request('POST', '/auth/login', { role: String(role).toUpperCase(), identifier: String(identifier) });
      return finish(r, role);
    },
    register: async function (fullName, username) {
      var r = await request('POST', '/auth/register', { full_name: fullName, username: username });
      return finish(r, 'Citizen');
    },
    logout: clearSession,
    home: function (role) { return HOME[role]; },
    landing: function (role, next) { return safeNext(next, role); }, // where to go after sign-in
    requireLogin: function () {
      document.documentElement.style.visibility = 'hidden';
      location.replace('login.html?next=' + encodeURIComponent(pageFile() + location.search));
    }
  };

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
    getRole: getRole, auth: auth,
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
      // user_id = the signed-in user. The server ignores it until the handlers are updated (step 5), then uses it.
      createBooking: function (b) { return request('POST', '/bookings', Object.assign({ user_id: uid() }, b)); },
      confirmBooking: function (id) { return request('POST', '/bookings/' + id + '/confirm', { user_id: uid() }); },
      cancelBooking: function (id) { return request('POST', '/bookings/' + id + '/cancel', { user_id: uid() }); }
    }
  };
})();

/* Floating link to the complaints page, for any signed-in user. */
document.addEventListener('DOMContentLoaded', function () {
  var s = window.NRRS && NRRS.auth.session();
  if (!s || /(login|complaints)\.html$/.test(location.pathname)) return;
  var a = document.createElement('a');
  a.href = 'complaints.html';
  a.textContent = s.role === 'Citizen' ? '📝 Complaints · الشكاوى' : '📝 Citizen complaints · الشكاوى';
  a.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:40;background:#004257;color:#fff;padding:12px 18px;border-radius:999px;font-size:14px;text-decoration:none;box-shadow:0 4px 14px rgba(0,0,0,.25)';
  document.body.appendChild(a);
});
