# ADR-004: Portfolio integration of the rail decision products

Status: **proposed** (2026-12-17). Becomes accepted when the owner signs the decision table in section 4.

Related: [ADR-002](./ADR-002_PLATFORM_SCOPE.md) (platform scope), [ADR-003](./ADR-003_AGENT_RUNTIME.md) (agent runtime), [Platform Contract v0.2](./contracts/PLATFORM_CONTRACT.md).

## 1. Context

The owner holds seven active repositories and asked whether they should become one integrated project. A review of all seven on 2026-12-17 found the following facts.

| Repository | Job | Stack | Size (non-test source lines) | Test files |
|---|---|---|---|---|
| RailMind-Agent-OS | Governed decision layer for asset, maintenance, contract and finance | TypeScript, no framework, Node strip-types | about 13,000 | 27 |
| exeflow | Decision and commitment register, weekly director brief, management reports | React 19, Vite, Python service | about 15,700 | 48 |
| vertex | Contract compliance review of contractor submissions | React 18, Vite, Supabase | about 8,000 | 18 |
| mutabasir | Document claims anchored to source text, briefs | Next.js 15, React 19, Supabase | about 13,300 | 15 |
| AI-Knowledge-Assistant | Local Windows kit for Ollama and Open WebUI, React front end | React 18, esbuild, PowerShell | about 1,300 | 2 |
| draftly-Private | Public bilingual prompt drafting SaaS | Next.js 15, Supabase | about 6,200 | 13 |
| data-value-studio | Turning governed data into data products | React 18, Vite | about 1,200 | 4 |

Line counts are approximate and include scripts. They indicate scale, not quality.

Observed facts that drive this decision:

1. **ADR-002 left a portfolio action open.** It allows RailMind to integrate contract and reporting capability through ports only, and requires a Keep, Merge or Retire decision before RailMind claims ownership. That decision was never written.
2. **A portfolio evidence contract already exists.** `EvidenceObject` v0.1 is owned by Mutabasir (`mutabasir/docs/contracts/`) and vendored unchanged by VERTEX (`vertex/docs/contracts/`; the two schema files are identical). RailMind does not use it. RailMind has its own `EvidenceRef` for source-system records in `src/agent-os/contracts.ts`.
3. **Two products answer the same executive question.** RailMind has a portfolio workspace, monthly and quarterly report packages and an executive briefing agent. ExecFlow has a portfolio screen, a weekly director brief and management reports. Both target the same rail maintenance department.
4. **Approval is modelled three ways.** RailMind `HumanApproval` has `approved | rejected`. VERTEX `ApprovalStatus` has `pending | approved | conditional | rejected`. ExecFlow states its local register is "not organizational approval".
5. **Five front-end stacks.** A single codebase would require rewriting at least three products.
6. **No product has a live user on real data.** RailMind is a P0 synthetic demo. ExecFlow keeps the real register local and ships fictional data publicly.

## 2. Decision

Build **one platform experience over bounded domains**. Do not merge the repositories into one codebase.

1. RailMind is the **platform core**: shell, identity and roles, evidence index, approval records, append-only ledger and audit, model gateway, and the platform contract.
2. ExecFlow, VERTEX and Mutabasir remain separate repositories and become **bounded domains** of that platform. Each keeps its own system of record.
3. The local AI kit is absorbed as **platform infrastructure** (local model and knowledge runtime), not as a product.
4. Draftly and Data Value Studio stay **outside** the platform.
5. Domains integrate only through the [Platform Contract](./contracts/PLATFORM_CONTRACT.md): versioned APIs and domain events carrying evidence ids. No domain reads another domain's database.
6. Every number shown on the platform has exactly **one calculation authority** (section 5). Any other domain displays it by reference.

## 3. Why not a single codebase

| Option | Assessment |
|---|---|
| Monorepo rewrite onto one stack | Rewrites three or more working products before any user has validated a workflow. Collapses separate systems of record into one store, which ADR-002 forbids. |
| Status quo, seven independent products | Keeps duplicate answers to the same question (fact 3) and three approval models (fact 4). Users see several tools, not one decision environment. |
| **Platform over bounded domains (chosen)** | One front door and one evidence and approval language, with ownership kept where it already lives. Integration cost is a contract and adapters, not rewrites. |

A later move to a shared stack stays possible. It is a separate decision, taken per domain, when a measured need appears.

## 4. Portfolio decision table

| Repository | Decision | Role after this ADR | Owner sign-off |
|---|---|---|---|
| RailMind-Agent-OS | **Keep** | Platform core and canonical home of the Platform Contract | |
| exeflow | **Keep** as bounded domain | Decisions and commitments domain; executive brief | |
| vertex | **Keep** as bounded domain | Contract compliance domain | |
| mutabasir | **Keep** as bounded domain | Document evidence domain; owner and primary producer of `EvidenceObject` | |
| AI-Knowledge-Assistant | **Merge** function, then **Retire** repository | Local model and knowledge runtime behind `ModelGateway` and knowledge retrieval | |
| draftly-Private | **Keep** outside platform | Independent public product; no platform integration | |
| data-value-studio | **Keep** outside platform | Independent data-products concept; no platform integration | |

Retirement of AI-Knowledge-Assistant means archiving on GitHub after its scripts and guides have a documented home. Archive, never delete.

## 5. Calculation authority

One authority per figure. A domain that is not the authority may display the figure only with the authority's evidence id.

| Figure or record | Authority | Notes |
|---|---|---|
| Contractual maintenance KPIs (availability, MTBF, PM compliance and similar) | RailMind `src/kpi/` | Current definitions are `demo_only`. Real definitions come from the approved contract repository. |
| Readiness of each KPI (READY, PROVISIONAL, BLOCKED) | RailMind `src/readiness/` | A BLOCKED KPI is never decision-grade on any domain. |
| Compliance verdict of a submission against an obligation | VERTEX | Worst finding decides the cell; `no_data` is not compliant. |
| KPI penalty or deduction | VERTEX, consuming the KPI value from RailMind by evidence id | **To verify:** how VERTEX currently derives KPI values on its penalty page. Until aligned, VERTEX penalty figures are not decision-grade on the platform. |
| Extracted facts from documents | Mutabasir | Every fact is one `EvidenceObject`. |
| Decisions, commitments, owners, due dates, overdue status | ExecFlow | The register remains local-first until a governed store is approved. |
| Weekly director brief | ExecFlow | Non-contractual. May cite RailMind and VERTEX figures by evidence id only. |
| Monthly, quarterly and annual contractual report packages | RailMind `src/reporting/` | Approval bound to evidence version. |
| Ad hoc spreadsheet analytics | ExecFlow reporting | Never presented as contractual figures. |
| Project and programme register (projects, milestones, schedule health) | **Decision required.** Recommended: ExecFlow | If accepted, RailMind's portfolio workspace reads the register through a port and keeps only the spend forecast (`src/forecast/`) as its own calculation. |

## 6. Rules that follow from this decision

1. RailMind non-negotiable rules 1 to 10 (see `CLAUDE.md`) apply to every figure the platform shows, whichever domain produced it.
2. A domain that cannot meet the Platform Contract is linked from the shell as an external tool and its outputs are labelled not decision-grade.
3. Data classification governs model egress on every domain. `confidential` and `restricted` content uses a local model endpoint only.
4. Public repositories keep synthetic or fictional data only. Integration tests use synthetic fixtures.
5. No domain gains write access to Maximo or finance through the platform. P0 stays read-only.

## 7. Phases and exit gates

| Phase | Scope | Exit gate |
|---|---|---|
| A. Decide | Owner signs section 4 and resolves the open rows in section 5 | Signed table committed to this file |
| B. Contract | Platform Contract v0.2 accepted; each domain vendors it by tag | Each domain repository has a conformance note and a test that validates its outbound payloads against the vendored schema |
| C. One workflow | One end-to-end synthetic workflow: contractor submission, VERTEX finding, RailMind exception, ExecFlow decision, each step carrying the same evidence ids | A reviewer can open the source of every figure from the decision record |
| D. Shell | RailMind shell links to each domain by deep link with evidence and entity ids; shared bilingual navigation | One entry point; Arabic RTL first |
| E. Pilot | Parallel run on approved real inputs inside the owner environment | Measured against the P0 pilot plan; no public repository holds real data |

Phase C progress (2026-12-17): the synthetic workflow runs inside RailMind with domain adapters that mirror each repository's native shapes. See [PHASE_C_WORKFLOW.md](./PHASE_C_WORKFLOW.md). The domain repositories do not publish events yet.

Phase D progress (2026-12-18): the RailMind side of the shell exists. Configured domains appear in a shared bilingual navigation, and every domain record in the decision trace links to the domain that owns it. Update the same day: VERTEX, Mutabasir and ExecFlow now accept the links, highlight the record and link back (each repository, branch `claude/blissful-mayer-dxqd7h`). The exit gate still needs hosted URLs for an end-to-end walk. See [PHASE_D_SHELL.md](./PHASE_D_SHELL.md).

Phase C comes before Phase D on purpose. A shell without a working cross-domain workflow is a menu, not a platform.

## 8. Consequences

Positive:

- One evidence and approval language across the four rail products.
- Duplicate answers to the same executive question are removed by assigning authority, not by deleting code.
- Each product keeps its tests, stack and release cadence.

Negative and accepted:

- Several stacks remain to maintain.
- Cross-domain navigation in Phase D is link-based, not a single-page application.
- Single sign-on is out of scope until enterprise identity exists; RailMind auth remains a hashed-token directory.

## 9. Open items

1. Owner decision on the project and programme register row (section 5).
2. Verify VERTEX KPI penalty derivation and align it to RailMind KPI authority.
3. Decide whether `HumanApproval` gains an `approved_with_conditions` decision (see Platform Contract section 6). Until decided, VERTEX `conditional` maps to `rejected` for release-readiness purposes.
4. Confirm current GitHub visibility of every repository listed. This ADR did not verify it.
5. Choose where the AI-Knowledge-Assistant scripts live after merge (recommended: `infra/local-ai/` in this repository).
