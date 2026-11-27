"""كروت «نعم / لا» على جوالك عن طريق تطبيق ntfy (ببلاش، بدون حساب).

  python tools/decide.py setup                                   # مرة وحدة: يسوي اسم موضوع سري
  python tools/decide.py ask <id> "السؤال؟" --why "السبب" [--preview <رابط>] [--urgent]
  python tools/decide.py answers                                 # الأجوبة الجديدة
  python tools/decide.py pending                                 # الكروت اللي ما انرد عليها

شلون يشتغل:
- الكرت ينرسل لموضوعك السري على ntfy.sh، وفيه 3 أزرار: ✅ نعم · ❌ لا · ✏️ اكتب ردك.
- الضغط على الزر يرسل «yes|<id>» أو «no|<id>» لموضوع الردود (<الموضوع>-r). ما يحتاج سيرفر.
- «✏️ اكتب ردك» يفتح صفحة تكتب فيها تعليماتك («نعم بس غيّر الهوك»).
- ntfy.sh يحفظ الرسايل 12 ساعة بس، فشغّل `answers` أول كل شغل.
- لا تكتب بالكرت أسماء ناس ولا أسرار: الموضوع السري يحميه الاسم بس.
"""
import argparse
import json
import secrets
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TOPIC_FILE = ROOT / ".ntfy_topic"          # لا ترفعه لـ GitHub (موجود بـ .gitignore)
LOG = ROOT / "decisions.jsonl"
SERVER = "https://ntfy.sh"


def topic() -> str:
    if not TOPIC_FILE.exists():
        sys.exit("ما فيه موضوع: شغّل أول مرة  python tools/decide.py setup")
    return TOPIC_FILE.read_text(encoding="utf-8").strip()


def rows():
    if not LOG.exists():
        return []
    return [json.loads(l) for l in LOG.read_text(encoding="utf-8").splitlines() if l.strip()]


def append(row):
    with LOG.open("a", encoding="utf-8") as f:
        f.write(json.dumps(row, ensure_ascii=False) + "\n")


def post(body):
    req = urllib.request.Request(SERVER, data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
                                 headers={"Content-Type": "application/json; charset=utf-8"}, method="POST")
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.status


def setup(_a):
    if TOPIC_FILE.exists():
        print(f"موضوعك موجود: {topic()}")
    else:
        t = "reels-" + secrets.token_hex(6)
        TOPIC_FILE.write_text(t, encoding="utf-8")
        print(f"موضوعك السري: {t}")
    print("بتطبيق ntfy: اضغط + واكتب نفس الاسم بالضبط واشترك.")
    gi = ROOT / ".gitignore"
    lines = gi.read_text(encoding="utf-8").splitlines() if gi.exists() else []
    for item in (".ntfy_topic", "decisions.jsonl"):
        if item not in lines:
            lines.append(item)
    gi.write_text("\n".join(lines) + "\n", encoding="utf-8")


def ask(a):
    reply = f"{SERVER}/{topic()}-r"
    actions = [
        {"action": "http", "label": "✅ نعم", "url": reply, "method": "POST", "body": f"yes|{a.id}", "clear": True},
        {"action": "http", "label": "❌ لا", "url": reply, "method": "POST", "body": f"no|{a.id}", "clear": True},
        {"action": "view", "label": "✏️ اكتب ردك", "url": reply, "clear": True},
    ]
    msg = a.question + (f"\n{a.why}" if a.why else "")
    if a.preview:
        msg += "\n(اضغط الكرت تشوف المعاينة)"
    body = {"topic": topic(), "title": a.title, "message": msg[:400], "priority": 5 if a.urgent else 4,
            "tags": ["question"], "actions": actions}
    if a.preview:
        body["click"] = a.preview
    status = post(body)
    append({"t": int(time.time()), "type": "ask", "id": a.id, "question": a.question})
    print("انرسل ✅" if status == 200 else f"ما انرسل ({status})")


def answers(a):
    with urllib.request.urlopen(f"{SERVER}/{topic()}-r/json?poll=1&since={a.since}", timeout=20) as r:
        lines = r.read().decode("utf-8").splitlines()
    log = rows()
    seen = {x.get("msg") for x in log if x.get("type") == "answer"}
    asked = {x["id"]: x for x in log if x.get("type") == "ask"}
    new = []
    for l in lines:
        m = json.loads(l)
        if m.get("event") != "message" or m["id"] in seen:
            continue
        text = (m.get("message") or "").strip()
        ans, _, did = text.partition("|")
        if ans in ("yes", "no") and did:
            row = {"t": m["time"], "type": "answer", "id": did, "answer": ans, "msg": m["id"]}
        elif text:
            # رد مكتوب: يروح للكرت اللي اسمه بأوله («<id>: ...») أو لآخر كرت انرسل قبله
            head, sep, rest = text.partition(":")
            if sep and head.strip() in asked:
                did, note = head.strip(), rest.strip()
            else:
                before = [x for x in log if x.get("type") == "ask" and x["t"] <= m["time"]]
                did, note = (before[-1]["id"] if before else "?"), text
            row = {"t": m["time"], "type": "answer", "id": did, "answer": "text", "note": note[:500], "msg": m["id"]}
        else:
            continue
        append(row)
        new.append(row)
    if not new:
        print("ما فيه أجوبة جديدة")
    for row in new:
        label = {"yes": "✅ نعم", "no": "❌ لا"}.get(row["answer"], f"✏️ «{row.get('note', '')}»")
        print(f"{label} | {row['id']} | {asked.get(row['id'], {}).get('question', '?')}")


def pending(_a):
    log = rows()
    done = {x["id"] for x in log if x.get("type") == "answer"}
    left = [x for x in log if x.get("type") == "ask" and x["id"] not in done]
    print("\n".join(f"⏳ {x['id']} | {x['question']}" for x in left) or "كل الكروت انرد عليها")


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("setup").set_defaults(f=setup)
    s = sub.add_parser("ask")
    s.add_argument("id")
    s.add_argument("question")
    s.add_argument("--why", default="")
    s.add_argument("--preview")
    s.add_argument("--title", default="🟢 قرار")
    s.add_argument("--urgent", action="store_true")
    s.set_defaults(f=ask)
    s = sub.add_parser("answers")
    s.add_argument("--since", default="12h")
    s.set_defaults(f=answers)
    sub.add_parser("pending").set_defaults(f=pending)
    a = p.parse_args()
    a.f(a)


if __name__ == "__main__":
    main()
