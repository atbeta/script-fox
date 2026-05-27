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

async function getInstalledScripts(): Promise<Array<{ name: string; namespace?: string; version?: string }>> {
  try {
    const resp = await chrome.runtime.sendMessage({ type: 'get:scripts' });
    if (resp?.success && resp.data) {
      return resp.data.map((s: any) => ({ name: s.name, namespace: s.meta?.namespace, version: s.meta?.version }));
    }
  } catch {}
  return [];
}

async function installScript(url: string, existingNames: Array<{ name: string; namespace?: string }>) {
  try {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(String(resp.status));
    const code = await resp.text();

    const nameMatch = code.match(/@name\s+(.+)/);
    const nsMatch = code.match(/@namespace\s+(.+)/);
    const scriptName = nameMatch ? nameMatch[1].trim() : '';
    const scriptNs = nsMatch ? nsMatch[1].trim() : undefined;

    const alreadyInstalled = existingNames.some(
      (s) => s.name === scriptName && s.namespace === scriptNs
    );
    if (alreadyInstalled) {
      return { success: false, error: 'already-installed', name: scriptName };
    }

    const result = await chrome.runtime.sendMessage({ type: 'install:script', code });
    return { success: result?.success, name: scriptName };
  } catch {
    return { success: false, error: 'fetch-error' };
  }
}

function injectInstallButtons() {
  const installLinks = findInstallLinks();
  if (installLinks.length === 0) return;

  const existing = document.getElementById('scriptfox-gf-banner');
  if (existing) return;

  const lang = navigator.language?.startsWith('zh') ? 'zh' : 'en';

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

  const countText = installLinks.length > 1
    ? (lang === 'zh' ? `安装 ${installLinks.length} 个脚本` : `Install ${installLinks.length} scripts`)
    : (lang === 'zh' ? '安装脚本' : 'Install script');

  banner.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><rect width="24" height="24" rx="5" fill="rgba(255,255,255,0.2)"/><path d="M7 8l5 4-5 4V8z" fill="#fff"/><path d="M12 8l5 4-5 4V8z" fill="#fff" opacity=".6"/></svg>
    <span style="font-weight:600">${lang==='zh'?'用 ScriptFox ':''}${countText}${lang==='en'?' with ScriptFox':''}</span>
  `;
  banner.addEventListener('mouseenter', () => { banner.style.transform = 'scale(1.02)'; });
  banner.addEventListener('mouseleave', () => { banner.style.transform = 'scale(1)'; });
  banner.addEventListener('click', async () => {
    banner.innerHTML = `<span>${lang==='zh'?'安装中...':'Installing...'}</span>`;
    const existingScripts = await getInstalledScripts();
    let ok = 0, skipped = 0;
    for (const url of installLinks) {
      const result = await installScript(url, existingScripts);
      if (result.success) ok++;
      else if (result.error === 'already-installed') skipped++;
    }
    const msg = lang === 'zh'
      ? `已完成 ${ok}/${installLinks.length}${skipped > 0 ? `（${skipped} 个已安装）` : ''}！`
      : `${ok}/${installLinks.length} installed${skipped > 0 ? ` (${skipped} already installed)` : ''}!`;
    banner.innerHTML = `<span>${msg}</span>`;
    setTimeout(() => banner.remove(), 3000);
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
