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
