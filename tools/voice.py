"""أداة الصوت: تقص التسجيل لجمل، وتطلّع توقيت كل كلمة عشان الحركة تنربط فيها.

  1) قص ملف واحد لجمل (عند أطول الوقفات، مو بنص كلمة):
       python tools/voice.py split public/vo/full.mp3 6
     يطلّع public/vo/01.wav … 06.wav (6 = عدد جمل السكربت).

  2) فحص آخر كل جملة (كلمة مقطوعة، أو مقطع ينعاد مثل «موثوقة قة»):
       python tools/voice.py tails public/vo
     (ينشغّل لحاله بعد split.)

  3) توقيت الكلمات لكل الجمل:
       python tools/voice.py words public/vo --ts src/lens/MyReel.timing.ts --script script.txt
     (script.txt = جمل السكربت، جملة بكل سطر: يقارن آخر كلمة انسمعت مع آخر كلمة مكتوبة.)
     يكتب ملف فيه: طول كل جملة (secs)، اسم ملفها (audio)، وبداية كل كلمة (captions).

يحتاج ffmpeg، و: pip install faster-whisper
(أول تشغيل ينزّل موديل التفريغ، وبعدها يشتغل بدون نت.)
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path


def run(args):
    return subprocess.run(args, capture_output=True, text=True, encoding="utf-8", errors="ignore")


def duration(path):
    r = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)])
    try:
        return float(r.stdout.strip().splitlines()[0])
    except (ValueError, IndexError):
        sys.exit(f"ما قدرت أقرا الملف: {path}")


def silences(path, noise="-38dB", min_len=0.18):
    err = run(["ffmpeg", "-hide_banner", "-i", str(path), "-af", f"silencedetect=n={noise}:d={min_len}", "-vn", "-f", "null", "-"]).stderr
    starts = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    return list(zip(starts, ends))


def split(a):
    src = Path(a.file)
    n = a.count
    total = duration(src)
    sil = silences(src)
    # أول الكلام وآخره
    head = sil[0][1] if sil and sil[0][0] <= 0.05 else 0.0
    tail = sil[-1][0] if sil and len(sil[-1]) == 2 and sil[-1][1] >= total - 0.05 else total
    inner = [(s, e) for s, e in sil if s > head + 0.05 and e < tail - 0.05]
    if len(inner) < n - 1:
        sys.exit(f"❌ لقيت {len(inner)} وقفة بس، والمطلوب {n - 1} (بين {n} جملة).\n"
                 "   أعد التسجيل أو التوليد بوقفة أوضح بين الجمل (سطر فاضي أو «…» بين كل جملتين). لا تقص بنص الكلام.")
    cuts = sorted(sorted(inner, key=lambda p: p[1] - p[0], reverse=True)[: n - 1])
    shortest = min((e - s for s, e in cuts), default=9)
    points = [max(0.0, head - 0.12)] + [(s + e) / 2 for s, e in cuts] + [min(total, tail + 0.25)]
    out = []
    for i in range(n):
        dst = src.parent / f"{i + 1:02d}.wav"
        r = run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-ss", f"{points[i]:.3f}", "-to", f"{points[i + 1]:.3f}",
                 "-ac", "1", "-ar", "48000", str(dst)])
        if r.returncode:
            sys.exit(r.stderr)
        out.append((dst.name, points[i + 1] - points[i]))
    for name, d in out:
        print(f"✅ {name}  {d:.2f}ث")
    if shortest < 0.3:
        print(f"⚠️ أقصر وقفة انقص عندها = {shortest:.2f}ث. اسمع الجمل: لو فيه كلمة مقطوعة، أعد الصوت بوقفات أطول.")
    print("\nفحص آخر كل جملة:")
    bad = [b for name, _ in out for b in tail_report(src.parent / name)]
    print("\n".join("❌ " + b for b in bad) if bad else "✅ آخر كل جملة نظيف")
    print("\n⚠️ الأداة ما تسمع. اسمع كل ملف مرة وحدة وتأكد إن كل ملف = جملة وحدة كاملة.")
    return 1 if bad else 0


def tail_report(path):
    """يرسم آخر ثانية من الجملة (dB كل 20ms) ويدوّر: كلمة مقطوعة، أو مقطع قصير معزول بالآخر."""
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                         capture_output=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    hop = 320  # 20ms
    n = len(x) // hop
    if n < 10:
        return [f"{path.name}: الملف قصير وايد"]
    db = np.array([20 * np.log10(np.sqrt(np.mean(x[i * hop:(i + 1) * hop] ** 2)) + 1e-9) for i in range(n)])
    peak = np.percentile(db, 95)
    on = db > peak - 30
    last = db[-50:]
    bars = "".join(" ▁▂▃▄▅▆▇█"[int(np.clip((d - (peak - 40)) / 40 * 8, 0, 8))] for d in last)
    print(f"   {path.name} آخر ثانية: |{bars}|")
    bad = []
    if on[-3:].all():
        bad.append(f"{path.name}: الصوت يخلص وهو يتكلم (آخر 60ms عالية) ← آخر كلمة مقطوعة. خل 0.3ث هدوء بالآخر")
    # المقاطع (bursts) بآخر نص ثانية
    runs, i = [], 0
    while i < n:
        if on[i]:
            j = i
            while j < n and on[j]:
                j += 1
            runs.append((i, j))
            i = j
        else:
            i += 1
    if len(runs) >= 2:
        (a0, a1), (b0, b1) = runs[-2], runs[-1]
        gap, size = (b0 - a1) * 20, (b1 - b0) * 20
        if b0 >= n - 30 and 80 <= size <= 260 and 40 <= gap <= 300 and (a1 - a0) * 20 >= 160:
            bad.append(f"{path.name}: مقطع قصير ({size}ms) معزول بالآخر بعد سكتة {gap}ms ← غالباً آخر مقطع ينعاد "
                       "(«موثوقة قة») أو نَفَس. اسمعه، ولو تكرار: قص عند السكتة اللي قبله")
    return bad


def tails(a):
    folder = Path(a.folder)
    files = sorted(p for p in folder.iterdir() if re.fullmatch(r"\d{2}\.(wav|mp3|m4a)", p.name))
    if not files:
        sys.exit(f"ما لقيت ملفات 01.wav، 02.wav… داخل {folder}")
    bad = [b for f in files for b in tail_report(f)]
    print("\n".join("❌ " + b for b in bad) if bad else "✅ آخر كل جملة نظيف")
    print("⚠️ الرسمة تساعد بس: لو طوّلت أو قصّيت آخر جملة بيدك، اسمع آخرها بنفسك (الأداة ما تسمع).")
    return 1 if bad else 0


def words(a):
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        sys.exit("ثبّت المكتبة أول: pip install faster-whisper")
    folder = Path(a.folder)
    files = sorted(p for p in folder.iterdir() if re.fullmatch(r"\d{2}\.(wav|mp3|m4a)", p.name))
    if not files:
        sys.exit(f"ما لقيت ملفات 01.wav، 02.wav… داخل {folder}")
    model = WhisperModel(a.model, device="cpu", compute_type="int8")
    public = next((p for p in [folder, *folder.parents] if p.name == "public"), None)
    lines = []
    if a.script:
        lines = [l.strip() for l in Path(a.script).read_text(encoding="utf-8").splitlines() if l.strip()]
        if len(lines) != len(files):
            print(f"⚠️ السكربت فيه {len(lines)} جملة والملفات {len(files)}: الترتيب لازم يكون نفسه")
    norm = lambda w: re.sub(r"[^\w]", "", w).replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ة", "ه").replace("ى", "ي")
    problems = []
    secs, audio, captions, heard = [], [], [], []
    start_ms = 0.0
    for f in files:
        sec = round(duration(f), 2)
        segs, _ = model.transcribe(str(f), language=a.lang, word_timestamps=True, vad_filter=False)
        ws = [w for s in segs for w in s.words]
        for w in ws:
            captions.append({"startMs": round(start_ms + w.start * 1000), "t": w.word.strip()})
        heard.append(" ".join(w.word.strip() for w in ws))
        secs.append(sec)
        audio.append(f.relative_to(public).as_posix() if public else f.name)
        start_ms += sec * 1000
        print(f"✅ {f.name}  {sec:.2f}ث  {len(ws)} كلمة: {heard[-1]}")
        hw = [norm(w.word) for w in ws if norm(w.word)]
        if len(hw) >= 2 and len(hw[-1]) <= 3 and hw[-2].endswith(hw[-1]):
            problems.append(f"{f.name}: آخر مقطع ينعاد («{hw[-2]} {hw[-1]}») ← قص عند السكتة قبله")
        k = len(heard) - 1
        if lines and k < len(lines) and hw:
            want = [norm(w) for w in lines[k].split() if norm(w)]
            if want and want[-1][:3] != hw[-1][:3]:
                problems.append(f"{f.name}: آخر كلمة مكتوبة «{want[-1]}» وانسمعت «{hw[-1]}» ← ناقصة أو مقطوعة أو زيادة؟ اسمعها")
    data = {"secs": secs, "audio": audio, "captions": captions}
    if a.ts:
        ts = Path(a.ts)
        ts.parent.mkdir(parents=True, exist_ok=True)
        ts.write_text("/* من tools/voice.py — لا تعدّله بإيدك؛ أعد تشغيل الأداة لو تغيّر الصوت. */\n"
                      f"export const TIMING = {json.dumps(data, ensure_ascii=False, indent=2)};\n", encoding="utf-8")
        print(f"\nانكتب: {ts}")
    else:
        (folder / "timing.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"\nانكتب: {folder / 'timing.json'}")
    for pr in problems:
        print("❌ " + pr)
    print("قارن «اللي انسمع» فوق مع السكربت: كلمة ناقصة أو غلط = الصوت يحتاج إعادة، أو النطق يحتاج تشكيل.")
    print("⚠️ التفريغ يمسك الكلمة الغلط بس. اللهجة والنبرة يحكم عليهم صاحب الحساب بأذنه.")
    return 1 if problems else 0


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    p = argparse.ArgumentParser(description="قص الصوت لجمل + توقيت الكلمات")
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("split", help="قص ملف واحد لجمل عند أطول الوقفات")
    s.add_argument("file")
    s.add_argument("count", type=int, help="عدد الجمل بالسكربت")
    s.set_defaults(fn=split)
    w = sub.add_parser("words", help="توقيت كل كلمة بكل جملة")
    w.add_argument("folder")
    w.add_argument("--ts", help="اكتب النتيجة ملف TypeScript بهالمسار")
    w.add_argument("--model", default="medium", help="small أسرع، medium أدق (الافتراضي)")
    w.add_argument("--lang", default="ar")
    w.add_argument("--script", help="ملف نص فيه جمل السكربت، جملة بكل سطر")
    w.set_defaults(fn=words)
    t = sub.add_parser("tails", help="فحص آخر كل جملة: كلمة مقطوعة أو مقطع ينعاد")
    t.add_argument("folder")
    t.set_defaults(fn=tails)
    a = p.parse_args()
    sys.exit(a.fn(a) or 0)


if __name__ == "__main__":
    main()
