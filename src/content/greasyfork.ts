function findInstallLinks(): string[] {
  const links: string[] = [];

  document.querySelectorAll('a[href$=".user.js"], a[href*=".user.js?"]').forEach((a) => {
    const href = (a as HTMLAnchorElement).href;
    if (href) links.push(href);
  });

  if (links.length === 0) {
    const installBtn = document.querySelector('.install-link, a[href*="/install/"], a[href*="/code/"]');
    if (installBtn) {
      const href = (installBtn as HTMLAnchorElement).href;
      if (href) links.push(href);
    }
  }

  return [...new Set(links)];
}

async function installScript(url: string) {
  try {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(String(resp.status));
    const code = await resp.text();
    const result = await chrome.runtime.sendMessage({ type: 'install:script', code });
    return result?.success;
  } catch {
    return false;
  }
}

function injectInstallButtons() {
  const installLinks = findInstallLinks();
  if (installLinks.length === 0) return;

  const existing = document.getElementById('scriptfox-gf-banner');
  if (existing) return;

  const banner = document.createElement('div');
  banner.id = 'scriptfox-gf-banner';
  banner.style.cssText = `
    position: fixed; bottom: 16px; right: 16px; z-index: 99999;
    background: linear-gradient(135deg, #6366f1, #a855f7);
    color: #fff; border-radius: 10px; padding: 12px 18px;
    font-family: -apple-system, BlinkMacSystemFont, sans-serif;
    font-size: 13px; box-shadow: 0 4px 20px rgba(99,102,241,0.4);
    display: flex; align-items: center; gap: 10px; cursor: pointer;
    transition: transform 0.15s ease;
  `;
  banner.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><rect width="24" height="24" rx="5" fill="rgba(255,255,255,0.2)"/><path d="M7 8l5 4-5 4V8z" fill="#fff"/><path d="M12 8l5 4-5 4V8z" fill="#fff" opacity=".6"/></svg>
    <span style="font-weight:600">Install ${installLinks.length} script${installLinks.length>1?'s':''} with ScriptFox</span>
  `;
  banner.addEventListener('mouseenter', () => { banner.style.transform = 'scale(1.02)'; });
  banner.addEventListener('mouseleave', () => { banner.style.transform = 'scale(1)'; });
  banner.addEventListener('click', async () => {
    banner.innerHTML = '<span>Installing...</span>';
    let ok = 0;
    for (const url of installLinks) {
      if (await installScript(url)) ok++;
    }
    banner.innerHTML = `<span>${ok}/${installLinks.length} installed!</span>`;
    setTimeout(() => banner.remove(), 2500);
  });

  document.body.appendChild(banner);
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'sf:install-scripts') {
    injectInstallButtons();
  }
});

if (document.readyState === 'complete' || document.readyState === 'interactive') {
  setTimeout(injectInstallButtons, 500);
} else {
  document.addEventListener('DOMContentLoaded', () => setTimeout(injectInstallButtons, 500));
}
