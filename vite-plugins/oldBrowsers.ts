// Old phones: many children use a parent's old phone (iPhone 6s/7 stay on
// iOS 15; old Android phones keep an older Chrome).
//
// 1. BROWSER_TARGET: the build turns newer JavaScript and CSS syntax into what
//    these browsers can run (Vite's own default needs Chrome 111 / Safari 16.4).
// 2. containerFallback: Chrome < 105 and Safari < 16 skip `@container` rules,
//    so a game's phone layout would be lost there. For each such rule the build
//    adds a copy as a screen-width `@media` rule, used only where container
//    queries are not supported. A container is a little narrower than the
//    screen (page and card padding), so the screen width is the container
//    width plus SCREEN_PADDING. Browsers that support containers ignore the copy.

// postcss comes with Vite (its types only)
import type { AtRule, Plugin } from 'postcss';

export const BROWSER_TARGET = ['chrome87', 'edge88', 'firefox78', 'safari15'];

/** about the page + card padding around a game's container on a phone */
export const SCREEN_PADDING = 48;

const QUERY = /^(?:[a-z][\w-]*\s+)?\(\s*(min|max)-width\s*:\s*(\d+(?:\.\d+)?)px\s*\)$/i;

/** `op-child (max-width: 440px)` → `(max-width: 488px)`; null when it is not a plain width query */
export function screenQuery(params: string): string | null {
  const m = QUERY.exec(params.trim());
  if (!m) return null;
  return `(${m[1].toLowerCase()}-width: ${Number(m[2]) + SCREEN_PADDING}px)`;
}

export function containerFallback(): Plugin {
  return {
    postcssPlugin: 'mathshoes-container-fallback',
    Once(root, { AtRule: MakeAtRule }) {
      const containers: AtRule[] = [];
      root.walkAtRules('container', (rule) => {
        containers.push(rule);
      });
      for (const rule of containers) {
        const media = screenQuery(rule.params);
        if (!media) continue;
        const copy = new MakeAtRule({ name: 'media', params: media });
        rule.each((child) => {
          copy.append(child.clone());
        });
        const guard = new MakeAtRule({ name: 'supports', params: 'not (container-type: inline-size)' });
        guard.append(copy);
        rule.after(guard);
      }
    },
  };
}
containerFallback.postcss = true as const;
