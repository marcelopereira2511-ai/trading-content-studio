# Trading Content Studio

A Next.js studio for producing trading-education content: AI-generated
chart-breakdown narratives, images and short videos, organised into sessions
and stored per user.

> Portfolio copy of a personal project. Bring your own Supabase project and
> model API keys to run it.

## Features

- **Narrative** — AI-written breakdowns of chart setups (entry, invalidation,
  targets), rendered from Markdown.
- **Image & video** — generate and manage visual assets per session.
- **Sessions & library** — conversations, image and video libraries saved in
  Supabase (database + storage), behind email-based auth.

## Tech stack

- **Framework:** Next.js (App Router), React, TypeScript.
- **Backend:** Supabase (auth, Postgres, storage) via `@supabase/ssr`.
- **AI:** OpenRouter models; Markdown via `react-markdown` + `remark-gfm`.

## Getting started

```bash
npm install
cp .env.example .env.local   # your own Supabase + model keys
# set ALLOWED_EMAILS to the addresses allowed to sign in
npm run dev
```

## Notes

Cleaned, standalone copy for public viewing — the sign-in allow-list now reads
from `ALLOWED_EMAILS` instead of hardcoded addresses; no secrets included.
