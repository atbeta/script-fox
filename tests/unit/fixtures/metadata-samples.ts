export const simpleScript = `// ==UserScript==
// @name        Simple Test Script
// @namespace   https://example.com/
// @version     1.2.3
// @description A simple test userscript
// @match       https://example.com/*
// @grant       none
// ==/UserScript==

(function() {
  console.log('Hello World');
})();`;

export const multiMatchScript = `// ==UserScript==
// @name        Multi Match Script
// @namespace   test
// @version     2.0
// @match       https://site-a.com/*
// @match       https://site-b.com/*
// @match       https://site-c.com/*
// @grant       GM_getValue
// @grant       GM_setValue
// @grant       GM_xmlhttpRequest
// @connect     api.example.com
// @connect     cdn.example.com
// @run-at      document-start
// @require     https://code.jquery.com/jquery-3.6.0.min.js
// @resource    myCSS https://example.com/style.css
// @resource    myJSON https://example.com/data.json
// @noframes
// ==/UserScript==

const init = function() {
  'use strict';
  return true;
};
init();`;

export const missingBlock = `// This script has no metadata block

(function() {
  console.log('no metadata');
})();`;

export const minimalScript = `// ==UserScript==
// @name        Minimal
// @match       *://*/*
// ==/UserScript==

void 0;`;

export const malformedRunAt = `// ==UserScript==
// @name        Bad RunAt
// @match       https://example.com/*
// @run-at      document-load
// ==/UserScript==

void 0;`;

export const unknownFields = `// ==UserScript==
// @name        Unknown Fields
// @match       https://example.com/*
// @license     MIT
// @supportURL  https://github.com/example/issues
// @antifeature  ads Some ad features
// @antifeature  tracking User tracking
// ==/UserScript==

void 0;`;

export const scriptWithIncludeExclude = `// ==UserScript==
// @name        Include Exclude
// @version     1.0
// @include     https://example.com/*
// @include     https://example.org/*
// @exclude     https://example.com/admin/*
// @exclude     https://example.com/private/*
// ==/UserScript==

void 0;`;

export const emptyBlock = `// ==UserScript==
// ==/UserScript==

void 0;`;

export const complexRealScript = `// ==UserScript==
// @name        YouTube Ad Blocker
// @namespace   Violentmonkey Scripts
// @version     2.4.1
// @description Block ads on YouTube
// @author      Real Author
// @match       https://www.youtube.com/*
// @match       https://m.youtube.com/*
// @grant       GM_getValue
// @grant       GM_setValue
// @grant       GM_addStyle
// @grant       GM_xmlhttpRequest
// @connect     youtube.com
// @connect     googlevideo.com
// @run-at      document-start
// @require     https://cdn.jsdelivr.net/npm/mutation-summary@1.0.0/src/mutation-summary.js
// @icon        https://example.com/icon.png
// @updateURL   https://example.com/updates/youtube-adblock.user.js
// @downloadURL https://example.com/scripts/youtube-adblock.user.js
// @homepageURL https://example.com/youtube-adblock
// @antifeature ads Script blocks advertisements on pages
// @license     GPL-3.0
// ==/UserScript==

(function() {
  'use strict';
  return true;
})();`;
