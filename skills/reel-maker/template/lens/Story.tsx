/*
 * قالب «قصة»: نفس البنية كل مرة، والمكان والشخصيات جديدين بكل ريل.
 *   1) واحد يقول مشكلة يحسها المشاهد (هي الهوك، بصوته هو)
 *   2) اللي جنبه يقول الحل
 *   3) النتيجة تنشاف (شاشة اللابتوب: قبل ← بعد)
 *   4) الطلب
 * لقطة وحدة بدون قطع، والحلوق تتحرك مع الصوت.
 *
 * ⚠️ لا تعيد نفس المشهد بكل ريل: غيّر SETTING (المكان) والشخصيات والأغراض. وكل غرض بالمشهد شي معروف له اسم
 *    (فنجان، جوال، لابتوب، دلة). ممنوع أشكال أو ألوان مجردة قدّام الشخصيات.
 *    الفحص: حط فريم الهوك جنب هوك آخر ريل قصة سويته. يشبهون بنظرة؟ غيّر المكان.
 *
 * التسجيل بـ src/Root.tsx:
 *   import {Story, STORY_FRAMES} from './lens/Story';
 *   <Composition id="Story" component={Story} durationInFrames={STORY_FRAMES} fps={30} width={1080} height={1920} />
 *
 * لكل ريل: انسخ الملف باسم جديد، وغيّر LINES (`who`: 'A' صاحب المشكلة، 'B' اللي عنده الحل)،
 * وSETTING (وين صارت القصة)، وPROBLEM (وش بجواله)، وBEFORE/AFTER (شاشة اللابتوب قبل وبعد).
 */
import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {BRAND} from './brand';
import {Bot, Clock, Cup, Dallah, Frame, Laptop, Person, Phone, Table, Window, blinkAt} from './cast';
import {Breath, Caption, CapLine, DarkBg, K, MONO, Paper, Rise, SANS, SERIF, Signature, Tick, rgba} from './kit';
import {Beat, EASE, Word, buildTimeline, lerp, tw} from './timeline';

type Who = 'A' | 'B';
/** السكربت: جملة لكل مشهد. الأولى يقولها صاحب المشكلة بنفسه (هي الهوك). */
const LINES: (Beat & {who: Who})[] = [
  {role: 'hook', who: 'A', vo: 'تعبت… كل شغلي أسويه بإيدي!', sec: 3.2},
  {role: 'help', who: 'B', vo: 'لا تتعب! فيه أداة تسويه عنك… ببلاش.', sec: 4.0},
  {role: 'how', who: 'B', vo: 'تقول لها وش تبي… وتخلّصه بدقيقة!', sec: 4.4},
  {role: 'cta', who: 'B', vo: 'تبي نفسها؟ اكتب الكلمة بالتعليقات.', sec: 4.6},
];
/**
 * وين صارت القصة (اختاره صاحب الحساب بالمقابلة، وغيّره بكل ريل):
 *   'cafe' قهوة: نافذة + كوبين · 'office' دوام: ساعة جدار + كوبين · 'majlis' ديوانية/مجلس: برواز + دلة وفناجين
 * تبي مكان ثاني (سيارة، مطبخ، محل)؟ ارسمه بنفس الطريقة: أغراض معروفة لها اسم بـ cast.tsx.
 */
const SETTING: 'cafe' | 'office' | 'majlis' = (BRAND as {setting?: 'cafe' | 'office' | 'majlis'}).setting ?? 'majlis';
/** وش بجوال صاحب المشكلة بالهوك: رقم يخوّف + وش هو. */
const PROBLEM = {count: 128, unit: 'مهمة'};
/** شاشة اللابتوب: قبل الحل وبعده. */
const BEFORE = {big: '128', small: 'مهمة باقية'};
const AFTER = {big: '0', small: 'خلصت بدقيقة'};
/** اللي عنده الحل: من brand.ts ('friend' صاحبه، أو 'bot' روبوت بلونك). */
const HELPER: 'bot' | 'friend' = (BRAND as {helper?: 'bot' | 'friend'}).helper ?? 'friend';

/*
 * مع صوت:
 *   python tools/voice.py words public/vo --ts src/lens/Story.timing.ts   ← توقيت الكلمات
 *   python tools/mouth.py public/vo --ts src/lens/Story.mouth.ts          ← فتحة الحلق لكل فريم
 * وبدّل السطرين تحت بـ:  import {TIMING} from './Story.timing';  و  import {MOUTH} from './Story.mouth';
 */
type Timing = {secs: number[]; audio: string[]; captions: Word[]};
const TIMING = null as Timing | null;
const MOUTH = null as {fps: number; v: number[]}[] | null;

const TAIL = 1.4;
const SCRIPT: (Beat & {who: Who})[] = LINES.map((b, i) => (TIMING ? {...b, sec: TIMING.secs[i] + (i === LINES.length - 1 ? TAIL : 0), audio: TIMING.audio[i]} : b));
const tl = buildTimeline(SCRIPT, TIMING ? TIMING.captions : null);
export const STORY_FRAMES = tl.total;

const B = tl.b;
const W = tl.w;
const END = tl.total;
const ln = (role: string, ks: number[], opt: Partial<CapLine> = {}): CapLine => {
  const ws = tl.words(role);
  return {...opt, words: ks.map((k) => ({t: ws[k] ?? '', at: W(role, k)}))};
};
const full = (role: string, ks: number[], opt: Partial<CapLine> = {}): CapLine => ({...ln(role, ks, opt), words: ln(role, ks).words.map((w) => ({...w, at: -12}))});
const cut = (role: string) => B(role) - 4;
/** حجم السطر الكبير حسب طوله: الخطوط العريضة (Cairo، Tajawal) تاخذ عرض أكثر، فالسطر يصغر بدل ما ينقص. */
const fit = (role: string, ks: number[], max: number) => {
  const chars = ks.reduce((n, k) => n + [...(tl.words(role)[k] ?? '')].length + 1, 0);
  return Math.min(max, Math.round(1900 / Math.max(1, chars)));
};
/** القصة فاتحة، إلا لو هويتك 'dark' (mix = فاتحة، لأن المسرح واحد بدون قطع). */
const DK = BRAND.mode === 'dark';

/* ---------- الحلق: من موجة الصوت، أو تقدير من الكلمات ---------- */
const mouthOf = (who: Who, f: number) => {
  let v = 0;
  SCRIPT.forEach((s, i) => {
    if (s.who !== who) return;
    const {start, end, words} = tl.beats[i];
    if (f < start || f >= end) return;
    if (MOUTH && MOUTH[i]) {
      const env = MOUTH[i];
      const k = Math.floor(((f - start) / 30) * env.fps);
      v = env.v[Math.min(env.v.length - 1, Math.max(0, k))] ?? 0;
      return;
    }
    if (!words.length) return;
    const last = words[words.length - 1] + 7;
    if (f < words[0] - 1 || f > last) return;
    // بدون صوت: الحلق ينفتح ويتسكّر مع المقاطع، ويتسكّر بالفواصل بين الكلمات
    const near = words.reduce((p, w) => (w <= f ? w : p), words[0]);
    const local = f - near;
    v = Math.abs(Math.sin(local * 0.85 + near)) * (0.55 + 0.45 * Math.abs(Math.sin(near * 1.7))) * (local < 1 ? 0.4 : 1);
  });
  return Math.min(1, v * 1.25);
};

/* ---------- المسرح ---------- */
const A_BOX = {x: 150, y: 1040, w: 340, h: 630};
const B_BOX = {x: 590, y: 1040, w: 340, h: 630};
const TABLE_Y = 1440;
const LAP = {x: 390, w: 300}; // صغير: لما ينفتح ما يغطي الوجوه

/** clean = بدون كلام (لخلفية الغلاف). */
export const Story: React.FC<{clean?: boolean}> = ({clean}) => {
  const f = useCurrentFrame();
  const t = f / 30;

  /* ---- الكاميرا: على صاحب المشكلة بالهوك ← الاثنين ← شاشة اللابتوب ← الاثنين ---- */
  const keys = [
    {at: 0, s: 1.22, x: 250, y: -40},
    {at: B('help') + 2, s: 1.0, x: 0, y: 0},
    {at: W('how', 1), s: 1.6, x: 0, y: -330},
    {at: B('cta') + 2, s: 1.0, x: 0, y: 0},
  ];
  let cam = keys[0];
  for (let i = 1; i < keys.length; i++) {
    const p = tw(f, keys[i].at - 6, 18, EASE.inOut);
    cam = {at: 0, s: lerp(cam.s, keys[i].s, p), x: lerp(cam.x, keys[i].x, p), y: lerp(cam.y, keys[i].y, p)};
  }

  /* ---- الجوالات: صاحب المشكلة يرفع جواله بالهوك، وصاحبه يرفع جواله بالحل ---- */
  const aPhone = 1 - tw(f, B('help') + 6, 10, EASE.inOut);
  const bPhone = tw(f, W('help', 2), 10, EASE.back) * (1 - tw(f, W('how', 0), 10, EASE.inOut));
  const open = tw(f, W('how', 0), 14, EASE.out);
  const solved = tw(f, W('how', 4), 10, EASE.out);
  const count = Math.round(PROBLEM.count * (1 - tw(f, W('how', 4), 12, EASE.inOut)));

  /* ---- المزاج ---- */
  const happy = f >= W('how', 4) + 6;
  const aMood = happy ? 'happy' : f >= B('help') + 10 ? 'calm' : 'sad';
  const aArmR = Math.max(aPhone * 0.85, happy ? 0.8 + Math.sin(t * 9) * 0.06 : 0.06);
  const aArmL = happy ? 0.8 + Math.sin(t * 9 + 1) * 0.06 : 0.06;
  const aJump = happy ? Math.abs(Math.sin((f - W('how', 4)) / 5)) * -18 * (1 - tw(f, B('cta') + 20, 20)) : 0;
  const bArmL = Math.max(bPhone * 0.85, f >= B('cta') ? tw(f, B('cta'), 10) * 0.95 : 0.06);

  const latinKey = /^[\x20-\x7E]+$/.test(BRAND.keyword);
  const endAt = END - 40;
  const wall = DK ? K.night : K.paper;

  return (
    <AbsoluteFill style={{background: wall, overflow: 'hidden'}}>
      <Paper />
      {DK ? <DarkBg ranges={[[-30, END + 30]]} /> : null}
      <Breath total={END}>
        <AbsoluteFill style={{transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.s})`, transformOrigin: '540px 1300px'}}>
          {/* ---- المكان ---- */}
          <div style={{position: 'absolute', left: -300, right: -300, top: 1560, height: 600, background: rgba(DK ? K.paper : K.ink, 0.06)}} />
          {/* زينة الجدار تختفي وقت الزوم على اللابتوب عشان ما تركب على الكلام فوق */}
          <div style={{position: 'absolute', inset: 0, opacity: Math.max(0, Math.min(1, (1.38 - cam.s) / 0.12))}}>
            {SETTING === 'cafe' ? <Window x={170} y={780} w={260} h={190} /> : null}
            {SETTING === 'office' ? <Clock x={290} y={870} r={80} f={f} /> : null}
            {SETTING === 'majlis' ? <Frame x={170} y={790} w={260} h={170} /> : null}
          </div>

          {/* ---- الشخصيات (ورا الطاولة) ---- */}
          <div style={{position: 'absolute', left: A_BOX.x, top: A_BOX.y + aJump, width: A_BOX.w, height: A_BOX.h, transform: `rotate(${(Math.sin(t * 2) * 1.5).toFixed(2)}deg)`, transformOrigin: '50% 100%'}}>
            <Person mouth={mouthOf('A', f)} mood={aMood} armL={aArmL} armR={aArmR} look={f >= B('help') ? 1 : 0} eye={blinkAt(f, 0)} />
          </div>
          <div style={{position: 'absolute', left: B_BOX.x, top: B_BOX.y + (HELPER === 'bot' ? Math.sin(t * 3.2) * 8 : 0), width: B_BOX.w, height: B_BOX.h, transform: `rotate(${(Math.sin(t * 2.3 + 1) * 1.5).toFixed(2)}deg)`, transformOrigin: '50% 100%'}}>
            {HELPER === 'bot' ? (
              <Bot mouth={mouthOf('B', f)} armL={bArmL} look={f < B('cta') ? -1 : 0} eye={blinkAt(f, 2)} />
            ) : (
              <Person mouth={mouthOf('B', f)} mood="happy" shirt={K.accent} hair="#5A3A22" armL={bArmL} look={f < B('cta') ? -1 : 0} eye={blinkAt(f, 2)} />
            )}
          </div>

          {/* ---- الطاولة وأغراضها ---- */}
          <Table x={70} y={TABLE_Y} w={940} />
          {SETTING === 'majlis' ? <Dallah x={140} y={TABLE_Y + 4} s={0.9} /> : <Cup x={170} y={TABLE_Y + 4} steam={f} />}
          <Cup x={800} y={TABLE_Y + 4} s={SETTING === 'majlis' ? 0.7 : 1} steam={SETTING === 'majlis' ? f + 20 : undefined} />
          <Laptop x={LAP.x} y={TABLE_Y + 6} w={LAP.w} open={open}>
            <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: Math.max(0, 1 - solved * 2.5)}}>
              <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 96, lineHeight: 1, color: '#E0646A', direction: 'ltr'}}>{BEFORE.big}</div>
              <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 30, lineHeight: 1.6, color: K.paper}}>{BEFORE.small}</div>
            </div>
            <div style={{position: 'absolute', inset: 0, background: K.accent, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: solved}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 14, direction: 'rtl'}}>
                <Tick at={W('how', 4) + 2} size={70} />
                <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 96, lineHeight: 1, color: K.onAccent, direction: 'ltr'}}>{AFTER.big}</div>
              </div>
              <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 32, lineHeight: 1.6, color: K.onAccent}}>{AFTER.small}</div>
            </div>
          </Laptop>

          {/* ---- جوال صاحب المشكلة: الرقم يخوّف ---- */}
          {aPhone > 0.02 ? (
            <div style={{opacity: aPhone}}>
              <Phone x={498} y={1250 + (1 - aPhone) * 160} w={150} rot={-8} buzz={f < B('help') ? f : undefined}>
                <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', direction: 'rtl'}}>
                  <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 64, lineHeight: 1.1, color: '#E0646A', direction: 'ltr'}}>{count}</div>
                  <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 30, lineHeight: 1.6, color: K.ink}}>{PROBLEM.unit}</div>
                </div>
              </Phone>
            </div>
          ) : null}
          {/* ---- جوال صاحبه: الحل ---- */}
          {bPhone > 0.02 ? (
            <div style={{opacity: Math.min(1, bPhone * 2)}}>
              <Phone x={590} y={1250 + (1 - bPhone) * 140} w={150} rot={8}>
                <div style={{position: 'absolute', inset: 0, background: K.accent, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6}}>
                  <Tick at={W('help', 3)} size={66} />
                  <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 34, lineHeight: 1.6, color: K.onAccent}}>ببلاش</div>
                </div>
              </Phone>
            </div>
          ) : null}
        </AbsoluteFill>

        {/* ================= الكلام (برا الكاميرا عشان ما يتقص) ================= */}
        {clean ? null : (
        <>
        <Caption dark={DK} y={300} out={cut('help') - 6} lines={[full('hook', [0]), full('hook', [1, 2, 3, 4], {big: true, size: fit('hook', [1, 2, 3, 4], 110)})]} />
        <Caption dark={DK} y={300} out={cut('how') - 6} lines={[ln('help', [0, 1]), ln('help', [2, 3, 4, 5], {big: true, size: fit('help', [2, 3, 4, 5], 110)}), ln('help', [6], {size: 64})]} />
        <Caption dark={DK} y={300} out={cut('cta') - 6} lines={[ln('how', [0, 1, 2, 3]), ln('how', [4, 5], {big: true, size: fit('how', [4, 5], 124)})]} />
        <Caption dark={DK} y={250} out={END + 30} lines={[ln('cta', [0, 1]), {big: true, latin: latinKey, size: latinKey ? 150 : 120, words: [{t: BRAND.keyword, at: W('cta', 1)}]}]} />

        {/* شريط الطلب: الكلمة ← وش يوصلك (نفس اللي بالغلاف) */}
        <Rise at={W('cta', 1) + 4} out={END + 30} dy={40} style={{left: 0, right: 0, top: 640, display: 'flex', justifyContent: 'center'}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 16, background: K.card, border: `5px solid ${K.ink}`, borderRadius: 30, padding: '8px 28px', boxShadow: `8px 8px 0 ${K.accent}`, direction: 'rtl', whiteSpace: 'nowrap'}}>
            <span style={{fontFamily: SANS, fontWeight: 700, fontSize: 52, lineHeight: 1.6, color: K.ink}}>اكتب</span>
            <span style={{fontFamily: latinKey ? MONO : SERIF, fontWeight: 700, fontSize: 56, lineHeight: 1.6, color: K.onAccent, background: K.accent, border: `4px solid ${K.ink}`, borderRadius: 16, padding: '0 16px'}}>{BRAND.keyword}</span>
            <span style={{fontFamily: SANS, fontWeight: 700, fontSize: 52, lineHeight: 1.6, color: K.ink}}>← {BRAND.delivers || 'يوصلك بالخاص'}</span>
          </div>
        </Rise>
        <Signature dark={DK} at={endAt} y={BRAND.logo ? 760 : 820} />
        </>
        )}
      </Breath>

      {/* ---- الصوت ---- */}
      {SCRIPT.map((b, i) =>
        b.audio ? (
          <Sequence key={i} from={tl.beats[i].start} layout="none">
            <Audio src={staticFile(b.audio)} />
          </Sequence>
        ) : null,
      )}
    </AbsoluteFill>
  );
};
