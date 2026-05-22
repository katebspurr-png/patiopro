## What's in the zip

A design handoff for **Night Edition** — a dark, editorial redesign of PatioPro inspired by the Halifax Now broadsheet. It's a complete visual + product overhaul, not a small tweak. It also adds PWA, push notifications, saved lists, gamification, and a Halifax Now embed.

This is much bigger than a single change, so I want to confirm scope before touching code. Below is the recommended phased plan straight from the handoff, adapted to what already exists in the repo.

## Foundation (Phase 1 — recommended for this turn)

Visual system only. No feature changes, no DB changes.

1. **Tokens** — Replace the Electric Teal palette in `src/index.css` and `tailwind.config.ts` with the Night Edition palette:
   - `--background` → `#080F1E`, `--card` → `#0D1829`, `--primary` (acid) → `#e8ff00`, plus `sky / mixed / shaded / text-soft / dimmed` tokens.
   - Dark-only for now (handoff is dark-first; light mode can come later).
2. **Fonts** — Load Playfair Display (italic 700/900), Space Grotesk, Source Serif 4, JetBrains Mono from Google Fonts. Wire `font-display / font-sans / font-body / font-mono` Tailwind families.
3. **Signature primitives** — Add three small reusable components:
   - `<DatestampPill>` — rotated -1deg acid pill, mono caps.
   - `<EditorialHeading>` — italic Playfair, one white line + one acid line.
   - `<StatusBadge>` — glowing colored dot + caps label (sunny/mixed/shaded).
4. **Reskin existing screens** with the new tokens: Header, Home (map + drawer + PatioCard), Patio Detail, Happy Hours, Report, Admin. No layout rewrites — just swap tokens, fonts, and add the signature primitives where they fit.
5. **Update memory** — Replace the Electric Teal / DM Sans core rules with the Night Edition rules so future work stays consistent.

## Later phases (only if you want them, separate turns)

- **Phase 2 — Component polish:** SunScore arc gauge + hourly mini bars, neighborhood chip strip with offset shadows, save-sheet modal, skeleton/empty/error states.
- **Phase 3 — Saved Lists feature:** new tables `saved_lists` + `saved_list_patios`, `/lists` route, save sheet on Patio Detail.
- **Phase 4 — Submit Report upgrade:** photo upload to storage, +2 pts gamification, `user_points` table.
- **Phase 5 — PWA:** `vite-plugin-pwa`, manifest, app icons (3 variants × all sizes), iOS meta tags, install prompt.
- **Phase 6 — Push notifications:** `push_subscriptions` table, service worker handlers, cron edge function with `web-push`.
- **Phase 7 — Halifax Now embed:** separate React widget / WordPress template hitting the REST API.

## Technical notes

- Keep semantic HSL tokens — convert the hex values in the handoff to HSL before writing them into `index.css`.
- Keep shadcn primitives; just restyle via tokens + variants. Don't fork the components.
- Border-radius collapses to `0` for most surfaces; pills stay `9999px`. Update the `--radius` token and add a `rounded-pill` utility.
- Offset shadows (`4px 4px 0 rgba(232,255,0,0.4)`) become a `shadow-acid` utility in Tailwind config.
- The handoff's color names (`--pp-acid`, `--pp-sky`, etc.) map onto our existing semantic names (`--primary`, `--accent`, `--muted`, etc.) — I'll keep the semantic naming so nothing else in the app breaks.

## Proposed next step

Ship **Phase 1 (Foundation)** in the next turn — tokens, fonts, three primitives, reskin existing screens, update memory. Then we look at Phase 2+ together based on how it feels.

Reply with "go" to start Phase 1, or tell me which phases to bundle.