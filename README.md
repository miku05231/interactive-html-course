# interactive-html-course

一个 Agent Skill：把课件、目录照片、讲义、笔记或口述重点，做成**一门单文件、可交互、可离线的 HTML 复习课程**。

生成的课程是一个 `.html` 文件，双击即可打开，不依赖网络、CDN 或任何构建工具，可以直接发给别人。

## 它会生成什么

- **滑轨式翻页**：按住页面左右拖动，页面跟手位移、松手吸附；也支持 `←` `→` 方向键、目录点击、按钮和触控板横滑
- **课程目录 + 进度条**：每课显示 未开始 / 学习中 / 已掌握，进度自动保存到浏览器 `localStorage`
- **要点卡片**：可逐张展开 / 收起，“全部展开”，带高度过渡
- **小测**：选择题即时判对错并显示解析；填空题给出参考答案与关键词核对
- **模拟测验**：从全部题库随机抽 10 题，交卷后给分数和逐题解析
- **知识搜索对话框**：`/` 或 `Ctrl+K` 打开，实时过滤所有课程与题目，高亮匹配片段，点击结果跳到对应卡片并闪烁定位
- **SVG 示意图 + 演示动画**：数据流图、E-R 图、状态转换图、结构图、盒图、类图、用例图、事件跟踪图等，可“▶ 重播演示”逐步画出
- **浅色主题**，桌面与手机端自适应（手机端目录变为抽屉）

## 安装

把 `interactive-html-course` 文件夹放到你的 Agent 技能目录，例如：

- Kimi Code：`~/.kimi-code/skills/interactive-html-course/`
- Claude Code：`~/.claude/skills/interactive-html-course/`
- 其他支持 `SKILL.md` 的 Agent：对应 skills 目录

## 使用

直接对 Agent 说：

- “把这份复习资料做成一个可交互的 HTML 课程，能翻页、搜索、带小测”
- “按这些照片里画圈的重点做一个能拖动翻页的复习网页”
- “给这个单文件课程加上示意图演示动画和进度保存”

Skill 会按下面的流程工作：

1. 提取你标记的重点，先列出清单确认
2. 把重点拆成 8–14 节短课（每课 3–6 张卡片 + 2–3 道小测）
3. 生成课程数据 + 交互外壳（全部内联在一个 HTML 里）
4. 用无头 Chrome 实测翻页、答题、搜索、刷新恢复、手机宽度、SVG 渲染
5. 清理测试临时文件，交付单个 HTML

## 文件结构

```
interactive-html-course/
├── SKILL.md                        # 技能主体：流程、数据模型、交互要求、验收清单
├── references/lessons-learned.md   # 实战经验与代码片段（拖动翻页、搜索、图示动画、CDP 测试、分享排查）
├── examples/software-engineering-course.html  # 参考成品：软件工程导论 12 课复习系统
├── README.md
└── LICENSE
```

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
| **本 skill** | 单文件强交互课程 | 中文优先、零依赖、拖动翻页/搜索/测验/图示动画/进度保存，含实战坑 |

## License

MIT
