# Make AI Tool Impact Video

**English** | [中文](README.zh-CN.md)

Made and maintained by [itsangelwang](https://github.com/itsangelwang).

Give it the name or link of an AI tool, and it helps you make a one-minute vertical video in English that anyone can follow. Works in **Codex** and **Claude Code**.

## What the videos look like

Each video shows **one person using one AI tool to finish one real task**, in about a minute:

1. **The pain** — where this task used to get stuck
2. **Before** — the manual steps
3. **Now** — the same material handed to AI, and which step it takes over (for a new feature, what's new is called out once the old way's gap is shown)
4. **What you still do** — the results a person must check and decide
5. **Try it** — whether it's available now, and a small first task

Principles:

- **True** — real product screenshots or recordings, shown big; every claim has a source and matches the official docs; no made-up "saves 80% of your time" numbers; people and a named business's details in a recording are covered; a comparison of two tools rests on several runs of the same request, and ends on which tool to use for which job
- **Clear** — one point per screen, in the order *action → result → why*; shows what things really look like instead of text in boxes, with clear type levels instead of all-bold text
- **Easy to read** — few words per frame, something new every few seconds, a progress bar on top
- **Looks and sounds good** — big type for phones, a voice that follows the story, music and sound effects on the beat
- **Feels made by a person** — plain talk, real details, colors that each mean one thing, no AI clichés like sparkle icons

## Install

You need [Python 3](https://www.python.org/) with Pillow (`pip install pillow`, for the cover checks), [Node.js](https://nodejs.org/) and [FFmpeg](https://ffmpeg.org/).

The easiest way: open Codex or Claude Code and say

```text
Install this skill: https://github.com/itsangelwang/make-ai-tool-impact-video
```

Or install by hand (both tools share one copy; skip the `ln -s` line for a tool you don't use):

```bash
git clone https://github.com/itsangelwang/make-ai-tool-impact-video.git ~/skills/make-ai-tool-impact-video
mkdir -p ~/.codex/skills ~/.claude/skills
ln -s ~/skills/make-ai-tool-impact-video ~/.codex/skills/make-ai-tool-impact-video
ln -s ~/skills/make-ai-tool-impact-video ~/.claude/skills/make-ai-tool-impact-video
```

To update later, run `git pull` in the skill folder.

## Use

Type `$make-ai-tool-impact-video` in Codex or `/make-ai-tool-impact-video` in Claude Code, then describe what you want:

```text
Make a one-minute vertical video for this AI tool: <product name or link>
The task: turn a week of meeting notes into a weekly update
```

No idea yet? Say "find me an AI feature worth covering". It scans official release notes and launch sites from the last 30 days, scores what is new, recommends one with a plain before-and-after example, and suggests follow-on videos. It keeps a `topic-backlog.md` next to your project folders, and checks the videos already on every channel you post to, so nothing repeats and re-tests come back when they are due.

For a tool that runs in a browser, it tries the feature itself in its own browser with a test account you set up (you type passwords and accept terms), prepares the result the video will show, and hands you a few short steps for one screen recording.

Before starting, it checks whether the company or other creators have already covered the feature. If the same story is out there it looks for a new angle, and if there's nothing new to say it suggests a different topic.

You first get a review pack (script, frames, fact sources, and a self-check of every scene). **Nothing is voiced or rendered until you approve it**, and nothing is ever published automatically. After that, you're only asked again if the facts, the meaning, the voice, the cover or the opening change; timing and volume fixes are checked automatically, and a small visual fix is shown to you as just that clip. For a big visual change you first see a sheet of key frames, before the full render.

## Defaults

| Setting | Default | To change it |
|---|---|---|
| Language | US English (videos are English-only) | Say "Language: British English" or "Australian English" |
| Voice | Fish Audio "Sawyer" (Drama 3), each scene read in one take, 1.2× speed, long pauses trimmed | Say "change the voice" — you'll get samples first |
| Music & sound | Real tracks and effects from royalty-free libraries (e.g. Pixabay), downloaded only after you pick them | Say "change the music" or "this sound effect doesn't work" |
| Brand ending | A short reason to follow, then the ACEMODE brand card, reading "10x Faster. Reclaim Your Time." | Say "no brand ending", or give your own brand |
| Length | 55–65 seconds | Up to 75 seconds with a stated reason |

## Voice API key

Voiceover needs a [Fish Audio](https://fish.audio/) API key (OpenRouter and Deepgram also work). Put it in `~/.config/make-ai-tool-impact-video/.env`, following [`.env.example`](.env.example).

- Don't put it in the skill folder, paste it into a chat, or push it to GitHub
- Fish Audio's free tier is usually for personal use — check your plan before commercial use

## Output

- A 1080×1920 vertical MP4, captions, source log and quality-check report
- Two designed covers, 9:16 (Shorts, TikTok, Reels) and 3:4 (Xiaohongshu), checked at the small size they appear in a feed
- `social-titles.md`: 3 English and 3 Chinese titles, plus a ready-to-paste post for each platform: YouTube Shorts, TikTok and Instagram in English; Xiaohongshu, Douyin and Bilibili in Chinese, for posting the same English video there
- When the video shows AI-generated clips: an "AI-generated" label on each clip and an AI disclosure line in every post, so it is labeled even if nobody ticks the platform's AI box

## Credits

This Skill is made and maintained by [itsangelwang](https://github.com/itsangelwang). If you share or adapt it, please keep this credit, a link to this repository, and the credits below.

Adapted from [Ah-ha07/AceMode-video-skill](https://github.com/Ah-ha07/AceMode-video-skill) — thanks to the original author for exploring and sharing it. This repository has no open-source license yet; rights to the upstream code, brand and assets need to be confirmed separately.

The cover, title and post-copy rules borrow ideas from Sun Yuzheng's [kdb-talking-head-short-production](https://github.com/sunyuzheng/kdb-talking-head-short-production) (MIT; the per-platform post template and the platform-interface check) and [lizheng-video-production](https://github.com/sunyuzheng/lizheng-video-production) (checking covers at their smallest feed size, writing title and cover as one promise). No code was copied; the scripts here were written from scratch.
