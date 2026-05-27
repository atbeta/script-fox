const LANG = (navigator.language || 'en').toLowerCase();

const STRINGS: Record<string, Record<string, string>> = {
  'app.name': { en: 'ScriptFox', zh: 'ScriptFox' },
  'scripts.title': { en: 'Scripts', zh: '脚本' },
  'scripts.search': { en: 'Search scripts...', zh: '搜索脚本...' },
  'scripts.empty': { en: 'No scripts installed yet.', zh: '尚未安装脚本' },
  'scripts.nomatch': { en: 'No scripts match.', zh: '无匹配脚本' },
  'scripts.clearFilter': { en: 'Clear filters', zh: '清除筛选' },
  'scripts.welcome': { en: 'Welcome', zh: '欢迎' },
  'scripts.welcomeDesc': { en: 'Install your first script to get started.', zh: '安装你的第一个脚本来开始使用' },
  'scripts.active': { en: 'active', zh: '个活跃' },
  'scripts.noActive': { en: 'No scripts active here', zh: '此处无活跃脚本' },
  'scripts.all': { en: 'all', zh: '全部' },
  'scripts.enabled': { en: 'enabled', zh: '已启用' },
  'scripts.disabled': { en: 'disabled', zh: '已禁用' },
  'scripts.installBtn': { en: 'Install Script', zh: '安装脚本' },

  'settings.title': { en: 'Settings', zh: '设置' },
  'settings.backup': { en: 'Backup', zh: '备份' },
  'settings.backupDesc': { en: 'Export all scripts as JSON for backup or transfer.', zh: '导出所有脚本为 JSON 文件用于备份或转移' },
  'settings.export': { en: 'Export', zh: '导出' },
  'settings.import': { en: 'Import', zh: '导入' },
  'settings.importDesc': { en: 'Restore scripts from a previously exported JSON file.', zh: '从之前导出的 JSON 文件恢复脚本' },
  'settings.importDrop': { en: 'Drop JSON file here or click to browse', zh: '拖拽 JSON 文件到此处或点击选择' },
  'settings.runtime': { en: 'Runtime', zh: '运行环境' },
  'settings.runtimeDesc': { en: 'Injection method and update settings.', zh: '注入方式和更新设置' },
  'settings.autoUpdate': { en: 'Automatic updates', zh: '自动更新' },
  'settings.updateInterval': { en: 'Update interval', zh: '更新间隔' },
  'settings.every60m': { en: 'Every 60 minutes', zh: '每 60 分钟' },
  'settings.data': { en: 'Data', zh: '数据' },
  'settings.dataDesc': { en: 'Manage stored scripts and cached data.', zh: '管理已存储的脚本和缓存数据' },
  'settings.clearAll': { en: 'Clear All Scripts', zh: '清除所有脚本' },
  'settings.clearConfirm': { en: 'Remove all scripts? This cannot be undone.', zh: '确定要移除所有脚本吗？此操作不可撤销' },
  'settings.gist': { en: 'Cloud Backup (GitHub Gist)', zh: '云备份（GitHub Gist）' },
  'settings.gistDesc': { en: 'Backup to or restore from a GitHub Gist. No account required — just paste a token.', zh: '备份到或从 GitHub Gist 恢复。无需账号，只需粘贴 Token' },
  'settings.gistToken': { en: 'GitHub Token', zh: 'GitHub Token' },
  'settings.gistBackup': { en: 'Backup to Gist', zh: '备份到 Gist' },
  'settings.gistRestore': { en: 'Restore from Gist', zh: '从 Gist 恢复' },
  'settings.gistId': { en: 'Gist ID', zh: 'Gist ID' },

  'discover.title': { en: 'Discover Scripts', zh: '发现脚本' },
  'discover.fromUrl': { en: 'Install from URL', zh: '从网址安装' },
  'discover.fromUrlDesc': { en: 'Paste a link to a .user.js file (from Greasy Fork, OpenUserJS, or any direct script URL).', zh: '粘贴 .user.js 文件的链接（来自 Greasy Fork、OpenUserJS 或任意直链）' },
  'discover.installFromUrl': { en: 'Install from URL', zh: '从网址安装' },
  'discover.find': { en: 'Find Scripts', zh: '查找脚本' },
  'discover.findDesc': { en: 'Browse popular userscript sources to discover new scripts.', zh: '浏览流行的用户脚本来源以发现新脚本' },
  'discover.fetching': { en: 'Fetching...', zh: '获取中...' },
  'discover.installed': { en: 'Installed!', zh: '已安装！' },

  'install.title': { en: 'Install Script', zh: '安装脚本' },
  'install.testScripts': { en: 'Test Scripts', zh: '测试脚本' },
  'install.manual': { en: 'Manual Install', zh: '手动安装' },
  'install.manualDesc': { en: 'Paste userscript source code (.user.js format).', zh: '粘贴用户脚本源代码（.user.js 格式）' },
  'install.preview': { en: 'Preview', zh: '预览' },
  'install.install': { en: 'Install', zh: '安装' },
  'install.installed': { en: 'Installed!', zh: '已安装！' },
  'install.alreadyInstalled': { en: 'Script already installed', zh: '脚本已安装' },

  'dialog.deleteTitle': { en: 'Delete Script', zh: '删除脚本' },
  'dialog.deleteMsg': { en: 'Remove "{name}"? This cannot be undone.', zh: '确定要移除 "{name}" 吗？此操作不可撤销' },
  'dialog.delete': { en: 'Delete', zh: '删除' },
  'dialog.cancel': { en: 'Cancel', zh: '取消' },
  'dialog.save': { en: 'Save Changes', zh: '保存更改' },

  'editor.saving': { en: 'Saving...', zh: '保存中...' },
  'editor.saved': { en: 'Saved!', zh: '已保存！' },
  'editor.edit': { en: 'Edit', zh: '编辑' },

  'script.paused': { en: 'Paused', zh: '已暂停' },
  'script.domains': { en: 'domains', zh: '个域名' },
  'script.apis': { en: 'APIs', zh: '个 API' },
  'script.commands': { en: 'Commands', zh: '命令' },
  'script.loading': { en: 'Loading...', zh: '加载中...' },

  'compat.warn': { en: 'Compatibility Note', zh: '兼容性提示' },
  'compat.noMetadata': { en: 'No metadata block found. The script may not work correctly.', zh: '未找到元数据块。脚本可能无法正常工作' },
  'compat.emptyBlock': { en: 'Empty metadata block.', zh: '空的元数据块' },
  'compat.missingName': { en: 'Missing @name', zh: '缺少 @name' },
  'compat.missingMatch': { en: 'No @match or @include rules. Script will not run.', zh: '没有 @match 或 @include 规则，脚本不会运行' },
  'compat.badRunAt': { en: 'Unknown @run-at value. Using default.', zh: '未知的 @run-at 值，使用默认值' },
  'compat.badResource': { en: 'Invalid @resource format.', zh: '无效的 @resource 格式' },
  'compat.unsupported.gm_webRequest': { en: 'Uses GM_webRequest which is not supported', zh: '使用了不支持的 GM_webRequest' },
  'compat.unsupported.gm_cookie': { en: 'Uses GM_cookie which is not supported', zh: '使用了不支持的 GM_cookie' },
  'compat.unsupported.gm_getResourceURL': { en: 'Uses GM_getResourceURL which is not supported', zh: '使用了不支持的 GM_getResourceURL' },
  'compat.hasRequire': { en: 'Uses @require. Dependencies fetched at install time.', zh: '使用了 @require，依赖在安装时获取' },

  'backup.exported': { en: 'Exported to JSON file', zh: '已导出为 JSON 文件' },
  'backup.gistCreated': { en: 'Backup saved to Gist', zh: '备份已保存到 Gist' },
  'backup.gistRestored': { en: 'Restored from Gist', zh: '已从 Gist 恢复' },
  'backup.gistError': { en: 'Gist operation failed', zh: 'Gist 操作失败' },

  'gf.banner': { en: 'Install {count} script with ScriptFox', zh: '用 ScriptFox 安装 {count} 个脚本' },
  'gf.bannerOne': { en: 'Install script with ScriptFox', zh: '用 ScriptFox 安装脚本' },
  'gf.installing': { en: 'Installing...', zh: '安装中...' },
  'gf.installed': { en: '{ok}/{total} installed!', zh: '已完成 {ok}/{total}！' },

  'popup.noScripts': { en: 'No scripts active here', zh: '此处无活跃脚本' },
  'popup.loading': { en: 'Loading...', zh: '加载中...' },
  'popup.dashboard': { en: 'Dashboard', zh: '管理面板' },
};

export function t(key: string, params?: Record<string, string | number>): string {
  const strings = STRINGS[key];
  if (!strings) return key;

  const lang = LANG.startsWith('zh') ? 'zh' : 'en';
  let text = strings[lang] || strings.en || key;

  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(`{${k}}`, String(v));
    }
  }
  return text;
}

export function tLocale(): 'zh' | 'en' {
  return LANG.startsWith('zh') ? 'zh' : 'en';
}
