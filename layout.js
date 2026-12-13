/* NRRS shared header with role dropdown. Needs theme.js + api.js loaded first.
   Usage: <div id="app-header"></div> then NRRS.renderHeader('page-key') */
(function () {
  // ready:false = page not built yet (shown disabled)
  var NAV = {
    Citizen:  [{ key: 'search',   label: 'Search trips', href: 'index.html', ready: true },
               { key: 'mybooks',  label: 'My bookings',  href: 'my-bookings.html', ready: false }],
    Employee: [{ key: 'bookings', label: 'Bookings',     href: 'bookings.html', ready: false }],
    Admin:    [{ key: 'dashboard',label: 'Dashboard',    href: 'dashboard.html', ready: false },
               { key: 'stations', label: 'Stations',     href: 'stations.html', ready: false },
               { key: 'trips',    label: 'Trips',        href: 'trips.html', ready: false }]
  };
  var BASE = 'inline-flex items-center px-gutter-md py-gutter-sm rounded font-label text-label-lg transition-colors duration-state-change ';

  function link(i, active) {
    if (!i.ready) return '<span title="Coming soon" class="' + BASE + 'text-light-outline cursor-not-allowed">' + i.label + '</span>';
    var cls = i.key === active ? 'bg-light-secondary-container text-light-on-secondary-container'
                               : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low';
    return '<a href="' + i.href + '" class="' + BASE + cls + '"' + (i.key === active ? ' aria-current="page"' : '') + '>' + i.label + '</a>';
  }

  NRRS.renderHeader = function (active) {
    var host = document.getElementById('app-header');
    var role = NRRS.getRole();
    function draw() {
      role = NRRS.getRole();
      var links = NAV[role].map(function (i) { return link(i, active); }).join('');
      var opts = NRRS.ROLES.map(function (r) { return '<option value="' + r + '"' + (r === role ? ' selected' : '') + '>' + r + '</option>'; }).join('');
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
            '<div class="relative flex items-center"><span class="material-symbols-outlined text-title-md text-light-on-surface-variant absolute left-2.5 pointer-events-none">badge</span>' +
            '<select id="role-select" aria-label="Select user role" class="pl-9 pr-8 py-gutter-xs rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-lg cursor-pointer">' + opts + '</select></div>' +
            '<button id="nav-toggle" type="button" aria-label="Toggle navigation menu" class="md:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant"><span class="material-symbols-outlined">menu</span></button>' +
          '</div>' +
        '</div>' +
        '<nav id="mobile-nav" hidden class="md:hidden border-t border-light-outline-variant px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs">' + links + '</nav>' +
        '</header>';
      document.getElementById('nav-toggle').addEventListener('click', function () {
        document.getElementById('mobile-nav').toggleAttribute('hidden');
      });
      document.getElementById('role-select').addEventListener('change', function (e) {
        NRRS.setRole(e.target.value);
        draw();
        document.dispatchEvent(new CustomEvent('nrrs:rolechange', { detail: { role: e.target.value } }));
      });
    }
    draw();
  };
})();
