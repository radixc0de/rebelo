(function () {
  'use strict';

  var TRACKING_PARAMS = [
    'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id',
    'gclid', 'fbclid', 'ttclid', 'msclkid', 'ref'
  ];

  var params;
  try {
    params = new URLSearchParams(window.location.search);
  } catch (e) {
    params = new URLSearchParams('');
  }

  var carried = new URLSearchParams();
  TRACKING_PARAMS.forEach(function (key) {
    var value = params.get(key);
    if (value) carried.set(key, value);
  });

  var registerLinks = document.querySelectorAll('a[data-register]');

  registerLinks.forEach(function (link) {
    if (Array.from(carried.keys()).length) {
      var url = new URL(link.getAttribute('href'), window.location.href);
      carried.forEach(function (value, key) {
        url.searchParams.set(key, value);
      });
      link.setAttribute('href', url.toString());
    }

    link.addEventListener('click', function () {
      var detail = {
        role: link.getAttribute('data-role') || '',
        country: link.getAttribute('data-country') || '',
        href: link.href
      };
      try {
        window.dispatchEvent(new CustomEvent('rebelo:cta-click', { detail: detail }));
      } catch (e) {}
      if (typeof window.rebeloTrackCTA === 'function') {
        try { window.rebeloTrackCTA(detail); } catch (e) {}
      }
    });
  });
})();

/* Hero card + dynamic registration role */
(function () {
  'use strict';

  var card = document.querySelector('.c-hero-card');
  if (!card) return;

  var media = document.querySelector('.c-hero-media');
  var select = document.querySelector('[data-role-select]');
  var cardLinks = Array.prototype.slice.call(card.querySelectorAll('.c-role-list a[data-role]'));
  if (!cardLinks.length) return;

  var imgs = media ? Array.prototype.slice.call(media.querySelectorAll('.c-hero-img')) : [];
  var dynamicCtas = Array.prototype.slice.call(document.querySelectorAll('[data-dynamic-cta]'));

  var DEFAULT_ROLE = 'courier';
  var STORAGE_KEY = 'rebelo_role';
  var lang = (document.documentElement.lang || 'ar').slice(0, 2).toLowerCase();

  var roleMap = {};
  cardLinks.forEach(function (link) {
    var role = link.getAttribute('data-role');
    var labelEl = link.querySelector('span:not(.arrow)') || link.querySelector('span');
    var label = labelEl ? labelEl.textContent.trim() : role;
    roleMap[role] = {
      href: link.getAttribute('href') || '',
      label: label
    };
  });

  function isValid(role) {
    return !!(role && roleMap[role]);
  }

  function ctaLabel(role) {
    var label = roleMap[role].label;
    if (lang === 'ar') return 'سجّل ك' + label;
    return 'Register as a ' + label.toLowerCase();
  }

  function setCardRole(role) {
    imgs.forEach(function (img) {
      img.classList.toggle('is-active', img.getAttribute('data-role-img') === role);
    });
    cardLinks.forEach(function (link) {
      link.classList.toggle('is-active', link.getAttribute('data-role') === role);
    });
  }

  function saveRole(role) {
    try { window.localStorage.setItem(STORAGE_KEY, role); } catch (e) {}
  }

  function updateUrl(role) {
    try {
      var url = new URL(window.location.href);
      if (url.searchParams.get('role') !== role) {
        url.searchParams.set('role', role);
        window.history.replaceState(null, '', url.toString());
      }
    } catch (e) {}
  }

  function pulseCtas() {
    dynamicCtas.forEach(function (cta) {
      cta.classList.remove('is-updated');
      void cta.offsetWidth;
      cta.classList.add('is-updated');
      cta.addEventListener('animationend', function onEnd() {
        cta.classList.remove('is-updated');
        cta.removeEventListener('animationend', onEnd);
      });
    });
  }

  function applyRole(role, opts) {
    if (!isValid(role)) return;
    opts = opts || {};

    if (select && select.value !== role) select.value = role;

    var label = ctaLabel(role);
    var href = roleMap[role].href;

    dynamicCtas.forEach(function (cta) {
      if (cta.getAttribute('href') !== href) cta.setAttribute('href', href);
      if (cta.getAttribute('data-role') !== role) cta.setAttribute('data-role', role);
      if (cta.textContent !== label) cta.textContent = label;
    });

    setCardRole(role);

    if (opts.persist) {
      saveRole(role);
      updateUrl(role);
    }
    if (opts.pulse) pulseCtas();
    if (opts.announce) {
      try {
        window.dispatchEvent(new CustomEvent('rebelo:role-change', {
          detail: { role: role, label: roleMap[role].label, source: opts.source || '' }
        }));
      } catch (e) {}
    }
  }

  function resolveFromParams(search) {
    var role = (search.get('role') || '').toLowerCase().trim();
    var aliases = {
      courier: 'courier', delivery: 'courier', deliverer: 'courier', livreur: 'courier',
      taxi: 'taxi', driver: 'taxi', chauffeur: 'taxi',
      partner: 'partner', store: 'partner', restaurant: 'partner', merchant: 'partner',
      rental: 'rental', car: 'rental', 'car-rental': 'rental', carrental: 'rental', agency: 'rental'
    };

    if (role && aliases[role]) return aliases[role];

    var hay = [search.get('utm_content'), search.get('utm_campaign'), search.get('utm_term')]
      .filter(Boolean).join(' ').toLowerCase();

    if (hay) {
      if (/(rental|car-rental|carrental|location)/.test(hay)) return 'rental';
      if (/(partner|store|restaurant|merchant)/.test(hay)) return 'partner';
      if (/(taxi|chauffeur)/.test(hay)) return 'taxi';
      if (/(courier|delivery|deliverer|livreur)/.test(hay)) return 'courier';
    }

    if (role) {
      if (/(rental|car)/.test(role)) return 'rental';
      if (/(partner|store|restaurant)/.test(role)) return 'partner';
      if (/(taxi|driver|chauffeur)/.test(role)) return 'taxi';
      if (/(courier|delivery|livreur)/.test(role)) return 'courier';
    }

    return '';
  }

  function resolveFromReferrer() {
    try {
      var path = new URL(document.referrer).pathname.toLowerCase();
      if (path.indexOf('register-car-rental') !== -1) return 'rental';
      if (path.indexOf('register-partner') !== -1) return 'partner';
      if (path.indexOf('register-taxi') !== -1) return 'taxi';
      if (path.indexOf('register-delivery') !== -1) return 'courier';
    } catch (e) {}
    return '';
  }

  var initial = '';
  var shouldPersist = false;

  try {
    initial = resolveFromParams(new URLSearchParams(window.location.search));
  } catch (e) {}

  if (initial) {
    shouldPersist = true;
  } else {
    initial = resolveFromReferrer();
    if (initial) shouldPersist = true;
  }

  if (!initial) {
    try { initial = window.localStorage.getItem(STORAGE_KEY) || ''; } catch (e) {}
  }

  if (!isValid(initial)) initial = DEFAULT_ROLE;

  if (select) {
    select.addEventListener('change', function () {
      applyRole(select.value, { persist: true, announce: true, pulse: true, source: 'select' });
    });
  }

  cardLinks.forEach(function (link) {
    var role = link.getAttribute('data-role');
    link.addEventListener('mouseenter', function () {
      applyRole(role, { source: 'card' });
    });
    link.addEventListener('focus', function () {
      applyRole(role, { source: 'card' });
    });
  });

  Array.prototype.slice.call(document.querySelectorAll('a[data-register][data-role]')).forEach(function (link) {
    link.addEventListener('click', function () {
      var role = link.getAttribute('data-role');
      if (isValid(role)) {
        saveRole(role);
        updateUrl(role);
      }
    });
  });

  applyRole(initial, { persist: shouldPersist, source: 'init' });
})();
