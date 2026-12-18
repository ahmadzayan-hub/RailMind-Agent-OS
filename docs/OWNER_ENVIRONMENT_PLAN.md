# Owner environment plan: moving from synthetic demo to real inputs

Status: plan for decision. Nothing here is approved for use with real data yet.
Date: 2026-12-18.
Scope: RailMind Agent OS and the three domain applications (VERTEX, Mutabasir, ExecFlow) as they stand after Phase D.

## 1. Principle

Real data stays inside the owner's environment, under the owner's controls. No public host, free or paid, receives real operational, contractual or financial records. The public repositories hold synthetic data only (CLAUDE.md, rule 10; ADR-004 Phase E).

## 2. What is missing before any real input

These come from `CLAUDE.md` known gaps and from the domain repositories. Each one needs an owner decision or an owner-side input. None can be supplied from this repository.

| # | Gap | Owner input needed | Blocks |
|---|---|---|---|
| 1 | Approved contract repository export | Signed export of KPI definition sets and the contract twin, validated by the owner | Production KPI truth; contractual exceptions |
| 2 | Maximo object-structure mappings | Field mappings confirmed against a live tenant, with the owner's Maximo administrator | Any Maximo read in production |
| 3 | Condition-monitoring endpoint | Endpoint and read credentials from the owner environment | Asset health in production |
| 4 | GIS schematic adapter | None exists; `/api/gis` answers 503 by design | Schematic view in production |
| 5 | Knowledge corpus | Approved documents, each with a classification | Grounded report wording |
| 6 | Enterprise sign-in | Owner identity provider; current auth is a hashed-token directory, not SSO | Any named-user production access |
| 7 | Deployment classification | Owner sets `DATA_CLASSIFICATION`; per-record classification exists only for knowledge documents | Egress and model routing decisions |
| 8 | Model endpoint | Local or owner-approved model; `LLM_REMOTE_APPROVED_FOR_*` flags stay off unless approved in writing | Any model use with internal or confidential data |
| 9 | Mutabasir private provider | Not built; public builds refuse non-synthetic classifications | Real document extraction |
| 10 | ExecFlow register | Browser-local today; no server store | Shared decision records |
| 11 | VERTEX production database | A separate Supabase project in the owner's region, not shared with any demo | Real submissions |

## 3. Decisions the owner must make

1. Hosting region and host for the owner environment: on premises or an owner cloud tenancy, with the owner's security review.
2. Classification of the first real dataset, and therefore the model and egress policy that applies.
3. Named approvers for contractual, financial and safety-relevant outputs (`HumanApproval`).
4. Which of the eleven gaps above are in scope for the first pilot, and which wait.
5. Data owner for each source system: Maximo, the contract repository, finance, condition monitoring.

## 4. Phases

**Phase 0: decisions (owner).** Decisions in section 3 recorded in writing. Exit: signed decision record in the owner's document system, referenced here.

**Phase 1: environment (owner with platform team).** Provision the environment, identity provider, database and secrets store. No real data. Exit: RailMind and the domains run from the owner's configuration on synthetic data, and `/api/health` and the readiness gate behave as in the demo.

**Phase 2: read-only connections.** Connect gaps 1 to 3 in read-only mode. The Maximo client is GET only (rule 6). Exit: each KPI reports `READY`, `PROVISIONAL` or `BLOCKED` on real inputs, and every BLOCKED KPI shows the missing field, not a guessed value.

**Phase 3: parallel run (ADR-004 Phase E).** The current manual reporting cycle runs alongside RailMind for at least one full reporting period. Exit: every figure in RailMind reproduces from its source field, and every difference is explained in writing.

**Phase 4: governed release.** Approvals bound to evidence versions; ledger and audit verified on read. Exit: the owner accepts the pilot against the P0 pilot plan (`docs/P0_PILOT_PLAN.md`).

## 5. Acceptance tests before Phase 2

1. A KPI with a missing input is `BLOCKED` and produces no contractual exception and no narrative fact.
2. A changed source record supersedes its approval automatically.
3. Production mode refuses to start with synthetic providers or unapproved twins.
4. A model call with internal or confidential data is refused when the endpoint is remote and the flag is off.
5. The audit chain verifies after a restart with PostgreSQL.

## 6. Risks

1. **Scope drift.** A demo shown online becomes the reference for the real system. Mitigation: the public demo is labelled synthetic on every screen, and this plan is referenced from it.
2. **Free hosting for real data.** Ruled out in this plan. Free plans carry no service agreement that fits operational data.
3. **Browser-local records (ExecFlow, Mutabasir).** Decisions and evidence exist only on one device until server stores exist. Real use waits for gap 10 and Mutabasir's Phase 3.
4. **Assumed inputs.** Every number in this plan that is not from a source document is an assumption and must be replaced with the owner's data before use.

## 7. Next steps

1. Owner records the decisions in section 3.
2. Owner names the data owner for each source system in section 3, item 5.
3. Platform team confirms Phase 1 environment with the owner's security review.
