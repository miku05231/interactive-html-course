---
name: interactive-html-course
description: 把任何一门课的课件、目录照片、讲义、笔记或口述重点，做成一门“单文件、可交互、可离线”的 HTML 复习课程，并复用同一套 UI（拖动翻页、目录与进度、要点卡片、搜索对话框、小测、模拟测验、SVG 演示动画、本地进度保存）。当用户说“帮我做个可交互的复习网页/课程系统”“把重点做成能翻页的小网站”“做成能拖动翻页、能搜索、带小测的 HTML 课程”“按这些重点带我复习”“后面复习别的课也用这个 UI / 这个样式”时使用；也用于给已有的单文件课程页加卡片、搜索、测验、示意图、动画、进度保存或将课程内容迁移为可复用的 JSON 模板。普通单篇总结、演示文稿或静态笔记网页不在此列。
---

# 交互式 HTML 复习课程（单文件 · 可复用 UI）

把散乱的学习材料（课本目录照片、PPT、讲义、聊天记录里的重点）变成**一个 HTML 文件**：双击即可打开、无需网络、可发给别人、有翻页/搜索/小测/进度保存。目标是让“什么都不会”的学习者能一小口一小口地跟着走，自己控制节奏。

**同一套 UI 对所有课程通用。** 本技能自带已经调好交互和动画的页面外壳，不要每次重写 HTML/CSS/JS：只需要写一份课程内容 `course.json`，跑构建脚本，就得到完整的单文件课程。复习别的课时，复制示例 JSON，换掉 `meta` 和 `lessons` 即可。

## 文件与工具

```
interactive-html-course/
├── SKILL.md                          # 本文件
├── assets/shell.html                 # 通用 UI 外壳（CSS + JS 引擎 + 占位符）
├── scripts/build.mjs                 # node scripts/build.mjs <course.json> <out.html>
├── references/lessons-learned.md     # 实战经验与代码片段
└── examples/
    ├── software-engineering/course.json + index.html   # 完整参考：12 课
    └── mini-demo/course.json                            # 换课程示例：4 课
```

用法：

```bash
node scripts/build.mjs <course.json> <输出.html>
```

脚本只依赖 Node.js 自带模块，无需 npm install；会校验数据结构、替换占位符、注入主题色，并打印课/卡片/题目数量。模板里不要出现未替换的 `@@...@@`；占位符用了 `@@NAME@@` 而不是 `{{...}}`，避免与系统的密钥占位符机制冲突。

## 核心原则（先读）

1. **内容按用户圈出的重点组织，不按教材厚度。** 照片里画圈/画线/写字的条目优先；先用清单复述用户标记了什么，确认后再动手。
2. **一节课一个主题，卡片少于 6 张。** 每课 = 本课目标 → 要点卡片（逐张展开）→ 图示/例子 → 易混对比 → 小测（2–3 题）。宁可多分几课，不要一节塞满。
3. **一套 UI，只换内容。** 除用户明确要新交互外，不改 `assets/shell.html`；内容差异全部放进 `course.json`（含可选的 `theme` 主色）。
4. **零外部依赖。** 不引用 CDN、网络字体、外部图片；CSS、JS、SVG、题库全部内联在同一个 `.html` 里。构建后搜一遍 `http://`、`https://` 确认只剩 `xmlns` 命名空间。
5. **进度立刻存。** 外壳已把当前课、完成状态、每题答案写进 `localStorage`，每个课程用独立 key（由 `meta.id` 生成，默认 `interactive-course-<id>-v1`），刷新后恢复。
6. **交互优先于花哨。** 动画必须回答用户的操作：拖动跟手、松手吸附、翻页滑动过渡、卡片高度过渡、抽屉滑入、答题脉冲/抖动、图示逐步绘制。

## 构建流程（任何课程通用）

| 阶段 | 做什么 | 产出 |
|---|---|---|
| 1. 提取重点 | 读照片/文件，列出“用户标记了什么”清单；保留聊天里已讲过的口语化解释 | 重点清单（先确认） |
| 2. 划分课程 | 拆成 8–14 节短课（内容少则 3–6 节），按“从前面开始”排序；每课写标题、副标题、3 个目标 | `meta.title` + `lessons` 骨架 |
| 3. 写课程数据 | 每课 3–6 张卡片 + 2–3 道小测；卡片放定义、要点、对比表、例子；示意图用内联 SVG | `course.json` |
| 4. 构建 | `node scripts/build.mjs course.json 课程.html` | 单个 HTML |
| 5. 浏览器实测 | 用 CDP/无头 Chrome 检查布局、拖动翻页、答题、搜索、刷新恢复、手机宽度、SVG 渲染 | 截图确认 |
| 6. 清理 | 删除测试脚本、截图、临时 profile；只留课程文件和 `course.json` | 干净交付 |

### 换一门课 / 复习别的课

1. 复制 `examples/mini-demo/course.json`（或 `examples/software-engineering/course.json`）作为模板。
2. 修改 `meta`（`id`、`title`、`badge`、`subtitle`、`note`、`theme`）和 `lessons`（每课 `title`、`sub`、`goals`、`cards`、`quiz`）。
3. 运行 `node scripts/build.mjs 新课程.json 新课程.html`，再用 `file://` 打开验证。UI、动画、搜索、进度保存自动继承；进度 key 不同，不会互相覆盖。

## 数据模型（course.json）

```json
{
  "id": "discrete-math",
  "title": "离散数学",
  "badge": "DM",
  "subtitle": "期末重点",
  "note": "按老师画线整理 · 共 10 课",
  "theme": { "primary": "#0f766e", "primarySoft": "#e6f7f4", "primary2": "#14b8a6" },
  "lessons": [
    {
      "id": "logic",
      "chapter": "第1章 · 命题逻辑",
      "title": "命题与联结词",
      "sub": "一句话说清这一课",
      "goals": ["命题的判断", "五种联结词", "真值表"],
      "cards": [
        { "title": "卡片标题", "html": "<p>要点…<span class='hl'>高亮词</span></p>" }
      ],
      "quiz": [
        { "type": "choice", "prompt": "题干", "options": ["A", "B", "C", "D"], "answer": 1, "explanation": "解析" },
        { "type": "fill", "prompt": "填空：……____……", "answer": "答案", "accept": ["答案", "同义词"], "explanation": "解析" }
      ]
    }
  ]
}
```

要点：
- `meta` 都可选（有默认值）：`badge` 是左上角小标（2–3 个字母或 1 个汉字）；`theme` 可覆盖主色（`primary`、`primarySoft`、`primary2`、`accent`，只接受 `#hex`）。
- `answer`（选择题）是正确选项的**下标**（从 0 开始），不是字母。
- 填空题多写几个 `accept` 同义词，判分用去空白/标点 + 子串包含的宽松匹配。
- 每课 2–3 题，混合选择题和填空题；解析要说明“为什么”，不能只给答案。
- 卡片 `html` 里可放 `<table>`、`.flow` 流程标签、`.formula` 公式块、`.fig-wrap` 图示；HTML 字符串里的 `<` 会被构建脚本安全转义进 `<script>`。

## 外壳自带的交互（已实现，不要重做）

1. **滑轨翻页**：Pointer Events，横向拖动时轨道跟手位移、当前页轻微倾斜/缩放、相邻页露出并变清晰；首尾橡皮筋阻尼；松手按 20% 宽度或 0.55px/ms 速度判断翻页/弹回；`navLock` 防连点；翻页中途外层高度跟随目标页。
2. **按钮 / 键盘翻页**：目录点击 `goTo(i)`、上一课/下一课、`←`/`→`。
3. **目录高亮滑块** + 每项状态（未开始 / 学习中 / 已掌握）。
4. **进度条** + 数字滚动（总数自动取 `lessons.length`，显示在顶栏 `/N 已掌握`）。
5. **要点卡片**：`grid-template-rows: 0fr → 1fr` 高度过渡；“全部展开/收起”。
6. **小测**：选择题即时判对错并显示解析；填空题“检查”后给参考答案与关键词核对；答过的题刷新后保持已答。
7. **模拟测验**：洗牌抽 10 题，交卷给分数圆环、逐题解析、再来一组。
8. **知识搜索对话框**：`/` 或 `Ctrl+K` 打开；实时过滤所有课程/卡片/题目，关键词高亮；`↑↓` 选择、`Enter` 跳转（自动翻课、展开并闪烁定位卡片）、`Esc` 关闭。
9. **手机端**：< 960px 时侧栏变左侧抽屉 + 遮罩；确认 `document.documentElement.scrollWidth <= innerWidth`。
10. **SVG 演示动画**：初始化时给每张 `.fig-wrap svg.figure` 的直接子元素加 `.fig-el`（`<g>` 加 `.fig-el-g`），给 line/path 加 `pathLength="1"` 和 `.fig-draw`；卡片展开自动播放一次，右上角“▶ 重播演示”可重播；描边绘制、节点淡入、关键标签发光。

## 示意图（SVG）规范

- 每张图一个 `<svg class="figure" viewBox="0 0 W H">`，外层 `.fig-wrap` 虚线框 + `.fig-cap` 图注。
- 图元共享 class：`.f-box` 方框、`.f-soft` 浅蓝、`.f-green` 绿、`.f-amber` 橙、`.f-line` 实线、`.f-dash` 虚线、`.f-arrow` 箭头线、`.f-t` 主文字、`.f-l` 小字、`.f-name` 强调字。`<marker>` id 在每张图里唯一。
- 画完要**读回截图**检查：文字不压线、不出框、箭头方向正确；组内图例不要用 `transform-box:fill-box` 造成偏移。
- 图形要准确优先于好看：数据流图、E-R 图、状态图、结构图、盒图、类图、用例图、事件跟踪图、时序/订单状态图等，符号别画错。

## 必须避开的坑（实战教训）

1. **不要跟随系统 `prefers-reduced-motion` 关闭动画。** Windows 关闭“窗口动画”或开启“减少动态效果”时，Chrome 会报告 `prefers-reduced-motion: reduce`；若据此把 `REDUCED` 设为 true 或加全局 `@media (prefers-reduced-motion: reduce)`，用户会看到“所有动画都没了”。外壳已写死 `const REDUCED = false` 并删掉该媒体查询——保持这样。
2. **`file://` 场景实测。** 交付前必须用 `file:///` 直接打开确认：课数渲染、`localStorage` 可用、控制台无报错。
3. **对方打不开的排查**：文件自包含且 `file://` 可用后，问题通常在对方：微信/QQ/钉钉内置预览不执行 JS → “用其他应用打开”或保存后用 Chrome/Edge；手机预览不渲染 → 用系统浏览器；后缀被改（`.html.txt`）→ 改回；默认用 IE/记事本打开 → 右键选 Chrome/Edge 或拖进浏览器窗口。
4. **无头 Chrome 测试时**默认可能是 `prefers-reduced-motion: reduce`；测拖动要用 `Emulation.setEmulatedMedia` 设为 `no-preference`。
5. **指针事件**：`pointerdown` 先排除 `button, a, input, textarea, select` 子元素，再判断是否在 `.slide` 内；拖动开始前移动 < 7px 或更像纵向滚动则放弃。
6. **卡片高度**：`setHeight` 要延迟到过渡结束（约 420ms）再测；过渡中锁重复点击。
7. **模拟测验交卷**：给错误项加 `.wrong` 前先移除 `.picked`，避免样式打架。
8. **搜索高亮安全**：先 `escapeHtml` 再包裹 `<mark>`。
9. **模板占位符**：别在模板/脚本里写 `{{UPPERCASE}}` 之类的占位符（会被系统当成密钥变量替换），用 `@@NAME@@`。
10. **清理**：`_tmp_*` 目录、CDP 脚本、截图、Chrome profile 测试完删掉；`git status` 确认只留交付文件。

## 验证清单（交付前逐项过）

- [ ] `node scripts/build.mjs course.json out.html` 校验通过、无占位符残留。
- [ ] 用 `file://` 打开，控制台无报错，没有外部请求。
- [ ] 每课都能翻到；拖动跟手、松手吸附、弹回正常；连续快速拖动不卡死。
- [ ] 进度条、目录状态随标记学完更新；刷新后恢复当前课、完成状态、答题记录；顶栏总数显示正确 `/N`。
- [ ] 选择/填空判分与解析正常；模拟测验抽题、交卷、计分正常。
- [ ] 搜索打开、输入、方向键、回车跳转展开并闪烁定位、`Esc` 关闭正常。
- [ ] 手机宽度（如 390px）不出现横向溢出，抽屉菜单可打开并跳转。
- [ ] 每张 SVG 截图检查过：文字不压线、不出框，演示动画能播完并可重播。
- [ ] 系统开启“减少动态效果”时交互动画仍然可用。

## 路线选择：自建 vs 现成 skill

- **前端设计通用技能**（Anthropic `frontend-design`）：只给审美/排版原则，不含课程结构、滑轨翻页、搜索、进度保存。
- **网页测试技能**（Anthropic `webapp-testing`）：Playwright 验证思路可借，但不生成课程。
- **Note-Creator / exam-kit 等学生向技能**：面向整门课 PDF/PPT，擅长知识清单、题库、知识图谱、打印；不是“单文件拖动翻页课程 + 搜索 + 演示动画”，依赖 Python 流水线。
- **本技能定位**：中文优先、零依赖、复用同一套强交互外壳，只替换 `course.json` 即可换课程；并沉淀了 `prefers-reduced-motion`、`file://`、分享排查等实战坑。

详细参考见 [references/lessons-learned.md](references/lessons-learned.md)。
