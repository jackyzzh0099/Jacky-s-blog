# Field Notes · 双语技术博客框架

**简体中文** · [English](README.en.md)

一个自带写作后台的 Next.js 博客。可以在浏览器里写 Markdown、整理项目、上传图片，也可以导入本地笔记。文章和站点资料保存在数据库里，日常发布无需提交代码或重新构建。

**从空站开始。** 仓库不带文章、项目、媒体、管理员账号或可用的云端资源 ID。默认站名 Field Notes 可以在后台修改。界面默认中文，支持切换英文。语言开关只切换界面文案，不会翻译文章。

[本地启动](#本地启动) · [第一篇文章](#第一篇文章) · [部署到 Cloudflare](#部署到-cloudflare) · [排查问题](#排查问题) · [源码导航](#源码导航)

## 3.1 · 后台登录

![空站后台登录页，支持密码加动态验证码和通行密钥](docs/owner-login.png)

日常登录可使用邮箱、密码和六位动态验证码，也可以直接用通行密钥。两种方式分别绑定。后台页面和涉及草稿的查询都会先验证会话。

**从旧版本升级前**，请备份 D1 并确认 Wrangler 有管理权限。迁移 0003 会删除旧密码字段并注销旧会话，0004 增加验证器绑定。已有站长请跳过下文的 `--create` 命令，按自己的环境申请新的绑定码。

## 长文阅读

文章和项目详情页在排版期间显示「文章加载中」，为正文预留空间。排版失败时会显示可换行的纯文本。六级标题随正文字号一起缩放，最小一级为正文的 1.05 倍。

桌面侧栏在当前标题进入可见目录的顶部或底部第三项时滚动，通常每次移动一个标题。快速滚动时直接跟随最新章节。系统开启「减少动态效果」后，目录会立即定位。手机保留可展开的页内目录。

## 功能

| 场景 | 支持的功能 |
| --- | --- |
| 阅读 | 响应式首页、深浅主题、全文检索入口、分类与标签、时间归档、RSS、站点地图 |
| 写作 | Markdown 导入与导出、预览、草稿、精选、可折叠目录、代码高亮、公式、Mermaid 图表 |
| 项目 | 独立详情页、技术栈、仓库与演示链接、归档状态、展示排序 |
| 管理 | 站点资料、社交链接、图片库、分类与标签管理、双重验证、通行密钥、登录频率限制 |

前端使用 Next.js 15 App Router、React 19、TypeScript 和 Tailwind CSS。OpenNext 将应用打包为 Cloudflare Worker。D1 保存文章、项目、设置、账号和会话，Workers KV 保存图片，浏览器负责 Markdown 渲染。

## 本地启动

准备 Node.js 22.12 或更高版本和 npm。在仓库根目录运行以下命令。本地开发使用 Wrangler 模拟的 D1 和 KV，可以先保留 `wrangler.jsonc` 的占位 ID。

```sh
npm ci
npm run db:migrate -- --local
```

初始化本机密钥并创建唯一的站长账号。把邮箱换成自己的。创建命令输出的是通行密钥注册码。如果想先用密码登录，请继续执行下面的 `--totp` 命令。

```sh
node scripts/auth-key.mjs --local
npm run db:owner -- --local --create owner@example.com
npm run db:owner -- --local --totp
npm run dev
```

1. 打开 [首页](http://localhost:3000)，首次运行时文章和项目数应为 0。
2. 在 [健康检查](http://localhost:3000/api/health) 确认 `ok`、`checks.database` 和 `checks.media` 均为 `true`。
3. 打开 [登录页](http://localhost:3000/admin/login)，选择「设置密码和 2FAS」，粘贴`--totp` 生成的绑定码。用 2FAS Auth 或其他 TOTP 验证器扫码，设置至少 16 位的独立密码，输入六位动态码完成登录。
4. 在 [设置](http://localhost:3000/admin/settings) 修改站名、简称、标语、简介、作者和联系方式。标语显示在首页大标题，简介也会用于关于页。公开邮箱可以留空。

本地数据位于 `.wrangler/state/`。删除该目录会丢失本地内容和账号。不要提交密码文件、`.dev.vars`、数据库或上传文件。

## 第一篇文章

进入 [新建文章](http://localhost:3000/admin/posts/new)，直接写作或导入 UTF-8 Markdown 文件，大小上限为 1,800,000 字节。可以使用纯 Markdown，也可以在文件开头加入 YAML 元数据。

```markdown
---
title: 第一篇笔记
slug: first-note
tags: [Markdown, 写作]
draft: true
---

## 今天的发现

在这里写下正文。
```

检查预览和发布状态，保存草稿。准备公开时选择发布，再到 [文章列表](http://localhost:3000/blog) 和 [RSS](http://localhost:3000/feed.xml) 检查。图片可从媒体库上传后插入正文。项目在 `/admin/projects` 单独管理，首页展示顺序可在 `/admin/order` 调整。

## 部署到 Cloudflare

本地和云端使用独立的数据。部署程序不会上传本地文章、图片或管理员账号。首次部署请使用自己的空数据库和 KV 命名空间。

### 1. 创建资源

```sh
npx wrangler login
npx wrangler d1 create field-notes
npx wrangler kv namespace create MEDIA
```

把返回的资源信息填入 `wrangler.jsonc`。如果使用其他名称，同步修改命令和配置。若 Wrangler 已写入配置，请核对现有条目，避免重复绑定。

| 配置字段 | 填写内容 |
| --- | --- |
| `name` | 目标 Worker 名称，部署前确认不会覆盖其他服务 |
| `d1_databases[0].database_name` 和 `database_id` | D1 名称和 UUID，保留绑定名 `DB` |
| `kv_namespaces[0].id` | KV 命名空间 ID，保留绑定名 `MEDIA` |

### 2. 初始化云端并上线

将 `wrangler.jsonc` 中的 `vars.ADMIN_ORIGIN` 改为你的 HTTPS 站点来源，例如 `https://field-notes.your-subdomain.workers.dev`，末尾不加斜杠。核对资源和账号，以下命令会写入云端。若使用自定义域名，请先配置该域名。

```sh
npm run db:migrate -- --remote
npm run build:cloudflare
npm run deploy
node scripts/auth-key.mjs --remote
npm run db:owner -- --remote --create owner@example.com
npm run db:owner -- --remote --totp
```

在部署域名打开 `/admin/login`，按本地步骤完成绑定。只在自己的域名上输入注册码。检查首页和 `/api/health`。可将 `SITE_URL` 设置为完整的站点来源。

- **密码和验证器**　用 `npm run db:owner -- --remote --totp` 绑定或更换。确认新动态码后，旧密码会话失效，已注册的通行密钥保持有效。
- **通行密钥**　运行 `npm run db:owner -- --remote`，在登录页选择「注册通行密钥」。遗失设备时加 `--reset` 会立即撤销所有通行密钥和会话。若验证器也遗失，请另行更换。
- 注册码 10 分钟内有效，只可使用一次。请保密注册码、二维码和密钥。开发环境使用 `--local`。主密钥 `BLOG_AUTH_KEY` 在本地写入未提交的 `.dev.vars`，线上写入 Worker Secret。请勿手动覆盖，变更后需要重绑密码和验证器。

### 3. 后续更新

修改代码后运行 `npm run typecheck` 和 `npm run build:cloudflare`。可先用 `npm run preview` 在本地 Workers 环境验证，停止预览后运行 `npm run deploy`。部署命令使用最近一次构建产物。若新版包含数据库迁移，先备份并检查迁移内容，再对目标环境执行迁移命令。无需重复创建管理员。

## 排查问题

| 现象 | 检查方法 |
| --- | --- |
| 提示缺少数据表 | 确认迁移命令使用正确的 `--local` 或 `--remote`，并核对 D1 绑定 |
| 登录失败 | 启用 JavaScript，使用 HTTPS 或 localhost，检查 ADMIN_ORIGIN 和手机时钟。核对账号所在环境。短时间多次失败后按界面提示等待 |
| 忘记密码 | 用对应环境的 `--totp` 命令重绑密码与验证器 |
| 图片无法加载 | 检查健康接口的 `media` 项和 `MEDIA` 绑定。默认上传上限为 8 MB |
| 部署提示占位 ID | 在配置中填入自己的 D1 和 KV ID，重新构建后部署 |
| Windows 打包路径报错 | 将 `BLOG_BUILD_STAGE_DIR` 指向不含单引号和井号的可写临时目录，或在 WSL 内构建 |

## 源码导航

- `src/app/` 包含公开页面、后台路由、RSS 和 API。
- `src/components/admin/` 包含编辑器、媒体库和设置表单。
- `src/lib/site.ts` 定义站点默认值。后台保存的值优先。
- `src/lib/i18n/` 管理界面翻译。英文原文是词条键。
- `src/lib/markdown-worker.ts` 和 `src/lib/render-document.ts` 处理正文渲染。
- `migrations/` 存放 D1 表结构变更，`scripts/` 存放管理员初始化、构建和部署工具。
