export function generateGMEUiRuntime(scriptId: string): string {
  const id = JSON.stringify(scriptId);

  return `
/* ── GME_ui Runtime ── */
(function() {
  var SCRIPT_ID = ${id};
  var UI_ROOT_ATTR = 'data-gme-ui';
  var SHADOW_CSS = \`
    :host {
      all: initial;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 13px;
      line-height: 1.5;
      color: #0f172a;
      --gme-accent: #6366f1;
      --gme-bg: #ffffff;
      --gme-border: #e2e8f0;
      --gme-text: #0f172a;
      --gme-text-secondary: #64748b;
      --gme-radius: 8px;
      --gme-shadow: 0 4px 16px rgba(0,0,0,0.1);
    }
    @media (prefers-color-scheme: dark) {
      :host { color: #f1f5f9; --gme-bg: #1e293b; --gme-border: #334155; --gme-text: #f1f5f9; --gme-text-secondary: #94a3b8; --gme-shadow: 0 4px 16px rgba(0,0,0,0.4); }
    }
  \`;

  var _uiRoots = {};

  function _createRoot(name) {
    if (_uiRoots[name]) return _uiRoots[name];
    var el = document.createElement('div');
    el.setAttribute(UI_ROOT_ATTR, SCRIPT_ID);
    el.setAttribute(UI_ROOT_ATTR + '-name', name);
    var shadow = el.attachShadow({ mode: 'open' });
    var style = document.createElement('style');
    style.textContent = SHADOW_CSS;
    shadow.appendChild(style);
    document.body.appendChild(el);
    _uiRoots[name] = { el: el, shadow: shadow };
    return _uiRoots[name];
  }

  function _removeRoot(name) {
    var root = _uiRoots[name]; if (!root) return;
    root.el.remove();
    delete _uiRoots[name];
  }

  function _animateIn(el) {
    el.style.opacity = '0'; el.style.transform = 'translateY(6px)'; el.style.transition = 'all 0.2s ease-out';
    requestAnimationFrame(function() { el.style.opacity = '1'; el.style.transform = 'translateY(0)'; });
  }

  /* ── Toast ── */
  var GME_ui = {};
  GME_ui.toast = function(message, duration) {
    duration = duration || 3000;
    var root = _createRoot('toast');
    var toast = document.createElement('div');
    toast.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:2147483647;max-width:400px;padding:10px 18px;background:var(--gme-bg);color:var(--gme-text);border:1px solid var(--gme-border);border-radius:var(--gme-radius);box-shadow:var(--gme-shadow);font-size:13px;display:flex;align-items:center;gap:8px;animation:gmeFadeIn 0.2s ease-out';
    toast.textContent = message;
    root.shadow.appendChild(toast);
    setTimeout(function() {
      toast.style.opacity = '0'; toast.style.transition = 'opacity 0.2s';
      setTimeout(function() { toast.remove(); }, 200);
    }, duration);
  };

  /* ── Panel ── */
  GME_ui.panel = function(options) {
    options = options || {};
    var root = _createRoot('panel');
    root.shadow.innerHTML = '';
    var style = root.shadow.querySelector('style'); if (style) root.shadow.appendChild(style);

    var wrapper = document.createElement('div');
    wrapper.style.cssText = 'position:fixed;top:0;' + (options.position === 'left' ? 'left:0' : 'right:0') + ';width:' + (options.width || 360) + 'px;height:100vh;z-index:2147483646;background:var(--gme-bg);border-' + (options.position === 'left' ? 'right' : 'left') + ':1px solid var(--gme-border);box-shadow:var(--gme-shadow);display:flex;flex-direction:column;transform:translateX(' + (options.position === 'left' ? '-100%' : '100%') + ');transition:transform 0.25s ease-out';

    var header = document.createElement('div');
    header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid var(--gme-border);font-weight:600';
    header.innerHTML = '<span>' + (options.title || 'Panel') + '</span><button style="background:none;border:none;cursor:pointer;font-size:18px;color:var(--gme-text-secondary)">✕</button>';
    header.querySelector('button').onclick = function() { wrapper.style.transform = 'translateX(' + (options.position === 'left' ? '-100%' : '100%') + ')'; setTimeout(function() { root.el.remove(); delete _uiRoots.panel; }, 250); };

    var content = document.createElement('div');
    content.style.cssText = 'flex:1;overflow:auto;padding:16px';

      wrapper.appendChild(header); wrapper.appendChild(content); root.shadow.appendChild(wrapper);

    requestAnimationFrame(function() { wrapper.style.transform = 'translateX(0)'; });

    return {
      setContent: function(html) { content.innerHTML = html; },
      close: function() { wrapper.style.transform = 'translateX(' + (options.position === 'left' ? '-100%' : '100%') + ')'; setTimeout(function() { root.el.remove(); delete _uiRoots.panel; }, 250); },
    };
  };

  /* ── Modal ── */
  GME_ui.modal = function(options) {
    options = options || {};
    return new Promise(function(resolve) {
      var root = _createRoot('modal');
      var overlay = document.createElement('div');
      overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;animation:gmeFadeIn 0.15s ease-out';

      var box = document.createElement('div');
      box.style.cssText = 'background:var(--gme-bg);border-radius:var(--gme-radius);box-shadow:var(--gme-shadow);max-width:420px;width:90%;max-height:80vh;display:flex;flex-direction:column;animation:gmeFadeIn 0.2s ease-out';

      var header = document.createElement('div');
      header.style.cssText = 'padding:14px 18px;border-bottom:1px solid var(--gme-border);font-weight:600;font-size:14px';
      header.textContent = options.title || '';

      var body = document.createElement('div');
      body.style.cssText = 'padding:18px;overflow:auto;flex:1';
      body.textContent = options.content || '';

      var footer = document.createElement('div');
      footer.style.cssText = 'padding:12px 18px;border-top:1px solid var(--gme-border);display:flex;gap:8px;justify-content:flex-end';

      var cancelBtn = document.createElement('button');
      cancelBtn.style.cssText = 'padding:6px 14px;border:1px solid var(--gme-border);border-radius:6px;background:var(--gme-bg);color:var(--gme-text);cursor:pointer;font-size:12px';
      cancelBtn.textContent = 'Cancel';
      cancelBtn.onclick = function() { overlay.remove(); delete _uiRoots.modal; resolve(null); };

      var okBtn = document.createElement('button');
      okBtn.style.cssText = 'padding:6px 14px;border:none;border-radius:6px;background:var(--gme-accent);color:#fff;cursor:pointer;font-size:12px';
      okBtn.textContent = options.okText || 'OK';
      okBtn.onclick = function() { overlay.remove(); delete _uiRoots.modal; resolve(true); };

      footer.appendChild(cancelBtn); footer.appendChild(okBtn);
      box.appendChild(header); box.appendChild(body); box.appendChild(footer);
      overlay.appendChild(box);
      root.shadow.appendChild(overlay);
    });
  };

  /* ── Floating Button ── */
  GME_ui.floatingButton = function(options) {
    options = options || {};
    var root = _createRoot('fab');
    var btn = document.createElement('button');
    btn.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:2147483645;width:48px;height:48px;border-radius:50%;border:none;background:var(--gme-accent);color:#fff;font-size:20px;cursor:pointer;box-shadow:0 4px 12px rgba(99,102,241,0.4);display:flex;align-items:center;justify-content:center;transition:transform 0.15s';
    btn.textContent = options.label || '⚡';
    btn.onmouseenter = function() { btn.style.transform = 'scale(1.1)'; };
    btn.onmouseleave = function() { btn.style.transform = 'scale(1)'; };
    btn.onclick = options.onClick || function() {};
    root.shadow.appendChild(btn);
    return { remove: function() { btn.remove(); delete _uiRoots.fab; } };
  };

  /* ── Form ── */
  GME_ui.form = function(options) {
    options = options || {};
    return new Promise(function(resolve) {
      var root = _createRoot('form');
      var overlay = document.createElement('div');
      overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center';

      var box = document.createElement('div');
      box.style.cssText = 'background:var(--gme-bg);border-radius:var(--gme-radius);box-shadow:var(--gme-shadow);max-width:400px;width:90%;display:flex;flexDirection:column';

      var header = document.createElement('div');
      header.style.cssText = 'padding:14px 18px;border-bottom:1px solid var(--gme-border);font-weight:600';
      header.textContent = options.title || 'Form';

      var body = document.createElement('div');
      body.style.cssText = 'padding:16px 18px;display:flex;flex-direction:column;gap:10px;max-height:50vh;overflow:auto';

      var values = {};
      var fields = options.fields || [];
      fields.forEach(function(f) {
        var row = document.createElement('div');
        var label = document.createElement('div');
        label.style.cssText = 'font-size:12px;font-weight:500;color:var(--gme-text-secondary);margin-bottom:3px';
        label.textContent = f.label || f.key;

        var input;
        if (f.type === 'switch') {
          input = document.createElement('input');
          input.type = 'checkbox'; input.checked = !!f.defaultValue;
          input.style.cssText = 'width:18px;height:18px;cursor:pointer';
          input.onchange = function() { values[f.key] = input.checked; };
          values[f.key] = !!f.defaultValue;
        } else {
          input = document.createElement('input');
          input.type = f.type || 'text';
          input.value = f.defaultValue || '';
          input.style.cssText = 'width:100%;padding:7px 10px;border:1px solid var(--gme-border);border-radius:6px;font-size:13px;background:var(--gme-bg);color:var(--gme-text);box-sizing:border-box';
          input.oninput = function() { values[f.key] = input.value; };
          values[f.key] = f.defaultValue || '';
        }
        row.appendChild(label); row.appendChild(input);
        body.appendChild(row);
      });

      var footer = document.createElement('div');
      footer.style.cssText = 'padding:12px 18px;border-top:1px solid var(--gme-border);display:flex;gap:8px;justify-content:flex-end';
      var cancelBtn = document.createElement('button');
      cancelBtn.textContent = 'Cancel'; cancelBtn.onclick = function() { overlay.remove(); delete _uiRoots.form; resolve(null); };
      cancelBtn.style.cssText = 'padding:6px 14px;border:1px solid var(--gme-border);border-radius:6px;background:var(--gme-bg);color:var(--gme-text);cursor:pointer;font-size:12px';
      var okBtn = document.createElement('button');
      okBtn.textContent = 'Save'; okBtn.onclick = function() { overlay.remove(); delete _uiRoots.form; resolve(values); };
      okBtn.style.cssText = 'padding:6px 14px;border:none;border-radius:6px;background:var(--gme-accent);color:#fff;cursor:pointer;font-size:12px';
      footer.appendChild(cancelBtn); footer.appendChild(okBtn);
      box.appendChild(header); box.appendChild(body); box.appendChild(footer);
      overlay.appendChild(box);
      root.shadow.appendChild(overlay);
    });
  };

  window.GME_ui = GME_ui;
})();
  `.trim();
}
