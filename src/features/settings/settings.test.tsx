import { describe, expect, it, beforeEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { DEFAULT_SETTINGS, sanitizeSettings } from './settingsModel';
import { SettingsProvider, useSettings } from './SettingsContext';
import { shouldSpeak } from '../../components/speech/SpeechProvider';
import { SpeechManager, voiceLabel } from '../../components/speech/speechManager';
import { LESSONS } from '../../curriculum/lessons';
import { WIDGETS } from '../learning/widgets/registry';
import { EXPLAINER_REGISTRY } from '../learning/explainers/registry';
import { SKILLS } from '../../curriculum/skills/skills';
import { validateLesson } from '../learning/lessonEngine';
import { REFERENCE_BY_ID } from '../../curriculum/references/references';

describe('settings', () => {
  beforeEach(() => localStorage.clear());
  it('sanitizes unknown and out-of-range values', () => {
    const s = sanitizeSettings({ zhuyinMode: 'weird', textScale: 9, speechRate: 1, largeButtons: 'yes', hintStart: 3 });
    expect(s.zhuyinMode).toBe(DEFAULT_SETTINGS.zhuyinMode);
    expect(s.textScale).toBe(DEFAULT_SETTINGS.textScale);
    expect(s.speechRate).toBe(1);
    expect(s.largeButtons).toBe(false);
    expect(s.hintStart).toBe(3);
  });
  it('step scanning is off by default and only takes known values', () => {
    expect(DEFAULT_SETTINGS.scanMode).toBe('off');
    expect(sanitizeSettings({ scanMode: 'auto', scanSeconds: 2 })).toMatchObject({ scanMode: 'auto', scanSeconds: 2 });
    expect(sanitizeSettings({ scanMode: 'eyes', scanSeconds: 0.2 })).toMatchObject({ scanMode: 'off', scanSeconds: 3 });
  });
  it('tap guard is off by default and keeps its time in range', () => {
    expect(DEFAULT_SETTINGS.tapGuard).toBe(false);
    expect(sanitizeSettings({ tapGuard: true, tapGuardMs: 900 })).toMatchObject({ tapGuard: true, tapGuardMs: 900 });
    expect(sanitizeSettings({ tapGuard: 'yes', tapGuardMs: 50 })).toMatchObject({ tapGuard: false, tapGuardMs: 600 });
  });
  it('一小段: new installs get it on; saves from before it existed keep continuous lessons; explicit choices are kept', () => {
    expect(DEFAULT_SETTINGS.shortPieces).toBe(true);
    expect(sanitizeSettings(undefined).shortPieces).toBe(true); // nothing saved yet
    expect(sanitizeSettings(DEFAULT_SETTINGS).shortPieces).toBe(true); // what a new install loads
    expect(sanitizeSettings({ zhuyinMode: 'all', textScale: 1 }).shortPieces).toBe(false); // older save, field missing
    expect(sanitizeSettings({ shortPieces: true }).shortPieces).toBe(true);
    expect(sanitizeSettings({ shortPieces: false }).shortPieces).toBe(false);
    expect(sanitizeSettings({ shortPieces: 'yes' }).shortPieces).toBe(true); // a broken value counts as a saved field: default
    // turning it on later in 設定 sticks after reload
    const off = sanitizeSettings({ zhuyinMode: 'all' });
    expect(sanitizeSettings(JSON.parse(JSON.stringify(sanitizeSettings({ ...off, shortPieces: true })))).shortPieces).toBe(true);
  });

  it('applies to <html> immediately and persists locally', () => {
    function Probe() {
      const { update } = useSettings();
      return (
        <button type="button" onClick={() => update({ largeButtons: true, zhuyinScale: 0.48, highContrast: true })}>
          go
        </button>
      );
    }
    render(
      <SettingsProvider>
        <Probe />
      </SettingsProvider>,
    );
    act(() => screen.getByText('go').click());
    const root = document.documentElement;
    expect(root.dataset.largeButtons).toBe('true');
    expect(root.dataset.contrast).toBe('high');
    expect(root.style.getPropertyValue('--zy-scale')).toBe('0.48');
    expect(JSON.parse(localStorage.getItem('mathshoes:v1:settings')!).largeButtons).toBe(true);
  });
});

describe('speech modes', () => {
  it('all / content / manual / off', () => {
    expect(shouldSpeak('all', 'ui')).toBe(true);
    expect(shouldSpeak('content', 'ui')).toBe(false);
    expect(shouldSpeak('content', 'content')).toBe(true);
    expect(shouldSpeak('manual', 'content')).toBe(false);
    expect(shouldSpeak('manual', 'manual')).toBe(true);
    expect(shouldSpeak('off', 'manual')).toBe(false);
  });

  it('manager: one utterance at a time, no queue, zh-TW voice preferred, honest support report', () => {
    const spoken: string[] = [];
    let cancels = 0;
    const voices = [
      { lang: 'en-US', name: 'English' },
      { lang: 'zh-CN', name: 'Mandarin CN' },
      { lang: 'zh-TW', name: 'Mei-Jia' },
    ] as SpeechSynthesisVoice[];
    const fake = {
      getVoices: () => voices,
      addEventListener: () => {},
      cancel: () => {
        cancels++;
      },
      speak: (u: SpeechSynthesisUtterance) => spoken.push(u.text),
      pause: () => {},
      resume: () => {},
    } as unknown as SpeechSynthesis;
    (globalThis as Record<string, unknown>).SpeechSynthesisUtterance ??= class {
      text: string;
      lang = '';
      voice: unknown = null;
      rate = 1;
      volume = 1;
      onend: unknown = null;
      onerror: unknown = null;
      constructor(t: string) {
        this.text = t;
      }
    };
    const m = new SpeechManager(fake);
    expect(m.getSnapshot().support).toBe('zh-TW');
    expect(m.getSnapshot().voiceName).toBe('Mei-Jia');
    m.speak('3＋4＝7');
    m.speak('下一步');
    expect(spoken).toEqual(['三加四等於七', '下一步']);
    expect(cancels).toBe(2); // each new request interrupts the old one
    expect(m.getSnapshot().lastText).toBe('下一步');
    m.replay();
    expect(spoken[2]).toBe('下一步');
  });

  it('offers the Taiwan voices, uses the chosen one, and previews without choosing', () => {
    const used: (string | undefined)[] = [];
    const voices = [
      { lang: 'en-US', name: 'English', voiceURI: 'en' },
      { lang: 'zh-CN', name: 'Mandarin CN', voiceURI: 'cn' },
      { lang: 'zh-TW', name: 'Microsoft Hanhan - Chinese (Traditional, Taiwan)', voiceURI: 'hanhan' },
      { lang: 'zh-TW', name: 'Microsoft Zhiwei - Chinese (Traditional, Taiwan)', voiceURI: 'zhiwei' },
    ] as SpeechSynthesisVoice[];
    const fake = {
      getVoices: () => voices,
      addEventListener: () => {},
      cancel: () => {},
      speak: (u: SpeechSynthesisUtterance) => used.push((u.voice as SpeechSynthesisVoice | null)?.voiceURI),
      pause: () => {},
      resume: () => {},
    } as unknown as SpeechSynthesis;
    const m = new SpeechManager(fake);
    // only Taiwan voices are offered when the device has any
    expect(m.getSnapshot().voices.map((v) => v.id)).toEqual(['hanhan', 'zhiwei']);
    expect(m.getSnapshot().voiceId).toBe('hanhan');

    m.setPreferredVoice('zhiwei');
    expect(m.getSnapshot().voiceId).toBe('zhiwei');
    m.speak('你好');
    expect(used.at(-1)).toBe('zhiwei');

    // 試聽 plays another voice once, without changing the choice
    m.preview('你好', 'hanhan');
    expect(used.at(-1)).toBe('hanhan');
    expect(m.getSnapshot().voiceId).toBe('zhiwei');

    // a voice this device does not have falls back to automatic
    m.setPreferredVoice('gone');
    expect(m.getSnapshot().voiceId).toBe('hanhan');
    m.setPreferredVoice('');
    expect(m.getSnapshot().voiceId).toBe('hanhan');
  });

  it('shortens voice names for the picker', () => {
    expect(voiceLabel('Microsoft Hanhan - Chinese (Traditional, Taiwan)')).toBe('Hanhan');
    expect(voiceLabel('Microsoft HsiaoChen Online (Natural) - Chinese (Taiwan)')).toBe('HsiaoChen');
    expect(voiceLabel('Google 國語（臺灣）')).toBe('國語（臺灣）');
    expect(voiceLabel('Mei-Jia')).toBe('Mei-Jia');
  });

  it('keeps a chosen voice id and drops a broken one', () => {
    expect(sanitizeSettings({}).speechVoice).toBe('');
    expect(sanitizeSettings({ speechVoice: 'zhiwei' }).speechVoice).toBe('zhiwei');
    expect(sanitizeSettings({ speechVoice: 42 }).speechVoice).toBe('');
  });

  it('reports unsupported devices instead of pretending', () => {
    const m = new SpeechManager(null);
    expect(m.getSnapshot().support).toBe('unsupported');
    expect(m.speak('你好')).toBe(false);
  });
});

describe('lesson data', () => {
  it('every lesson is valid and references real widgets, skills and evidence', () => {
    expect(LESSONS.length).toBeGreaterThan(0);
    const widgets = Object.keys(WIDGETS);
    const skills = SKILLS.map((s) => s.id);
    for (const lesson of LESSONS) {
      expect(validateLesson(lesson, widgets, skills, EXPLAINER_REGISTRY.ids), lesson.id).toEqual([]);
      lesson.evidenceReferences.forEach((r) => expect(REFERENCE_BY_ID[r], `${lesson.id} → ${r}`).toBeTruthy());
    }
  });
  it('every animated explanation file is named after its id (lessons find them by file name)', async () => {
    const all = await EXPLAINER_REGISTRY.loadAll();
    expect(Object.keys(all).length).toBe(EXPLAINER_REGISTRY.ids.length);
    for (const [id, def] of Object.entries(all)) expect(def.id).toBe(id);
  });
  it('comparison questions keep 左邊｜一樣多｜右邊 order', () => {
    for (const lesson of LESSONS)
      for (const step of lesson.instructionSteps) {
        const values = step.choice?.options.map((o) => o.label) ?? [];
        if (values.includes('一樣多') && values.length === 3) expect(values[1], `${lesson.id}/${step.id}`).toBe('一樣多');
      }
  });
});
