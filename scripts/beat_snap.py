#!/usr/bin/env python3
"""Line scene cuts up with the music's beats, and land the track's ending on the brand card.

Give one beat you know in the video (--anchor: a video second where a downbeat should land,
usually the first chapter card) and the track's beat length. For every scene start,
transition start and the brand card, this prints the nearest beat and the nudge to reach it.
Nudges up to --max-nudge (default 0.3 s, too small to hear in the narration) are marked ok;
larger ones need a pause added or removed in the narration instead.

With --track-anchor (the track second played at --anchor) and --track-ending (the track
second where its real ending starts), it also says how many beats to jump so the ending
starts exactly on the brand card (mix_story_audio.py --ending-jump takes seconds).

It only suggests: move the beats in story.json by hand (or with retime_story.py), then rerun.

  beat_snap.py video/src/story.json --beat 0.5465 --anchor 16.6 \
      --track-anchor 26.29 --track-ending 81.0
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path


def nearest_beat(t: float, anchor: float, beat: float) -> tuple[int, float]:
    n = round((t - anchor) / beat)
    return n, anchor + n * beat


def boundaries(story: dict) -> list[tuple[str, float]]:
    """Scene starts (except a scene at 0 or one hidden under a transition card), transition
    starts and the brand card, in time order."""
    cards = [(float(t["start_sec"]), float(t["end_sec"])) for t in story.get("transitions", [])]
    hidden = lambda t: any(start < t < end for start, end in cards)
    found = [(f"scene {s.get('id')}", float(s["start_sec"])) for s in story.get("scenes", []) if float(s.get("start_sec", 0)) > 0 and not hidden(float(s["start_sec"]))]
    found += [(f"transition '{t.get('label')}'", float(t["start_sec"])) for t in story.get("transitions", [])]
    if story.get("brand"):
        found.append(("brand card", float(story["brand"]["start_sec"])))
    return sorted(found, key=lambda item: item[1])


def snap(story: dict, beat: float, anchor: float, max_nudge: float = 0.3) -> list[dict]:
    rows = []
    for name, t in boundaries(story):
        n, at = nearest_beat(t, anchor, beat)
        rows.append({"what": name, "now_sec": round(t, 3), "beat": n, "beat_sec": round(at, 3),
                     "nudge_sec": round(at - t, 3), "ok": abs(at - t) <= max_nudge})
    return rows


def ending_jump(brand_sec: float, anchor: float, track_anchor: float, track_ending: float, beat: float, beats_per_bar: int = 4) -> dict:
    """Seconds (a whole number of beats) to skip in the track so its ending starts on the brand card."""
    playing = track_anchor + (brand_sec - anchor)  # track second under the brand card without a jump
    beats = round((track_ending - playing) / beat)
    return {"track_sec_at_brand": round(playing, 3), "jump_beats": beats, "jump_bars": round(beats / beats_per_bar, 2),
            "whole_bars": beats % beats_per_bar == 0, "ending_jump_sec": round(beats * beat, 3)}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("story", type=Path)
    parser.add_argument("--beat", type=float, required=True, help="seconds per beat (60 / BPM)")
    parser.add_argument("--anchor", type=float, required=True, help="video second where a downbeat lands")
    parser.add_argument("--max-nudge", type=float, default=0.3)
    parser.add_argument("--track-anchor", type=float, help="track second played at --anchor")
    parser.add_argument("--track-ending", type=float, help="track second where its real ending starts")
    args = parser.parse_args()
    if args.beat <= 0:
        print("--beat must be positive", file=sys.stderr)
        return 2
    story = json.loads(args.story.read_text(encoding="utf-8"))
    report = {"cuts": snap(story, args.beat, args.anchor, args.max_nudge)}
    if args.track_anchor is not None and args.track_ending is not None and story.get("brand"):
        _, brand_beat = nearest_beat(float(story["brand"]["start_sec"]), args.anchor, args.beat)
        report["ending"] = ending_jump(brand_beat, args.anchor, args.track_anchor, args.track_ending, args.beat)
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if all(row["ok"] for row in report["cuts"]) else 1


if __name__ == "__main__":
    raise SystemExit(main())
