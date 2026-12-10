/*
 * الغلاف (1080×1920): صورة من الريل نفسه + صندوق عنوان بلون هويتك فوق + شريط «اكتب «الكلمة» ← وش يوصلك» تحت.
 * كل الأغلفة بنفس الشكل = صفحة حسابك تبين مرتبة، والمشاهد يعرف من الغلاف وش يكسب لو علّق.
 * الكلام كله داخل وسط 3:4 (إنستغرام يقص الغلاف بصفحة الحساب لـ 1080×1440 من النص).
 *
 * التسجيل بـ src/Root.tsx:
 *   import {Cover, COVER_DEFAULT} from './lens/Cover';
 *   <Composition id="Cover" component={Cover} defaultProps={COVER_DEFAULT} durationInFrames={1} fps={30} width={1080} height={1920} />
 *
 * الخلفية: فريم من الريل بدون كلام (القالب Story يقبل clean):
 *   npx remotion still Story public/cover-bg.png --frame=<رقم فريم فيه البطل> --props='{"clean":true}'
 * الغلاف:
 *   npx remotion still Cover out/cover.png --props='{"bg":"cover-bg.png","title":"لا تسويها|بإيدك!","gift":"الأداة ببلاش"}'
 */
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {BRAND} from './brand';
import {K, MONO, Paper, SANS, SERIF, rgba} from './kit';

export type CoverProps = {
  /** صورة داخل public/ (فريم من الريل). فاضي = ورق بلون هويتك */
  bg?: string;
  /** العنوان: 3–6 كلمات، و«|» = سطر جديد */
  title: string;
  /** وش يوصلهم لو كتبوا الكلمة (الافتراضي من brand.ts) */
  gift?: string;
  /** الكلمة (الافتراضي من brand.ts) */
  word?: string;
};

export const COVER_DEFAULT: CoverProps = {title: 'لا تسويها|بإيدك!'};

const Bubble: React.FC<{s: number}> = ({s}) => (
  <svg width={s} height={s} viewBox="0 0 24 24" style={{flexShrink: 0}}>
    <path d="M4 4.5h16v11.5H10.5L6 20.5V16H4z" fill={K.accent} stroke={K.ink} strokeWidth={2} strokeLinejoin="round" />
  </svg>
);

export const Cover: React.FC<CoverProps> = ({bg, title, gift, word}) => {
  const kw = word || BRAND.keyword;
  const what = gift || BRAND.delivers || 'يوصلك بالخاص';
  const latin = /^[\x20-\x7E]+$/.test(kw);
  const lines = title.split('|');
  const size = Math.max(...lines.map((l) => [...l].length)) > 11 ? 84 : 100;
  return (
    <AbsoluteFill style={{background: K.paper}}>
      {bg ? <Img src={staticFile(bg)} style={{width: '100%', height: '100%', objectFit: 'cover'}} /> : <Paper />}
      {/* تظليل خفيف فوق عشان العنوان يبين على أي صورة */}
      <AbsoluteFill style={{background: `linear-gradient(to bottom, ${rgba(K.paper, 0.55)} 0%, ${rgba(K.paper, 0)} 40%)`}} />

      {/* العنوان: صندوق بلون هويتك */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 290, display: 'flex', justifyContent: 'center'}}>
        <div style={{maxWidth: 900, background: K.accent, border: `8px solid ${K.ink}`, borderRadius: 34, padding: '8px 44px 16px', boxShadow: `14px 14px 0 ${K.ink}`, transform: 'rotate(-2deg)', direction: 'rtl', textAlign: 'center'}}>
          {lines.map((l, i) => (
            <div key={i} style={{fontFamily: SERIF, fontWeight: 700, fontSize: size, lineHeight: 1.5, color: K.onAccent, whiteSpace: 'nowrap'}}>{l}</div>
          ))}
        </div>
      </div>

      {/* الشريط: اكتب «الكلمة» ← وش يوصلك */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1470, display: 'flex', justifyContent: 'center'}}>
        <div style={{height: 116, boxSizing: 'border-box', background: K.card, border: `6px solid ${K.ink}`, borderRadius: 34, boxShadow: `10px 10px 0 ${K.ink}`, display: 'flex', direction: 'rtl', alignItems: 'center', gap: 14, padding: '0 24px', whiteSpace: 'nowrap'}}>
          <Bubble s={56} />
          <span style={{fontFamily: SANS, fontWeight: 700, fontSize: 40, lineHeight: 1.6, color: K.ink}}>اكتب</span>
          <span style={{fontFamily: latin ? MONO : SANS, fontWeight: 700, fontSize: 42, lineHeight: 1.6, color: K.onAccent, background: K.accent, border: `5px solid ${K.ink}`, borderRadius: 18, padding: '0 14px', direction: latin ? 'ltr' : 'rtl'}}>«{kw}»</span>
          <span style={{fontFamily: SANS, fontWeight: 700, fontSize: 40, lineHeight: 1.6, color: K.ink}}>← {what}</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
