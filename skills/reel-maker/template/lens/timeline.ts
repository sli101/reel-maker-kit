/*
 * الخط الزمني: كل حركة مربوطة ببداية كلمة منطوقة، مو بثواني مكتوبة باليد.
 * - مع صوت: captions = قائمة توقيت الكلمات (tools/words.py يطلّعها) → كل كلمة على فريم نطقها.
 * - بدون صوت (معاينة): التوقيت يتقدّر من طول كل كلمة داخل مدة المشهد.
 */
import {Easing, interpolate} from 'remotion';

export const FPS = 30;

export const EASE = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  in: Easing.bezier(0.55, 0.055, 0.675, 0.19),
  inOut: Easing.bezier(0.645, 0.045, 0.355, 1),
  whip: Easing.bezier(0.86, 0, 0.07, 1),
  back: Easing.bezier(0.34, 1.56, 0.64, 1),
} as const;

/** حركة من 0 إلى 1 تبدأ عند from وتخلص بعد dur فريم. */
export const tw = (frame: number, from: number, dur: number, ease: (t: number) => number = EASE.out) =>
  interpolate(frame, [from, from + Math.max(1, dur)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export type Beat = {role: string; vo: string; sec: number; audio?: string};
export type Word = {startMs: number};
export type Timeline = {
  total: number;
  beats: {start: number; end: number; words: number[]}[];
  /** فريم بداية المشهد */
  b: (role: string) => number;
  /** فريم الكلمة رقم k بالمشهد (الصورة تسبق الصوت بفريم) */
  w: (role: string, k: number) => number;
  /** كلمات المشهد بدون علامات الترقيم */
  words: (role: string) => string[];
};

export const buildTimeline = (script: Beat[], captions: Word[] | null = null, fps = FPS): Timeline => {
  const beats: Timeline['beats'] = [];
  let frames = 0;
  let ms = 0;
  for (const beat of script) {
    const dur = Math.max(1, Math.round(beat.sec * fps));
    const endMs = ms + beat.sec * 1000;
    let words: number[];
    if (captions) {
      const startMs = ms;
      words = captions.filter((c) => c.startMs >= startMs - 1 && c.startMs < endMs - 1).map((c) => frames + ((c.startMs - startMs) / 1000) * fps);
    } else {
      const list = beat.vo.split(/\s+/).filter(Boolean);
      const weight = (w: string) => [...w].length + 2 + (/[…،.!؟]/.test(w) ? 5 : 0);
      const totalW = list.reduce((s, w) => s + weight(w), 0) || 1;
      const usable = Math.max(6, dur - 8);
      let t = 3;
      words = list.map((w) => {
        const at = frames + t;
        t += (usable * weight(w)) / totalW;
        return at;
      });
    }
    beats.push({start: frames, end: frames + dur, words});
    frames += dur;
    ms = endMs;
  }
  const ix = (role: string) => Math.max(0, script.findIndex((x) => x.role === role));
  return {
    total: frames,
    beats,
    b: (role) => beats[ix(role)].start,
    w: (role, k) => {
      const beat = beats[ix(role)];
      if (k < beat.words.length) return Math.round(beat.words[k]) - 1;
      // الصوت طلع بكلمات أقل من المكتوب: وزّع الباقي على آخر المشهد بدل ما ينكسر الرندر
      const n = Math.max(1, beat.words.length);
      return Math.round(beat.start + ((k + 0.5) / (Math.max(k, n) + 1)) * (beat.end - beat.start));
    },
    words: (role) => script[ix(role)].vo.split(/\s+/).filter(Boolean).map((w) => w.replace(/[…،.:]/g, '')),
  };
};
