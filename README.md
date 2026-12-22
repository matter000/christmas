# 松间星愿 NOËL

> 把心愿，挂上圣诞树。

一个以圣诞树为视觉中心、无框架、零第三方依赖的圣诞主题单页网站。深松绿、暖金与奶油纸色构成整个冬夜：手写 SVG 圣诞树、可以挂上树梢的心愿、四份可拆开的冬夜小礼物，以及一支可以复制的祝福签。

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
| **01 · 许愿墙** | 写 1–60 字心愿，选松绿 / 莓红 / 鎏金 / 雾蓝四色心愿球，选填署名。提交后心愿变成一张纸签，并真的挂到首屏圣诞树上（最多展示 12 颗）；心愿可以点爱心。 |
| **02 · 今夜仪式** | 四只颜色不同的礼物盒，点一下拆开，里面是一句给自己的冬夜小纸条；可以重新包好，拆开的进度保存到当天结束。手机上会变成可左右滑动的横向轮播。 |
| **03 · 祝福签** | 六支原创祝福签，点击「换一支祝福签」抽取；「复制这句祝福」会把祝福语与署名放进剪贴板，方便发给想念的人。 |
| **全站氛围** | 飘雪画布、跑马灯文字带、极光暗纹、滚动显现、移动端菜单与底部快捷导航，以及一段完全用 Web Audio 合成的原创八音盒小曲（没有音频文件）。 |

## 手机端专属优化

<p align="center">
  <img src="docs/preview-mobile-gifts.jpg" alt="手机端礼物横向轮播与底部快捷导航" width="300">
</p>

- **底部快捷导航**：离开首屏后，屏幕底部会出现「树顶 / 许愿 / 礼物 / 祝福」四个入口，并跟随滚动高亮当前区块；回到首屏、打开菜单、在输入框打字或滑到页脚时自动收起，不挡住正在看的内容。
- **礼物横向滑动**：560px 以下，四份礼物从纵向长列表改为可横滑、带吸附的轮播；下一张卡片露出一截提示可以滑动。拆开礼物后卡片会自动滚动到屏幕中央，方便阅读纸条，也避开底部导航。
- **更顺手的顶栏**：手机端直接显示「雪夜铃音」文字，声音和菜单按钮扩大到 44×44px；菜单带有压暗背景的遮罩，打开后焦点会进入第一项，支持 `Esc` 关闭并把焦点还给菜单按钮。
- **首屏更紧凑**：手机端标题、说明、两个并排按钮与倒计时集中在首屏上半部，390×844 下无需滚动就能看到大半个圣诞树；320px 窄屏时两个按钮自动换成两行。
- **触控与输入**：菜单、铃声、彩灯开关、爱心、心愿球颜色、页脚链接等触控目标提升到约 44px；输入框字号设为 16px，避免 iOS Safari 聚焦时自动放大页面。四个心愿球颜色在 390px 下同一行排开。
- **刘海与底部安全区**：`viewport-fit=cover` + `env(safe-area-inset-*)` 已接入页头、内容壳层、底部快捷导航与页脚；同时使用 `100svh` 并为旧浏览器保留 `100vh` 回退。
- **不“跑偏”的横向体验**：整页和区块用 `overflow-x: clip`（旧浏览器回退到 `hidden`）裁切装饰元素，避免焦点或滚动定位让带隐藏溢出的区块整体横移；礼物横滑不会带动整页横向滚动。

## 体验细节

- **声音**：点击右上角「雪夜铃音」才会开始播放，符合浏览器的自动播放策略；再次点击淡出关闭。音效与音乐均由 Web Audio 即时合成。
- **隐私**：没有账号、统计或上传。心愿保存在 `localStorage` 的 `noel.wishes.v1`，拆开的礼物保存在 `noel.gifts.v1`。清除站点数据即可重置。
- **减少动态效果**：尊重 `prefers-reduced-motion`，关闭滚动显现、视差与循环动画，保留静态雪景和完整功能。
- **无障碍**：语义化标题与区域、可见键盘焦点、跳转主内容链接、带可读名称的图标按钮、`aria-pressed` / `aria-expanded` 状态、移动菜单的焦点进入/归还、底部导航同步 `aria-current`，以及输入时的临时避让。树顶星是一枚覆盖在 SVG 上的真实按钮，树 SVG 保持 `role="img"`。
- **复制祝福**：在 `localhost` 或 HTTPS 下使用 Clipboard API；直接以 `file://` 打开时会自动降级为 `execCommand('copy')`。
- **字体**：`Noto Serif SC` 与 `Noto Sans SC` 按页面文案做成了约 190–250 KB 的 WOFF 子集并随站点提供，断网时仍保持设计字形；如新增了未包含的汉字，会自动回退到本机的 Noto / 宋体 / 黑体字体。许可与署名见 [assets/fonts/OFL.txt](assets/fonts/OFL.txt)。

## 文件结构

```text
Christmas/
├─ index.html                 页面语义结构、文案与 SVG 容器
├─ styles.css                 全部样式、响应式与动效
├─ app.js                     圣诞树绘制、许愿墙、礼物、祝福签、音频、雪花
├─ server.mjs                 零依赖本地预览服务器（可选）
├─ package.json               npm start / npm run dev
├─ assets/fonts/              本地 WOFF 字体子集 + OFL 许可
├─ docs/                      桌面与手机端预览图（含礼物轮播）
├─ .github/workflows/pages.yml GitHub Pages 自动部署工作流
├─ .nojekyll                  Pages 静态文件标记
└─ README.md
```

## 想自己改一改

- **配色与字体**：都在 [styles.css](styles.css) 顶部的 `:root` 变量里（深松绿、暖金、奶油纸色等）。
- **圣诞树造型**：在 [app.js](app.js) 的 `TIERS`（每层松枝的顶点、底宽、枝梢数量）、`ORNAMENTS`（装饰球位置）、`LIGHT_PATHS`（灯串曲线）、`WISH_SLOTS`（心愿球位置）中调整，全部为原生 SVG 坐标。
- **默认内容**：`DEFAULT_WISHES`、`GIFTS`、`BLESSINGS` 三个数组在 [app.js](app.js) 中；页面栏目标题与说明在 [index.html](index.html) 中。
- **倒计时与祝福签日期**：自动按访客本地时间计算；祝福签每天默认抽到不同的一支。
- **重新生成字体子集**（修改文案后可选）：

  ```powershell
  python -m fontTools.subset "C:\Windows\Fonts\NotoSerifSC-VF.ttf" `
    --text-file=glyphs.txt --flavor=woff --output-file=assets\fonts\noel-serif-sc.woff `
    --layout-features='*' --no-hinting --desubroutinize
  ```

  其中 `glyphs.txt` 包含页面中出现的全部字符即可；`NotoSansSC-VF.ttf` 同理输出到 `assets/fonts/noel-sans-sc.woff`。

## 兼容性与验证

- 面向现代浏览器（Windows 上的 Edge / Chrome、macOS 的 Safari、Firefox 近期版本）；使用 CSS 变量、Grid、`clip-path`、`overflow: clip`（带 `hidden` 回退）、可变 WOFF 字体、Canvas 与 Web Audio。没有 JavaScript 时首屏会提示开启，因为圣诞树由脚本实时绘制。
- 开发过程中使用 Edge + Playwright 实测：桌面回归 41 项、手机端全流程 99 项、11 个视口尺寸的响应式检查 104 项、边界与无障碍检查 47 项，共 **291 项检查全部通过**。手机流程包含真实触摸事件横滑、菜单遮罩与焦点、输入时避让、拆礼物自动居中、四份礼物打开后的文字完整性及 320px 窄屏适配。
- 已覆盖视口：1440×900、1280×800、1024×768、768×1024、600×860、561×900、560×860、430×932、390×844、360×800、320×720。
- 控制台无报错、无失败资源请求；愿望输入会转义 HTML，不会注入页面。

## 字体许可

页面使用的 Noto Serif SC / Noto Sans SC 字体子集按 **SIL Open Font License 1.1** 授权。完整许可与版权声明见 [assets/fonts/OFL.txt](assets/fonts/OFL.txt)。页面代码、视觉与中文文案为本项目原创。
