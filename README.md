# interactive-html-course

一个 Agent Skill：把**任何一门课**的课件、目录照片、讲义、笔记或口述重点，做成**一门单文件、可交互、可离线的 HTML 复习课程**。同一套 UI 引擎对每门课通用——复习新的课时只需替换课程内容 JSON，交互和动画全部继承。

生成的课程是一个 `.html` 文件，双击即可打开，不依赖网络、CDN 或任何构建工具，可以直接发给别人。

## 它会生成什么

- **滑轨式翻页**：按住页面左右拖动，页面跟手位移、松手吸附；也支持 `←` `→` 方向键、目录点击、按钮和触控板横滑
- **课程目录 + 进度条**：每课显示 未开始 / 学习中 / 已掌握，进度自动保存到浏览器 `localStorage`（每门课独立 key）
- **要点卡片**：可逐张展开 / 收起，“全部展开”，带高度过渡
- **小测**：选择题即时判对错并显示解析；填空题给出参考答案与关键词核对
- **模拟测验**：从全部题库随机抽 10 题，交卷后给分数和逐题解析
- **知识搜索对话框**：`/` 或 `Ctrl+K` 打开，实时过滤所有课程与题目，高亮匹配片段，点击结果跳到对应卡片并闪烁定位
- **SVG 示意图 + 演示动画**：数据流图、E-R 图、状态转换图、结构图、盒图、类图、用例图、事件跟踪图等，可“▶ 重播演示”逐步画出
- **可选主题色**：`course.json` 里的 `theme` 可覆盖主色（如换成一门课自己的配色）
- **浅色主题**，桌面与手机端自适应（手机端目录变为抽屉）

## 安装

把 `interactive-html-course` 文件夹放到你的 Agent 技能目录，例如：

- Kimi Code：`~/.kimi-code/skills/interactive-html-course/`
- Claude Code：`~/.claude/skills/interactive-html-course/`
- 其他支持 `SKILL.md` 的 Agent：对应 skills 目录

## 使用（复用到任意课程）

```bash
# 1. 复制一份课程内容 JSON 作为起点
cp examples/mini-demo/course.json my-course.json

# 2. 修改 meta（标题/小标/副标题/主题色）和 lessons（课程、卡片、小测、SVG）
#    然后在任意目录运行：
node scripts/build.mjs my-course.json my-course.html
```

构建脚本只依赖 Node.js 自带模块，无需 `npm install`，会做结构校验并打印课数 / 卡片数 / 题数。生成的 `my-course.html` 就是完整可离线打开的单文件课程。

也可以直接对 Agent 说：

- “把这份复习资料做成一个可交互的 HTML 课程，能翻页、搜索、带小测”
- “按这些照片里画圈的重点做一个能拖动翻页的复习网页”
- “我后面复习别的课也要用这个界面，帮我把重点整理成 course.json 并生成网页”

Skill 的工作流程：

1. 提取你标记的重点，先列出清单确认
2. 把重点拆成若干节短课（每课 3–6 张卡片 + 2–3 道小测）
3. 写成 `course.json`
4. 运行 `node scripts/build.mjs course.json 课程.html`
5. 用无头 Chrome 实测翻页、答题、搜索、刷新恢复、手机宽度、SVG 渲染
6. 清理测试临时文件，交付 HTML + JSON

## 文件结构

```
interactive-html-course/
├── SKILL.md                        # 技能主体：流程、数据模型、交互要求、验收清单
├── assets/shell.html               # 通用 UI 外壳（CSS + JS 引擎，含 @@占位符@@）
├── scripts/build.mjs               # course.json → 单文件 HTML 的构建脚本
├── references/lessons-learned.md   # 实战经验与代码片段
├── examples/
│   ├── software-engineering/       # 完整参考成品：软件工程导论 12 课（course.json + index.html）
│   └── mini-demo/course.json       # 另一门课的示例：计算机网络速记 4 课（演示换内容即换课）
├── README.md
└── LICENSE
```

`course.json` 字段：

```json
{
  "id": "course-id",
  "title": "课程名",
  "badge": "CN",
  "subtitle": "副标题",
  "note": "共 N 课",
  "theme": { "primary": "#0f766e", "primarySoft": "#e6f7f4", "primary2": "#14b8a6" },
  "lessons": [
    {
      "title": "某一课",
      "sub": "一句话副标题",
      "goals": ["目标 1", "目标 2"],
      "cards": [{ "title": "卡片标题", "html": "<p>要点…</p>" }],
      "quiz": [
        { "type": "choice", "prompt": "题干", "options": ["A","B","C","D"], "answer": 1, "explanation": "解析" },
        { "type": "fill", "prompt": "填空：____", "answer": "答案", "accept": ["同义词"], "explanation": "解析" }
      ]
    }
  ]
}
```

字段都可选（有默认值）；`theme` 可省略，使用默认浅蓝主题。

## 实战记录（为什么有这份 skill）

制作参考成品时踩过的坑都写进了 `references/lessons-learned.md`，其中最关键的一条：

> Windows 关闭“窗口动画”或开启“减少动态效果”时，Chrome 会报告 `prefers-reduced-motion: reduce`。页面若据此关闭动画，用户会看到“所有动画都没了”。本类课程页应始终启用交互动画，不要跟随该媒体查询。

另外还包括：`file://` 场景验证、微信/QQ 内置预览打不开的排查顺序、无头 Chrome 的 `prefers-reduced-motion` 模拟方式等。

## 与现有方案的对比

| 方案 | 定位 | 差异 |
|---|---|---|
| Anthropic `frontend-design` | 通用前端审美原则 | 不涉及课程结构、翻页、搜索、测验、进度 |
| Anthropic `web-artifacts-builder` | React + Tailwind + shadcn 打包 | 依赖 Node 工具链，不是单文件离线课程 |
| Anthropic `webapp-testing` | Playwright 测试方法 | 只负责测试 |
| `TawanaH/Note-Creator` | 课程 PDF/PPT → 复习指南 + 练习卷 | 依赖 Python 流水线，偏文档覆盖 |
| `Tissue-for-charlie/exam-kit` | 课件 → 知识清单/题库/知识图谱 | 面向打印与出题，无单文件拖动翻页课程 |
| **本 skill** | 单文件强交互课程 + 可复用模板 | 中文优先、零依赖、同一 UI 换 JSON 换课程，含实战坑 |

## License

MIT
