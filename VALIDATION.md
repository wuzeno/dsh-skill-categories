# 验证记录

2026-12-13，0.4.1：在 DSH 0.3.0-rc.1 隔离环境中使用桌面认证组件和测试数据，验证创建分类及引用面板元数据回读。未覆盖完整登录界面。

2026-11-08，Asia/Shanghai。版本 0.4.0，技能与分类整理合并为统一「技能」页。上游技能中心固定为 0.4.8。

## 本轮自动验证

- 构建、Host 和生成 client.js 语法检查通过。
- node --test test/*.test.js：80 通过、0 失败、0 跳过。其中新增统一目录测试 17 项：禁用/provider/同名不同路径完整保留、删除分类后未分类、原型安全、分类名和标签搜索、跨目录 pending 合并、原生筛选与统计、过滤和折叠后隐藏选择不参与批量、分类 CRUD/设置、独立加载/失败保留上次结果、重试、过期请求和卸载清理。
- 集成测试确认只有「技能」列表页，另有创建、导入和按需编辑；旧 categories 状态映射为 skills；单侧栏、旧 main 别名、独立分类引用插槽及卸载回收继续通过。
- 其余测试覆盖认证、工作区边界、串行持久化、冲突、完整目录基线、新增提示、导入响应筛选、会话引用安全插入、原生管理路由单例等。SSR 专用测试 shim 不进入产品代码。

## 独立浏览器 fixture

由 scripts/preview.mjs 生成，只有示例数据，不执行真实宿主文件操作。

本轮实际点击验证：

- 页签为技能、创建、导入，无独立「分类整理」。技能页同时显示分类栏与原生技能行。
- 新建「开发工具」分类，勾选 agent-reach，批量分类成功；计数从未分类中移出并计入开发工具。
- 点击开发工具筛选后仅显示 agent-reach；原启用、复制模板、编辑、删除及紧凑分类按钮同时保留。
- 492px 窄屏统一内容宽与滚动宽一致；分类按钮实测高 24px、字体 11px。截图 preview/unified-0.4.png 已读取检查。

之前版本的独立导入即时弹窗、会话分类搜索与保留草稿引用插入已有 fixture 验证，本轮自动回归继续通过；没有将旧截图冒充本轮宿主联调。

## 部署

通过官方插件管理器停用、重新启用 include:dsh-skill-categories，均返回 application:applied。包元数据为 0.4.0，插件 enabled:true、fiberPhase:active。原 include:ui-skill-explorer 仍停用；技能市场插件保持启用、未改动。

分类继续使用 skill_categories 域/schema1，不做数据迁移、不改技能文件。保留源码、锁文件、构建脚本、测试及 MIT/BSD-3-Clause 许可和第三方声明，供后续 GitHub 发布；没有创建远程仓库或执行推送。

## 实际宿主验证边界

刷新现有 http://127.0.0.1:19737/ 后，agent 浏览器仍返回：dsh web authentication required; reopen the URL printed by dsh web.

因此不能声称真实宿主客户端已验证、真实导入/编辑/删除或既有数据跨升级持久化已验收。独立 fixture 与 Host active 状态不等同于真实宿主联调。

请用户在自己已登录的 DSH 页面刷新，检查统一技能页、已有分类、真实导入提示与输入框分类引用。稳定版发布前应完成上述验收；自动化联调需要在 agent 浏览器手动打开有效登录链接，不向聊天发送令牌。

## GitHub 预览版发布准备

同日重新执行锁文件离线安装（`--frozen-lockfile --ignore-scripts --offline`）、构建、语法检查与全量测试，仍为 80 通过、0 失败。补充中文与英文 README、原创功能示意、带来源标注的截图排版、贡献与安全说明。用户提供的早期版本截图展示了部分交互，不补记为本轮自动化宿主验收。

已配置 GitHub Actions 的 Windows 构建／测试／文档链接检查。首次公开提交 `f2c1ec46d83cc8ac463ac9577d7725cd67ad44a8` 的 [远程工作流](https://github.com/wuzeno/dsh-skill-categories/actions/runs/42466288217) 已显示 completed successfully，运行耗时 1m 39s。这仍不等于真实 DSH 宿主验收。

公开仓库为 https://github.com/wuzeno/dsh-skill-categories ，已推送完整插件、构建脚本、锁文件与测试。浏览器已确认中文 README 和全部展示图片正常载入；英文 README 单独提供。图片原件、个人 profile、node_modules 与独立预览输出未纳入发布源码；脱敏和图片来源见 `docs/IMAGES.md`。这次是 GitHub 源码预览发布，不是 npm 发布。
