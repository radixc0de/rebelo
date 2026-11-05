(function() {
  var params = new URLSearchParams(window.location.search);
  var urlLang = params.get('lang');
  var supported = ['ar', 'en'];
  var pageLang = document.documentElement.lang;
  var lang = (urlLang && supported.indexOf(urlLang) !== -1) ? urlLang :
             (supported.indexOf(pageLang) !== -1) ? pageLang : 'ar';
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
})();