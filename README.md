# OSPulse (DistroHub)

**Discover your next operating system:** https://eliron8565.github.io/DistroHub/

A catalog of open operating systems (Linux, gaming, BSD, mobile, retro and media) with search, comparison, recommendations, an AI advisor and an AI bot that finds new distributions. Plain HTML, CSS and JavaScript, no build step.

Setup of the AI features: see [SETUP.md](SETUP.md).

## How the AI parts work

| Part | Runs in | Key is stored in |
| --- | --- | --- |
| Catalog bot (`scripts/discover-linux.mjs`) | GitHub Actions, every day | GitHub Actions secret `AI_API_KEY` |
| Advisor (`supabase/functions/os-advisor`) | Supabase Edge Function | Supabase secret `AI_API_KEY` |
| Chat window (`js/advisor.js`) | Visitor's browser | No key |

**Bot.** Searches GitHub, removes obvious non-distributions, then an AI model reads each README. A system is added to `data/ai-distros.json` only if it is an installable OS, the model quotes real text from the README, and the project has its own working website. Links always come from GitHub metadata, never from the model. Up to 5 systems are added per run. `data/ai-reviewed.json` remembers earlier decisions; delete a line there to have a project reviewed again.

**Advisor.** Accepts requests from the site only, limits message size, allows 6 messages a minute and 15 a day per visitor and 40 a day for the whole site, and recommends only systems in the catalog. Both AI parts use free OpenRouter models by default. If the AI is unavailable, the chat shows matches from the catalog instead.

## Security

- `js/config.js` holds the Supabase *publishable* key, which is public by design. Never put a secret or `service_role` key in any file here.
- User data is protected by Supabase Row Level Security (RLS), so every table must have it enabled.
- A Content-Security-Policy blocks scripts that are not part of the site. The Supabase library is locked to one exact version by an integrity hash. Inline handlers such as `onclick="..."` do not run; use `data-act` or `addEventListener`.
- If you edit the inline script in `index.html`, update its `sha256-` value in the policy.

## Design

All styles live in `css/app.css` (tokens at the top) and `css/advisor.css`. One graphite palette, one amber accent, IBM Plex type. The amber selection bar of the boot menu marks every current item. Hebrew interface text is in `js/i18n-text.js`. Design pass made with [unslop](https://x.com/heydamir) by Damir Sokolovsky (CC BY 4.0).

The slashed zero in `fonts/` comes from IBM Plex (SIL Open Font License, `fonts/LICENSE.txt`).

`preview.png` is the image shown when the site is shared.

## Tests

`node --test tests/*.test.mjs` (Node 22.18 or newer)
