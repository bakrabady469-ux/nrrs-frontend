/* NRRS shared theme: tokens taken from the Stitch reference page.
   Load AFTER the Tailwind CDN script. */
(function () {
  // Fonts + icons
  var links = [
    'https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&family=Red+Hat+Mono:wght@500&family=Red+Hat+Text:wght@600;700&display=swap',
    'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block'
  ];
  links.forEach(function (href) {
    var l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = href;
    document.head.appendChild(l);
  });
  var s = document.createElement('style');
  s.textContent =
    '.material-symbols-outlined{display:inline-block;width:1em;height:1em;line-height:1!important;' +
    'overflow:hidden;white-space:nowrap;direction:ltr;vertical-align:middle}[hidden]{display:none!important}';
  document.head.appendChild(s);

  window.tailwind = window.tailwind || {};
  window.tailwind.config = {
    theme: { extend: {
      colors: {
        'status-pending': '#FEF3C7', 'on-status-pending': '#92400E', 'status-pending-border': '#F59E0B',
        'status-confirmed': '#DCFCE7', 'on-status-confirmed': '#166534', 'status-confirmed-border': '#22C55E',
        'status-cancelled': '#FEE2E2', 'on-status-cancelled': '#991B1B', 'status-cancelled-border': '#EF4444',
        'teal-accent': '#0D7C7B',
        'light-primary': '#004257', 'light-on-primary': '#FFFFFF',
        'light-primary-container': '#0E5A75', 'light-on-primary-container': '#E1F3FF',
        'light-secondary-container': '#CCE3F1', 'light-on-secondary-container': '#1D333E',
        'light-error': '#BA1A1A', 'light-error-container': '#FFDAD6', 'light-on-error-container': '#93000A',
        'light-surface': '#F8F9FC',
        'light-surface-container-lowest': '#FFFFFF', 'light-surface-container-low': '#F2F4F6',
        'light-surface-container': '#ECEEF0',
        'light-on-surface': '#191C1E', 'light-on-surface-variant': '#40484D',
        'light-outline': '#70787D', 'light-outline-variant': '#C0C8CD'
      },
      borderRadius: { sm: '4px', DEFAULT: '8px', md: '12px', lg: '16px', xl: '24px', full: '9999px' },
      spacing: { 'gutter-xs': '4px', 'gutter-sm': '8px', 'gutter-md': '16px', 'gutter-lg': '24px',
                 'gutter-xl': '32px', 'section': '48px', 'page-margin': '24px' },
      fontFamily: {
        headline: ['"Red Hat Text"', 'sans-serif'], title: ['"Instrument Sans"', 'sans-serif'],
        body: ['"Instrument Sans"', 'sans-serif'], label: ['"Instrument Sans"', 'sans-serif'],
        mono: ['"Red Hat Mono"', 'monospace']
      },
      fontSize: {
        'headline-lg': ['28px', { lineHeight: '36px', letterSpacing: '-0.25px', fontWeight: '600' }],
        'headline-md': ['22px', { lineHeight: '28px', fontWeight: '600' }],
        'title-lg': ['18px', { lineHeight: '24px', fontWeight: '600' }],
        'title-md': ['16px', { lineHeight: '24px', fontWeight: '600' }],
        'body-md': ['14px', { lineHeight: '20px', fontWeight: '400' }],
        'body-sm': ['13px', { lineHeight: '18px', fontWeight: '400' }],
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0.1px', fontWeight: '500' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.2px', fontWeight: '500' }],
        'mono-sm': ['13px', { lineHeight: '18px', fontWeight: '500' }]
      },
      transitionDuration: { 'state-change': '120ms' }
    } }
  };
})();
