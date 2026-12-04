# Make AI Tool Impact Video

[English](README.md) | **中文**

由 [itsangelwang](https://github.com/itsangelwang) 制作和维护。

给它一个 AI 工具的名字或链接，它帮你做出一条约 1 分钟、普通人能看懂的英文竖屏短视频。可在 Codex 和 Claude Code 中使用。

## 视频是什么样的

每条视频只讲**一个人用这个 AI 工具完成一件具体的事**，约 1 分钟，按这个顺序：

1. **痛点**：以前做这件事卡在哪
2. **以前怎么做**：手动操作的几个步骤
3. **现在怎么做**：把同一份材料交给 AI，它接手了哪一步（如果是近期新功能，会在讲完“老办法还差什么”之后点明“新在哪”）
4. **人还要做什么**：哪些结果必须自己核对、自己决定
5. **怎么试**：现在能不能用，从哪个小任务开始

几个原则：

- **真实**：用真实的产品截图或录屏，并且放大铺满画面；每个说法都有来源，和官方介绍一致，不编造“省时 80%”这类数字；录屏里的人和具体商家的信息会被遮住；比较两个工具时，同一个请求每个工具都测好几次，结论落到“什么事用哪个”
- **好懂**：一屏只讲一个重点，按“操作 → 结果 → 为什么”的顺序展开；尽量模拟东西真实的样子，不用方框堆字，字有清楚的层级，不会满屏都是粗黑字
- **好读**：每个画面字少、只讲一件事，几秒就有新动作，顶部有进度条
- **好看好听**：手机竖屏大字，配音语气随剧情起伏，音乐和音效跟着画面节奏走
- **像人做的**：说人话、用真实细节、每种颜色只代表一件事，不用星光图标这类 AI 套路

## 安装

需要 [Python 3](https://www.python.org/)（外加 Pillow：`pip install pillow`，检查封面用）、[Node.js](https://nodejs.org/) 和 [FFmpeg](https://ffmpeg.org/)。

最简单的方法是打开 Codex 或 Claude Code，直接说：

```text
帮我安装这个 Skill：https://github.com/itsangelwang/make-ai-tool-impact-video
```

也可以手动安装（两个工具共用同一份文件；只用一个工具的话，跳过另一个的 `ln -s` 那行）：

```bash
git clone https://github.com/itsangelwang/make-ai-tool-impact-video.git ~/skills/make-ai-tool-impact-video
mkdir -p ~/.codex/skills ~/.claude/skills
ln -s ~/skills/make-ai-tool-impact-video ~/.codex/skills/make-ai-tool-impact-video
ln -s ~/skills/make-ai-tool-impact-video ~/.claude/skills/make-ai-tool-impact-video
```

以后更新：在 Skill 文件夹里运行 `git pull`。

## 使用

在 Codex 里输入 `$make-ai-tool-impact-video`，在 Claude Code 里输入 `/make-ai-tool-impact-video`，再描述需求：

```text
为这个 AI 工具做一条一分钟英文竖屏视频：<产品名称或链接>
具体任务：把一周的会议笔记整理成周报
```

不知道做什么？直接说“帮我找最近适合做的 AI 新功能”。AI 会扫描最近一个月各家官方发布的更新和新品发布网站，给新功能打分、推荐一个（用一个具体场景讲清楚用之前和用之后的区别），并建议可以延伸出的几期视频。它会在项目文件夹旁边维护一份 `topic-backlog.md`，也会对照你频道里已经发过的视频，选题不会重复，到期该回访的功能也会提醒你。

如果工具在浏览器里用，AI 会用你准备的测试账号在它自己的浏览器里先试一遍（密码和同意条款由你来点），提前生成好要展示的结果，最后只给你几步简单的录屏步骤。

动手前，AI 会先查官方和其他博主是否已经讲过这个功能：已经讲过同一件事就换个角度，实在没有新东西可讲会建议你换题。

AI 会先给你一份审片包（脚本、画面、事实来源，以及逐段自查），**你确认后才会配音出片**，不会自动发布。之后只有事实、意思、声音、封面或开头变了才会再问你；对齐时间、调音量这类修改会自动检查，小的画面修改只给你看改动的那一段。画面大改时，会先给你看一张关键帧拼图，确认后再出完整视频。

## 默认设置

| 项目 | 默认 | 想改的话 |
|---|---|---|
| 语言 | 美式英语（视频只做英文） | 说“语言：英式英语”或“澳式英语” |
| 配音 | Fish Audio 官方声音 “Sawyer”（Drama 3 模型），每个场景一口气连读，语速 1.2 倍，长停顿会剪短 | 说“换个声音”，AI 会先给你试听 |
| 音乐和音效 | 免版权曲库（如 Pixabay）的真实曲子和音效，你试听选好后才下载 | 说“换首音乐”或“这个音效不好听” |
| 品牌结尾 | 先用一句话说明为什么关注，再接 ACEMODE 品牌卡，并念出 “10x Faster. Reclaim Your Time.” | 说“不要品牌结尾”，或提供你自己的品牌 |
| 时长 | 55–65 秒 | 写明理由时最长 75 秒 |

## 配音密钥

配音需要 [Fish Audio](https://fish.audio/) 的 API Key（也支持 OpenRouter、Deepgram）。把密钥写进 `~/.config/make-ai-tool-impact-video/.env`，格式参考 [`.env.example`](.env.example)。

- 不要放进 Skill 文件夹，不要发到聊天里，也不要上传到 GitHub
- Fish Audio 免费版一般只能个人使用，商用前请确认你的套餐包含商用权

## 输出

- 1080×1920 竖屏 MP4、字幕、来源记录、质检报告
- 两张单独排版的封面：9:16（Shorts、TikTok、Reels）和 3:4（小红书），都按信息流里的实际小尺寸检查过
- `social-titles.md`：英文和中文标题各 3 个，外加每个平台一块、复制就能发的文案：YouTube Shorts、TikTok、Instagram 用英文；小红书、抖音、B站用中文，用来把同一条英文视频发到这些平台
- 视频里有 AI 生成的片段时：每段片段都带「AI-generated」标签，每个平台的文案都写明 AI 生成；就算发布时没勾平台的 AI 标签也不会漏标

## 来源与致谢

本 Skill 由 [itsangelwang](https://github.com/itsangelwang) 制作和维护。转发或改编时，请保留这条署名、本仓库链接和下面的致谢。

本项目参考并改编自 [Ah-ha07/AceMode-video-skill](https://github.com/Ah-ha07/AceMode-video-skill)，感谢原作者的探索与分享。本仓库未添加开源许可证；上游代码、品牌和素材的使用权需另行确认。

封面、标题和发布文案的规则借鉴了孙煜征的 [kdb-talking-head-short-production](https://github.com/sunyuzheng/kdb-talking-head-short-production)（MIT 许可；各平台发布文案模板、平台界面避让检查）和 [lizheng-video-production](https://github.com/sunyuzheng/lizheng-video-production)（封面按信息流最小尺寸检查、标题和封面作为同一个承诺来写）。没有复制代码，这里的脚本都是自己重写的。
