# 实战记录与代码片段

## 0. 通用外壳与课程 JSON（复用到其他课程）

- `assets/shell.html` 是抽出来的 UI 外壳：CSS + 交互 JS 引擎，所有课程共用。
- 占位符统一用 `@@COURSE_TITLE@@`、`@@COURSE_BADGE@@`、`@@COURSE_SUBTITLE@@`、`@@COURSE_NOTE@@`、`@@STORAGE_KEY@@`、`@@COURSE_JSON@@`、`@@THEME@@`；不要用 `{{...}}` 形式，系统的密钥占位符机制会把它替换成随机串。
- `scripts/build.mjs` 读课程 JSON、校验结构、注入 `JSON.stringify(lessons)`（`<` 转成 `<` 避免闭合 `</script>`）、按 `meta.id` 生成独立 `localStorage` key（`interactive-course-<id>-v1`）。
- 顶栏进度总数原来写死 `/12`，现在模板里是 `<span id="progTotal">0</span>`，`updateProgress` 里同步为 `COURSE.length`，其他课程（如 4 课迷你示例）才会显示 `/4`。
- 换课程：复制 `examples/mini-demo/course.json` → 改 `meta` 和 `lessons` → `node scripts/build.mjs new.json new.html` → `file://` 验证。
- 参考成品已拆成 `examples/software-engineering/course.json`（12 课 / 63 卡片 / 36 题），`index.html` 由构建脚本生成。

来自《软件工程导论》交互式复习课程（`software-engineering-course.html`）的构建过程，供实现时对照。

## 1. 为什么会出现“页面没动画”

- Windows 关闭最小化/最大化动画时，注册表 `HKCU\Control Panel\Desktop\WindowMetrics\MinAnimate = 0`；Chrome 会报告 `matchMedia('(prefers-reduced-motion: reduce)').matches === true`。
- 原实现：`const REDUCED = matchMedia(...).matches;` + CSS `@media (prefers-reduced-motion: reduce){ *{animation-duration:.01ms!important;transition-duration:.01ms!important} }`。
- 结果：`REDUCED` 为 true 时，`onPointerDown` 直接 return、`goTo` 不走过渡、卡片和图示动画被 CSS 压成 0ms，测试者感觉“点操作都没动画”。
- 修复：写死 `const REDUCED = false;`，删除该媒体查询；保留代码里对 `REDUCED` 的判断以便将来想恢复时只改一行。

## 2. 滑轨翻页的关键代码

```js
const viewport = $('#viewport'); // overflow:hidden; touch-action:pan-y
const track = $('#track');       // display:flex; 每张 .slide flex:0 0 100%
let currentPos = 0, navLock = false, drag = null;

function onPointerDown(e) {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  const t = e.target;
  if (t.closest('button, a, input, textarea, select')) return;
  if (!t.closest('.slide')) return;
  drag = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY,
           lastX: e.clientX, lastT: performance.now(), dx: 0, dy: 0, moved: false };
}
function onPointerMove(e) {
  if (!drag || e.pointerId !== drag.pointerId) return;
  const dx = e.clientX - drag.startX, dy = e.clientY - drag.startY;
  if (!drag.moved) {
    if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
    if (Math.abs(dx) <= Math.abs(dy)) { drag = null; return; } // 纵向滚动
    drag.moved = true;
    viewport.classList.add('dragging');
    document.body.classList.add('dragging');
    viewport.setPointerCapture(e.pointerId);
  }
  e.preventDefault();
  applyDrag(dx, e); // 轨道位移 + 当前页 rotate/scale + 相邻页 opacity
}
function onPointerUp(e) {
  if (!drag || e.pointerId !== drag.pointerId) return;
  const d = drag; drag = null;
  viewport.classList.remove('dragging');
  document.body.classList.remove('dragging');
  if (!d.moved) return;
  const width = viewport.clientWidth;
  const velocity = d.dx / Math.max(1, performance.now() - d.lastT);
  let target = state.current;
  if (d.dx < -width * 0.2 || (velocity < -0.55 && Math.abs(d.dx) > 36)) target++;
  else if (d.dx > width * 0.2 || (velocity > 0.55 && Math.abs(d.dx) > 36)) target--;
  target = Math.max(0, Math.min(COURSE.length - 1, target));
  if (target === state.current) snapTo(state.current, true);
  else goTo(target, { fromDrag: true });
}
```

要点：
- 轨道过渡类 `.anim { transition: transform .46s cubic-bezier(.22,.8,.3,1); }`；拖动过程中先移除 `.anim`，松手再加回。
- `applyDrag` 里 `track.style.transform = translate3d(${-state.current * width + delta}px,0,0)`；当前页 `.slide` 设置 `rotate()` 和 `scale()`，下一张/上一张 `opacity` 从 0.35 到 1。
- 首尾越界时 `delta *= 0.32` 做阻尼。
- `goTo` 里 `navLock = true`，过渡结束后再解锁；中途用 `setTimeout(setHeight, 180)` 跟随高度。
- `viewport` 高度由 `.slide.active` 的 `offsetHeight` 决定；用 `ResizeObserver` 监听每张 slide，在未锁定且未拖动时更新。

## 3. 知识搜索对话框

```js
// 索引：课程 + 每张卡片（stripTags 后）+ 每道小测
function buildSearchIndex() { ... }
// 过滤：所有词都命中（title + text 小写包含），标题命中的排前
// 渲染：highlight(title, q) / highlight(snippetAround(text, q), q)，<mark> 高亮
// 打开结果：closeSearch(); goTo(li); 等翻页结束后给卡片加 open + flash，再 scrollIntoView({block:'center'})
```

注意：`highlight` 里必须先 `escapeHtml` 再做关键词替换，防止用户输入 `<` 破坏 DOM。

## 4. 示意图演示动画

- 初始化：`$$('.fig-wrap svg.figure').forEach(...)`，遍历 `svg.children`（跳过 `<defs>`）：`<g>` 加 `.fig-el-g`（只做淡入），其他加 `.fig-el`；`line/path/polyline/polygon` 且属于 `.f-line/.f-arrow` 时加 `pathLength="1"` 和 `.fig-draw`。
- CSS：
  ```css
  .fig-wrap.anim .figure .fig-el { animation: figIn .55s var(--ease) both; animation-delay: calc(var(--d,0) * 1ms); }
  @keyframes figIn { from { opacity:0; transform: translateY(8px) scale(.94) } to { opacity:1; transform:none } }
  .figure .fig-el.fig-draw { stroke-dasharray:1; stroke-dashoffset:0; }
  .fig-wrap.anim .figure .fig-el.fig-draw { animation: figDraw .62s var(--ease) both; animation-delay: calc(var(--d,0) * 1ms); }
  @keyframes figDraw { from { stroke-dashoffset:1; opacity:.25 } to { stroke-dashoffset:0; opacity:1 } }
  .fig-wrap.anim .figure .fig-el.flash-el { animation: figIn .55s var(--ease) both, figGlow 1s ease 1; animation-delay: calc(var(--d,0) * 1ms); }
  ```
- `playFigure(wrap)`：重新计算每个元素的 `--d`（形状从 0 开始每项 +75ms，文字 +260ms，线条 +480ms）；给包含 `m n 0-9 « »` 的文本和 `.f-amber` 元素加 `.flash-el`；移除再添加 `.anim` 触发重播；按钮切换“⏳ 演示中 / ▶ 重播演示”，约 2.6–6 秒后复位。
- 卡片展开时 `autoPlayFiguresIn(card)`：只播一次（`wrap.dataset.played`），之后只按钮重播。

## 5. 无头 Chrome（CDP）测试脚本模板

```js
import { spawn } from 'node:child_process';
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const port = 9333;
const proc = spawn(chrome, ['--headless=new','--disable-gpu','--remote-debugging-port='+port,
  '--user-data-dir=<tmp-profile>','--window-size=1280,800','about:blank'], { stdio: 'ignore' });
// 等 1.5s → GET http://127.0.0.1:${port}/json → 取 type==='page' 的 webSocketDebuggerUrl
// WebSocket 发 {id, method, params}；监听 Runtime.exceptionThrown 收集报错
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width:1280, height:800, deviceScaleFactor:1, mobile:false });
await send('Emulation.setEmulatedMedia', { features:[{ name:'prefers-reduced-motion', value:'no-preference' }] });
await send('Page.navigate', { url:'http://127.0.0.1:8765/software-engineering-course.html' });
```

常用检查：
- 布局：`document.getElementById('viewport').clientHeight` 与当前 `.slide.offsetHeight` 相等；`document.documentElement.scrollWidth <= innerWidth`。
- 拖动：`Input.dispatchMouseEvent` 的 `mousePressed → 多次 mouseMoved（buttons:1）→ mouseReleased`，读 `state.current`。
- 测试结束 `proc.kill()`，删除临时 profile、截图。

## 6. 分享给别人的排查

1. 自己先用 `file:///` 打开确认文件没坏（无报错、12 课能翻）。
2. 对方在微信/QQ/钉钉里直接点预览 → 内置预览不跑 JS，让“用其他应用打开”→ 系统浏览器，或保存后用 Chrome/Edge 打开。
3. 手机端 → 保存到文件后用 Chrome（Android）或系统浏览器（iOS）。
4. 后缀被改成 `.html.txt` 或默认用 IE/记事本打开 → 改正后缀，右键 → 打开方式 → Chrome/Edge；或把文件拖进浏览器窗口。
5. 想彻底避免 → 上传静态托管（GitHub Pages / Netlify Drop）发链接。

## 7. 同类资源对照

- Anthropic `frontend-design`：视觉/排版原则，无课程结构。
- Anthropic `web-artifacts-builder`：React + Tailwind + shadcn 的复杂 artifact 打包，依赖 Node 工具链，不适合单文件离线课程。
- Anthropic `webapp-testing`：Playwright 测试方法论，可参考其“先侦察再操作”的验证思路。
- `TawanaH/Note-Creator`：从课程 PDF/PPT 生成全面复习指南 + 练习卷，依赖 Python 流水线和 subagent 并行，侧重内容覆盖而非交互动画。
- `Tissue-for-charlie/exam-kit`：把课件变成知识清单/复习题/知识图谱三份可打印 HTML，偏中文期末备考。
- 本技能：中文优先、单文件、零依赖、强交互（拖动翻页/搜索/测验/图示动画/进度保存），并沉淀本文件里的坑。
