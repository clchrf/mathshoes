// The site version for 意見回饋: the build date (Taiwan time) and the short
// git commit, filled in by vite.config.ts (`define`). Only this module reads
// it, so only the grown-ups' pages change from one build to the next because
// of it, not the first download.
declare const __MATHSHOES_BUILD__: string | undefined;

export const SITE_VERSION: string = typeof __MATHSHOES_BUILD__ === 'string' && __MATHSHOES_BUILD__ ? __MATHSHOES_BUILD__ : '不知道（開發中的版本）';
