/* NRRS shared header: signed-in user + Log out, nav per role, and the login guard.
   Needs theme.js + api.js loaded first.
   Usage: <div id="app-header"></div>, then
          if (NRRS.renderHeader('page-key')) { ...load the page data... }
   Returns false when the visitor is not allowed on this page (a redirect to login.html or a notice is shown). */
(function () {
  var NAV = {
    Citizen:  [{ key: 'search',   label: 'Search trips', href: 'index.html' },
               { key: 'mybooks',  label: 'My bookings',  href: 'my-bookings.html' }],
    Employee: [{ key: 'bookings', label: 'Bookings',     href: 'bookings.html' }],
    Admin:    [{ key: 'dashboard',label: 'Dashboard',    href: 'dashboard.html' },
               { key: 'employees',label: 'Employees',    href: 'employees.html' },
               { key: 'stations', label: 'Stations',     href: 'stations.html' },
               { key: 'trips',    label: 'Trips',        href: 'trips.html' }]
  };
  // which role may open which page key (seats.html uses the 'search' key)
  var PAGE_ROLE = { search: 'Citizen', mybooks: 'Citizen', bookings: 'Employee',
                    dashboard: 'Admin', employees: 'Admin', stations: 'Admin', trips: 'Admin' };
  var BASE = 'inline-flex items-center px-gutter-md py-gutter-sm rounded font-label text-label-lg transition-colors duration-state-change ';
  var BTN = 'inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:bg-light-surface-container-low font-label text-label-lg';
  var PRIMARY = 'inline-flex items-center px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container text-label-lg';

  function link(i, active) {
    var cls = i.key === active ? 'bg-light-secondary-container text-light-on-secondary-container'
                               : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low';
    return '<a href="' + i.href + '" class="' + BASE + cls + '"' + (i.key === active ? ' aria-current="page"' : '') + '>' + i.label + '</a>';
  }

  function logoutAndGo() { NRRS.auth.logout(); location.href = 'login.html'; }

  // Shown instead of the page when the signed-in role does not match the page.
  function showBlocked(host, s, need) {
    Array.prototype.forEach.call(document.querySelectorAll('main'), function (m) { m.style.display = 'none'; });
    var esc = NRRS.ui.esc;
    var box = document.createElement('section');
    box.id = 'nrrs-blocked';
    box.className = 'max-w-xl mx-auto px-gutter-md py-gutter-xl';
    box.innerHTML =
      '<div class="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">' +
        '<h1 class="font-headline text-headline-lg">This page is for ' + esc(need) + ' accounts</h1>' +
        '<p class="text-body-md text-light-on-surface-variant">You are signed in as <b dir="auto">' + esc(s.name || s.username) + '</b> (' + esc(s.role) +
        '). Open a page for your account, or sign in with a different one.</p>' +
        '<div class="flex flex-wrap gap-gutter-sm">' +
          '<a href="' + esc(NRRS.auth.home(s.role)) + '" class="' + PRIMARY + '">Go to my page</a>' +
          '<button id="switch-acct" type="button" class="' + BTN + '">Sign in as someone else</button>' +
        '</div></div>';
    host.insertAdjacentElement('afterend', box);
    document.getElementById('switch-acct').addEventListener('click', logoutAndGo);
  }

  NRRS.renderHeader = function (active) {
    var host = document.getElementById('app-header');
    var s = NRRS.auth.session();
    if (!s) { NRRS.auth.requireLogin(); return false; }
    var need = PAGE_ROLE[active];
    var allowed = !need || need === s.role;
    var links = NAV[s.role].map(function (i) { return link(i, active); }).join('');
    var esc = NRRS.ui.esc;

    host.innerHTML =
      '<header class="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">' +
      '<div class="max-w-7xl mx-auto px-gutter-md sm:px-page-margin h-16 flex items-center justify-between gap-gutter-md">' +
        '<div class="flex items-center gap-gutter-xl">' +
          '<span class="flex items-center gap-gutter-sm">' +
            '<span class="inline-flex items-center justify-center w-9 h-9 rounded bg-light-primary text-light-on-primary"><span class="material-symbols-outlined text-title-lg">train</span></span>' +
            '<span class="flex flex-col"><span class="font-headline text-title-lg text-light-on-surface leading-none">NRRS</span>' +
            '<span class="font-label text-label-md text-light-on-surface-variant hidden sm:inline">Egyptian Railways</span></span></span>' +
          '<nav class="hidden md:flex items-center gap-gutter-xs" aria-label="Primary">' + links + '</nav>' +
        '</div>' +
        '<div class="flex items-center gap-gutter-sm">' +
          '<span class="hidden sm:flex flex-col items-end leading-tight">' +
            '<span dir="auto" class="font-label text-label-lg text-light-on-surface max-w-[180px] truncate">' + esc(s.name || s.username) + '</span>' +
            '<span class="font-label text-label-md text-light-on-surface-variant">' + esc(s.role) + '</span></span>' +
          '<button id="logout-btn" type="button" aria-label="Log out" class="' + BTN + '">' +
            '<span class="material-symbols-outlined text-title-md">logout</span><span class="hidden sm:inline">Log out</span></button>' +
          '<button id="nav-toggle" type="button" aria-label="Toggle navigation menu" class="md:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant"><span class="material-symbols-outlined">menu</span></button>' +
        '</div>' +
      '</div>' +
      '<nav id="mobile-nav" class="hidden flex-col md:hidden border-t border-light-outline-variant px-gutter-md py-gutter-sm gap-gutter-xs">' + links + '</nav>' +
      '</header>';

    document.getElementById('nav-toggle').addEventListener('click', function () {
      var m = document.getElementById('mobile-nav');
      m.classList.toggle('hidden'); m.classList.toggle('flex');
    });
    document.getElementById('logout-btn').addEventListener('click', logoutAndGo);

    if (!allowed) { showBlocked(host, s, need); return false; }
    return true;
  };
})();
