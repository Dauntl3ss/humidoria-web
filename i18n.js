// Czech for Czech and Slovak browsers, English for everyone else; ?lang=cs or ?lang=en overrides it.
// Short texts: elements carry both, data-cs and data-en. Long pages: one block per language, data-lang.
(function () {
  var asked = (location.search.match(/[?&]lang=(cs|en)\b/) || [])[1];
  var language = asked || (/^(cs|sk)\b/i.test(navigator.language || '') ? 'cs' : 'en');
  document.documentElement.lang = language;
  window.humidoriaLanguage = language;
  document.querySelectorAll('[data-cs]').forEach(function (element) {
    element.textContent = element.getAttribute('data-' + language);
  });
  document.querySelectorAll('[data-lang]').forEach(function (element) {
    element.hidden = element.getAttribute('data-lang') !== language;
  });
  var title = document.querySelector('meta[name="title-' + language + '"]');
  if (title) document.title = title.content;
})();
