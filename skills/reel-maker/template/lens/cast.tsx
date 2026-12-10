/*
 * الشخصيات: مرسومة بالكود (SVG)، وتاخذ ألوانها من brand.ts.
 *   - Person: إنسان (صاحب المشكلة، أو صاحبه اللي يعرف الحل)
 *   - Bot: روبوت مساعد بلون هويتك (اللي يحل المشكلة)
 * الحلق (mouth) رقم من 0 (مسكّر) إلى 1 (مفتوح على الآخر): يجي من موجة صوت الجملة (tools/mouth.py)،
 * أو يتقدّر من توقيت الكلمات لو ما فيه صوت. كل شي دالة صافية من الفريم: لا Math.random.
 */
import React from 'react';
import {K, SANS, contrast, rgba} from './kit';

export type Mood = 'sad' | 'calm' | 'happy';

/** رمشة قصيرة كل ~2.5 ثانية، وكل شخصية بتوقيت غير. */
export const blinkAt = (f: number, seed = 0) => {
  const t = (f + seed * 37) % 76;
  return t < 3 ? [0.15, 0.05, 0.5][t] : 1;
};

type BodyProps = {
  /** فتحة الحلق 0–1 */
  mouth?: number;
  mood?: Mood;
  /** رفع اليد اليمنى (من جهة المشاهد اليسار) 0–1 */
  armL?: number;
  /** رفع اليد الثانية 0–1 */
  armR?: number;
  /** وين يطالع: -1 يسار، 1 يمين */
  look?: number;
  /** الرمشة من blinkAt */
  eye?: number;
};

const STROKE = 6;

/** فم يتكلم: بيضاوي يكبر مع الصوت، وابتسامة أو زعل لما يسكت. */
const Mouth: React.FC<{x: number; y: number; m: number; mood: Mood; w?: number}> = ({x, y, m, mood, w = 24}) => {
  if (m > 0.04) {
    const ry = 3 + 25 * m;
    const rx = w * (1 - 0.25 * m);
    return (
      <g>
        <ellipse cx={x} cy={y + ry * 0.35} rx={rx} ry={ry} fill={K.ink} />
        <ellipse cx={x} cy={y + ry * 0.95} rx={rx * 0.6} ry={ry * 0.38} fill="#E0646A" />
      </g>
    );
  }
  const d = mood === 'sad' ? `M${x - w} ${y + 10} Q${x} ${y - 8} ${x + w} ${y + 10}` : mood === 'happy' ? `M${x - w - 4} ${y - 4} Q${x} ${y + 26} ${x + w + 4} ${y - 4}` : `M${x - w} ${y + 2} Q${x} ${y + 9} ${x + w} ${y + 2}`;
  return <path d={d} fill="none" stroke={K.ink} strokeWidth={STROKE} strokeLinecap="round" />;
};

/** ذراع تدور من الكتف: 0 = نازلة، 1 = مرفوعة فوق. */
const Arm: React.FC<{sx: number; sy: number; up: number; side: 1 | -1; color: string; hand: string; len?: number}> = ({sx, sy, up, side, color, hand, len = 150}) => {
  const ang = side * (8 + up * 150);
  return (
    <g transform={`rotate(${ang.toFixed(2)} ${sx} ${sy})`}>
      <rect x={sx - 19} y={sy - 10} width={38} height={len} rx={19} fill={color} stroke={K.ink} strokeWidth={STROKE} />
      <circle cx={sx} cy={sy + len + 4} r={22} fill={hand} stroke={K.ink} strokeWidth={STROKE} />
    </g>
  );
};

/**
 * إنسان. الإحداثيات داخل مربع 300×560، والرجول عند تحت.
 * `shirt` و`hair` اختياريين: الافتراضي من ألوانك (رمادي هادي للي عنده المشكلة).
 */
export const Person: React.FC<BodyProps & {shirt?: string; hair?: string; skin?: string}> = ({mouth = 0, mood = 'calm', armL = 0, armR = 0, look = 0, eye = 1, shirt = K.gray, hair = K.ink, skin = '#F2C9A0'}) => {
  const ex = look * 7;
  const brow = mood === 'sad' ? 9 : 0; // الفرحان حواجبه مقوّسة فوق (مو V زعلان)
  return (
    <svg viewBox="-40 -20 380 600" width="100%" height="100%" style={{overflow: 'visible'}}>
      {/* رجول */}
      <rect x={100} y={420} width={42} height={140} rx={18} fill={K.ink} />
      <rect x={158} y={420} width={42} height={140} rx={18} fill={K.ink} />
      {/* الذراعين ورا الجسم */}
      <Arm sx={70} sy={282} up={armL} side={1} color={shirt} hand={skin} />
      <Arm sx={230} sy={282} up={armR} side={-1} color={shirt} hand={skin} />
      {/* الجسم */}
      <path d="M58 300 Q58 252 110 250 L190 250 Q242 252 242 300 L236 440 Q150 456 64 440 Z" fill={shirt} stroke={K.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      <path d="M128 252 L150 284 L172 252" fill="none" stroke={K.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      {/* راس */}
      <rect x={133} y={226} width={34} height={34} fill={skin} stroke={K.ink} strokeWidth={STROKE} />
      <circle cx={58} cy={150} r={18} fill={skin} stroke={K.ink} strokeWidth={STROKE} />
      <circle cx={242} cy={150} r={18} fill={skin} stroke={K.ink} strokeWidth={STROKE} />
      <circle cx={150} cy={140} r={96} fill={skin} stroke={K.ink} strokeWidth={STROKE} />
      <path d="M56 128 Q58 36 150 36 Q244 36 246 124 Q214 92 176 98 Q150 70 112 94 Q78 92 56 128 Z" fill={hair} stroke={K.ink} strokeWidth={STROKE} strokeLinejoin="round" />
      {/* عيون وحواجب */}
      <ellipse cx={116 + ex} cy={146} rx={12} ry={14 * eye} fill={K.ink} />
      <ellipse cx={184 + ex} cy={146} rx={12} ry={14 * eye} fill={K.ink} />
      <path d={mood === 'happy' ? 'M98 112 Q115 100 132 110' : `M98 ${116 + brow} L132 ${116 - brow * 0.6}`} stroke={K.ink} strokeWidth={STROKE} strokeLinecap="round" />
      <path d={mood === 'happy' ? 'M168 110 Q185 100 202 112' : `M168 ${116 - brow * 0.6} L202 ${116 + brow}`} stroke={K.ink} strokeWidth={STROKE} strokeLinecap="round" />
      <circle cx={92} cy={182} r={13} fill={rgba('#E0646A', mood === 'happy' ? 0.45 : 0.18)} />
      <circle cx={208} cy={182} r={13} fill={rgba('#E0646A', mood === 'happy' ? 0.45 : 0.18)} />
      <Mouth x={150 + ex * 0.5} y={190} m={mouth} mood={mood} />
    </svg>
  );
};

/** روبوت مساعد بلون هويتك: راس شاشة غامقة، عيون بلون الهوية، وحلق موجة صوت. */
export const Bot: React.FC<BodyProps & {body?: string}> = ({mouth = 0, mood = 'happy', armL = 0, armR = 0, look = 0, eye = 1, body = K.accent}) => {
  const ex = look * 8;
  // العيون والحلق على شاشة غامقة: بلون هويتك لو ينقرا عليها، وإلا أبيض
  const glow = contrast(body, K.night) >= 3 ? body : K.paper;
  const bars = [0.55, 0.9, 1, 0.8, 0.5];
  return (
    <svg viewBox="-40 -20 380 600" width="100%" height="100%" style={{overflow: 'visible'}}>
      {/* هوائي */}
      <line x1={150} y1={40} x2={150} y2={-2} stroke={K.ink} strokeWidth={STROKE} strokeLinecap="round" />
      <circle cx={150} cy={-10} r={16} fill={body} stroke={K.ink} strokeWidth={STROKE} />
      <Arm sx={66} sy={300} up={armL} side={1} color={body} hand={K.card} len={140} />
      <Arm sx={234} sy={300} up={armR} side={-1} color={body} hand={K.card} len={140} />
      {/* الجسم يطفو (بدون رجول) */}
      <rect x={66} y={262} width={168} height={210} rx={60} fill={body} stroke={K.ink} strokeWidth={STROKE} />
      <circle cx={150} cy={360} r={30} fill={K.card} stroke={K.ink} strokeWidth={STROKE} />
      <path d="M137 360 l9 9 l17 -19" fill="none" stroke={K.ink} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" />
      {/* راس */}
      <rect x={40} y={40} width={220} height={196} rx={66} fill={body} stroke={K.ink} strokeWidth={STROKE} />
      <rect x={66} y={70} width={168} height={136} rx={46} fill={K.night} stroke={K.ink} strokeWidth={STROKE} />
      <ellipse cx={116 + ex} cy={124} rx={15} ry={17 * eye} fill={glow} />
      <ellipse cx={184 + ex} cy={124} rx={15} ry={17 * eye} fill={glow} />
      {mouth > 0.04 ? (
        bars.map((b, i) => {
          const h = 6 + 34 * mouth * b;
          return <rect key={i} x={122 + i * 12 + ex * 0.5} y={172 - h / 2} width={8} height={h} rx={4} fill={glow} />;
        })
      ) : (
        <path d={mood === 'sad' ? `M128 ${180 + ex * 0} Q150 168 172 180` : 'M126 168 Q150 190 174 168'} fill="none" stroke={glow} strokeWidth={7} strokeLinecap="round" />
      )}
      {/* ظل تحته (يطفو) */}
      <ellipse cx={150} cy={560} rx={90} ry={14} fill={rgba(K.ink, 0.18)} />
    </svg>
  );
};

/* ---------- أغراض المكان: كل غرض شي معروف له اسم (ممنوع أشكال وألوان مجردة) ---------- */

/** طاولة: سطح + واجهة. الشخصيات وراها فتبين قاعدين. */
export const Table: React.FC<{x: number; y: number; w: number; h?: number; color?: string}> = ({x, y, w, h = 320, color = '#C89B6D'}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h}}>
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 34, borderRadius: 14, background: color, border: `${STROKE}px solid ${K.ink}`, boxSizing: 'border-box'}} />
    <div style={{position: 'absolute', left: 26, right: 26, top: 30, bottom: 0, background: `linear-gradient(${rgba(K.ink, 0.12)}, ${rgba(K.ink, 0.04)})`, borderLeft: `${STROKE}px solid ${K.ink}`, borderRight: `${STROKE}px solid ${K.ink}`, boxSizing: 'border-box'}} />
  </div>
);

/** فنجان/كوب. `steam` = بخار يتحرك (رقم الفريم). */
export const Cup: React.FC<{x: number; y: number; s?: number; color?: string; steam?: number}> = ({x, y, s = 1, color = K.card, steam}) => (
  <svg style={{position: 'absolute', left: x, top: y - 70 * s, overflow: 'visible'}} width={110 * s} height={120 * s} viewBox="0 -60 110 120">
    {steam !== undefined
      ? [0, 1].map((k) => <path key={k} d={`M${38 + k * 22} -8 q ${8 * Math.sin(steam / 7 + k)} -14 0 -26 q ${-8 * Math.sin(steam / 7 + k)} -12 0 -24`} fill="none" stroke={rgba(K.ink, 0.35)} strokeWidth={5} strokeLinecap="round" />)
      : null}
    <path d="M14 4 h72 l-8 52 q-2 6 -8 6 h-40 q-6 0 -8 -6 z" fill={color} stroke={K.ink} strokeWidth={STROKE} strokeLinejoin="round" />
    <path d="M84 14 q20 2 16 20 q-4 14 -20 12" fill="none" stroke={K.ink} strokeWidth={STROKE} />
  </svg>
);

/** دلة قهوة (للديوانية والمجلس). */
export const Dallah: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <svg style={{position: 'absolute', left: x, top: y - 150 * s, overflow: 'visible'}} width={130 * s} height={150 * s} viewBox="0 0 130 150">
    <path d="M40 150 q-14 -40 10 -70 l-4 -30 q16 -14 36 0 l-4 30 q24 30 10 70 z" fill="#D9B45A" stroke={K.ink} strokeWidth={STROKE} strokeLinejoin="round" />
    <path d="M50 50 q-30 -6 -46 -36" fill="none" stroke={K.ink} strokeWidth={STROKE} strokeLinecap="round" />
    <path d="M86 70 q30 10 20 50" fill="none" stroke={K.ink} strokeWidth={STROKE} strokeLinecap="round" />
    <circle cx={64} cy={18} r={10} fill="#D9B45A" stroke={K.ink} strokeWidth={STROKE} />
  </svg>
);

/** جوال بيد الشخصية: شاشته فيها أي محتوى (`children`). `buzz` = يهتز (رقم الفريم). */
export const Phone: React.FC<{x: number; y: number; w?: number; rot?: number; buzz?: number; children?: React.ReactNode}> = ({x, y, w = 130, rot = 0, buzz, children}) => {
  const shake = buzz !== undefined ? Math.sin(buzz * 2.6) * 3 : 0;
  return (
    <div style={{position: 'absolute', left: x - w / 2 + shake, top: y - w, width: w, height: w * 1.9, borderRadius: w * 0.2, background: K.ink, padding: w * 0.07, boxSizing: 'border-box', transform: `rotate(${rot + shake * 0.6}deg)`, boxShadow: `0 16px 30px ${rgba(K.ink, 0.25)}`}}>
      <div style={{width: '100%', height: '100%', borderRadius: w * 0.14, overflow: 'hidden', background: K.card, position: 'relative'}}>{children}</div>
    </div>
  );
};

/** لابتوب على الطاولة. `open` من 0 (مسكّر) إلى 1، والشاشة فيها أي محتوى. */
export const Laptop: React.FC<{x: number; y: number; w: number; open: number; children?: React.ReactNode}> = ({x, y, w, open, children}) => {
  const h = w * 0.62;
  return (
    <div style={{position: 'absolute', left: x, top: y - h, width: w, height: h + 26, perspective: 900}}>
      <div style={{position: 'absolute', left: w * 0.04, right: w * 0.04, bottom: 26, height: h, transformOrigin: '50% 100%', transform: `rotateX(${(1 - open) * 88}deg)`, borderRadius: 16, background: K.ink, padding: 10, boxSizing: 'border-box'}}>
        <div style={{width: '100%', height: '100%', borderRadius: 8, overflow: 'hidden', background: K.night, position: 'relative', opacity: Math.min(1, open * 1.6)}}>{children}</div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 28, borderRadius: '6px 6px 16px 16px', background: '#B9BCC4', border: `${STROKE}px solid ${K.ink}`, boxSizing: 'border-box'}} />
    </div>
  );
};

/** نافذة (للقهوة والبيت). */
export const Window: React.FC<{x: number; y: number; w: number; h: number}> = ({x, y, w, h}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 20, border: `${STROKE}px solid ${K.ink}`, background: 'linear-gradient(#BFE3F5, #E9F6FB)', boxSizing: 'border-box', overflow: 'hidden'}}>
    <div style={{position: 'absolute', left: '50%', top: 0, bottom: 0, width: STROKE, marginLeft: -STROKE / 2, background: K.ink}} />
    <div style={{position: 'absolute', top: '50%', left: 0, right: 0, height: STROKE, marginTop: -STROKE / 2, background: K.ink}} />
  </div>
);

/** ساعة جدار عقاربها تمشي (للدوام). */
export const Clock: React.FC<{x: number; y: number; r: number; f: number}> = ({x, y, r, f}) => (
  <svg style={{position: 'absolute', left: x - r, top: y - r}} width={r * 2} height={r * 2} viewBox="-50 -50 100 100">
    <circle r={46} fill={K.card} stroke={K.ink} strokeWidth={6} />
    <line x1={0} y1={0} x2={0} y2={-26} stroke={K.ink} strokeWidth={6} strokeLinecap="round" transform={`rotate(${f * 0.5})`} />
    <line x1={0} y1={0} x2={0} y2={-36} stroke={'#E0646A'} strokeWidth={4} strokeLinecap="round" transform={`rotate(${f * 6})`} />
  </svg>
);

/** برواز على الجدار (للديوانية والمجلس). */
export const Frame: React.FC<{x: number; y: number; w: number; h: number}> = ({x, y, w, h}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, border: `${STROKE}px solid ${K.ink}`, borderRadius: 10, background: 'linear-gradient(#F6D9A8, #E8B77A)', boxSizing: 'border-box', boxShadow: `inset 0 0 0 12px #FFF6E6`}}>
    <svg width="100%" height="100%" viewBox="0 0 100 70" preserveAspectRatio="none"><path d="M0 70 L30 34 L48 52 L66 28 L100 70 Z" fill="#C98A4B" /></svg>
  </div>
);
