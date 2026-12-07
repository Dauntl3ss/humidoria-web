// Czech for Czech and Slovak browsers, English for everyone else.
// Elements carry both texts: data-cs and data-en.
(function () {
  var language = /^(cs|sk)\b/i.test(navigator.language || '') ? 'cs' : 'en';
  document.documentElement.lang = language;
  window.humidoriaLanguage = language;
  document.querySelectorAll('[data-cs]').forEach(function (element) {
    element.textContent = element.getAttribute('data-' + language);
  });
  var title = document.querySelector('meta[name="title-' + language + '"]');
  if (title) document.title = title.content;
})();
