"""يرتّب ريلات الحسابات اللي تتابعها ويطلّع «الطاير»: الريل اللي أرقامه فوق عادة حسابه.

  python tools/rank_reels.py manager/scan/2026-12-07.csv            # أقوى 5
  python tools/rank_reels.py manager/scan/2026-12-07.csv --top 10 --min-x 1.5

الملف CSV بهالأعمدة (الترتيب ما يهم، والخانة اللي ما تعرفها خلها فاضية):
  account,url,date,views,likes,comments,caption

شلون يحسب:
- لكل حساب: وسيط تعليقاته ووسيط مشاهداته (من الريلات اللي فيها رقم).
- «كم ضعف» = رقم الريل ÷ وسيط حسابه. التعليقات أول (تقول إن الناس طلبوا شي)، والمشاهدات بعدها.
- الحساب اللي عنده أقل من 3 ريلات بأرقام: الضعف ما ينحسب له (ما فيه «عادة» نقارن فيها)، ويطلع بآخر القائمة.
- «طاير» = الضعف ≥ --min-x (الافتراضي 2).
- حساب صغير وسيطه تعليق واحد يطلع «389×» على ريل عادي، فالقسمة على 10 تعليقات و1,000 مشاهدة كحد أدنى (الوسيط اللي ينطبع = الحقيقي).
"""
import argparse
import csv
import statistics
import sys
from collections import defaultdict


def num(v):
    v = (v or "").strip().replace(",", "").replace("٬", "")
    if not v:
        return None
    mult = 1
    if v[-1] in "kK":
        mult, v = 1_000, v[:-1]
    elif v[-1] in "mM":
        mult, v = 1_000_000, v[:-1]
    try:
        return float(v) * mult
    except ValueError:
        return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("csv")
    ap.add_argument("--top", type=int, default=5)
    ap.add_argument("--min-x", type=float, default=2.0)
    a = ap.parse_args()
    try:  # ويندوز: الطرفية ما تطبع عربي بدون هذا
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass

    with open(a.csv, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    if not rows:
        sys.exit("الملف فاضي")
    need = {"account", "url"}
    if not need <= set(rows[0].keys()):
        sys.exit(f"لازم الأعمدة: account,url (+ views/comments). اللي لقيته: {list(rows[0].keys())}")

    by = defaultdict(list)
    for r in rows:
        r["_c"], r["_v"] = num(r.get("comments")), num(r.get("views"))
        by[r["account"].strip().lstrip("@")].append(r)

    out = []
    for acc, rs in by.items():
        cs = [r["_c"] for r in rs if r["_c"] is not None]
        vs = [r["_v"] for r in rs if r["_v"] is not None]
        mc = statistics.median(cs) if len(cs) >= 3 else None
        mv = statistics.median(vs) if len(vs) >= 3 else None
        dc = max(mc, 10) if mc is not None else None
        dv = max(mv, 1000) if mv is not None else None
        for r in rs:
            xc = r["_c"] / dc if (mc is not None and r["_c"] is not None) else None
            xv = r["_v"] / dv if (mv is not None and r["_v"] is not None) else None
            out.append((acc, r, xc, xv, mc, mv, len(rs)))

    def key(t):
        acc, r, xc, xv = t[:4]
        has = xc is not None or xv is not None
        best = max(xc or 0, xv or 0)
        # الطاير أول، وبعدين أكبر ضعف (تعليقات أو مشاهدات)، والتعليقات تفصل التعادل
        return (has, best >= a.min_x, best, xc or 0, r["_c"] or 0)

    out.sort(key=key, reverse=True)
    hot = [t for t in out if max(t[2] or 0, t[3] or 0) >= a.min_x]

    print(f"{len(rows)} ريل من {len(by)} {'حساب' if len(by) > 10 or len(by) < 3 else 'حسابات'}. الطاير (≥{a.min_x:g}× عادة حسابه): {len(hot)}\n")
    if len(hot) < 3:
        print("⚠ أقل من 3 ريلات طايرة: الأفكار الباقية تنكتب من اللي بعدها بالترتيب، مع كلمة «مو طاير» جنبها.\n")
    for i, (acc, r, xc, xv, mc, mv, n) in enumerate(out[: a.top], 1):
        bits = []
        if r["_c"] is not None:
            bits.append(f"{int(r['_c']):,} تعليق" + (f" = {xc:.1f}× عادة حسابه (وسيط {int(mc):,})" if xc is not None else ""))
        if r["_v"] is not None:
            bits.append(f"{int(r['_v']):,} مشاهدة" + (f" = {xv:.1f}× عادة حسابه (وسيط {int(mv):,})" if xv is not None else ""))
        if xc is None and xv is None:
            bits.append(f"(الحساب فيه {n} ريل بس، ما فيه عادة نقارن فيها)")
        flag = "🔥" if max(xc or 0, xv or 0) >= a.min_x else "  "
        cap = (r.get("caption") or "").replace("\n", " ")[:70]
        print(f"{flag} {i}. @{acc} | {' | '.join(bits)}\n     {r['url']}\n     {cap}\n")


if __name__ == "__main__":
    main()
