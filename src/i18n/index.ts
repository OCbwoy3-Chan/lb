import { i18n } from '@lingui/core';

import { messages } from './locales/en/messages';

// Hermes may lack the Intl APIs Lingui uses to format plural messages.
/* eslint-disable @typescript-eslint/no-require-imports -- Load only missing polyfills synchronously before activating Lingui. */
if (typeof Intl.getCanonicalLocales !== 'function') {
  require('@formatjs/intl-getcanonicallocales/polyfill-force.js');
}
if (typeof Intl.Locale !== 'function') {
  require('@formatjs/intl-locale/polyfill-force.js');
}
if (typeof Intl.PluralRules !== 'function') {
  require('@formatjs/intl-pluralrules/polyfill-force.js');
  require('@formatjs/intl-pluralrules/locale-data/en.js');
}
/* eslint-enable @typescript-eslint/no-require-imports */

i18n.loadAndActivate({ locale: 'en', messages });

export { i18n };
