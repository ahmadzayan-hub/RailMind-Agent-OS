# Phase C: first cross-domain workflow (synthetic)

Status: **implemented in RailMind on synthetic data** (2026-12-17). Part of [ADR-004](./ADR-004_PORTFOLIO_INTEGRATION.md). Uses [Platform Contract v0.2](./contracts/PLATFORM_CONTRACT.md).

## What it proves

One contractor submission travels across all four domains, and a reviewer can open the source of every figure from the final decision.

| Step | Domain | Event | What happens |
|---|---|---|---|
| 1 | Mutabasir | `evidence.minted` | The contractor's monthly report states availability of 99.6%. An `EvidenceObject` (page 4, section 2.1) records the exact text. |
| 2 | RailMind | `kpi.observed` | RailMind publishes the availability it computed from 8 Maximo work orders: 98.522% against a threshold of 99.5% (breach). |
| 3 | VERTEX | `finding.recorded` | VERTEX records a finding that the reported figure contradicts the platform KPI. It cites both; it does not recompute the KPI. |
| 4 | VERTEX | `approval.recorded` | A named contract reviewer approves the finding, bound to its evidence version. |
| 5 | RailMind | `exception.raised` | RailMind raises the exception and writes a ledger recommendation. |
| 6 | ExecFlow | `decision.recorded` | The director's decision is recorded and linked in the ledger after the recommendation. |
| 7 | RailMind | trace | `traceDecision` walks decision, exception, finding, then the document evidence and the KPI down to the Maximo records. |

All values are synthetic. The availability definition is `demo_only` and never contractual.

## Rules enforced in code

Each rule has a test in `tests/platform-workflow.test.ts`.

1. An event without evidence is rejected and the rejection is audited.
2. Only the producer named in the contract may publish an event type.
3. Unsupported contract versions are rejected.
4. **Calculation authority.** A VERTEX finding whose platform figure differs from the RailMind KPI is rejected.
5. **No composed figures.** A reported figure must appear in the cited document text.
6. A classification is never lowered below the evidence it cites.
7. Every cited platform record must already be known; ids are immutable; intake is idempotent on `eventId`.
8. A conditional VERTEX approval is not approval. The exception and the decision are then shown as not decision-grade.
9. Changed evidence means a new finding, and the earlier approval does not carry over.
10. A decision must cite its exception and name its decision-maker and owner.

## Where it lives

| Path | Content |
|---|---|
| `src/platform/contract.ts` | Contract types, id prefixes, classification and approval mappings |
| `src/platform/hub.ts` | Intake, evidence index, exception from finding, ledger link, decision trace |
| `src/platform/adapters.ts` | Mappers from VERTEX `AiFinding`, Mutabasir `EvidenceObject` and ExecFlow `Candidate` shapes |
| `src/platform/demo-workflow.ts` | The synthetic workflow |
| `GET /api/platform/workflow-demo` | Runs the workflow and returns steps, ids and the trace. Query: `vertexApproval`, `changeEvidence`. Demo mode only; production answers 503. Requires `ledger.read`. |

The demo endpoint runs in its own in-memory hub and ledger. It never writes to the deployment ledger.

## What Phase C does not cover yet

1. **The domain repositories do not publish events.** The adapters mirror their current shapes inside RailMind. The next step is to move each adapter into its own repository with a conformance test (Phase B).
2. **No screen yet.** The trace is available through the API. A bilingual Control Tower panel that opens each source is the next UI step.
3. **Transport.** Events are passed in process. HTTP or queue transport is not decided.
4. Persistence of the platform index. The hub is in memory; a PostgreSQL adapter follows the ledger pattern when needed.
