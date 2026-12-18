# 松风茶境 · Zen Music（Cloudflare Pages）

纯静态网页：四幅 16:9 东方园林茶境、多层次视差镜头、锚点驱动的氛围粒子、倒计时与音乐播放器。

## 目录

```
index.html
css/style.css
config/settings.json        ← 所有设置项都在这里
js/config.js                 配置加载与注入（一般不用改）
js/camera.js                 多层次视差镜头与坐标投影
js/app.js                    场景切换、面板开合、全屏
js/physics.js                烟 / 花瓣 / 雨 / 薄雾 / 前景枝条
js/countdown.js              倒计时
js/player.js                 音乐播放器
assets/scenes/scene-0~3.jpg  四张 2048×1152 高清背景
music/playlist.json          曲库列表（本地可留空，上 Pages 前生成）
gen_playlist.py              本地工具：扫描音乐目录生成上面的列表
```

## 一键修改：`config/settings.json`

改文案、数值、场景、锚点、粒子参数，只需要编辑这一个文件，不用进任何 js。

| 字段 | 作用 |
| --- | --- |
| `meta` / `brand` / `palette` | 标题、品牌字、主题色 |
| `defaults` | 面板所有控件默认值（场景模式、间隔、提示文字、颜色、速度、漂浮文字、音量、随机、循环） |
| `ranges` | 数值控件的 min/max/step/单位 |
| `scene` | 起始场景、淡入淡出时长、是否允许自动轮播 |
| `camera` | 镜头参数：放大基准、自动转动周期、前后缓行幅度与周期、指针/陀螺仪灵敏度、图层深度 |
| `countdown` | `defaultOffsetMinutes`（默认 60）、是否整分对齐、刷新间隔、到期文案 |
| `floatText` | 漂浮文字透明度、字号、分隔正则等 |
| `particles` | 烟 / 花瓣 / 雨 / 薄雾的数量、速度、颜色、生命期 |
| `player` | 曲库列表路径/候选、自动扫描目录与扩展名、播放器文案与空列表提示 |
| `panel` | 全屏快捷键、开合图标 |
| `scenes` | 四个场景的名称、图片、滤镜、锚点、生效特效、风向、落点、配色 |

`config.js` 里的 `FALLBACK` 是 `file://` 直接打开时的防白屏兜底，不是日常配置项。

## 场景与镜头

四张背景均为 **16:9、2048×1152** 高清图，无文字、无 Logo 烧录。每个场景在 `scenes` 里定义了与画面实际位置对应的锚点：

- `incense`：香炉盖顶，香烟从这里升起；
- `blooms`：`[x, y, 扩散半径]` 花簇区域，花瓣只从这些枝头落下，落到 `fallTo` 高度淡出；
- `branches`：前景枝条根部 `{x, y, len, angle, kind}`，按 `plum / peach / bamboo / willow` 绘制随风摆动的近景枝；
- `effects`：该场景启用哪些粒子（如竹院用 `rain`，其余用 `petal`）。

所有粒子都使用「图片归一化坐标」存储，渲染时经镜头投影到屏幕，因此**镜头转动时烟始终贴着香炉、花瓣始终贴着花枝**，不再满屏随机飘。

镜头由「远景薄雾层 → 背景主图 → 中景雨丝 → 锚点粒子 → 近景摆动枝条」多层构成，各层视差速率不同；默认自动缓慢左右转头 + 前后缓行，同时支持鼠标移动、触摸与陀螺仪微调视角，观感接近第一视角在园林中缓步游走。面板里的「镜头游走」可切为「仅手动视角」。

> 说明：这是基于 16:9 广角主图的多层视差环绕镜头，不是严格意义上的球面 360° 全景贴图（那需要 equirectangular 全景素材与 WebGL 渲染）。当前方案保持纯静态、无额外依赖，且平移量被限制在放大余量内，任何时候都不会露出画面边缘。

## 交互

- 左上角 ☰ 为同一个按钮的展开 / 收起开关，展开时变为 ✕，无独立关闭按钮；Esc 也可收起。
- `F` 进入 / 退出全屏。
- 打开页面时，倒计时目标时间默认为**当前本地时间往后一小时**（秒归零），改 `countdown.defaultOffsetMinutes` 即可调整。

## 部署与本地预览

Cloudflare Pages：Connect to Git → Framework preset 选 `None` → Build command 留空 → Build output directory 填 `/`，push 即自动部署。

本地预览需通过 HTTP 访问（配置用 `fetch` 读取），例如在目录内执行：

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000
```

## 音乐怎么放

**常见坑**：原项目的 `music/playlist.json` 内容是 `[]`（空数组）。播放器不会自动遍历目录，光把 MP3 丢进 `music/`、却沿用这个空列表，面板里就是「尚未选择音乐」、点 ▶ 也没反应。

现在的加载顺序是：**`playlist.json` 候选 → 本地目录扫描 → 明确提示**。

1. **本地 `python -m http.server` 测试**：直接把音乐文件放进 `music/`（或 `Music/`）即可。`http.server` 会返回目录列表 HTML，播放器据此自动发现 `.mp3/.wav/.ogg/.m4a/.aac/.flac/.opus/.webm`，无需手写列表。空 `playlist.json` 也不影响。
2. **部署到 Cloudflare Pages**：Pages 不提供目录列表，自动扫描会安静跳过，**必须写 `music/playlist.json`**。在项目根目录运行一次即可自动生成：

```bash
python3 gen_playlist.py
```

生成结果示例（`src` 只写文件名会自动补曲库目录，写全路径也兼容）：

```json
[
  { "title": "清晨茶歌", "src": "music/morning.mp3" },
  { "title": "山间流水", "src": "music/stream.mp3" }
]
```

3. **大小写要一致**：本地 Windows 不区分大小写，但 Linux / Cloudflare Pages 区分。统一用小写 `music/`，且 `src` 里的路径与真实文件名完全一致。播放器带一次自动纠错：`music/` 与 `Music/` 互换后先 HEAD 校验，确实存在才改。

相关参数都在 `config/settings.json` 的 `player` 段：`playlist`（首选列表）、`playlistCandidates`（候选路径）、`scanDirs`（扫描目录）、`audioExt`（音频扩展名）、`emptyHint`（无曲目提示）。若真的一首都没找到，播放列表区域会显示提示文字，不再静默空白。

浏览器通常要求首次手动点击 ▶ 后才允许播放音频；面板左上 ☰ 展开后才能看到播放器。
