# humidoria.com

Static website of the Humidoria app, served by GitHub Pages.

- `index.html` (Czech), `en/index.html` (English) and `home/`: home page, designed in Lovable
  (private repo `Dauntl3ss/humidoria-living-atlas`). Do not edit by hand: change it in Lovable,
  then run `node scripts/import-lovable.mjs`, which saves the page as static files without
  Lovable's scripts, analytics and badge, and with local fonts.
- `auth/callback/`: target of the links in the app's emails (account confirmation, password reset).
  On a phone it opens the app, elsewhere it says what happened.
- `fonts/`: Cormorant Garamond and Inter (SIL Open Font License), reduced to Latin and Czech letters.

No build step, no tracking, no third-party requests.
