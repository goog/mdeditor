# 项目上下文

## 技术栈

- **核心**: Vite 7, TypeScript, Express
- **UI**: Tailwind CSS
- **Markdown**: marked.js (解析), DOMPurify (安全), Prism.js (代码高亮), Mermaid.js (图表), KaTeX (数学公式)

## 目录结构

```
├── scripts/            # 构建与启动脚本
│   ├── build.sh        # 构建脚本
│   ├── dev.sh          # 开发环境启动脚本
│   ├── prepare.sh      # 预处理脚本
│   └── start.sh        # 生产环境启动脚本
├── server/             # 服务端逻辑
│   ├── routes/         # API 路由
│   ├── server.ts       # Express 服务入口
│   └── vite.ts         # Vite 中间件集成
├── src/                # 前端源码
│   ├── index.css       # 全局样式
│   ├── index.ts        # 客户端入口
│   └── main.ts         # 主逻辑
├── index.html          # 入口 HTML
├── package.json        # 项目依赖管理
├── tsconfig.json       # TypeScript 配置
└── vite.config.ts      # Vite 配置
```

## 包管理规范

**仅允许使用 pnpm** 作为包管理器，**严禁使用 npm 或 yarn**。
**常用命令**：
- 安装依赖：`pnpm add <package>`
- 安装开发依赖：`pnpm add -D <package>`
- 安装所有依赖：`pnpm install`
- 移除依赖：`pnpm remove <package>`

## 开发规范

- 使用 Tailwind CSS 进行样式开发

### 编码规范

- 默认按 TypeScript `strict` 心智写代码；优先复用当前作用域已声明的变量、函数、类型和导入，禁止引用未声明标识符或拼错变量名。
- 禁止隐式 `any` 和 `as any`；函数参数、返回值、解构项、事件对象、Express `req`/`res`、`catch` 错误在使用前应有明确类型或先完成类型收窄，并清理未使用的变量和导入。

## Markdown 编辑器功能

### 核心功能
- **双栏布局**: 左侧编辑器 + 右侧实时预览
- **Markdown 解析**: 支持 GitHub Flavored Markdown (GFM)
- **实时预览**: 输入即渲染，无延迟
- **同步滚动**: 编辑器和预览窗格同步滚动

### 扩展支持
- **代码高亮**: 20+ 编程语言 (TypeScript, JavaScript, Python, Go, Rust 等)
- **Mermaid 图表**: 支持流程图、时序图、状态图等 (` ```mermaid ` 语法)
- **KaTeX 数学公式**: 行内公式 `$...$` 和块公式 `$$...$$`
- **HTML 安全**: 使用 DOMPurify 防止 XSS 攻击

### 工具栏功能
- 格式化按钮: 粗体、斜体、删除线
- 标题快捷: H1、H2、H3
- 插入元素: 链接、代码块、引用、列表、表格
- 视图控制: 同步滚动开关、目录导航

### 文件操作
- **拖拽打开**: 直接拖拽 .md 文件到窗口打开
- **导出 HTML**: 导出为独立 HTML 文件
- **打印/导出 PDF**: 使用浏览器打印功能
- **字数统计**: 实时显示字数、字符数、行数

### 主题支持
- 深色/浅色模式切换
- 自动记忆用户偏好
- 支持系统主题跟随
