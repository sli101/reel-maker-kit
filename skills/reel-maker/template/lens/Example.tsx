/*
 * ريل تجربة (~13 ثانية): يوريك هويتك وهي تتحرك قبل ما تسوي أول ريل.
 * Claude ينسخ هالملف باسم جديد لكل ريل ويغيّر المشاهد. اللي يبقى ثابت: طريقة الربط بالكلمات (W)، حدود المشاهد (bound)، والقطع من kit.tsx.
 *
 * التسجيل بـ src/Root.tsx:
 *   import {LensExample, EXAMPLE_FRAMES} from './lens/Example';
 *   <Composition id="LensExample" component={LensExample} durationInFrames={EXAMPLE_FRAMES} fps={30} width={1080} height={1920} />
 */
import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {BRAND} from './brand';
import {Arc, Breath, Caption, CapLine, DarkBg, Ghost, Hud, K, MONO, MonoPill, Paper, Prop, Ring, Rise, SANS, SERIF, Scene, Signature, Tablet, Tag, Tick, contrast, darkAmount, rgba} from './kit';
import {Beat, Word, buildTimeline, tw} from './timeline';

/** السكربت: جملة لكل مشهد. `sec` = تقدير طولها (بدون صوت). */
const LINES: Beat[] = [
  {role: 'hook', vo: 'هذي ريلاتك… بألوانك إنت!', sec: 3.0},
  {role: 'words', vo: 'الكلام يطلع… كلمة كلمة.', sec: 3.0},
  {role: 'brand', vo: 'لونك وخطك… محفوظين بكل ريل.', sec: 3.4},
  {role: 'cta', vo: 'اكتب الكلمة بالتعليقات.', sec: 4.0},
];

/*
 * مع صوت: بعد `python tools/voice.py words public/vo --ts src/lens/Example.timing.ts`
 * بدّل السطر اللي تحت بـ:   import {TIMING} from './Example.timing';
 * فكل جملة تاخذ طول صوتها وملفها، وكل كلمة تطلع على فريم نطقها.
 */
type Timing = {secs: number[]; audio: string[]; captions: Word[]};
const TIMING = null as Timing | null;

const TAIL = 1.3; // ثواني بعد آخر كلمة لتوقيعك
const SCRIPT: Beat[] = LINES.map((b, i) => (TIMING ? {...b, sec: TIMING.secs[i] + (i === LINES.length - 1 ? TAIL : 0), audio: TIMING.audio[i]} : b));
const tl = buildTimeline(SCRIPT, TIMING ? TIMING.captions : null);
export const EXAMPLE_FRAMES = tl.total;

const B = tl.b;
const W = tl.w;
/** سطر كلام: أرقام الكلمات من جملة المشهد. */
const ln = (role: string, ks: number[], opt: Partial<CapLine> = {}): CapLine => {
  const ws = tl.words(role);
  return {...opt, words: ks.map((k) => ({t: ws[k] ?? '', at: W(role, k)}))};
};
/** عنوان الهوك: كامل من أول فريم (المشاهد يقرر بأول ثانية، فلا تخليه ينتظر الكلمات). */
const full = (role: string, ks: number[], opt: Partial<CapLine> = {}): CapLine => ({...ln(role, ks, opt), words: ln(role, ks).words.map((w) => ({...w, at: -12}))});
/* حدود المشاهد: المشهد يطلع قبل الجملة الجاية بـ 10 فريمات، والجاي يدخل قبلها بـ 6 (فالسحبة تخلص مع أول كلمة). */
const cut = (role: string) => B(role) - 4;
const bound = (a: string | null, b: string | null) => ({from: a ? cut(a) - 2 : 0, to: b ? cut(b) - 6 : tl.total});

const S1 = bound(null, 'words');
const S2 = bound('words', 'brand');
const S3 = bound('brand', 'cta');
const S4 = bound('cta', null);
const END = tl.total;
const endAt = END - 40;

/* الغامق والفاتح حسب اختيارك بـ brand.ts */
const ALL: [number, number][] = [[-30, END + 30]];
const DARK: [number, number][] = BRAND.mode === 'dark' ? ALL : BRAND.mode === 'mix' ? [[S2.from, S2.to]] : [];
const dkScene = (n: number) => BRAND.mode === 'dark' || (BRAND.mode === 'mix' && n === 2);

/** كرت صغير يمثّل ريل من ريلاتك (بدّله بلقطات حقيقية: <Tablet src="shots/1.jpg" />). */
const Mock: React.FC<{v: 0 | 1 | 2}> = ({v}) => {
  const bg = [K.paper, K.night, K.accent][v];
  const fg = [K.ink, K.paper, K.onAccent][v];
  const hot = contrast(K.accent, bg) >= 3 ? K.accent : fg; // لون الهوية بس لو ينقرا على هالخلفية
  return (
    <div style={{width: '100%', height: '100%', background: bg, padding: '34px 26px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16}}>
      <div style={{width: '52%', height: 12, borderRadius: 6, background: rgba(fg, 0.3)}} />
      <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 60, lineHeight: 1.5, color: hot}}>ريلك</div>
      <div style={{width: '78%', height: 14, borderRadius: 7, background: rgba(fg, 0.75)}} />
      <div style={{width: '60%', height: 14, borderRadius: 7, background: rgba(fg, 0.4)}} />
      <div style={{flex: 1, width: '100%', borderRadius: 20, background: rgba(fg, 0.12), border: `3px solid ${rgba(fg, 0.5)}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <svg width={70} height={70} viewBox="0 0 24 24">
          <path d="M7 4l13 8-13 8z" fill={hot} />
        </svg>
      </div>
    </div>
  );
};

export const LensExample: React.FC = () => {
  const f = useCurrentFrame();
  const dk = darkAmount(f, DARK);
  const float = (k: number) => Math.sin(f / 26 + k * 1.7) * 7;

  /* ---- 2 · الكلمات على الصوت ---- */
  const CHIPS = ['الكلام', 'يطلع', 'كلمة', 'كلمة'];
  const said = [0, 1, 2, 3].reduce((n, k) => (f >= W('words', k) ? n + 1 : n), 0);

  /* ---- 3 · هويتك ---- */
  const ROWS: {label: string; value: string; swatch?: boolean; at: number}[] = [
    {label: 'لونك', value: BRAND.accent.toUpperCase(), swatch: true, at: W('brand', 0)},
    {label: 'خطك', value: BRAND.bigFont, at: W('brand', 1)},
    {label: 'حسابك', value: BRAND.handle, at: W('brand', 2)},
  ];

  let acc = 0;
  const latinKey = /^[\x20-\x7E]+$/.test(BRAND.keyword);

  return (
    <AbsoluteFill style={{background: K.paper, overflow: 'hidden'}}>
      <Paper />
      <DarkBg ranges={DARK} />

      <Breath total={END}>
      {/* ============ 1 · الهوك ============ */}
      <Scene id="s1" from={S1.from} to={S1.to} first>
        <Caption dark={dkScene(1)} y={330} out={S1.to} lines={[full('hook', [0, 1]), full('hook', [2, 3], {big: true})]} />
        <Arc dark={dkScene(1)} from={4} dur={34} out={S1.to - 4} p0={[130, 800]} p1={[540, 690]} p2={[950, 790]} />
        {(
          [
            [0, 300, 520, 26, 66, 900, -14],
            [1, 380, 640, 0, 350, 830, -14],
            [2, 300, 520, -26, 714, 900, -14],
          ] as [0 | 1 | 2, number, number, number, number, number, number][]
        ).map(([v, w, h, ry, left, top, at]) => (
          <Rise key={v} at={at} out={S1.to} dx={0} dy={70} style={{left, top: top + float(v), perspective: 1500}}>
            <Tablet w={w} h={h} ry={ry}>
              <Mock v={v} />
            </Tablet>
          </Rise>
        ))}
        <MonoPill at={12} out={S1.to} y={1590} text={`${BRAND.accent.toUpperCase()} · ${BRAND.bigFont} · 30 FPS`} />
        <Prop kind="clapper" first from={0} to={S1.to} x={-250} y={1500} size={600} rot={-14} blur={13} fromDx={-200} fromDy={160} />
      </Scene>

      {/* ============ 2 · كلمة كلمة ============ */}
      <Scene id="s2" from={S2.from} to={S2.to}>
        <Caption dark={dkScene(2)} y={330} out={S2.to} lines={[ln('words', [0, 1]), ln('words', [2, 3], {big: true})]} />
        <Rise at={S2.from + 3} style={{left: 90, top: 850, width: 900}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 6, height: 230, direction: 'ltr'}}>
            {Array.from({length: 46}).map((_, i) => {
              const h = 30 + Math.abs(Math.sin(i * 1.31) * 140) + Math.sin(f / 3 + i) * 14;
              const done = i / 46 < tw(f, W('words', 0), Math.max(12, W('words', 3) - W('words', 0) + 10), (t) => t);
              return <span key={i} style={{flex: 1, height: h, borderRadius: 4, background: done ? K.accent : rgba(dkScene(2) ? K.paper : K.ink, 0.25)}} />;
            })}
          </div>
          <div style={{display: 'flex', flexWrap: 'wrap', gap: 14, justifyContent: 'center', direction: 'rtl', marginTop: 50}}>
            {CHIPS.map((t, i) => (
              <span key={i} style={{fontFamily: SANS, fontWeight: 700, fontSize: 60, lineHeight: 1.6, padding: '2px 24px', borderRadius: 18, color: i === said - 1 ? K.onAccent : dkScene(2) ? K.paper : K.ink, background: i === said - 1 ? K.accent : 'transparent', opacity: i < said ? 1 : 0.25, transform: `scale(${i === said - 1 ? 1.08 : 1})`}}>
                {t}
              </span>
            ))}
          </div>
          <div style={{fontFamily: MONO, fontSize: 22, letterSpacing: 2.5, color: rgba(dkScene(2) ? K.paper : K.ink, 0.55), textAlign: 'center', marginTop: 44, direction: 'ltr'}}>WORD = FRAME</div>
        </Rise>
        <Prop kind="reel" from={S2.from} to={S2.to} x={760} y={1500} size={520} blur={10} spin={0.4} fromDx={240} fromDy={160} />
      </Scene>

      {/* ============ 3 · هويتك ============ */}
      <Scene id="s3" from={S3.from} to={S3.to}>
        <Ghost n="01" at={S3.from + 1} dark={dkScene(3)} />
        <Tag at={S3.from + 3} y={250} en="IDENTITY" ar="هويتك" dark={dkScene(3)} />
        <Caption dark={dkScene(3)} y={330} out={S3.to} lines={[ln('brand', [0, 1]), ln('brand', [2], {big: true}), ln('brand', [3, 4], {size: 56})]} />
        {ROWS.map((r, i) => (
          <Rise key={i} at={r.at - 1} dx={60} dy={0} style={{left: 90, top: 900 + i * 172}}>
            <div style={{width: 900, height: 136, borderRadius: 34, background: K.card, boxShadow: `0 14px 30px ${rgba(K.ink, 0.1)}`, display: 'flex', alignItems: 'center', gap: 22, padding: '0 34px', boxSizing: 'border-box', direction: 'rtl'}}>
              <Tick at={r.at + 8} size={58} />
              <span style={{fontFamily: SANS, fontWeight: 700, fontSize: 52, lineHeight: 1.6, color: K.ink}}>{r.label}</span>
              <span style={{flex: 1}} />
              <span style={{fontFamily: MONO, fontWeight: 700, fontSize: 32, letterSpacing: 1.5, color: K.gray, direction: 'ltr'}}>{r.value}</span>
              {r.swatch ? <span style={{width: 60, height: 60, borderRadius: 18, background: K.accent, border: `3px solid ${K.ink}`, boxSizing: 'border-box', flex: 'none'}} /> : null}
            </div>
          </Rise>
        ))}
        <Prop kind="lens" from={S3.from} to={S3.to} x={-250} y={1480} size={600} rot={-12} blur={12} fromDx={-260} fromDy={180} />
      </Scene>

      {/* ============ 4 · الخاتمة ============ */}
      <Scene id="s4" from={S4.from} to={S4.to} last>
        <Ring dark={dkScene(4)} from={S4.from + 2} cx={540} cy={860} r={400} />
        <Caption dark={dkScene(4)} x={160} width={760} y={600} out={endAt} lines={[ln('cta', [0], {size: 60}), {big: true, latin: latinKey, size: latinKey ? 170 : 130, words: [{t: BRAND.keyword, at: W('cta', 1)}]}, ln('cta', [2], {size: 50})]} />
        <Signature at={endAt + 5} y={BRAND.logo ? 650 : 810} dark={dkScene(4)} />
      </Scene>

      </Breath>

      <Hud dark={dk} chapters={[{at: 0, label: 'HOOK'}, {at: S2.from, label: 'WORDS'}, {at: S3.from, label: 'IDENTITY'}, {at: S4.from, label: 'CTA'}]} />

      {/* ---- الصوت: كل جملة تنحط عند أول فريم بمشهدها ---- */}
      {SCRIPT.map((b, i) => {
        const from = acc;
        acc = tl.beats[i].end;
        return b.audio ? (
          <Sequence key={i} from={from} layout="none">
            <Audio src={staticFile(b.audio)} />
          </Sequence>
        ) : null;
      })}
    </AbsoluteFill>
  );
};

