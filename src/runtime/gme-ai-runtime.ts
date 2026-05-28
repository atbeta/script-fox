export function generateGMEAIRuntime(scriptId: string): string {
  const id = JSON.stringify(scriptId);

  return `
(function() {
  var SCRIPT_ID = ${id};

  function _aiCall(action, payload) {
    return new Promise(function(resolve, reject) {
      var reqId = SCRIPT_ID + '_ai_' + Date.now();
    function handler(e) {
      if (e.source !== window) return;
      try {
        var data = JSON.parse(e.data);
        if (data && data.ns === '__sf__' && data.direction === 'response' && data.requestId === reqId) {
          window.removeEventListener('message', handler);
          if (data.response && data.response.success) resolve(data.response.data);
          else reject(new Error((data.response && data.response.error) || 'AI call failed'));
        }
      } catch(_) {}
    }
        } catch(_) {}
      }
      window.addEventListener('message', handler);
      window.postMessage(JSON.stringify({
        ns: '__sf__',
        direction: 'request',
        requestId: reqId,
        message: Object.assign({ type: 'ai:' + action, scriptId: SCRIPT_ID }, payload)
      }), '*');
    });
  }

  var GME_ai = {};

  GME_ai.summarize = function(options) {
    if (!options || !options.text) return Promise.reject(new Error('text is required'));
    return _aiCall('summarize', { text: options.text, maxWords: options.maxWords });
  };

  GME_ai.extract = function(options) {
    if (!options || !options.text) return Promise.reject(new Error('text is required'));
    return _aiCall('extract', { text: options.text, schema: options.schema });
  };

  GME_ai.classify = function(options) {
    if (!options || !options.text || !options.labels) return Promise.reject(new Error('text and labels are required'));
    return _aiCall('classify', { text: options.text, labels: options.labels });
  };

  window.GME_ai = GME_ai;
})();
  `.trim();
}
