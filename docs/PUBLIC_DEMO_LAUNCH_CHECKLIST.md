# Public synthetic demo: launch checklist

Status: checklist for the owner. Nothing here has been deployed.
Date: 2026-12-20.
Scope: a public preview of RailMind Agent OS with synthetic data only. This is not a service, not an operational system, and not a contractual reference.

## 1. Positioning (must hold on every public page)

- The preview is labelled synthetic on every screen. The Control Tower already shows the notice "بيانات توضيحية آمنة للاختبار". Keep it on every view, including GIS, Exception Centre and Contract Performance.
- The KPI definitions and thresholds are labelled demo_only. They are not RTA contractual definitions (CLAUDE.md rule 9).
- No page names a real organisation as the owner, contractor or user. Review every label, title and sample text before publishing.
- No page says or implies the system is connected to live data.

Owner decision required: wording of the public notice, and whether any real institution name may appear at all.

## 2. Configuration

| Setting | Required value for the public preview | Source |
|---|---|---|
| `RAILMIND_MODE` | `demo` | `.env.example` |
| `DATA_CLASSIFICATION` | `synthetic` | `.env.example` |
| `RAILMIND_USERS` | Left empty, so the documented demo identities apply | `src/auth/token-directory.ts` |
| `DATABASE_URL` | Empty, unless a separate public database is intended | `.env.example` |
| `RAILMIND_DOMAIN_*_URL` | Set only to public demo URLs of VERTEX, Mutabasir and ExecFlow | `render.yaml` |
| Model endpoint | Not configured. The deterministic narrative is used | `src/llm/` |

Owner decision required: keep the demo identities public (read-only or not), or disable them. `render.yaml` does not set `RAILMIND_USERS` today, so the public URL exposes the documented demo identities. Disabling them needs a code change and a test, and is not part of this checklist.

## 3. Hosting limits to state publicly

- Render free plan sleeps after about 15 minutes of inactivity. The first request after sleep is slow.
- State is held in memory on the RailMind host. Restarts clear any demo action (approvals, comments, disagreements, runs).
- Browser-local records in ExecFlow and Mutabasir exist only on the device that created them.
- Supabase free projects pause after low activity. Only relevant if VERTEX uses a Supabase demo project.

## 4. Verification before the link is shared

- [ ] `npm run verify` passes on the exact commit being deployed.
- [ ] `/api/health` returns 200 on the public URL.
- [ ] The Control Tower loads in Arabic (RTL) and English, with no console errors.
- [ ] The Exception Centre, Network GIS, Contract Performance and Decision Trace views load.
- [ ] A visitor cannot reach `/api/gis` in a state that returns data it should not. Production mode returns 503 by design.
- [ ] The static host serves only the allowlist in `src/http/public-paths.ts`.
- [ ] Each domain link returns the intended record or the fallback message, and no link changes data.
- [ ] Mobile check at 390 px in Arabic for RailMind, VERTEX, Mutabasir and ExecFlow. Known open item: VERTEX Arabic mobile overflow (`docs/FOLLOWUPS.md`).

## 5. Gaps that stay open (state them, do not hide them)

- Security: no external security review or penetration test has been done.
- Load: no load test has been done. The demo is sized for a small number of visitors.
- Authentication: a hashed-token directory, not enterprise SSO.
- Asset intelligence: legacy demo weights and thresholds, uncalibrated.
- Data volume: one contract with 15 synthetic work orders for August 2026, plus a second synthetic contract with 3 orders. Enough for a walkthrough, not for analysis.
- Phase D exit gate: one entry point, Arabic first, and an end-to-end walk across the four applications have not been completed on hosted URLs.

## 6. Who acts, and when

| Step | Owner | Status |
|---|---|---|
| Decide wording and naming (section 1) | Ahmed Zaian | Open |
| Decide demo identities (section 2) | Ahmed Zaian | Open |
| Create hosting accounts and deploy | Ahmed Zaian, using `docs/DEMO_HOSTING.md` | Not started |
| Run section 4 checks on the public URLs | Ahmed Zaian, with results sent back for review | Not started |
| Publish the link | Ahmed Zaian | After all checks pass |

## 7. Not in scope

- Any real data, including RTA, Maximo, finance or contract records. Those follow `docs/OWNER_ENVIRONMENT_PLAN.md`.
- Any claim that the preview is a service, a system of record, or a contractual tool.
