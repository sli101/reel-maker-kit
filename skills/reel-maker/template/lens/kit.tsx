/*
 * قطع الستايل (كل شي ياخذ ألوانه وخطه من brand.ts):
 *   - خلفية ورق بإضاءة وسط + شبكة خفيفة + زوايا واسم الفصل وعدّاد الوقت
 *   - الكلام فوق: سطر صغير + سطر كبير فيه الكلمة المهمة بلون هويتك، وكل كلمة تصفى من ضباب على فريم نطقها
 *   - غرض كبير مغبّش قدّام لكل فصل، خط رفيع براسه نقطة، تابلتات ثلاثية الأبعاد، لوحات غامقة
 *   - بدون قطع: المشهد ينسحب للجنب بضباب أفقي والجاي يدخل من ضباب
 * كل شي دالة صافية من رقم الفريم: لا Math.random ولا Date.now.
 */
import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {BRAND} from './brand';
import {MONO as MONO_FAMILY, font} from './fonts';
import {EASE, tw} from './timeline';

/* ---------- ألوان محسوبة من لون هويتك ---------- */
const rgb = (h: string): [number, number, number] => {
  const s = h.replace('#', '');
  const n = s.length === 3 ? [...s].map((c) => c + c).join('') : s;
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16)) as [number, number, number];
};
export const rgba = (h: string, a: number) => `rgba(${rgb(h).join(',')},${a})`;
const mix = (a: string, b: string, t: number) => {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => ('0' + Math.round(v + (y[i] - v) * t).toString(16)).slice(-2)).join('');
};
const lum = (h: string) => {
  const [r, g, b] = rgb(h).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : Math.pow((v / 255 + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** تباين لونين (1 = نفس اللون، 21 = أسود على أبيض). */
export const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

export const K = {
  paper: BRAND.paper,
  hi: mix(BRAND.paper, '#FFFFFF', 0.65),
  edge: mix(BRAND.paper, BRAND.ink, 0.05),
  ink: BRAND.ink,
  accent: BRAND.accent,
  /** لون الكلام فوق لون الهوية: اللي تباينه أعلى */
  onAccent: contrast(BRAND.accent, BRAND.ink) >= contrast(BRAND.accent, '#FFFFFF') ? BRAND.ink : '#FFFFFF',
  night: BRAND.night,
  night2: mix(BRAND.night, '#FFFFFF', 0.07),
  panel: mix(BRAND.night, '#FFFFFF', 0.03),
  panel2: mix(BRAND.night, '#FFFFFF', 0.1),
  card: '#FFFFFF',
  gray: mix(BRAND.paper, BRAND.ink, 0.5),
} as const;

/**
 * الكلمة المهمة: لو لون هويتك ينقرا كنص على الخلفية (تباين ≥ 3.2) تنكتب فيه، وإلا تنكتب فوق تظليل بلون الهوية.
 * (لون فاتح مثل الليموني على ورق = تظليل. لون غامق مثل الأحمر أو الكحلي على ورق = نص ملوّن.)
 */
export const KEY = {
  light: contrast(BRAND.accent, BRAND.paper) >= 3.2 ? 'text' : 'marker',
  dark: contrast(BRAND.accent, BRAND.night) >= 3.2 ? 'text' : 'marker',
} as const;

const BIG = font(BRAND.bigFont, 'big');
const SMALL = font(BRAND.smallFont, 'small');
export const SANS = SMALL.family;
export const SERIF = BIG.family;
export const MONO = MONO_FAMILY;
const LIN = (t: number) => t;

/* ---------- الخلفية ---------- */
export const Paper: React.FC = () => (
  <AbsoluteFill style={{background: `radial-gradient(ellipse 72% 46% at 50% 38%, ${K.hi} 0%, ${K.paper} 60%, ${K.edge} 100%)`}}>
    <svg width={1080} height={1920} style={{position: 'absolute'}}>
      <defs>
        <pattern id="lk-fine" width={18} height={18} patternUnits="userSpaceOnUse">
          <path d="M18 0H0V18" fill="none" stroke={rgba(K.ink, 0.035)} strokeWidth={1} />
        </pattern>
        <pattern id="lk-plus" width={228} height={228} patternUnits="userSpaceOnUse" x={-12} y={-70}>
          <path d="M114 99v30M99 114h30" stroke={rgba(K.ink, 0.16)} strokeWidth={1.6} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#lk-fine)" />
      <rect width="100%" height="100%" fill="url(#lk-plus)" />
    </svg>
  </AbsoluteFill>
);

/** كم الخلفية غامقة عند هالفريم (0 فاتح، 1 غامق). */
export const darkAmount = (f: number, ranges: [number, number][]) => ranges.reduce((m, [a, b]) => Math.max(m, tw(f, a - 3, 9, LIN) * (1 - tw(f, b + 1, 9, LIN))), 0);

/** الخلفية الغامقة: تدخل وتطلع بهدوء فوق الورق بالفصول اللي تحددها. */
export const DarkBg: React.FC<{ranges: [number, number][]}> = ({ranges}) => {
  const f = useCurrentFrame();
  const o = darkAmount(f, ranges);
  if (o <= 0) return null;
  const gx = 30 + Math.sin(f / 70) * 8;
  return (
    <AbsoluteFill style={{opacity: o, background: `radial-gradient(ellipse 80% 34% at ${gx}% 100%, ${rgba(K.accent, 0.2)} 0%, ${rgba(K.accent, 0)} 100%), radial-gradient(ellipse 70% 46% at 50% 36%, ${K.night2} 0%, ${K.night} 70%)`}}>
      <svg width={1080} height={1920} style={{position: 'absolute'}}>
        <defs>
          <pattern id="lk-plus-d" width={228} height={228} patternUnits="userSpaceOnUse" x={-12} y={-70}>
            <path d="M114 99v30M99 114h30" stroke={rgba(K.paper, 0.1)} strokeWidth={1.6} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#lk-plus-d)" />
      </svg>
    </AbsoluteFill>
  );
};

const pad = (n: number) => ('0' + Math.floor(n)).slice(-2);

/** الزوايا + اسم الفصل (فوق يسار) + عدّاد الوقت (تحت يمين). */
export const Hud: React.FC<{chapters: {at: number; label: string}[]; dark?: number}> = ({chapters, dark = 0}) => {
  const f = useCurrentFrame();
  let cur = 0;
  for (let i = 0; i < chapters.length; i++) if (f >= chapters[i].at) cur = i;
  const o = tw(f, chapters[cur].at, 8, LIN);
  const line = dark > 0.5 ? K.paper : K.ink;
  const br = (x: number, y: number, sx: number, sy: number) => <path d={`M${x} ${y + sy * 22}V${y}H${x + sx * 22}`} fill="none" stroke={rgba(line, 0.34)} strokeWidth={2} />;
  const txt: React.CSSProperties = {position: 'absolute', fontFamily: MONO, fontSize: 21, letterSpacing: 3, color: rgba(line, dark > 0.5 ? 0.5 : 0.42), direction: 'ltr', whiteSpace: 'nowrap'};
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <svg width={1080} height={1920} style={{position: 'absolute'}}>
        {br(54, 78, 1, 1)}
        {br(1026, 78, -1, 1)}
        {br(54, 1842, 1, -1)}
        {br(1026, 1842, -1, -1)}
        <circle cx={76} cy={102} r={5.5} fill={K.accent} stroke={line} strokeWidth={2} />
      </svg>
      <div style={{...txt, left: 92, top: 89, opacity: 0.35 + 0.65 * o}}>
        {pad(cur + 1)} · {chapters[cur].label}
      </div>
      <div style={{...txt, right: 78, top: 1802}}>
        00:{pad(f / 30)}:{pad(f % 30)} · 30 FPS
      </div>
    </AbsoluteFill>
  );
};

/**
 * نَفَس الكاميرا: حركة بطيئة مستمرة على كل المشاهد عشان الصورة ما توقف ولا لحظة.
 * الدورات أعداد صحيحة من طول الريل، فآخر فريم = أول فريم (الريل يعيد نفسه بدون ما يبين).
 */
export const Breath: React.FC<{total: number; children: React.ReactNode}> = ({total, children}) => {
  const f = useCurrentFrame();
  const wave = (period: number, ph = 0) => Math.sin((2 * Math.PI * Math.max(1, Math.round(total / period)) * f) / total + ph);
  const s = 1.035 + 0.03 * wave(100);
  const x = 16 * wave(82, 1);
  const y = 12 * wave(128, 2);
  const r = 0.6 * wave(180, 3);
  return <AbsoluteFill style={{transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${s.toFixed(4)}) rotate(${r.toFixed(3)}deg)`}}>{children}</AbsoluteFill>;
};

/* ---------- المشهد: سحبة جانبية بضباب أفقي، بدون قطع ---------- */
export const Scene: React.FC<{id: string; from: number; to: number; first?: boolean; last?: boolean; children: React.ReactNode}> = ({id, from, to, first, last, children}) => {
  const f = useCurrentFrame();
  if (f < from - 1 || (!last && f > to + 9)) return null;
  const e = first ? 1 : tw(f, from, 13, EASE.out);
  const x2 = last ? 0 : tw(f, to, 8, EASE.in);
  const x = (1 - e) * 250 - x2 * 640;
  const sd = (1 - e) * 34 + Math.sin(Math.PI * Math.min(1, x2)) * 18 + x2 * 30;
  const o = (first ? 1 : tw(f, from, 5, LIN)) * (last ? 1 : 1 - tw(f, to + 3, 5, LIN));
  return (
    <AbsoluteFill style={{transform: `translateX(${x}px)`, opacity: o, filter: sd > 0.6 ? `url(#${id})` : undefined}}>
      {sd > 0.6 ? (
        <svg width={0} height={0} style={{position: 'absolute'}}>
          <filter id={id} x="-40%" y="-5%" width="180%" height="110%">
            <feGaussianBlur stdDeviation={`${sd.toFixed(1)} 0`} />
          </filter>
        </svg>
      ) : null}
      {children}
    </AbsoluteFill>
  );
};

/* ---------- الكلام ---------- */
export type CapWord = {t: string; at: number};
export type CapLine = {big?: boolean; words: CapWord[]; size?: number; latin?: boolean};

const WordSpan: React.FC<{w: CapWord; out: number}> = ({w, out}) => {
  const f = useCurrentFrame();
  const p = tw(f, w.at, 5, EASE.out);
  const dim = tw(f, out - 5, 5, LIN);
  const q = tw(f, out, 7, EASE.in);
  return (
    <span
      style={{
        display: 'inline-block',
        margin: '0 0.13em',
        opacity: p * (1 - 0.5 * dim) * (1 - q),
        filter: p < 1 || q > 0 ? `blur(${((1 - p) * 14 + q * 16).toFixed(1)}px)` : undefined,
        transform: `translateY(${((1 - p) * 10).toFixed(1)}px)`,
      }}
    >
      {w.t}
    </span>
  );
};

/** جملة وحدة: السطور ثابتة بمكانها، كل كلمة تطلع على فريمها، والجملة كلها تتغبّش وتروح عند `out`. */
export const Caption: React.FC<{y: number; lines: CapLine[]; out: number; x?: number; width?: number; dark?: boolean}> = ({y, lines, out, x = 60, width = 960, dark}) => {
  const f = useCurrentFrame();
  const first = Math.min(...lines.reduce<number[]>((all, l) => all.concat(l.words.map((w) => w.at)), []));
  if (f < first - 1 || f > out + 8) return null;
  const q = tw(f, out, 7, EASE.in);
  const key = dark ? KEY.dark : KEY.light;
  return (
    <div style={{position: 'absolute', left: x, width, top: y, display: 'flex', flexDirection: 'column', alignItems: 'center', direction: 'rtl', color: dark ? K.paper : K.ink}}>
      {lines.map((l, i) => {
        // التظليل يكبر مع الكلمات: كل كلمة تطلع تضيف حصتها من السطر
        const tot = l.words.reduce((n, w) => n + [...w.t].length + 1, 0) || 1;
        const m = l.words.reduce((n, w) => n + (([...w.t].length + 1) / tot) * tw(f, w.at + 1, 7, EASE.out), 0) * (1 - q);
        const marker = l.big && key === 'marker';
        return (
          <div
            key={i}
            style={{
              position: 'relative',
              isolation: 'isolate',
              whiteSpace: 'nowrap',
              padding: l.big ? '0 22px' : 0,
              fontFamily: l.big && !l.latin ? SERIF : SANS,
              fontWeight: l.big && !l.latin ? BIG.weight : SMALL.weight,
              fontSize: l.size ?? (l.big ? 124 : 64),
              lineHeight: l.big ? 1.4 : 1.55,
              marginTop: l.big ? 2 : 0,
              direction: l.latin ? 'ltr' : 'rtl',
              color: l.big ? (marker ? K.onAccent : K.accent) : undefined,
            }}
          >
            {marker ? <span style={{position: 'absolute', left: 0, right: 0, bottom: '17%', height: '46%', background: K.accent, borderRadius: 8, transform: `skewX(-7deg) scaleX(${m})`, transformOrigin: 'right center', zIndex: -1}} /> : null}
            {l.words.map((w, k) => (
              <WordSpan key={k} w={w} out={out} />
            ))}
          </div>
        );
      })}
    </div>
  );
};

/* ---------- خط رفيع براسه نقطة ---------- */
type P = [number, number];
const bez = (p0: P, p1: P, p2: P, t: number): P => [(1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]];
export const Arc: React.FC<{from: number; dur: number; out: number; p0: P; p1: P; p2: P; dark?: boolean}> = ({from, dur, out, p0, p1, p2, dark}) => {
  const f = useCurrentFrame();
  if (f < from || f > out + 10) return null;
  const p = tw(f, from, dur, EASE.inOut);
  const o = 1 - tw(f, out, 9, LIN);
  const [dx, dy] = bez(p0, p1, p2, p);
  const line = dark ? K.paper : K.ink;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', opacity: o}}>
      <path d={`M${p0[0]} ${p0[1]}Q${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`} pathLength={1} strokeDasharray={`${p} 1`} fill="none" stroke={rgba(line, 0.6)} strokeWidth={2.2} />
      <circle cx={dx} cy={dy} r={7} fill={K.accent} stroke={line} strokeWidth={2.4} />
    </svg>
  );
};

/** دائرة ترسم نفسها، وبعدها نقطة تدور عليها (للخاتمة). */
export const Ring: React.FC<{from: number; cx: number; cy: number; r: number; dark?: boolean}> = ({from, cx, cy, r, dark}) => {
  const f = useCurrentFrame();
  if (f < from) return null;
  const p = tw(f, from, 22, EASE.inOut);
  const ang = -90 + p * 360 + Math.max(0, f - from - 22) * 1.6;
  const rad = (ang * Math.PI) / 180;
  const c = 2 * Math.PI * r;
  const line = dark ? K.paper : K.ink;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute'}}>
      <circle cx={cx} cy={cy} r={r + 34} fill="none" stroke={rgba(line, 0.1)} strokeWidth={1.5} strokeDasharray="3 9" opacity={p} />
      <circle cx={cx} cy={cy} r={r} fill={dark ? rgba(K.night2, 0.75 * p) : rgba(K.hi, 0.75 * p)} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={line} strokeWidth={2.4} strokeDasharray={`${c * p} ${c}`} transform={`rotate(-90 ${cx} ${cy})`} />
      <circle cx={cx + Math.cos(rad) * r} cy={cy + Math.sin(rad) * r} r={8} fill={K.accent} stroke={line} strokeWidth={2.4} />
    </svg>
  );
};

/* ---------- أغراض مغبّشة قدّام ---------- */
export type PropKind = 'clapper' | 'hourglass' | 'reel' | 'lens' | 'horn';
const PROP: Record<PropKind, {vb: string; el: React.ReactNode}> = {
  clapper: {
    vb: '0 0 400 340',
    el: (
      <g>
        <rect x={30} y={122} width={340} height={200} rx={20} fill={K.ink} />
        <g transform="rotate(-13 44 112)">
          <rect x={30} y={58} width={340} height={56} rx={10} fill={K.ink} />
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M${62 + i * 84} 58h40l-26 56h-40z`} fill={K.accent} />
          ))}
        </g>
        <path d="M62 186h276M62 232h170M62 276h220" stroke={rgba(K.paper, 0.5)} strokeWidth={8} strokeLinecap="round" />
      </g>
    ),
  },
  hourglass: {
    vb: '0 0 300 420',
    el: (
      <g>
        <path d="M70 40H230C230 130 172 178 160 210C172 242 230 290 230 380H70C70 290 128 242 140 210C128 178 70 130 70 40Z" fill="rgba(255,255,255,0.6)" stroke={K.ink} strokeWidth={6} />
        <path d="M92 112H208C196 150 166 180 150 202C134 180 104 150 92 112Z" fill={K.accent} />
        <path d="M84 378C92 330 130 300 150 290C170 300 208 330 216 378Z" fill={K.accent} />
        <path d="M150 204V292" stroke={K.accent} strokeWidth={5} />
        <rect x={20} y={10} width={260} height={30} rx={9} fill={K.ink} />
        <rect x={20} y={380} width={260} height={30} rx={9} fill={K.ink} />
        <rect x={34} y={38} width={14} height={344} fill={K.ink} />
        <rect x={252} y={38} width={14} height={344} fill={K.ink} />
      </g>
    ),
  },
  reel: {
    vb: '0 0 400 400',
    el: (
      <g>
        <circle cx={200} cy={200} r={190} fill={K.ink} />
        <circle cx={200} cy={200} r={168} fill="none" stroke={rgba(K.paper, 0.22)} strokeWidth={4} />
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i * 72 * Math.PI) / 180;
          return <circle key={i} cx={200 + Math.cos(a) * 104} cy={200 + Math.sin(a) * 104} r={46} fill={K.paper} />;
        })}
        <circle cx={200} cy={200} r={34} fill={K.accent} />
        <circle cx={200} cy={200} r={10} fill={K.ink} />
      </g>
    ),
  },
  lens: {
    vb: '0 0 360 360',
    el: (
      <g>
        <path d="M228 228L326 326" stroke={K.ink} strokeWidth={40} strokeLinecap="round" />
        <circle cx={150} cy={150} r={112} fill={rgba(K.accent, 0.4)} stroke={K.ink} strokeWidth={26} />
        <path d="M92 122a66 66 0 0 1 60-40" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth={10} strokeLinecap="round" />
      </g>
    ),
  },
  horn: {
    vb: '0 0 420 320',
    el: (
      <g>
        <path d="M86 118L322 28V292L86 202Z" fill={K.ink} />
        <rect x={34} y={112} width={64} height={96} rx={14} fill={K.ink} />
        <ellipse cx={322} cy={160} rx={26} ry={132} fill={K.accent} stroke={K.ink} strokeWidth={8} />
        <path d="M120 206l18 78h44l-14-62" fill={K.ink} />
      </g>
    ),
  },
};

/** غرض كبير برا التركيز قدّام (واحد لكل فصل). يتحرك شوي وما يوقف. حطه بطرف الكادر عشان ما يغطي البطل. */
export const Prop: React.FC<{kind: PropKind; from: number; to: number; x: number; y: number; size: number; rot?: number; blur?: number; fromDx?: number; fromDy?: number; first?: boolean; spin?: number}> = ({kind, from, to, x, y, size, rot = 0, blur = 11, fromDx = 0, fromDy = 0, first, spin = 0}) => {
  const f = useCurrentFrame();
  if (f < from - 1 || f > to + 12) return null;
  const e = first ? tw(f, -14, 30, EASE.out) : tw(f, from, 22, EASE.out);
  const q = tw(f, to, 10, EASE.in);
  const t = f - from;
  const dx = (1 - e) * fromDx + q * fromDx * 1.3 + Math.sin(t / 37) * 9;
  const dy = (1 - e) * fromDy + q * fromDy * 1.3 + Math.cos(t / 43) * 12;
  const r = rot + Math.sin(t / 51) * 2.4 + spin * t + (1 - e) * 14;
  const o = (first ? 1 : tw(f, from, 8, LIN)) * (1 - q);
  const p = PROP[kind];
  return (
    <div style={{position: 'absolute', left: x, top: y, width: size, height: size, transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${r.toFixed(2)}deg)`, opacity: o * 0.92, filter: `blur(${(blur + (1 - e) * 10 + q * 14).toFixed(1)}px) drop-shadow(0 26px 30px ${rgba(K.ink, 0.18)})`}}>
      <svg viewBox={p.vb} width={size} height={size} style={{overflow: 'visible'}}>
        {p.el}
      </svg>
    </div>
  );
};

/* ---------- تابلت ثلاثي الأبعاد بانعكاس تحته ---------- */
/** `src` = صورة داخل public/ (لقطة من شغلك). بدون src حط أي محتوى بداخله. */
export const Tablet: React.FC<{src?: string; w: number; h: number; ry?: number; dark?: boolean; children?: React.ReactNode; reflect?: boolean}> = ({src, w, h, ry = 0, dark, children, reflect = true}) => {
  const face: React.CSSProperties = {width: w, height: h, borderRadius: 30, overflow: 'hidden', background: dark ? K.panel : K.card, border: `5px solid ${dark ? K.panel2 : K.ink}`, boxSizing: 'border-box', position: 'relative'};
  const inner = src ? <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}} /> : children;
  return (
    <div style={{width: w, transform: `rotateY(${ry}deg)`, transformStyle: 'preserve-3d'}}>
      <div style={{...face, boxShadow: `0 34px 50px ${rgba(K.ink, 0.2)}`}}>{inner}</div>
      {reflect ? (
        <div style={{...face, height: h * 0.34, border: 'none', marginTop: 10, opacity: 0.2, transform: 'scaleY(-1)', WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,1), rgba(0,0,0,0) 85%)', maskImage: 'linear-gradient(to top, rgba(0,0,0,1), rgba(0,0,0,0) 85%)', filter: 'blur(2px)'}}>
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: h}}>{inner}</div>
        </div>
      ) : null}
    </div>
  );
};

/** كبسولة بيضا تحت البطل: نقاط ألوانك + سطر تقني. */
export const MonoPill: React.FC<{at: number; out: number; y: number; text: string; dots?: string[]}> = ({at, out, y, text, dots = [K.paper, K.ink, K.accent]}) => {
  const f = useCurrentFrame();
  if (f < at || f > out + 8) return null;
  const p = tw(f, at, 9, EASE.out);
  const q = tw(f, out, 7, EASE.in);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: y, display: 'flex', justifyContent: 'center', opacity: p * (1 - q), transform: `translateY(${(1 - p) * 16}px)`, filter: p < 1 ? `blur(${(1 - p) * 8}px)` : undefined}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 12, background: K.card, borderRadius: 40, padding: '15px 30px', boxShadow: `0 10px 26px ${rgba(K.ink, 0.12)}`, direction: 'ltr'}}>
        {dots.map((c, i) => (
          <span key={i} style={{width: 20, height: 20, borderRadius: 10, background: c, border: `2px solid ${rgba(K.ink, 0.75)}`, boxSizing: 'border-box'}} />
        ))}
        <span style={{fontFamily: MONO, fontWeight: 700, fontSize: 23, letterSpacing: 2.5, color: K.ink, marginLeft: 10, whiteSpace: 'nowrap'}}>{text}</span>
      </div>
    </div>
  );
};

/** أي عنصر يدخل من ضباب ويطلع بضباب (للبطل واللوحات). */
export const Rise: React.FC<{at: number; out?: number; dx?: number; dy?: number; style?: React.CSSProperties; children: React.ReactNode}> = ({at, out = 1e9, dx = 0, dy = 26, style, children}) => {
  const f = useCurrentFrame();
  if (f < at - 1 || f > out + 9) return null;
  const p = tw(f, at, 11, EASE.out);
  const q = tw(f, out, 8, EASE.in);
  return (
    <div style={{position: 'absolute', ...style, opacity: p * (1 - q), transform: `translate(${((1 - p) * dx).toFixed(1)}px, ${((1 - p) * dy).toFixed(1)}px) scale(${(0.96 + 0.04 * p - 0.03 * q).toFixed(3)})`, filter: p < 1 || q > 0 ? `blur(${((1 - p) * 12 + q * 14).toFixed(1)}px)` : undefined}}>
      {children}
    </div>
  );
};

/** رقم الخطوة شبح كبير ورا العنوان. */
export const Ghost: React.FC<{n: string; at: number; dark?: boolean; y?: number}> = ({n, at, dark, y = 150}) => {
  const f = useCurrentFrame();
  const p = tw(f, at, 14, EASE.out);
  return <div style={{position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', fontFamily: MONO, fontWeight: 700, fontSize: 470, lineHeight: 1, letterSpacing: -10, color: dark ? rgba(K.paper, 0.055) : rgba(K.ink, 0.05), opacity: p, transform: `scale(${1.12 - 0.12 * p})`, direction: 'ltr'}}>{n}</div>;
};

/** وسم صغير فوق الكلام: «STEP 01 · الأسئلة». */
export const Tag: React.FC<{at: number; y: number; en: string; ar: string; dark?: boolean}> = ({at, y, en, ar, dark}) => {
  const f = useCurrentFrame();
  const p = tw(f, at, 9, EASE.out);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: y, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 14, opacity: p, direction: 'rtl', filter: p < 1 ? `blur(${(1 - p) * 8}px)` : undefined}}>
      <span style={{fontFamily: SANS, fontWeight: SMALL.weight, fontSize: 30, lineHeight: 1.6, color: dark ? K.paper : K.ink}}>{ar}</span>
      <span style={{width: 7, height: 7, borderRadius: 4, background: dark ? K.accent : K.ink}} />
      <span style={{fontFamily: MONO, fontWeight: 700, fontSize: 22, letterSpacing: 3, padding: '4px 12px', borderRadius: 8, background: K.accent, color: K.onAccent, direction: 'ltr'}}>{en}</span>
    </div>
  );
};

/** علامة صح (أو خطأ) تنط. */
export const Tick: React.FC<{at: number; size?: number; cross?: boolean}> = ({at, size = 46, cross}) => {
  const f = useCurrentFrame();
  const p = tw(f, at, 8, EASE.back);
  return (
    <span style={{width: size, height: size, borderRadius: size / 2, background: cross ? K.ink : K.accent, border: `3px solid ${K.ink}`, boxSizing: 'border-box', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none', transform: `scale(${Math.max(0, p)})`}}>
      <svg width={size * 0.52} height={size * 0.52} viewBox="0 0 24 24">
        <path d={cross ? 'M5 5l14 14M19 5L5 19' : 'M4 12.5l5 5L20 6.5'} fill="none" stroke={cross ? K.accent : K.onAccent} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
};

/** توقيعك بآخر الريل: شعارك (لو حطيته بـ brand.ts) + اسم حسابك. */
export const Signature: React.FC<{at: number; y: number; dark?: boolean}> = ({at, y, dark}) => {
  const f = useCurrentFrame();
  return (
    <Rise at={at} style={{left: 0, right: 0, top: y, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18}}>
      {BRAND.logo ? <Img src={staticFile(BRAND.logo)} style={{width: 240, height: 240, objectFit: 'contain', transform: `translateY(${Math.sin(f / 7) * 6}px) rotate(${Math.sin(f / 9) * 3}deg)`}} /> : null}
      <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 54, letterSpacing: 2, color: K.onAccent, background: K.accent, padding: '10px 32px', borderRadius: 18, direction: 'ltr', border: `3px solid ${dark ? K.paper : K.ink}`}}>{BRAND.handle}</div>
    </Rise>
  );
};
