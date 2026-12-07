(function () {
  var hash = location.hash.slice(1);
  var query = new URLSearchParams(location.search);
  var params = new URLSearchParams(hash);
  query.forEach(function (value, key) {
    if (key !== 'app' && !params.has(key)) params.set(key, value);
  });

  // Tokens are not left in the address bar or the browser history.
  if (location.hash || location.search) history.replaceState(null, '', location.pathname);

  // Where the app listens. Only our own scheme, or Expo Go on a local network during development:
  // anything else could hand the tokens to someone else's app.
  var DEFAULT_APP = 'humidoria://auth/callback';
  var LOCAL_EXPO = /^exp:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?\/--\/auth\/callback$/;
  var requested = query.get('app') || '';
  var app = /^humidoria:\/\/\/?auth\/callback$/.test(requested) || LOCAL_EXPO.test(requested) ? requested : DEFAULT_APP;

  var error = params.get('error_code') || params.get('error');
  var type = params.get('type');
  var hasResult = params.has('access_token') || params.has('code');
  var state = error ? 'error' : !hasResult ? 'empty' : type === 'signup' ? 'signup' : type === 'recovery' ? 'recovery' : 'done';
  document.querySelector('[data-state="' + state + '"]').hidden = false;

  var onPhone = /android|iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /macintosh/i.test(navigator.userAgent));
  if (!onPhone || state === 'empty') return;

  var appLink = app + '#' + params.toString();
  var button = document.getElementById('open-app');
  button.href = appLink;
  button.hidden = false;
  if (!error) location.href = appLink;
})();
