// Keeps file names stable across deploys, so an update downloads only what
// changed (the offline copy reuses every file whose name it already has).
//
// Pages load on first use (App.tsx), and the list of their file names lives
// in the chunk that loads them. If the code every page shares (React, <Zh>,
// buttons…) lived in that same entry chunk, every page would import the
// entry, and a change to any one page would rename every file. So everything
// the first page needs, except modules that load others on demand (App.tsx),
// goes into one "shell" chunk; pages import the shell, and only the entry
// knows their names. The first visit downloads the same code as before
// (entry + shell, the shell preloaded in index.html).
import { fileURLToPath } from 'node:url';

const ENTRY = fileURLToPath(new URL('../src/main.tsx', import.meta.url)).split('\\').join('/');

interface ModuleGraph {
  getModuleInfo(id: string): { importedIds: string[]; dynamicallyImportedIds: string[] } | null;
}

/** A rolldown `codeSplitting` group name function: 'shell' or leave the module where it is. */
export function shellChunk() {
  let shell: Set<string> | null = null;
  return (id: string, ctx: ModuleGraph): string | null => {
    if (!shell) {
      // everything the entry imports statically (what the first page needs)
      shell = new Set();
      const todo = [ENTRY];
      const seen = new Set(todo);
      while (todo.length) {
        const m = todo.pop()!;
        const info = ctx.getModuleInfo(m);
        if (!info) continue;
        if (m !== ENTRY && info.dynamicallyImportedIds.length === 0) shell.add(m);
        for (const next of info.importedIds) {
          if (!seen.has(next)) {
            seen.add(next);
            todo.push(next);
          }
        }
      }
    }
    return shell.has(id.split('\\').join('/')) ? 'shell' : null;
  };
}
