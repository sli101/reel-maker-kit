/*
 * خطوط عربية مجانية من Google Fonts (رخصة مفتوحة، تنفع للتجاري).
 * تحتاج: npm i @remotion/google-fonts  (بنفس رقم نسخة remotion اللي بـ package.json).
 * تبي خط ثاني؟ ضيف له سطر import وسطر بالجدول، وتأكد من أوزانه بصفحته على fonts.google.com.
 */
import {loadFont as Alexandria} from '@remotion/google-fonts/Alexandria';
import {loadFont as Almarai} from '@remotion/google-fonts/Almarai';
import {loadFont as Amiri} from '@remotion/google-fonts/Amiri';
import {loadFont as Cairo} from '@remotion/google-fonts/Cairo';
import {loadFont as Changa} from '@remotion/google-fonts/Changa';
import {loadFont as ElMessiri} from '@remotion/google-fonts/ElMessiri';
import {loadFont as IBMPlexSansArabic} from '@remotion/google-fonts/IBMPlexSansArabic';
import {loadFont as JetBrainsMono} from '@remotion/google-fonts/JetBrainsMono';
import {loadFont as Lalezar} from '@remotion/google-fonts/Lalezar';
import {loadFont as MarkaziText} from '@remotion/google-fonts/MarkaziText';
import {loadFont as NotoKufiArabic} from '@remotion/google-fonts/NotoKufiArabic';
import {loadFont as NotoNaskhArabic} from '@remotion/google-fonts/NotoNaskhArabic';
import {loadFont as ReadexPro} from '@remotion/google-fonts/ReadexPro';
import {loadFont as Rubik} from '@remotion/google-fonts/Rubik';
import {loadFont as Tajawal} from '@remotion/google-fonts/Tajawal';

type Loader = (style: string, options: {weights: string[]; subsets: string[]}) => {fontFamily: string};
const row = (load: unknown, big: string, small: string) => ({load: load as Loader, big, small});

/** لكل خط: أثقل وزن عنده للكلمة الكبيرة، ووزن عريض لباقي الكلام. */
const TABLE = {
  NotoNaskhArabic: row(NotoNaskhArabic, '700', '600'), // نسخ، طابع مجلة
  Amiri: row(Amiri, '700', '700'), // نسخ كلاسيكي
  MarkaziText: row(MarkaziText, '700', '600'), // نسخ جرايد
  ElMessiri: row(ElMessiri, '700', '600'), // أنيق
  Lalezar: row(Lalezar, '400', '400'), // عريض جداً، للعناوين بس
  Cairo: row(Cairo, '900', '700'), // عصري
  Tajawal: row(Tajawal, '900', '700'), // ناعم
  Almarai: row(Almarai, '800', '700'), // واضح
  Alexandria: row(Alexandria, '900', '700'), // هندسي
  Rubik: row(Rubik, '900', '700'), // مدوّر
  Changa: row(Changa, '800', '600'), // تقني
  NotoKufiArabic: row(NotoKufiArabic, '900', '700'), // كوفي
  IBMPlexSansArabic: row(IBMPlexSansArabic, '700', '600'), // رسمي نظيف
  ReadexPro: row(ReadexPro, '700', '600'), // عريض مريح
};

export type FontName = keyof typeof TABLE;
export const FONT_NAMES = Object.keys(TABLE) as FontName[];

/** يحمّل الخط (الرندر ينتظره) ويرجّع اسمه ووزنه. */
export const font = (name: FontName, role: 'big' | 'small') => {
  const f = TABLE[name] ?? TABLE.Cairo;
  const weight = f[role];
  const {fontFamily} = f.load('normal', {weights: [weight], subsets: ['arabic', 'latin']});
  return {family: `"${fontFamily}", sans-serif`, weight: Number(weight)};
};

export const MONO = (JetBrainsMono as unknown as Loader)('normal', {weights: ['400', '700'], subsets: ['latin']}).fontFamily;
