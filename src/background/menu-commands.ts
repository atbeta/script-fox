interface StoredCommand {
  scriptId: string;
  scriptName: string;
  commandName: string;
  registeredAt: number;
}

const commandsByTab = new Map<number, StoredCommand[]>();

export function registerMenuCommand(
  tabId: number,
  scriptId: string,
  scriptName: string,
  commandName: string
): void {
  const existing = commandsByTab.get(tabId) || [];
  const withoutDuplicate = existing.filter(
    (cmd) => !(cmd.scriptId === scriptId && cmd.commandName === commandName)
  );
  withoutDuplicate.push({
    scriptId,
    scriptName,
    commandName,
    registeredAt: Date.now(),
  });
  commandsByTab.set(tabId, withoutDuplicate);
  console.log(`[ScriptFox] Menu command "(${scriptName}) ${commandName}" on tab ${tabId}`);
}

export function getMenuCommands(tabId: number): StoredCommand[] {
  return commandsByTab.get(tabId) || [];
}

export function clearMenuCommands(tabId: number): void {
  commandsByTab.delete(tabId);
}

export function clearAllMenuCommands(): void {
  commandsByTab.clear();
}

export async function triggerMenuCommand(
  tabId: number,
  commandName: string
): Promise<boolean> {
  try {
    await chrome.scripting.executeScript({
      target: { tabId, allFrames: false },
      world: 'MAIN' as any,
      func: (name: string) => {
        window.postMessage({ ns: '__sf_cmd__', name }, '*');
      },
      args: [commandName],
    });
    return true;
  } catch (e) {
    console.error('[ScriptFox] Failed to trigger menu command:', e);
    return false;
  }
}
