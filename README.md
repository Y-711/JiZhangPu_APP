# 记账APP

> 🐑 简洁、美观的跨平台桌面记账应用，数据100%留在你电脑上

---

## ✨ 功能

- 📝 **极速记账** — 打开 → 输金额 → 选分类 → 回车，5 秒完成一笔
- 📋 **账单列表** — 时间倒序展示，按分类 / 日期筛选，支持编辑删除
- 📊 **统计图表** — 月度总览、分类饼图、趋势柱状图，一目了然
- 📂 **分类管理** — 10 大类 47 小类预设分类，支持自定义新增 / 编辑 / 删除
- 🔍 **搜索导出** — 关键词搜索，CSV 导出（Excel 可直接打开）
- 🔒 **离线优先** — SQLite 本地存储，不上传任何服务器

## 🛠️ 技术栈

| 层面 | 技术 |
|------|------|
| 桌面框架 | Electron 33 |
| 前端框架 | Vue 3 (Composition API) |
| 开发语言 | TypeScript |
| 构建工具 | Vite + electron-vite 5 |
| UI 组件库 | Element Plus |
| 图表库 | ECharts + vue-echarts |
| 数据库 | SQLite (better-sqlite3) |
| 状态管理 | Pinia |

## 🚀 快速开始

```bash
# 安装依赖
npm install

# 启动开发模式
npm run dev

# 构建生产版本
npm run build

# 打包 Windows 安装程序
npm run build:win

# 打包 Mac 安装程序
npm run build:mac
```

## 📁 项目结构

```
tracker/
├── src/
│   ├── main/           # Electron 主进程（数据库、IPC）
│   ├── preload/        # 预加载脚本（安全暴露 API）
│   ├── renderer/       # Vue 前端界面
│   │   ├── pages/      # 页面组件
│   │   ├── components/ # 可复用组件
│   │   ├── stores/     # Pinia 状态管理
│   │   └── router/     # 路由配置
│   └── shared/         # 共享类型与常量
├── resources/          # 应用图标等资源
├── docs/               # 产品文档
└── CLAUDE.md           # 项目说明书
```

## 🎨 界面预览

| 页面 | 说明 |
|------|------|
| 📝 记一笔 | 金额输入 + 分类选择 + 日期备注，回车保存 |
| 📋 账单 | 支出记录列表，支持筛选、编辑、删除 |
| 📊 统计 | 月度总览 + 分类饼图 + 趋势柱状图 |
| 📂 分类 | 10 大类 47 小类管理，支持自定义 |
| ⚙️ 设置 | CSV 导出，应用信息 |

## 📮 开发说明

- 面向用户文本使用中文，代码标识符使用英文
- 最低窗口：900 × 650 像素
- 默认货币：人民币 CNY (¥)

## 📄 许可证

MIT License
