#!/usr/bin/env python3
"""Pretvara YouTube auto-caption VTT (rolling, s <c> word tagovima) u čisti SRT.

Svaki YouTube cue ponavlja prethodni red + dodaje novi red s word-level tagovima.
Uzimamo samo novi red (onaj s tagovima), bez tagova, s početkom tog cuea;
kraj = početak sljedećeg takvog reda.

Upotreba: python3 scripts/vtt_to_srt.py input.vtt output.srt
"""
import re
import sys

TS = r"(\d{2}:\d{2}:\d{2}\.\d{3})"
CUE_RE = re.compile(TS + r" --> " + TS)
TAG_RE = re.compile(r"<[^>]+>")


def to_sec(ts):
    h, m, s = ts.split(":")
    return int(h) * 3600 + int(m) * 60 + float(s)


def to_srt_ts(sec):
    ms = round(sec * 1000)
    h, ms = divmod(ms, 3600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


def parse(path):
    blocks = open(path, encoding="utf-8").read().split("\n\n")
    lines = []  # (start, end, text)
    for b in blocks:
        rows = b.strip("\n").split("\n")
        m = next((CUE_RE.match(r) for r in rows if CUE_RE.match(r)), None)
        if not m:
            continue
        start, end = to_sec(m.group(1)), to_sec(m.group(2))
        tagged = [r for r in rows if "<c>" in r]
        if tagged:
            text = TAG_RE.sub("", tagged[-1]).strip()
        else:
            # Cue bez word-tagova: zadnji ne-prazni red teksta (ako nije rolling duplikat)
            text_rows = [r.strip() for r in rows if r.strip() and not CUE_RE.match(r)]
            if not text_rows or end - start < 0.05:
                continue
            text = TAG_RE.sub("", text_rows[-1]).strip()
        if text and (not lines or lines[-1][2] != text):
            lines.append([start, end, text])
    # kraj svakog reda = početak sljedećeg (max 7 s)
    for i in range(len(lines) - 1):
        lines[i][1] = min(lines[i + 1][0], lines[i][0] + 7)
    return lines


def main(src, dst):
    lines = parse(src)
    with open(dst, "w", encoding="utf-8") as f:
        for i, (s, e, t) in enumerate(lines, 1):
            f.write(f"{i}\n{to_srt_ts(s)} --> {to_srt_ts(e)}\n{t}\n\n")
    print(f"{dst}: {len(lines)} cues")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
