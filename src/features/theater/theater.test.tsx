import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Suspense } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SettingsProvider } from '../settings/SettingsContext';
import { SpeechProvider } from '../../components/speech/SpeechProvider';
import { ProgressProvider } from '../progress/ProgressContext';
import { ACTIVITIES } from '../../world/activities';
import { missingReadings } from '../../components/zhuyin/annotate';
import { StageSvg } from './stage/Stage';
import { EPISODE_REGISTRY, SEASON_ONE } from './episodes/registry';
import { EpisodePlayer, type EpisodeSave } from './EpisodePlayer';
import { TheaterPage, episodeKey } from './TheaterPage';
import { textOf, type Episode, type EpisodeFrame, type FrameCtx } from './types';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

// Episodes load on first use; the checks below look at all of them.
const EPISODES = await EPISODE_REGISTRY.loadAll();
const getEpisode = (id: string): Episode | undefined => EPISODES[id];

const sceneHtml = (f: EpisodeFrame, ctx: FrameCtx = { picks: {} }) =>
  renderToStaticMarkup(
    <StageSvg set={f.set} label="x">
      {f.scene(ctx)}
    </StageSvg>,
  );

/** Every pick combination a frame can see (one pick per pause, each option). */
function contexts(ep: Episode): FrameCtx[] {
  const pauses = ep.frames.filter((f) => f.pause).map((f) => f.pause!);
  const out: FrameCtx[] = [{ picks: {} }];
  const maxOpts = Math.max(...pauses.map((p) => p.options.length));
  for (let k = 0; k < maxOpts; k++) out.push({ picks: Object.fromEntries(pauses.map((p) => [p.id, p.options[k % p.options.length].value])) });
  return out;
}

describe('season one episodes', () => {
  const episodeActivities = ACTIVITIES.filter((a) => a.kind === 'episode');

  it('every episode activity has an episode, and every season-one episode is an activity', () => {
    for (const a of episodeActivities) expect(EPISODES[a.ref], a.ref).toBeDefined();
    for (const id of SEASON_ONE) expect(episodeActivities.map((a) => a.ref)).toContain(id);
    expect(Object.keys(EPISODES).sort()).toEqual([...SEASON_ONE].sort());
    // the file name is the episode id (the registry finds episodes by file name)
    for (const [id, ep] of Object.entries(EPISODES)) expect(ep.id).toBe(id);
  });

  for (const id of SEASON_ONE) {
    describe(id, () => {
      const ep = getEpisode(id)!;
      const activity = ACTIVITIES.find((a) => a.kind === 'episode' && a.ref === id)!;

      it('has 8–14 frames, unique ids, and 3–6 想想看 pauses', () => {
        expect(ep.frames.length).toBeGreaterThanOrEqual(8);
        expect(ep.frames.length).toBeLessThanOrEqual(14);
        expect(new Set(ep.frames.map((f) => f.id)).size).toBe(ep.frames.length);
        const pauses = ep.frames.filter((f) => f.pause);
        expect(pauses.length).toBeGreaterThanOrEqual(3);
        expect(pauses.length).toBeLessThanOrEqual(6);
        expect(new Set(pauses.map((f) => f.pause!.id)).size).toBe(pauses.length);
      });

      it('pauses: 2–3 options, fits is an option, skills belong to the activity, never the last frame', () => {
        ep.frames.forEach((f, i) => {
          if (!f.pause) return;
          const p = f.pause;
          expect(i).toBeLessThan(ep.frames.length - 1);
          expect(p.options.length).toBeGreaterThanOrEqual(2);
          expect(p.options.length).toBeLessThanOrEqual(3);
          if (p.fits !== undefined) expect(p.options.map((o) => o.value)).toContain(p.fits);
          for (const s of p.skills ?? []) expect(activity.skillIds).toContain(s);
          // 左邊｜一樣多｜右邊 stays in that fixed order
          const vals = p.options.map((o) => o.value);
          if (vals.includes('same')) expect(vals).toEqual(['left', 'same', 'right']);
        });
        if (activity.skillIds.length === 0) expect(ep.frames.every((f) => !f.pause?.skills?.length)).toBe(true);
      });

      it('has a stuck moment (stuck face) followed by a breathe moment (breathing face)', () => {
        const stuck = ep.frames.findIndex((f) => f.beats?.includes('stuck'));
        const breathe = ep.frames.findIndex((f) => f.beats?.includes('breathe'));
        expect(stuck).toBeGreaterThanOrEqual(0);
        expect(breathe).toBeGreaterThan(stuck);
        expect(breathe - stuck).toBeLessThanOrEqual(2);
        expect(sceneHtml(ep.frames[stuck])).toContain('data-mood="stuck"');
        expect(sceneHtml(ep.frames[breathe])).toContain('data-mood="breathe"');
      });

      it('has one mantra (said in a frame) and a home activity on the last frame', () => {
        expect(ep.mantra.length).toBeGreaterThan(0);
        expect(ep.frames.filter((f) => f.beats?.includes('mantra')).length).toBe(1);
        const last = ep.frames[ep.frames.length - 1];
        expect(last.beats).toContain('home');
        expect(ep.home.length).toBeGreaterThan(10);
      });

      it('every caption and pause text has zhuyin readings, and every scene renders for every pick', () => {
        for (const ctx of contexts(ep)) {
          for (const f of ep.frames) {
            const words = [textOf(f.caption, ctx), f.speech ? textOf(f.speech, ctx) : '', f.pause?.question ?? '', ...(f.pause?.options.map((o) => o.label) ?? [])];
            for (const w of words) expect(missingReadings(w), w).toEqual([]);
            expect(() => sceneHtml(f, ctx)).not.toThrow();
          }
        }
        expect(missingReadings(ep.title + ep.mantra + ep.home)).toEqual([]);
      });
    });
  }
});

/* ------------------------------------------------------------------ player */

function mountPlayer(save?: Record<string, unknown>) {
  const ep = getEpisode('ep-steps')!;
  const onSave = vi.fn();
  const onRecord = vi.fn();
  const onFinish = vi.fn();
  const onExit = vi.fn();
  render(
    <SettingsProvider>
      <SpeechProvider>
        <EpisodePlayer episode={ep} save={save} onSave={onSave} onRecord={onRecord} onFinish={onFinish} onExit={onExit} />
      </SpeechProvider>
    </SettingsProvider>,
  );
  return { ep, onSave, onRecord, onFinish, onExit };
}

const btn = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
const frameId = () => document.querySelector('.theater-player')?.getAttribute('data-frame');
const choose = (value: string) => fireEvent.click(document.querySelector<HTMLInputElement>(`.theater-pause input[value="${value}"]`)!);

describe('EpisodePlayer', () => {
  it('starts on the first frame with 上一格 left, 下一格 right, and no autoplay', () => {
    const { ep } = mountPlayer();
    expect(frameId()).toBe(ep.frames[0].id);
    expect(btn('上一格').disabled).toBe(true);
    const controls = Array.from(document.querySelectorAll('.theater-controls button')).map((b) => b.getAttribute('aria-label') ?? b.textContent);
    expect(controls[0]).toContain('上');
    expect(controls[controls.length - 1]).toContain('下');
  });

  it('a pause blocks 下一格 until a choice is confirmed; it records once and moves on', () => {
    const { ep, onRecord, onSave } = mountPlayer();
    const pauseAt = ep.frames.findIndex((f) => f.pause);
    for (let i = 0; i < pauseAt; i++) fireEvent.click(btn('下一格'));
    expect(frameId()).toBe(ep.frames[pauseAt].id);
    expect(btn('下一格').disabled).toBe(true);
    // arrow keys respect the pause too
    fireEvent.keyDown(document.querySelector('.theater-player')!, { key: 'ArrowRight' });
    expect(frameId()).toBe(ep.frames[pauseAt].id);

    const p = ep.frames[pauseAt].pause!;
    expect(btn('確定').disabled).toBe(true);
    choose(p.fits!);
    fireEvent.click(btn('確定'));
    expect(onRecord).toHaveBeenCalledWith(p.skills, true);
    expect(frameId()).toBe(ep.frames[pauseAt + 1].id);
    const saved = onSave.mock.calls.at(-1)![0] as EpisodeSave;
    expect(saved.frame).toBe(pauseAt + 1);
    expect(saved.picks[p.id]).toBe(p.fits);
    expect(saved.recorded).toContain(p.id);

    // going back to the pause shows the earlier pick and does not record again
    fireEvent.click(btn('上一格'));
    expect(btn('下一格').disabled).toBe(false);
    fireEvent.click(btn('下一格'));
    expect(onRecord).toHaveBeenCalledTimes(1);
  });

  it('the other pick changes what the story shows (no wrong buzzer, the story follows the pick)', () => {
    const ep = getEpisode('ep-steps')!;
    const i = ep.frames.findIndex((f) => f.pause);
    const p = ep.frames[i].pause!;
    const after = ep.frames[i + 1];
    const texts = p.options.map((o) => textOf(after.caption, { picks: { [p.id]: o.value } }));
    expect(new Set(texts).size).toBe(p.options.length);
  });

  it('resumes at the saved frame, and reaching the last frame finishes once and offers the exit', () => {
    const ep = getEpisode('ep-steps')!;
    const picks = Object.fromEntries(ep.frames.filter((f) => f.pause).map((f) => [f.pause!.id, f.pause!.fits ?? f.pause!.options[0].value]));
    const { onFinish, onExit } = mountPlayer({ v: 1, frame: ep.frames.length - 2, picks, recorded: [], finished: false });
    expect(frameId()).toBe(ep.frames[ep.frames.length - 2].id);
    fireEvent.keyDown(document.querySelector('.theater-player')!, { key: 'ArrowRight' });
    expect(frameId()).toBe(ep.frames[ep.frames.length - 1].id);
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(document.querySelector('.theater-home')).not.toBeNull();
    fireEvent.click(btn('回到小鞋店'));
    expect(onExit).toHaveBeenCalled();
    // 重看 starts over with the picks cleared
    fireEvent.click(btn('重看'));
    expect(frameId()).toBe(ep.frames[0].id);
  });
});

describe('TheaterPage', () => {
  it('reads :episodeId, saves under episode:<id>, and logs the activity at the end', async () => {
    const ep = getEpisode('ep-ifthen')!;
    const picks = Object.fromEntries(ep.frames.filter((f) => f.pause).map((f) => [f.pause!.id, f.pause!.options[0].value]));
    localStorage.clear();
    render(
      <SettingsProvider>
        <SpeechProvider>
          <ProgressProvider>
            <MemoryRouter initialEntries={['/theater/ep-ifthen']}>
              <Suspense fallback={null}>
                <Routes>
                  <Route path="/theater/:episodeId" element={<TheaterPage />} />
                  <Route path="/place/shop" element={<p>shop</p>} />
                </Routes>
              </Suspense>
            </MemoryRouter>
          </ProgressProvider>
        </SpeechProvider>
      </SettingsProvider>,
    );
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toContain('如');
    expect(document.querySelector('[data-episode="ep-ifthen"]')).not.toBeNull();
    // walk to the end: confirm each pause with its first option
    for (let guard = 0; guard < 40 && frameId() !== ep.frames[ep.frames.length - 1].id; guard++) {
      const f = ep.frames.find((x) => x.id === frameId())!;
      if (f.pause) {
        choose(picks[f.pause.id]);
        fireEvent.click(btn('確定'));
      } else fireEvent.click(btn('下一格'));
    }
    expect(frameId()).toBe(ep.frames[ep.frames.length - 1].id);
    const raw = Object.keys(localStorage).map((k) => localStorage.getItem(k) ?? '').find((v) => v.includes('activityLog'))!;
    const progress = JSON.parse(raw) as { games: Record<string, { state: EpisodeSave }>; activityLog: Record<string, { pieces: number }> };
    expect(progress.games[episodeKey('ep-ifthen')].state.frame).toBe(ep.frames.length - 1);
    expect(progress.activityLog['ep-ifthen'].pieces).toBe(1);
    fireEvent.click(screen.getAllByRole('button', { name: '回到小鞋店' })[0]);
    expect(screen.getByText('shop')).toBeTruthy();
  });

  it('an unknown episode goes back to the shop', () => {
    render(
      <SettingsProvider>
        <SpeechProvider>
          <ProgressProvider>
            <MemoryRouter initialEntries={['/theater/nope']}>
              <Routes>
                <Route path="/theater/:episodeId" element={<TheaterPage />} />
                <Route path="/place/shop" element={<p>shop</p>} />
              </Routes>
            </MemoryRouter>
          </ProgressProvider>
        </SpeechProvider>
      </SettingsProvider>,
    );
    expect(screen.getByText('shop')).toBeTruthy();
  });
});
