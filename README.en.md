# Field Notes · Bilingual blog framework

[简体中文](README.md) · **English**

A Next.js blog with a built-in publishing workspace. Write Markdown, import notes, upload images and maintain a project portfolio in your browser. Publishing content or editing site settings does not require a new build.

**The site starts empty.** No articles, projects, media, administrator accounts or live cloud resource IDs are included. Change the default Field Notes name in Settings. The interface starts in Simplified Chinese. Select **EN** to switch languages. This changes interface labels and leaves your writing untouched.

[Local setup](#local-setup) · [First article](#first-article) · [Cloudflare deployment](#cloudflare-deployment) · [Troubleshooting](#troubleshooting) · [Source guide](#source-guide)

## Reading long articles

Article and project pages reserve space while formatting and show “Loading article”. If formatting fails, the reader displays wrapped plain text. All six heading levels scale with the text size. The smallest heading is 1.05 times the body size.

The desktop outline moves one heading at a time when the active entry reaches the third visible position from either edge. Fast scrolling targets the latest section. With reduced motion enabled, the outline moves instantly. Phones keep the expandable inline outline.

## Features

| Area | Included |
| --- | --- |
| Reading | Responsive layout, light and dark themes, search across article and project text, categories, tags, archive, RSS and sitemap |
| Writing | Markdown import and export, preview, drafts, featured posts, collapsible outlines, syntax highlighting, math and Mermaid diagrams |
| Projects | Detail pages, technology stack, repository and demo links, archive status and display order |
| Administration | Site profile, social links, image library, categories and tags, password changes and sign-in rate limits |

Next.js 15 App Router, React 19, TypeScript and Tailwind CSS power the interface. OpenNext packages the app for Cloudflare Workers. D1 stores posts, projects, settings, accounts and sessions. Workers KV stores images. The browser renders Markdown.

## Local setup

Use Node.js 22.12 or later and npm. Run these commands from the repository root. Wrangler emulates D1 and KV locally, so you can leave the placeholder IDs in `wrangler.jsonc` for now.

```sh
npm ci
npm run db:migrate -- --local
```

Generate a password of 12–256 characters with a password manager. Save it as one UTF-8 line outside the repository. Replace the email and file path below. On Windows, a quoted path such as `"C:\private\password.txt"` works.

```sh
npm run db:owner -- --local owner@example.com "/path/to/password.txt"
npm run dev
```

1. Open the [home page](http://localhost:3000). Article and project counts should both be zero.
2. Check [service health](http://localhost:3000/api/health). Expect `ok`, `checks.database` and `checks.media` to be `true`.
3. [Sign in](http://localhost:3000/admin/login) with the email and password you just set. Delete the temporary password file after confirming access.
4. Open [Settings](http://localhost:3000/admin/settings) to edit the site name, short name, tagline, description, author and contact details. The tagline becomes the home page headline. The About page uses the description. The public email field is optional.

Local data lives in `.wrangler/state/`. Deleting that directory removes local accounts and content. Keep passwords, `.dev.vars`, databases and uploads out of Git.

## First article

Open the [article editor](http://localhost:3000/admin/posts/new) and start typing or import a UTF-8 Markdown file up to 1,800,000 bytes. Plain Markdown and YAML front matter are supported.

```markdown
---
title: First note
slug: first-note
tags: [Markdown, Writing]
draft: true
---

## What I learned today

Write the article here.
```

Review the preview and publication status, then save a draft. When ready, publish it and check the [article list](http://localhost:3000/blog) and [RSS feed](http://localhost:3000/feed.xml). Insert images from the media library. Manage projects at `/admin/projects` and adjust display order at `/admin/order`.

## Cloudflare deployment

Local and remote data are separate. Deploying code does not copy your local articles, images or administrator account. Start with a dedicated empty database and KV namespace.

### 1. Create resources

```sh
npx wrangler login
npx wrangler d1 create field-notes
npx wrangler kv namespace create MEDIA
```

Enter the returned values in `wrangler.jsonc`. If you choose another database name, update both the command and configuration. Check whether Wrangler already added the bindings before creating new entries.

| Field | Value |
| --- | --- |
| `name` | Target Worker name. Check that it will not overwrite another service |
| `d1_databases[0].database_name` and `database_id` | D1 name and UUID. Keep the binding named `DB` |
| `kv_namespaces[0].id` | KV namespace ID. Keep the binding named `MEDIA` |

### 2. Initialize and deploy

Check your account and resource IDs and prepare a separate production password file. Commands with `--remote` write to the cloud.

```sh
npm run db:migrate -- --remote
npm run db:owner -- --remote owner@example.com "/path/to/production-password.txt"
npm run build:cloudflare
npm run deploy
```

Open `/api/health`, `/admin/login` and the home page on the HTTPS domain printed by the deployment. Delete the temporary password file after signing in. For a custom domain, you can set the Worker variable `SITE_URL` to the full origin, such as `https://blog.example.com`.

### 3. Update the site

After code changes, run `npm run typecheck` and `npm run build:cloudflare`. Test the Worker locally with `npm run preview`, stop the preview and run `npm run deploy`. Deployment uses the latest build. If an update includes migrations, back up the target database and review the SQL before applying them. You only need to create the administrator once per database.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Missing tables | Verify the D1 binding and run migrations for the intended environment with `--local` or `--remote` |
| Sign-in fails | Enable JavaScript and use HTTPS, localhost or 127.0.0.1. Check the account environment. After repeated failures, wait for the interval shown on screen |
| Forgotten password | Run the appropriate `db:owner` command with the exact existing email, a fresh password file and `--reset` at the end. Existing sessions are revoked |
| Images fail to load | Check `media` in the health response and verify the `MEDIA` binding. The default upload limit is 8 MB |
| Deployment rejects placeholder IDs | Supply your own D1 and KV IDs, rebuild and deploy |
| Windows build path error | Set `BLOG_BUILD_STAGE_DIR` to a writable temporary directory without apostrophes or hash signs, or build inside WSL |

## Source guide

- `src/app/` contains public pages, workspace routes, RSS and API handlers.
- `src/components/admin/` contains editors, the media library and settings forms.
- `src/lib/site.ts` defines the defaults overridden by saved settings.
- `src/lib/i18n/` maps English interface strings to Chinese translations.
- `src/lib/markdown-worker.ts` and `src/lib/render-document.ts` handle rendering.
- `migrations/` contains D1 schema changes. `scripts/` contains account, build and deployment tools.
