# معًا أفضل | Better Together

An Arabic-first (right-to-left) educational website about **perimenopause and early
postmenopause**, written for women in midlife and for their husbands. It is nurse-led,
non-commercial, and deliberately **not** a research-participant portal and **not** a
clinic.

It is made of three parts, and only the first one is required:

| #   | Part                                                                           | Technology                                | Required?                                                      |
| --- | ------------------------------------------------------------------------------ | ----------------------------------------- | -------------------------------------------------------------- |
| 1   | **The website** — every page, the symptom tracker, Noor the AI assistant       | React 19 + TypeScript + Vite + Tailwind 4 | **Yes.** This is the product.                                  |
| 2   | **Noor's model call** — an authenticated endpoint that talks to an AI provider | ASP.NET Core + OpenRouter                 | No. Without it Noor still answers from the site's own content. |
| 3   | **The API** — story moderation and the contact form                            | ASP.NET Core 9 + SQLite                   | No. Without it those two forms show "قريبًا" (coming soon).    |

---

## Run it in 60 seconds

```bash
cd client
npm install
npm run dev          # http://localhost:5173
```

That is the whole site. No database, no API key, no backend.

---

## Repository layout

```
BetterTogether/
├── client/                     ← the website (part 1) + Noor's function (part 2)
│   ├── api/noor.ts             ← local-development version of Noor's model call
│   ├── public/media/           ← videos and PDFs (Noor herself is drawn in code)
│   ├── scripts/                ← the three self-checks (`npm run check`)
│   └── src/
│       ├── locales/ar/*.json   ← ALL site text lives here
│       ├── pages/              ← one file per route
│       ├── components/         ← layout, shared blocks, Noor, shadcn/ui primitives
│       ├── i18n/               ← the translation system
│       ├── hooks/              ← localStorage, theme, page meta, symptom log
│       └── lib/                ← site config, API client, Noor's engine, speech
│
├── server/BetterTogether.Api/  ← the optional C# API (part 3)
│   ├── Program.cs              ← the application routes, including production /api/noor
│   ├── Contracts.cs            ← request/response shapes
│   └── Data/AppDbContext.cs    ← the database and its two tables
│
└── Docs/                       ← full onboarding documentation — START HERE
```

---

## Documentation

**New to this project? Open [`Docs/README.md`](Docs/README.md).** It is written for a
developer who has never touched this codebase, assumes no backend and no AI experience,
and takes you from "I just cloned it" to "I can ship a change".

Quick jumps:

| I want to…                                 | Read                                                           |
| ------------------------------------------ | -------------------------------------------------------------- |
| Install and run everything                 | [`Docs/01-getting-started.md`](Docs/01-getting-started.md)     |
| Understand how the system fits together    | [`Docs/02-architecture.md`](Docs/02-architecture.md)           |
| Change the site's text                     | [`Docs/04-content-and-i18n.md`](Docs/04-content-and-i18n.md)   |
| Understand Noor, the AI assistant          | [`Docs/06-noor-ai-assistant.md`](Docs/06-noor-ai-assistant.md) |
| Understand the C# backend (no C# needed)   | [`Docs/07-backend-csharp.md`](Docs/07-backend-csharp.md)       |
| Deploy it                                  | [`Docs/11-deployment.md`](Docs/11-deployment.md)               |
| Know what must be signed off before launch | [`Docs/12-review-checklist.md`](Docs/12-review-checklist.md)   |

---

## The two rules the whole project is built around

1. **Never show a feature that does not work.** If a file, a key or a service is
   missing, show a labelled placeholder or "قريبًا" — never a dead button, never a form
   that silently swallows a submission.
2. **Never claim medical or institutional authority the project does not have.** Review
   dates, supervisor names, ethics wording and university branding stay empty until the
   exact approved text is supplied. See `client/src/lib/site.ts` → `PROJECT_INFO`.

Every design decision in this repository follows from those two sentences.
