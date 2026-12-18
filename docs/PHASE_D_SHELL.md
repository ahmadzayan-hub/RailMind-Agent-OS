# Phase D: Platform shell (RailMind side)

Status: started 2026-12-18. Decision basis: [ADR-004](./ADR-004_PORTFOLIO_INTEGRATION.md), section 7. Contract: [Platform Contract v0.2](./contracts/PLATFORM_CONTRACT.md), section 8 item 4.

## 1. What Phase D asks for

One entry point. RailMind links to each domain by deep link that carries the evidence and entity ids. Navigation is shared and bilingual, Arabic RTL first. The exit gate is one entry point.

## 2. What exists now

1. **Domain registry** in `src/platform/shell.ts`. It holds each domain's name, role and the routes the domain serves today, read from its source:

| Domain | Router | Routes used | Record-level link |
|---|---|---|---|
| VERTEX | React Router (BrowserRouter) | `/dashboard`, `/submissions/:id` | Yes, for a finding: opens the submission that carries it |
| Mutabasir | Next.js app router | `/projects` | No. The evidence object carries the source document id, not the project id |
| ExecFlow | Hash views | `#/portfolio`, `#/commitments` | No. ExecFlow has view routes only |

2. **Configuration.** `RAILMIND_DOMAIN_VERTEX_URL`, `RAILMIND_DOMAIN_MUTABASIR_URL` and `RAILMIND_DOMAIN_EXECFLOW_URL`. A base URL must use https; http is accepted on localhost only. Credentials, query strings and fragments are refused and the server does not start. An unset domain has no link, and the shell says so instead of guessing a host.
3. **API.** `GET /api/platform/shell` returns the directory. `GET /api/platform/workflow-demo` now returns `links`, one deep link per domain record in the trace, keyed by `EvidenceRef` key.
4. **Shared navigation.** A "Platform domains" section in the sidebar lists the three domains. A configured domain opens in a new tab; an unconfigured one is shown as not configured.
5. **Links in the decision trace.** Every VERTEX, Mutabasir and ExecFlow record in the evidence chain has an "Open in" link, or a "link not configured" note. The link title says whether it opens the record itself or only the domain page.
6. **Focus parameters.** Every link carries `rm_entity`, `rm_ref` and `rm_lang`. No domain reads them yet.

## 3. Safety rules kept

1. Links only. RailMind does not embed, proxy, call or write to any domain. Maximo and finance records are never linked out; RailMind shows them itself.
2. The browser follows only links the platform built, and only https or loopback URLs. Entity ids outside `[A-Za-z0-9._:-]` never become links.
3. The public static pack carries no domain URL. `check:web-data` fails if one appears.
4. Links open with `rel="noopener noreferrer"`.

## 4. Facts, assumptions and gaps

Facts: the routes in section 2 were read from each repository's source on 2026-12-18 (VERTEX `src/App.tsx`, Mutabasir `src/app`, ExecFlow `src/ui/hooks.ts`). A VERTEX submission page requires sign-in to VERTEX.

Assumptions: each domain is deployed at its own origin, and the person opening a link already has an account there. There is no single sign-on (ADR-004 section 8).

Gaps that keep the exit gate open:

1. **Domain side not done.** No domain reads `rm_entity`, `rm_ref` or `rm_lang`, and no domain links back to RailMind. One entry point needs both directions.
2. **ExecFlow has no record route.** A decision opens the commitments register, not the decision. ExecFlow needs a route such as `#/commitments?focus=<id>`.
3. **Mutabasir evidence has no project id.** Adding an optional project reference to the evidence envelope needs Mutabasir's agreement as owner of `EvidenceObject`.
4. **No hosted domain URLs are known.** Nothing in this repository names a deployed domain host, and none was invented.

## 5. Recommended next step

Give each domain one small change in its own repository: read `rm_lang`, highlight the record named by `rm_entity` where a route exists, and add a "Back to RailMind" link. Start with ExecFlow, because a decision without a record-level link weakens the trace most.
