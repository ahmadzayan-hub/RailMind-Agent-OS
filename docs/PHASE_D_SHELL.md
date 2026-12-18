# Phase D: Platform shell (RailMind side)

Status: started 2026-12-18. Decision basis: [ADR-004](./ADR-004_PORTFOLIO_INTEGRATION.md), section 7. Contract: [Platform Contract v0.2](./contracts/PLATFORM_CONTRACT.md), section 8 item 4.

## 1. What Phase D asks for

One entry point. RailMind links to each domain by deep link that carries the evidence and entity ids. Navigation is shared and bilingual, Arabic RTL first. The exit gate is one entry point.

## 2. What exists now

1. **Domain registry** in `src/platform/shell.ts`. It holds each domain's name, role and the routes the domain serves today, read from its source:

| Domain | Router | Routes used | Record-level link |
|---|---|---|---|
| VERTEX | React Router (BrowserRouter) | `/dashboard`, `/submissions/:id`, `/submissions/:id?focus=<finding id>` | Yes, for a finding: opens its submission and highlights the finding when the event carries the VERTEX finding id (`sourceRecordId`) |
| Mutabasir | Next.js app router | `/projects` | No. The evidence object carries the source document id, not the project id |
| ExecFlow | Hash views | `#/portfolio`, `#/commitments`, `#/commitments?focus=<id>` | Yes, when the decision event carries the ExecFlow record id (`sourceRecordId`). The record opens only on the browser that holds the register |

2. **Configuration.** `RAILMIND_DOMAIN_VERTEX_URL`, `RAILMIND_DOMAIN_MUTABASIR_URL` and `RAILMIND_DOMAIN_EXECFLOW_URL`. A base URL must use https; http is accepted on localhost only. Credentials, query strings and fragments are refused and the server does not start. An unset domain has no link, and the shell says so instead of guessing a host.
3. **API.** `GET /api/platform/shell` returns the directory. `GET /api/platform/workflow-demo` now returns `links`, one deep link per domain record in the trace, keyed by `EvidenceRef` key.
4. **Shared navigation.** A "Platform domains" section in the sidebar lists the three domains. A configured domain opens in a new tab; an unconfigured one is shown as not configured.
5. **Links in the decision trace.** Every VERTEX, Mutabasir and ExecFlow record in the evidence chain has an "Open in" link, or a "link not configured" note. The link title says whether it opens the record itself or only the domain page.
6. **Focus parameters.** Every link carries `rm_entity`, `rm_ref` and `rm_lang`. ExecFlow and VERTEX read `rm_lang` and their own `focus`; Mutabasir does not read them yet.

## 3. Safety rules kept

1. Links only. RailMind does not embed, proxy, call or write to any domain. Maximo and finance records are never linked out; RailMind shows them itself.
2. The browser follows only links the platform built, and only https or loopback URLs. Entity ids outside `[A-Za-z0-9._:-]` never become links.
3. The public static pack carries no domain URL. `check:web-data` fails if one appears.
4. Links open with `rel="noopener noreferrer"`.

## 4. Facts, assumptions and gaps

Facts: the routes in section 2 were read from each repository's source on 2026-12-18 (VERTEX `src/App.tsx`, Mutabasir `src/app`, ExecFlow `src/ui/hooks.ts`). A VERTEX submission page requires sign-in to VERTEX.

Assumptions: each domain is deployed at its own origin, and the person opening a link already has an account there. There is no single sign-on (ADR-004 section 8).

Gaps that keep the exit gate open:

1. **Domain side partly done.** ExecFlow and VERTEX read the link and link back. Mutabasir does not yet. One entry point needs both directions on every domain.
2. **ExecFlow record route: done on 2026-12-18** in the ExecFlow repository (branch `claude/blissful-mayer-dxqd7h`, `docs/railmind-links.md`). ExecFlow reads `focus` and `rm_lang`, highlights the record without editing it, and shows "Back to RailMind" when `VITE_RAILMIND_URL` is set. Remaining limit: the ExecFlow register is local to one browser, so a link reaches the record only there, and ExecFlow does not yet publish `decision.recorded` events itself.
3. **VERTEX finding route: done on 2026-12-18** in the VERTEX repository (branch `claude/blissful-mayer-dxqd7h`, `docs/railmind-links.md`). VERTEX reads `focus`, `rm_entity` and `rm_lang` on `/submissions/:id`, highlights and focuses the finding, says so when no finding matches, and shows "Back to RailMind" when `VITE_RAILMIND_URL` is set. The link keeps its query string through VERTEX sign-in. Remaining limits: a person still signs in to VERTEX separately, and VERTEX does not publish `finding.recorded` events itself.
4. **Mutabasir evidence has no project id.** A proposal is with the Mutabasir owner: a resolver route by `evidence_id`, with no change to `EvidenceObject`. Mutabasir keeps evidence in browser storage until its Phase 3, so a link will reach it only in the browser that holds it.
5. **No hosted domain URLs are known.** Nothing in this repository names a deployed domain host, and none was invented.

## 5. Recommended next step

Decide the Mutabasir proposal (`docs/contracts/PROPOSAL_RAILMIND_EVIDENCE_LINKS.md` in the Mutabasir repository, branch `claude/blissful-mayer-dxqd7h`). It recommends a Mutabasir resolver route `/evidence/[evidence_id]` instead of adding a project field to `EvidenceObject`, so the shared contract does not change. Until then the Mutabasir link stays at the project list.
