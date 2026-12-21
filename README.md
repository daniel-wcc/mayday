# 五月天的圣诞夜 · 前端代码快照

来源为 [原站](https://mayday-christmas.site/)，页面署名为 C1ccyMu_🥕。此分支用于对照和归档，不是本仓库自行开发的圣诞树。保留原页面署名与原始代码。原站的音乐说明见 [art/music-credits.txt](art/music-credits.txt)。本快照没有附带原作者对再发布、去署名或商业使用的许可。

## 文件

- index.html 包含入口页面和内联脚本，style.css 包含样式。
- scene.js、themes.js 和 memories.js 负责树的绘制、配色与照片布局。
- controls.js、photo-sparks.js、music.js 负责交互、相片特效与音乐控制。
- tracker.js、hand-worker.js、pinch.js、swipe.js 负责手势与相机逻辑。
- SHA256SUMS 记录从原站取得的文件的校验值。

## 范围

仅归档浏览器公开加载的页面和应用代码。未打包原站照片、玩偶图、音频、外部运行库、手势模型及后端。直接离线打开时，这些资源对应的效果可能缺失。手势依赖 vision/ 目录中的 tf.js、wasm.js、detect.js、WASM 运行文件及 detector 和 landmark 模型。资源地址按原站相对路径保留。
