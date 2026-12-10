/*
 * هوية حسابك. Claude يعبّي هالملف بعد ما يسألك (سكل reel-maker، ملف INTERVIEW.md).
 * تقدر تعدّله بإيدك بأي وقت، وكل الريلات تاخذ التغيير من هني.
 */
import type {FontName} from './fonts';

export const BRAND = {
  /* ---- الحساب ---- */
  handle: '@yourname',
  about: '', // وش يقدّم حسابك، بجملة وحدة
  audience: '', // منو يشوفك
  dialect: '', // اللهجة اللي ينكتب وينقال فيها الريل

  /* ---- الشكل ---- */
  accent: '#2F6FEB', // لون هويتك. واحد بس. الأزرق هذا مو هوية أحد: مكان فاضي لين تجاوب المقابلة (سؤال 4)
  paper: '#F3F0E6', // الخلفية الفاتحة
  ink: '#0B0B0F', // لون الكلام
  night: '#0E0E12', // الخلفية الغامقة
  mode: 'mix' as 'light' | 'dark' | 'mix', // mix = المشكلة غامق والحل فاتح
  bigFont: 'NotoNaskhArabic' as FontName, // الكلمة الكبيرة
  smallFont: 'IBMPlexSansArabic' as FontName, // باقي الكلام
  logo: null as string | null, // اسم ملف داخل public/ (PNG بخلفية شفافة)، أو null
  helper: 'friend' as 'bot' | 'friend', // منو يقول الحل بقالب القصة: صاحب بقميص بلونك، أو روبوت بلونك
  setting: 'majlis' as 'cafe' | 'office' | 'majlis', // وين تصير قصصك عادة (كل ريل يقدر يغيّره)

  /* ---- الهدف ---- */
  goal: 'comment' as 'comment' | 'follow' | 'link' | 'dm',
  keyword: 'رابط', // الكلمة اللي يكتبونها بالتعليقات
  delivers: '', // وش يوصلهم لو كتبوها
  voice: 'google' as 'mine' | 'google' | 'none',
  seconds: 30, // طول الريل المعتاد
  cards: false, // كروت «نعم/لا» على الجوال (ntfy)
};
