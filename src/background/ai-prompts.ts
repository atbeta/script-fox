import type { ScriptMeta } from '../shared/types';

interface AIPromptContext {
  code: string;
  meta?: ScriptMeta;
  runEvents?: string;
  currentUrl?: string;
}

export function buildAIPrompt(action: string, ctx: AIPromptContext): { system: string; user: string } {
  const codeBlock = '```javascript\n' + ctx.code.substring(0, 8000) + (ctx.code.length > 8000 ? '\n// ...truncated' : '') + '\n```';
  const metaLine = ctx.meta
    ? `\nMetadata: name="${ctx.meta.name}", version="${ctx.meta.version}", matches=${ctx.meta.match.join(',')}, grants=${ctx.meta.grant.join(',')}, connects=${ctx.meta.connect.join(',')}`
    : '';
  const eventsLine = ctx.runEvents ? `\nRuntime events:\n${ctx.runEvents}` : '';

  const baseContext = codeBlock + metaLine + eventsLine;

  switch (action) {
    case 'safety':
      return {
        system: 'You are a security-focused script analyzer. Analyze userscripts for risks, permissions, and suspicious patterns. Be concise.',
        user: `Analyze the safety of this userscript:\n${baseContext}\n\nConsider: network access (@connect), page scope (@match), API usage, eval/innerHTML, obfuscation. Output: Risk Level, Summary, Permissions, Suspicious Patterns, Recommendation.`,
      };

    case 'explain':
      return {
        system: 'You are a helpful coding assistant. Explain what scripts do in plain language. Be concise and clear.',
        user: `Explain what this userscript does in plain language:\n${baseContext}`,
      };

    case 'fix':
      return {
        system: 'You are a userscript debugging expert. Analyze the code and runtime errors, then suggest fixes. Be specific.',
        user: `This userscript has issues. Analyze and suggest fixes:\n${baseContext}\n\nIdentify bugs, suggest specific code changes, and explain why each fix works.`,
      };

    case 'gen-meta':
      return {
        system: 'You generate userscript metadata blocks. Output only valid @-prefixed metadata in // ==UserScript== format.',
        user: `Generate a complete metadata block for this script:\n${codeBlock}\n\nInclude: @name, @description, @namespace, @version, @match, @grant (based on APIs used), @connect (if needed).`,
      };

    case 'convert-tm':
      return {
        system: 'You convert Tampermonkey/Violentmonkey scripts to ScriptFox-compatible format. ScriptFox supports: GM_getValue, GM_setValue, GM_deleteValue, GM_listValues, GM_addStyle, GM_xmlhttpRequest (with @connect enforced), GM_notification, GM_openInTab, GM_setClipboard, GM_download, GM_getResourceText, GM_addElement, GM_registerMenuCommand.',
        user: `Convert this userscript to be compatible with ScriptFox. Note: GM_xmlhttpRequest requires @connect domains, use GME_ui/GME_ai for advanced features:\n${baseContext}\n\nOutput the complete converted script.`,
      };

    default:
      return {
        system: 'You are a helpful assistant for analyzing userscripts.',
        user: baseContext,
      };
  }
}
