// Contract for v2 games (docs/design/ARCHITECTURE_V2.md §Games).
//
// A game is ONE math action turned into play (BLUEPRINT §3.3): walking the
// shoe path, joining shoes, packing tens, lighting fireflies, planting a
// pattern. The GameShell around it owns the place backdrop, the host
// character's line at the top, 再聽一次, the exit, and the end of a short
// piece (再一小段｜換一個｜休息一下). The game owns only its stage.
//
// Rules every game keeps (CLAUDE.md + ART_DIRECTION):
// - Controlled state: everything that matters goes through `setState`, so a
//   pause or reload resumes the same screen. `state` is undefined on the
//   first run; derive defaults from `level`.
// - Select, then confirm, with 重新選. Number options small → large, left →
//   right; 左邊｜一樣多｜右邊 fixed. Never shuffle.
// - No timers, no speed, no drag-only, no long-press, no double-tap. Every
//   action works with big buttons and the keyboard.
// - A wrong answer shows its consequence on the stage (one step short, one
//   too many) and the child tries again; no buzzer, no "錯了".
// - Praise the strategy, not the child: say("你先湊成十耶！").
// - Do not reveal an answer before it is confirmed (no total read aloud or
//   labelled while the question is "有幾個").
import type { ComponentType } from 'react';
import type { ObservationResult, SkillStatus } from '../../engine/assessment/skillStatus';
import type { CharacterMood } from '../../components/characters/types';

export interface GameApi {
  /** saved state of this game; undefined on the first run */
  state: Record<string, unknown> | undefined;
  setState: (next: Record<string, unknown>) => void;
  /**
   * Difficulty rung for this visit (0 = easiest), chosen by the shell from
   * the child's skill records via GameDef.pickLevel. Clamp it to your ladder.
   * Use it only when there is no saved state (a resumed game keeps its own).
   */
  level: number;
  /**
   * Log one finished task for these skills:
   * 'independent' = done with no math hint; 'supported' = done after a math
   * hint (HintHand level ≥ 1); 'incorrect' = the child CONFIRMED a
   * non-matching answer; 'skipped' = moved on (not enough information).
   * Using zhuyin, speech, big buttons or another input is never recorded.
   */
  record: (skillIds: string[], result: ObservationResult) => void;
  /** The host's line in the top band (read aloud). Keep it one short sentence. */
  say: (text: string, mood?: CharacterMood) => void;
  /**
   * End a short piece (3–5 tasks). The shell shows `finding` — the math the
   * child just did, in one sentence ("三號鞋接二號鞋，和五號鞋一樣長。") — and
   * offers 再一小段｜換一個｜休息一下. 再一小段 remounts the game with the same
   * saved state, so keep the next task ready in state before calling this.
   */
  finishPiece: (finding: string) => void;
}

export interface GameDef {
  /** same as the folder name and the Activity.ref (src/world/activities.ts) */
  id: string;
  Component: ComponentType<GameApi>;
  /** the difficulty ladder, for grown-ups (e.g. ['1～10', '1～20', '1～100']) */
  levels: string[];
  /**
   * pick the starting rung from skill records; default 0.
   * `rightOf(id)`: how many times the child answered right, with or without a
   * math hint (independent + supported; owner decision 2026-12-23).
   */
  pickLevel?: (statusOf: (skillId: string) => SkillStatus, rightOf?: (skillId: string) => number) => number;
}

/** What a *.game.tsx module exports. */
export interface GameModule {
  game: GameDef;
}
