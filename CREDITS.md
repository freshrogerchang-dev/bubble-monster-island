# 素材來源

| 素材 | 來源 |
|---|---|
| 角色（包含「球球龍」和小安）、圖示、佈景、數字果凍 | 本專案原創，由 `src/art/svg.ts` 產生 |
| `src/assets/monsters/*.webp` | 複製自使用者的 KnowMood 專案（README 記載為 Canva AI 生成） |
| `src/assets/models/*.glb`（球球龍 3D 模型） | 本專案原創，由 `tools/blender/balls.py` 用 Blender 產生 |
| 音效與背景音樂 | 本專案以 Web Audio 即時合成，沒有外部音檔 |
| 小鎮題目與旁白文字 | 使用者之前的 3D 互動遊戲，少數句子改寫。「一起玩」是新寫的；小安打招呼和「太吵、計畫改變、不想被抱」的主題來自使用者之前的 3D 公園 |
| `src/assets/voice-tw/*.m4a` | AI 合成語音（Gemini TTS），使用者為之前的 3D 互動遊戲產生 |
| `src/assets/voice-tw/*.m4a`（2026-12-24 新增的 557 句） | AI 合成語音，由 [ElevenLabs](https://elevenlabs.io) 產生（Eleven v4，聲音 ErikaZ），非商業使用 |
| `src/assets/voice-tw/*.m4a`（動物園的 94 句、猜猜看和換你說的 88 句、遊戲屋的 144 句） | AI 合成語音，在本機由 [BreezyVoice](https://github.com/mtkresearch/BreezyVoice)（MediaTek Research，Apache License 2.0）產生，參考聲音是該專案附的範例 |
| 其他語音 | 裝置內建的 zh-TW 語音 |
| `src/data/zhuyin.json` | 由 `tools/zhuyin.mjs` 用[小麥注音 McBopomofo](https://github.com/openvanilla/McBopomofo) 的詞庫（MIT，Copyright (c) Mengjuei Hsieh et al.）產生，再人工修正 |
| Phaser 4.3.0 | MIT |
| three.js 0.188.0 | MIT |

新增外部音檔時，只用 CC0 或公有領域，並在這裡寫下檔名、作者、網址和授權。
