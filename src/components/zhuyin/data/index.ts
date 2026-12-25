// Zhuyin dictionary. Taiwan Mandarin readings, 參照教育部《國語辭典簡編本》
// (version 2014_20260929; every entry compared with it by script on 2026-12-24,
// see docs/ZHUYIN_CHECK.md). A dictionary check is not a proofread of meaning
// in context: still to be proofread by a person (see ACCESSIBILITY.md / README.md).
// 中華民國教育部（Ministry of Education, R.O.C.）。《國語辭典簡編本》（版本編號：2014_20260929）網址：https://dict.concised.moe.edu.tw/
//
// core.ts holds the shared site vocabulary. Each feature area may add its own
// file in ./extra/<area>.ts exporting CHARS and PHRASES — they are merged
// automatically, so parallel work never edits the same file.
//   CHARS:   '數': 'ㄕㄨˋ'        (default reading; neutral tone starts with ˙)
//   PHRASES: '數一數': 'ㄕㄨˇ ㄧ ㄕㄨˇ'  (one reading per hanzi; resolves polyphones)
import { CORE_CHARS, CORE_PHRASES, CORE_EASY } from './core';

type Table = Record<string, string>;
interface ExtraModule {
  CHARS?: Table;
  PHRASES?: Table;
}

const extras = import.meta.glob<ExtraModule>('./extra/*.ts', { eager: true });

/** per-file tables, used by the consistency test */
export const CHAR_TABLES: Record<string, Table> = { core: CORE_CHARS };
export const PHRASE_TABLES: Record<string, Table> = { core: CORE_PHRASES };
for (const [path, mod] of Object.entries(extras)) {
  CHAR_TABLES[path] = mod.CHARS ?? {};
  PHRASE_TABLES[path] = mod.PHRASES ?? {};
}

// core wins on conflicts so shared vocabulary stays stable
export const CHAR_READINGS: Table = Object.assign({}, ...Object.values(extras).map((m) => m.CHARS ?? {}), CORE_CHARS);
export const PHRASE_READINGS: Table = Object.assign({}, ...Object.values(extras).map((m) => m.PHRASES ?? {}), CORE_PHRASES);

/** Common early-grade characters: hidden in "只顯示較難字" mode. */
export const EASY_CHARS: Set<string> = new Set(Array.from(CORE_EASY));
