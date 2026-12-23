# 松间星愿 NOËL

> 把心愿，挂上圣诞树。

一个以圣诞树为视觉中心、无框架、零第三方依赖的圣诞主题单页网站。深松绿、暖金与奶油纸色构成整个冬夜：手写 SVG 圣诞树、可以挂上树梢和做成明信片的心愿、四份可拆开的冬夜小礼物，以及一支可以复制、也能装进明信片的祝福签。

**在线访问：** [https://matter000.github.io/christmas/](https://matter000.github.io/christmas/)　·　**源代码：** [matter000/christmas](https://github.com/matter000/christmas)

![松间星愿 NOËL 桌面端预览](docs/preview-desktop.jpg)

<p align="center">
  <img src="docs/preview-mobile.jpg" alt="松间星愿 NOËL 手机端预览" width="300">
</p>

## 立即查看

- **在线访问（GitHub Pages）**：打开 [https://matter000.github.io/christmas/](https://matter000.github.io/christmas/)，无需任何本地环境。
- **直接打开**：[index.html](index.html) 双击即可，无需安装或联网。
- **本地预览服务**（需要 Node.js 18+）：

  ```powershell
  npm start
  # 打开 http://localhost:4173/
  ```

  想换端口：`$env:PORT=4174; npm start`（PowerShell）或 `PORT=4174 npm start`（bash）。默认只监听本机；如需局域网访问，可使用 `$env:HOST='0.0.0.0'; npm start`。

- 网站不加载任何外部资源：字体、脚本、样式都在本目录内。

## 已部署到 GitHub Pages

- 公开仓库：[matter000/christmas](https://github.com/matter000/christmas)，Pages 地址：[https://matter000.github.io/christmas/](https://matter000.github.io/christmas/)。
- 推送到 `main` 后，[.github/workflows/pages.yml](.github/workflows/pages.yml) 会自动校验脚本、组装静态文件并部署；也可以在仓库的 **Actions → Deploy to GitHub Pages → Run workflow** 手动触发。
- 仓库的 Pages Source 已设为 **GitHub Actions**，不需要维护 `gh-pages` 分支；工作流只把 `index.html`、`styles.css`、`app.js`、`assets/` 与 `docs/` 放进 `_site` 上传为 Pages artifact（`docs/` 同时用于社交分享封面）。
- 站内脚本、样式、字体全部使用相对路径，因此可以在 `https://<用户名>.github.io/christmas/` 这样的子路径下直接运行，无需修改网址。
- 后续更新只需提交并推送：

  ```powershell
  git add .
  git commit -m "Update website"
  git push
  ```

## 可以玩什么

| 区块 | 内容与交互 |
| --- | --- |
| **首屏 · 雪夜圣诞树** | 五层手绘 SVG 松枝、25 颗装饰球、彩灯灯串、树顶星与三只礼物盒。可用「彩灯已点亮」开关熄灯/亮灯；「点亮星光」或点击/键盘触发树顶星星，会炸开一圈星屑；倒计时自动在圣诞节前、当天与下一年之间切换。 |
| **01 · 许愿墙** | 写 1–60 字心愿，选松绿 / 莓红 / 鎏金 / 雾蓝四色心愿球，选填署名。提交后心愿变成一张纸签，并真的挂到首屏圣诞树上（最多展示 12 颗）；心愿可以点爱心、做成明信片，也能在「最新 / 最暖」间排序或用「我的心愿」只看自己写的。自己的心愿签可用两步确认「取下」，避免误删；超过 12 条时页面会说明树梢已挂满。 |
| **02 · 今夜仪式** | 四只颜色不同的礼物盒，点一下拆开，里面是一句给自己的冬夜小纸条；可以重新包好，拆开的进度保存到当天结束。手机上会变成可左右滑动的横向轮播。 |
| **03 · 祝福签** | 六支原创祝福签，点击「换一支祝福签」抽取；「复制这句祝福」会把祝福语与署名放进剪贴板；「做成明信片」会把当前这支祝福排进卡片，方便发给想念的人。 |
| **心愿明信片** | 从新提交心愿的成功提示、任意心愿签右下角的小画框，或祝福签按钮打开「明信片工作室」：Canvas 现场绘制 1080 × 1440 PNG，可保存图片、调用系统分享，或复制祝福文案与网址。 |
| **全站氛围** | 飘雪画布、跑马灯文字带、极光暗纹、滚动显现、移动端菜单与底部快捷导航，以及一段完全用 Web Audio 合成的原创八音盒小曲（没有音频文件）。页脚可一键「把冬夜分享给朋友」：手机调用系统分享，桌面复制站点链接。 |

## 一张可以带走的心愿明信片

<p align="center">
  <img src="docs/preview-postcard.jpg" alt="由网站导出的松间星愿心愿明信片：深松绿星夜、圣诞树与心愿文字" width="360">
</p>

- **三种入口，同一个工作室**：新提交心愿后点成功提示里的「做成明信片」；在任何心愿签右下角点小画框；或者在祝福签下点「做成明信片」。卡片会使用当前这条心愿或祝福的文字、署名、日期与所选心愿球颜色。
- **完整绘制的 PNG**：`<canvas>` 为 1080 × 1440、3:4 竖版。画面包含把站内手绘圣诞树序列化后的插画、星夜渐变与星点、细线边框、随文字长度自动选字号与换行的心愿文案、与所选颜色一致的立体心愿球署名，以及站点地址；不需要任何外部图片或服务。
- **保存与分享**：「保存明信片」下载 `松间星愿-心愿明信片-<署名>.png`（署名中的路径字符会被清理）。「分享给朋友」在支持文件分享的浏览器中会直接带上 PNG 调起系统分享；不支持或调用失败时自动复制祝福文案与线上网址。HTTPS / localhost 使用 Clipboard API，以 `file://` 打开时降级为 `execCommand('copy')`。
- **原生对话框与适配**：用 `<dialog>.showModal()` 呈现，`Esc`、关闭按钮或点击遮罩都能关闭，Tab 焦点在预览、保存、分享之间循环，关闭后回到触发按钮；桌面为双栏布局，680px 以下为单栏并压缩预览，390×844 / 360×800 / 320×720 下无需滚动即可看到预览和两个操作按钮，按钮触控高度 44–48px。
- **隐私**：明信片完全在你的浏览器里绘制和保存；只有主动点击分享或复制时，文字/图片才会交给系统分享或剪贴板。

## 手机端专属优化

<p align="center">
  <img src="docs/preview-mobile-gifts.jpg" alt="手机端礼物横向轮播与底部快捷导航" width="300">
</p>

- **底部快捷导航**：离开首屏后，屏幕底部会出现「树顶 / 许愿 / 礼物 / 祝福」四个入口，并跟随滚动高亮当前区块；回到首屏、打开菜单、在输入框打字或滑到页脚时自动收起，不挡住正在看的内容。
- **礼物横向滑动**：560px 以下，四份礼物从纵向长列表改为可横滑、带吸附的轮播；下一张卡片露出一截提示可以滑动。拆开礼物后卡片会自动滚动到屏幕中央，方便阅读纸条，也避开底部导航。
- **心愿墙更好整理**：手机端同样可以切换「最新 / 最暖」与「只看我的心愿」；排序和筛选按钮都是至少 44px 的触控目标。自己的心愿签上多出「取下」胶囊按钮，第一次点变成「确认」，3.2 秒内不再点会自动恢复，避免误删；自己的心愿卡在 320px 窄屏、长署名下也不会挤出按钮。
- **明信片预览不挡操作**：窄屏点开明信片后，深松绿预览在上、文案与操作按钮在下，单栏排列；关闭、保存、分享按钮分别保持 44px 与 48px，弹层自身没有横向溢出，短屏时在弹层内部纵向滚动。
- **更顺手的顶栏**：手机端直接显示「雪夜铃音」文字，声音和菜单按钮扩大到 44×44px；菜单带有压暗背景的遮罩，打开后焦点会进入第一项，支持 `Esc` 关闭并把焦点还给菜单按钮。
- **首屏更紧凑**：手机端标题、说明、两个并排按钮与倒计时集中在首屏上半部，390×844 下无需滚动就能看到大半个圣诞树；320px 窄屏时两个按钮自动换成两行。
- **触控与输入**：菜单、铃声、彩灯开关、爱心、明信片按钮、排序控件、祝福与页脚分享按钮等触控目标提升到约 44px；输入框字号设为 16px，避免 iOS Safari 聚焦时自动放大页面。四个心愿球颜色在 390px 下同一行排开。
- **刘海与底部安全区**：`viewport-fit=cover` + `env(safe-area-inset-*)` 已接入页头、内容壳层、底部快捷导航与页脚；同时使用 `100svh` 并为旧浏览器保留 `100vh` 回退。
- **不“跑偏”的横向体验**：整页和区块用 `overflow-x: clip`（旧浏览器回退到 `hidden`）裁切装饰元素，避免焦点或滚动定位让带隐藏溢出的区块整体横移；礼物横滑不会带动整页横向滚动。

## 体验细节

- **声音**：点击右上角「雪夜铃音」才会开始播放，符合浏览器的自动播放策略；再次点击淡出关闭。音效与音乐均由 Web Audio 即时合成。
- **隐私**：没有账号、统计或上传。心愿保存在 `localStorage` 的 `noel.wishes.v1`，拆开的礼物保存在 `noel.gifts.v1`。明信片在浏览器内绘制；只有主动点击「分享给朋友」或「把冬夜分享给朋友」时，才会调用系统分享或剪贴板。清除站点数据即可重置。
- **减少动态效果**：尊重 `prefers-reduced-motion`，关闭滚动显现、视差与循环动画，保留静态雪景和完整功能。
- **无障碍**：语义化标题与区域、可见键盘焦点、跳转主内容链接、带可读名称的图标按钮、`aria-pressed` / `aria-expanded` 状态、移动菜单的焦点进入/归还、底部导航同步 `aria-current`，以及输入时的临时避让。树顶星是一枚覆盖在 SVG 上的真实按钮，树 SVG 保持 `role="img"`。排序、筛选与明信片对话框都用真实 `<button>`，切换排序或取下心愿时通过 `role="status"` 实时区域播报；明信片 Canvas 带有完整文字替代名称，`<dialog>` 用标题与说明关联、Tab 焦点被圈定在弹层内，`Esc` 或遮罩关闭后焦点回到刚才的画框/按钮。
- **复制祝福与分享**：在 `localhost` 或 HTTPS 下使用 Clipboard API；直接以 `file://` 打开时会自动降级为 `execCommand('copy')`。明信片分享优先用支持文件的 Web Share API；取消系统分享时安静退出，其他分享失败则回退到复制文案。
- **两级按需字体**：`Noto Serif SC` 与 `Noto Sans SC` 各拆成一个 **基础包**（页面全部文案、ASCII 与常用标点，约 213 KB / 164 KB）和一个 **常用字补充包**（GB2312 一级 3,755 个常用汉字中基础包未覆盖的 3,369 个，约 1.18 MB / 0.90 MB）。浏览器通过 `@font-face` 的 `unicode-range` 只在访客输入了基础包之外的汉字时，才按需加载对应补充字体——默认访客仅下载约 377 KB 字体，而写心愿或导出明信片的人仍能得到完整的衬线 / 无衬线设计字形，不会出现一部分字回退成系统宋体或黑体的混排。两级使用同一套 Noto 轮廓，可无缝混用。许可与署名见 [assets/fonts/OFL.txt](assets/fonts/OFL.txt)。

## 文件结构

```text
Christmas/
├─ index.html                 页面语义结构、文案与 SVG 容器
├─ styles.css                 全部样式、响应式与动效
├─ app.js                     圣诞树绘制、许愿墙整理、Canvas 明信片、礼物、祝福签、音频、雪花
├─ server.mjs                 零依赖本地预览服务器（可选）
├─ package.json               npm start / npm run dev
├─ assets/fonts/              本地两级 WOFF2 字体（基础包 + 常用字补充包）+ OFL 许可
├─ docs/                      桌面、手机端、心愿墙与明信片预览图
├─ tools/build-fonts.py        可复现地重建本地字体子集
├─ .github/workflows/pages.yml GitHub Pages 自动部署工作流
├─ .nojekyll                  Pages 静态文件标记
└─ README.md
```

## 想自己改一改

- **配色与字体**：都在 [styles.css](styles.css) 顶部的 `:root` 变量里（深松绿、暖金、奶油纸色等）。
- **圣诞树造型**：在 [app.js](app.js) 的 `TIERS`（每层松枝的顶点、底宽、枝梢数量）、`ORNAMENTS`（装饰球位置）、`LIGHT_PATHS`（灯串曲线）、`WISH_SLOTS`（心愿球位置）中调整，全部为原生 SVG 坐标。
- **默认内容**：`DEFAULT_WISHES`、`GIFTS`、`BLESSINGS` 三个数组在 [app.js](app.js) 中；页面栏目标题与说明在 [index.html](index.html) 中。
- **倒计时与祝福签日期**：自动按访客本地时间计算；祝福签每天默认抽到不同的一支。
- **重新生成字体子集**（修改文案后可选；仓库已带可直接运行的脚本）：

  ```powershell
  python -m pip install fonttools brotli
  python tools/build-fonts.py
  # 字体不在默认位置时：
  python tools/build-fonts.py --serif-source D:\fonts\NotoSerifSC-VF.ttf --sans-source D:\fonts\NotoSansSC-VF.ttf
  ```

  脚本会读取 `index.html`、`styles.css`、`app.js` 中用到的全部字符、ASCII 与常用标点生成 **基础字符表**，再把 GB2312 一级常用汉字中未被基础包覆盖的部分生成 **补充字符表**（`.build/glyphs-base.txt` / `.build/glyphs-common.txt`），用 `fontTools.subset`（`--flavor=woff2 --layout-features='*' --no-hinting --desubroutinize`）重建四个 WOFF2 文件；同时自动重写 `styles.css` 顶部 `generated font-faces:start/end` 标记之间的 `@font-face` 与精确 `unicode-range`。`--flavor=woff2` 需要安装 `brotli`。如果新增界面文案，重新运行脚本即可把新字纳入基础包；不重新运行也不会报错，只是新字会回退到本机字体。

## 兼容性与验证

- 面向现代浏览器（Windows 上的 Edge / Chrome、macOS 的 Safari、Firefox 近期版本）；使用 CSS 变量、Grid、`clip-path`、`overflow: clip`（带 `hidden` 回退）、可变 WOFF2 字体、原生 `<dialog>`、`<canvas>`、Web Share / Clipboard API（均带降级）与 Web Audio。没有 JavaScript 时首屏会提示开启，因为圣诞树与明信片由脚本实时绘制。
- 2026-12-23 最终版本使用 Edge + Playwright 实测：桌面全流程与边界 94 项、手机全流程与响应式 149 项，共 **243 项检查全部通过**。覆盖默认只请求基础字体、输入补充汉字后按需加载、Canvas 等待字体加载完成再启用保存、桌面/手机保存 1080×1440 PNG、系统分享文件桩、取消分享、Clipboard 与 `execCommand` 两种降级、两步取下与自动取消、12 颗心愿球上限、键盘操作、对话框焦点圈定与归还、`prefers-reduced-motion`、`file://` 离线打开、XSS 纯文本转义、60 字上限、Emoji、损坏/不完整 localStorage 的安全回退，以及彩灯、树顶星、雪夜铃音、礼物进度持久化与祝福复制回归。
- 手机端流程包含真实触摸事件横滑礼物轮播、拆礼物自动居中、底部导航避让与输入时收起、心愿墙操作按钮 44px 触控尺寸与确认取下。最终套件覆盖视口：1440×900、1280×800、1024×768、768×1024、430×932、390×844、390×640、360×800、320×720、320×568，以及 `file://` 与减少动态效果等独立浏览器上下文。
- 控制台无报错、无失败资源请求；愿望与署名输入一律转义为文本，明信片分享文案用 `textContent` 写入，不执行注入内容。明信片 PNG 实测为 1080×1440，桌面与手机浏览器均可下载。

## 字体许可

页面使用的 Noto Serif SC / Noto Sans SC 字体子集按 **SIL Open Font License 1.1** 授权。完整许可与版权声明见 [assets/fonts/OFL.txt](assets/fonts/OFL.txt)。页面代码、视觉与中文文案为本项目原创。
