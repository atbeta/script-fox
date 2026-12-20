export function generateGMESettingsRuntime(scriptId: string): string {
  const id = JSON.stringify(scriptId);

  // Runs inside the same IIFE closure as the GM API shim, so `_gmMsg`,
  // `GM_getValue` and `GM_setValue` are in scope.
  return `
/* ── GME_settings Runtime ── */
(function() {
  var SCRIPT_ID = ${id};
  var _schema = {};
  var _changeHandlers = {};

  function _defaultFor(key) {
    var f = _schema[key];
    return f && f.default !== undefined ? f.default : undefined;
  }

  var GME_settings = {};

  GME_settings.define = function(schema) {
    if (!schema || typeof schema !== 'object') return;
    _schema = schema;
    _gmMsg('gme:define-settings', { schema: schema });
  };

  GME_settings.get = function(key) {
    return GM_getValue(key, _defaultFor(key));
  };

  GME_settings.getAll = function() {
    var keys = Object.keys(_schema);
    if (keys.length === 0) {
      return GM_listValues().then(function(allKeys) {
        var out = {};
        return Promise.all(allKeys.map(function(k) {
          return GM_getValue(k).then(function(v) { out[k] = v; });
        })).then(function() { return out; });
      });
    }
    var out = {};
    return Promise.all(keys.map(function(k) {
      return GME_settings.get(k).then(function(v) { out[k] = v; });
    })).then(function() { return out; });
  };

  GME_settings.set = function(key, value) {
    return GM_setValue(key, value);
  };

  GME_settings.onChange = function(key, cb) {
    if (typeof cb !== 'function') return;
    if (!_changeHandlers[key]) _changeHandlers[key] = [];
    _changeHandlers[key].push(cb);
  };

  // storage changes are broadcast by the relay content script
  window.addEventListener('message', function(e) {
    if (e.source !== window) return;
    var data;
    try { data = JSON.parse(e.data); } catch(_) { return; }
    if (!data || data.ns !== '__sf__' || data.direction !== 'broadcast') return;
    if (data.scriptId !== SCRIPT_ID || !data.gmKey) return;
    var handlers = (_changeHandlers[data.gmKey] || []).concat(_changeHandlers['*'] || []);
    handlers.forEach(function(cb) {
      try { cb(data.newValue, data.gmKey); } catch(err) {
        console.error('[GME_settings] onChange handler error:', err);
      }
    });
  });

  window.GME_settings = GME_settings;
})();
  `.trim();
}
