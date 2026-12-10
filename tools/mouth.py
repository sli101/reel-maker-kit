"""حلق الشخصية يتحرك مع الصوت: فتحة الحلق لكل فريم، من موجة صوت كل جملة.

  python tools/mouth.py public/vo --ts src/lens/MyStory.mouth.ts

يقرا ملفات الجمل (01.wav، 02.wav… نفس اللي يطلّعها tools/voice.py split) ويكتب ملف فيه لكل جملة
قائمة أرقام من 0 (مسكّر) إلى 1 (مفتوح)، رقم لكل فريم. القالب Story.tsx يقراها ويحرّك فيها الحلق.

شلون يحسبها:
  - صوت عالي (حرف علة) = مفتوح، وتحت الذروة بـ 30 dB = مسكّر.
  - ينفتح على قمة كل مقطع ويتسكّر بين المقاطع (وإلا يبقى مفتوح طول الجملة ويبين مو طبيعي).
  - يفتح بسرعة ويسكّر أبطأ شوي، عشان ما يرجف.
يحتاج ffmpeg و numpy.
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 16000


def envelope(path, fps):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
                         capture_output=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    if len(x) == 0:
        sys.exit(f"ما قدرت أقرا الصوت: {path}")
    hop = SR // fps
    n = int(np.ceil(len(x) / hop))
    rms = np.array([np.sqrt(np.mean(x[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(n)])
    db = 20 * np.log10(rms)
    hi = np.percentile(db, 95)
    lo = hi - 30
    v = np.clip((db - lo) / (hi - lo), 0, 1) ** 1.6
    v[v < 0.12] = 0
    w = max(2, fps // 8)
    loc = np.zeros_like(db)
    for i in range(n):
        seg = db[max(0, i - w):i + w + 1]
        loc[i] = (db[i] - seg.min()) / (seg.max() - seg.min() + 1e-6)
    v = v * (0.15 + 0.85 * loc)
    out, prev = [], 0.0
    for t in v:
        prev = prev + (t - prev) * (0.85 if t > prev else 0.6)
        out.append(round(float(prev), 3))
    return out


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    p = argparse.ArgumentParser(description="فتحة الحلق لكل فريم من صوت كل جملة")
    p.add_argument("folder", help="مجلد ملفات الجمل (01.wav، 02.wav…)")
    p.add_argument("--ts", help="اكتب النتيجة ملف TypeScript بهالمسار (وإلا mouth.json بنفس المجلد)")
    p.add_argument("--fps", type=int, default=30)
    a = p.parse_args()
    folder = Path(a.folder)
    files = sorted(f for f in folder.iterdir() if re.fullmatch(r"\d{2}\.(wav|mp3|m4a)", f.name))
    if not files:
        sys.exit(f"ما لقيت ملفات 01.wav، 02.wav… داخل {folder}")
    data = []
    for f in files:
        v = envelope(f, a.fps)
        opened = sum(1 for t in v if t > 0.5)
        print(f"✅ {f.name}  {len(v)} فريم، مفتوح على الآخر بـ {opened} فريم")
        if opened == 0:
            print(f"   ⚠️ الحلق ما انفتح أبد بـ {f.name}: الصوت واطي وايد أو الملف فاضي؟")
        data.append({"fps": a.fps, "v": v})
    if a.ts:
        ts = Path(a.ts)
        ts.parent.mkdir(parents=True, exist_ok=True)
        ts.write_text("/* من tools/mouth.py — لا تعدّله بإيدك؛ أعد تشغيل الأداة لو تغيّر الصوت. */\n"
                      f"export const MOUTH: {{fps: number; v: number[]}}[] = {json.dumps(data)};\n", encoding="utf-8")
        print(f"\nانكتب: {ts}")
    else:
        (folder / "mouth.json").write_text(json.dumps(data), encoding="utf-8")
        print(f"\nانكتب: {folder / 'mouth.json'}")
    print("الجملة رقم N بالملف = الجملة رقم N بالسكربت. لو غيّرت ترتيب الجمل أو عددها، أعد تشغيل الأداة.")


if __name__ == "__main__":
    main()
