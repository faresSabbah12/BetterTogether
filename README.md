# معًا أفضل | Better Together

A public Arabic-first (RTL) educational website about perimenopause and early
postmenopause, for women in midlife and their husbands. Nurse-led, non-commercial,
and not a research-participant portal.

## Repository layout

| Path | What it is |
|---|---|
| `client/` | React 19 + TypeScript + Vite + Tailwind 4 + shadcn/ui. All browser code. |
| `server/BetterTogether.Api/` | ASP.NET Core 9 minimal API + SQLite. Optional — only needed for story moderation and the contact form. |
| `Docs/` | Internal guides (git-ignored). Start with `Docs/README.md`. |

## Run the site

```bash
cd client
npm install
npm run dev          # http://localhost:5173
```

That is enough for the whole educational site. The backend is optional.

## Run the API (only if you need story moderation or the contact form)

```bash
cd server/BetterTogether.Api
dotnet run           # http://localhost:5199
```

Then copy `client/.env.example` to `client/.env` and set `VITE_API_URL`.

## Before publishing

See `Docs/REVIEW-CHECKLIST.md` — clinical, ethics and privacy items that must be
signed off, and the placeholder assets that still need real files.
