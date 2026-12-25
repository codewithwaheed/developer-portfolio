# AgentOS

Waheed Ahmed's portfolio: a small desktop that runs in the browser, with an agent that can drive it. Ask it a question or paste a job description, and it opens the right apps and answers.

![The AgentOS desktop with a project window open](docs/screenshot.jpg)

- **Desktop shell**: draggable, resizable windows, dock, menu bar, themes and wallpapers. Phones get a home screen with one app at a time.
- **Agent**: common questions are answered by scripted intents in the browser. The rest go to Gemini through `/api/agent`, with rate limits and an answer cache.
- **Classic view** at `/classic`: the same content as one plain, printable page.
- **Shareable**: projects have their own URLs (`/projects/<slug>`) and preview images. The home page is readable without JavaScript, and `/llms.txt` describes the portfolio to other agents.

Built with Next.js 15, React 19, TypeScript, Tailwind CSS 4, Motion and Zustand.

## Development

Needs Node 22 (see `.nvmrc`).

```sh
npm install
npm run dev
```

The site runs without any environment variables. Without a Gemini key the agent still answers the scripted questions and falls back politely on the rest. Copy `.env.example` to `.env.local` to turn on the full agent.

| Command             | What it does                                         |
| ------------------- | ---------------------------------------------------- |
| `npm test`          | Unit and component tests (Vitest)                    |
| `npm run e2e`       | Browser and accessibility tests against a built site |
| `npm run lint`      | ESLint                                               |
| `npm run typecheck` | TypeScript                                           |
| `npm run build`     | Production build, which the browser tests need first |

The browser tests use Playwright's Chromium (`npx playwright install chromium`). To use your installed Chrome on another port instead:

```sh
PW_CHANNEL=chrome PORT=3217 npm run e2e
```

CI runs all of these on every pull request.

## Editing the content

Content is Markdown with frontmatter, so most updates need no code.

| To change                                 | Edit                              |
| ----------------------------------------- | --------------------------------- |
| Bio and skills                            | `content/about.md`                |
| Jobs                                      | `content/jobs/<company>/index.md` |
| Featured projects, with a cover image     | `content/featured/<name>/`        |
| Other projects                            | `content/projects/<name>.md`      |
| Posts                                     | `content/posts/<slug>/index.md`   |
| Name, title, links, working hours, domain | `src/config/site.ts`              |
| Resume                                    | `public/resume.pdf`               |

A project's URL comes from the part of its title before the first `-` or `|`, so changing that part changes the link. Images under `content/` are copied to `public/content/` by the `dev` and `build` scripts.

## Where things live

- `app/`: routes, including the API, share images and classic view
- `src/os/`: the desktop shell, phone shell and apps
- `src/agent/`: intents, the agent's tools and its chat UI
- `src/server/`: rate limits, caching and the Gemini call
- `src/content/`: loading and parsing `content/`
- `tests/e2e/`: browser tests

## Supabase setup (AI agent state)

The `/api/agent` route keeps rate limits, the daily ceiling, the answer cache and a question log in Supabase. Without Supabase configured, local dev falls back to an in-memory store.

1. Create a Supabase project.
2. In Database -> Extensions, enable `pg_cron`.
3. Run `supabase/migrations/0001_agent.sql` in the SQL editor (or `supabase db push`).
4. Set the env vars from `.env.example` in Vercel (server-side only, never `NEXT_PUBLIC_`): `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `IP_HASH_SALT`, plus the Gemini and agent limit settings.

Launch checklist: `IP_HASH_SALT` must be a long random value (e.g. `openssl rand -hex 32`). In production the agent refuses to run (fallback replies, no Gemini calls, no logging) until it is set.

All tables have row-level security enabled with no policies, so only the service key can read or write them. Raw IPs are never stored (salted SHA-256 only), and a daily `agentos-cleanup` job removes expired rate-limit and cache rows. The question log is kept and holds no identifiers.
