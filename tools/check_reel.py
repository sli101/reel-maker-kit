"""فاحص الريل قبل النشر: python tools/check_reel.py out/video.mp4

يمسك:
  1. فريم أسود.
  2. صورة واقفة: نسبة الفترات اللي الصورة فيها شبه ثابتة (الهدف ≤ 5%).
  3. سكتة أطول من ثانية وسط الكلام (غالباً جملة انقصّت أو مشهد طوله أكثر من صوته).
  4. صوت ينقطع فجأة بآخر الفيديو (كلمة مقطوعة).
  5. الصوت أقصر من الفيديو بوايد.
يحتاج ffmpeg و numpy (pip install numpy).
"""
import re
import subprocess
import sys

import numpy as np


def run(args):
    return subprocess.run(args, capture_output=True, text=True, encoding="utf-8", errors="ignore")


def duration(path, stream):
    r = run(["ffprobe", "-v", "error", "-select_streams", stream, "-show_entries", "stream=duration",
             "-of", "csv=p=0", path])
    try:
        return float(r.stdout.strip().splitlines()[0])
    except (ValueError, IndexError):
        return 0.0


def check(path):
    bad = []
    vdur, adur = duration(path, "v:0"), duration(path, "a:0")

    # 1) فريم أسود
    err = run(["ffmpeg", "-hide_banner", "-i", path, "-vf", "blackdetect=d=0.1:pix_th=0.08", "-an", "-f", "null", "-"]).stderr
    for s, e in re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", err):
        bad.append(f"فريم أسود من {float(s):.1f}ث لين {float(e):.1f}ث")

    # 2) صورة واقفة: فرق كل فريمين (كل 0.5ث) بدقة صغيرة
    data = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", "fps=2,scale=96:170,format=gray",
                           "-f", "rawvideo", "-"], capture_output=True).stdout
    frames = np.frombuffer(data, np.uint8)
    n = len(frames) // (96 * 170)
    if n > 2:
        fr = frames[: n * 96 * 170].reshape(n, 170, 96).astype(float)
        diff = np.abs(np.diff(fr, axis=0)).mean(axis=(1, 2))
        still = (diff < 1.0).mean() * 100
        line = f"صورة شبه واقفة: {still:.0f}% من الوقت"
        if still > 5:
            bad.append(line + " (الهدف ≤ 5%: زِد حركة مستمرة أو «نَفَس كاميرا»)")
        else:
            print("✅ " + line)

    # 3) سكتات وسط الكلام
    err = run(["ffmpeg", "-hide_banner", "-i", path, "-af", "silencedetect=n=-40dB:d=1.0", "-vn", "-f", "null", "-"]).stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    for s, e in zip(starts, ends):
        if s > 0.5 and e < adur - 0.5:
            bad.append(f"سكتة {e - s:.1f}ث وسط الكلام عند {s:.1f}ث (جملة مقطوعة؟ أو مشهد أطول من صوته)")

    # 4) الكلمة الأخيرة مقطوعة: آخر 60 ملي ثانية عالية
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vn", "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                         capture_output=True).stdout
    a = np.frombuffer(pcm, np.int16).astype(float)
    if len(a) > 16000:
        tail = a[-int(0.06 * 16000):]
        db = 20 * np.log10(np.sqrt((tail ** 2).mean()) / 32768 + 1e-9)
        if db > -24:
            bad.append(f"آخر الصوت عالي ({db:.0f} dB): غالباً آخر كلمة مقطوعة. خل ثانية هدوء بالنهاية")

    # 5) طول الصوت
    if vdur and adur and adur < vdur - 1.0:
        bad.append(f"الصوت ({adur:.1f}ث) أقصر من الفيديو ({vdur:.1f}ث)")

    print("\n".join("❌ " + b for b in bad) if bad else "✅ الريل سليم")
    print("\n⚠️ تذكير: الفاحص ما يسمع اللهجة ولا النطق. صاحب الحساب لازم يسمع الصوت قبل «نعم».")
    return 1 if bad else 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    if len(sys.argv) < 2:
        sys.exit("الاستخدام: python tools/check_reel.py out/video.mp4")
    sys.exit(check(sys.argv[1]))
