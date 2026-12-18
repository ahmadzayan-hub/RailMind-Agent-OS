# Phase D: Platform shell (RailMind side)

Status: started 2026-12-18. Decision basis: [ADR-004](./ADR-004_PORTFOLIO_INTEGRATION.md), section 7. Contract: [Platform Contract v0.2](./contracts/PLATFORM_CONTRACT.md), section 8 item 4.

## 1. What Phase D asks for

One entry point. RailMind links to each domain by deep link that carries the evidence and entity ids. Navigation is shared and bilingual, Arabic RTL first. The exit gate is one entry point.

## 2. What exists now

1. **Domain registry** in `src/platform/shell.ts`. It holds each domain's name, role and the routes the domain serves today, read from its source:

| Domain | Router | Routes used | Record-level link |
|---|---|---|---|
| VERTEX | React Router (BrowserRouter) | `/dashboard`, `/submissions/:id`, `/submissions/:id?focus=<finding id>` | Yes, for a finding: opens its submission and highlights the finding when the event carries the VERTEX finding id (`sourceRecordId`) |
| Mutabasir | Next.js app router | `/projects`, `/evidence/[evidence_id]` | Yes, for an evidence object: Mutabasir resolves the evidence id to its project and highlights the fact. Only in the browser that holds the evidence, until Mutabasir stores evidence in Supabase |
| ExecFlow | Hash views | `#/portfolio`, `#/commitments`, `#/commitments?focus=<id>` | Yes, when the decision event carries the ExecFlow record id (`sourceRecordId`). The record opens only on the browser that holds the register |

2. **Configuration.** `RAILMIND_DOMAIN_VERTEX_URL`, `RAILMIND_DOMAIN_MUTABASIR_URL` and `RAILMIND_DOMAIN_EXECFLOW_URL`. A base URL must use https; http is accepted on localhost only. Credentials, query strings and fragments are refused and the server does not start. An unset domain has no link, and the shell says so instead of guessing a host.
3. **API.** `GET /api/platform/shell` returns the directory. `GET /api/platform/workflow-demo` now returns `links`, one deep link per domain record in the trace, keyed by `EvidenceRef` key.
4. **Shared navigation.** A "Platform domains" section in the sidebar lists the three domains. A configured domain opens in a new tab; an unconfigured one is shown as not configured.
5. **Links in the decision trace.** Every VERTEX, Mutabasir and ExecFlow record in the evidence chain has an "Open in" link, or a "link not configured" note. The link title says whether it opens the record itself or only the domain page.
6. **Focus parameters.** Every link carries `rm_entity`, `rm_ref` and `rm_lang`. All three domains read `rm_lang`. ExecFlow and VERTEX read their own `focus`; Mutabasir takes the evidence id in the path.

## 3. Safety rules kept

1. Links only. RailMind does not embed, proxy, call or write to any domain. Maximo and finance records are never linked out; RailMind shows them itself.
2. The browser follows only links the platform built, and only https or loopback URLs. Entity ids outside `[A-Za-z0-9._:-]` never become links.
3. The public static pack carries no domain URL. `check:web-data` fails if one appears.
4. Links open with `rel="noopener noreferrer"`.

## 4. Facts, assumptions and gaps

Facts: the routes in section 2 were read from each repository's source on 2026-12-18 (VERTEX `src/App.tsx`, Mutabasir `src/app`, ExecFlow `src/ui/hooks.ts`). A VERTEX submission page requires sign-in to VERTEX.

Assumptions: each domain is deployed at its own origin, and the person opening a link already has an account there. There is no single sign-on (ADR-004 section 8).

Gaps that keep the exit gate open:

1. **Domain side: done on 2026-12-18.** VERTEX, Mutabasir and ExecFlow read the link and link back. What keeps the gate open is items 5 and 6.
2. **ExecFlow record route: done on 2026-12-18** in the ExecFlow repository (branch `claude/blissful-mayer-dxqd7h`, `docs/railmind-links.md`). ExecFlow reads `focus` and `rm_lang`, highlights the record without editing it, and shows "Back to RailMind" when `VITE_RAILMIND_URL` is set. Remaining limit: the ExecFlow register is local to one browser, so a link reaches the record only there, and ExecFlow does not yet publish `decision.recorded` events itself.
3. **VERTEX finding route: done on 2026-12-18** in the VERTEX repository (branch `claude/blissful-mayer-dxqd7h`, `docs/railmind-links.md`). VERTEX reads `focus`, `rm_entity` and `rm_lang` on `/submissions/:id`, highlights and focuses the finding, says so when no finding matches, and shows "Back to RailMind" when `VITE_RAILMIND_URL` is set. The link keeps its query string through VERTEX sign-in. Remaining limits: a person still signs in to VERTEX separately, and VERTEX does not publish `finding.recorded` events itself.
4. **Mutabasir evidence route: done on 2026-12-18** in the Mutabasir repository (branch `claude/blissful-mayer-dxqd7h`, `docs/railmind-links.md`), as option B of its proposal: `/evidence/[evidence_id]` resolves the evidence to its project and highlights the fact. `EvidenceObject` did not change. Remaining limit: Mutabasir keeps evidence in browser storage until its Phase 3, so a link reaches it only in the browser that holds it. The same work fixed an open redirect after Mutabasir sign-in.
5. **No hosted domain URLs are known.** Nothing in this repository names a deployed domain host, and none was invented. The exit gate (one entry point, Arabic first) cannot be shown end to end without them.
6. **Browser-local records.** ExecFlow and Mutabasir keep their records in the browser. A link reaches the record only on the device that created it. Moving those stores to a server is domain work outside Phase D.
7. **Separate sign-in per domain.** There is no single sign-on (ADR-004 section 8).

## 5. Recommended next step

Deploy the four applications to one staging environment with synthetic data, set `RAILMIND_DOMAIN_*_URL` in RailMind and the `RAILMIND_URL` variable in each domain, and walk the decision trace in Arabic from RailMind to each domain and back. That walk is the Phase D exit gate. It needs hosting decided by the owner; no host is assumed here.
