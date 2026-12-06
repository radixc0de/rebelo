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

/* Hero card: service photo spotlight */
(function () {
  'use strict';

  var card = document.querySelector('.c-hero-card');
  var media = document.querySelector('.c-hero-media');
  if (!card || !media) return;

  var imgs = Array.prototype.slice.call(media.querySelectorAll('.c-hero-img'));
  var links = Array.prototype.slice.call(card.querySelectorAll('.c-role-list a[data-role]'));
  if (imgs.length < 2) return;

  var roles = imgs.map(function (img) {
    return img.getAttribute('data-role-img') || '';
  });

  var reduce = false;
  try {
    reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  var current = 0;
  var timer = null;
  var hovered = false;
  var focused = false;
  var visible = true;

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
    }, { threshold: 0.1 }).observe(card);
  }

  function activate(role) {
    var index = roles.indexOf(role);
    if (index === -1) return;
    current = index;
    imgs.forEach(function (img, i) {
      img.classList.toggle('is-active', i === index);
    });
    links.forEach(function (link) {
      link.classList.toggle('is-active', link.getAttribute('data-role') === role);
    });
  }

  function paused() {
    return hovered || focused || document.hidden || !visible;
  }

  function next() {
    if (paused()) return;
    activate(roles[(current + 1) % roles.length]);
  }

  function start() {
    if (reduce || timer) return;
    timer = window.setInterval(next, 4000);
  }

  function stop() {
    if (timer) {
      window.clearInterval(timer);
      timer = null;
    }
  }

  links.forEach(function (link) {
    var role = link.getAttribute('data-role');
    link.addEventListener('mouseenter', function () { activate(role); });
    link.addEventListener('focus', function () {
      focused = true;
      activate(role);
    });
    link.addEventListener('blur', function () { focused = false; });
  });

  card.addEventListener('mouseenter', function () { hovered = true; });
  card.addEventListener('mouseleave', function () { hovered = false; });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else start();
  });

  activate(roles[0]);
  start();
})();
