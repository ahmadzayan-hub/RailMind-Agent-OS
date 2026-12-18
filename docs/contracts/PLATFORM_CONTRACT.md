# Platform Contract v0.2

Status: **proposed** (2026-12-17), adopted with [ADR-004](../ADR-004_PORTFOLIO_INTEGRATION.md).

Scope: the four rail decision domains of the platform.

| Domain | Repository | Role |
|---|---|---|
| Platform core | RailMind-Agent-OS | Shell, identity, evidence index, approvals, ledger, audit, model gateway |
| Decisions and commitments | exeflow | Register of decisions and commitments; executive brief |
| Contract compliance | vertex | Compliance verdicts, findings, penalties, obligations |
| Document evidence | mutabasir | Extracted facts anchored to source text |

This contract defines what crosses a domain boundary. It does not define how a domain stores its own data.

## 1. What this version changes

v0.1 was the `EvidenceObject` contract owned by Mutabasir and vendored by VERTEX. v0.2 keeps it unchanged and adds:

1. One reference envelope (`EvidenceRef`) that points at either a source-system record or an `EvidenceObject`.
2. One canonical classification scale with mappings from the three scales in use today.
3. One approval record shape with mappings from the three approval models in use today.
4. Identifier namespaces, domain events, and versioning and conformance rules.

## 2. Ownership of this contract

| Artifact | Canonical home | Owner |
|---|---|---|
| `EvidenceObject` schema | `mutabasir/docs/contracts/evidence-object.schema.json` | Mutabasir |
| This document and every other section below | `RailMind-Agent-OS/docs/contracts/` | Platform core |

Consumers vendor both by version tag. A vendored copy is never edited in place. A change is proposed in the owning repository, tagged, then pulled.

## 3. Identifiers

Every id that crosses a boundary is a string with a domain prefix and a ULID (Crockford base32, 26 characters).

| Prefix | Entity | Minted by |
|---|---|---|
| `ev_` | `EvidenceObject` (document fact) | Mutabasir; VERTEX for clause segmentation it performs itself (v0.1 rule) |
| `fnd_` | Compliance finding | VERTEX |
| `kpi_` | KPI observation result | RailMind |
| `exc_` | Exception | RailMind |
| `rpt_` | Report package | RailMind |
| `dec_` | Decision or commitment | ExecFlow |
| `apr_` | Approval record | The domain where the approval was given |

Rules:

1. Ids are immutable. A changed fact gets a new id; the old id remains resolvable.
2. A domain stores another domain's id as an opaque string. It never parses the ULID for meaning.
3. Records that exist today with other id formats keep them internally and expose a prefixed id at the boundary.

## 4. Evidence reference envelope

A cross-domain output proves a claim by carrying one or more `EvidenceRef`. This extends the shape already in `src/agent-os/contracts.ts`.

```ts
interface EvidenceRef {
  sourceSystem: SourceSystem;   // who holds the record
  entityType: string;           // e.g. 'workorder', 'evidence_object', 'finding'
  entityId: string;             // id in the source system, or a prefixed platform id
  observedAt: string;           // ISO 8601, when the fact was true or read
  sourceUri?: string;           // deep link to open the source
  snapshotHash?: string;        // content hash of the evidence at that moment
}
```

Additions to `SourceSystem`: `'mutabasir'`, `'vertex'`, `'execflow'` (implemented in RailMind `src/agent-os/contracts.ts` for Phase C).

| Evidence kind | `sourceSystem` | `entityType` | `entityId` |
|---|---|---|---|
| Maximo record | `maximo` | Maximo object, e.g. `workorder` | Maximo key |
| Document fact | `mutabasir` | `evidence_object` | `ev_<ulid>` |
| Compliance finding | `vertex` | `finding` | `fnd_<ulid>` |
| KPI result | `railmind` | `kpi_observation` | `kpi_<ulid>` |
| Decision | `execflow` | `decision` | `dec_<ulid>` |

Rules:

1. **Show me the source.** Every figure on a decision-grade output resolves, through its `EvidenceRef`, to something a reviewer can open.
2. **Reference, never copy.** A consumer may store display text beside the reference (VERTEX already stores `evidence_extract`). The display text is never the authority.
3. **No evidence, no decision grade.** An output without at least one resolvable `EvidenceRef` is shown as not decision-grade on every domain.
4. **Calculation authority.** A figure is cited from the domain named in ADR-004 section 5. A domain that recomputes another domain's figure must not show its own result as the figure.

## 5. Classification

Canonical scale, lowest to highest:

| Level | Meaning | Model egress |
|---|---|---|
| `public` | Synthetic, fictional or cleared for publication | Any approved endpoint |
| `internal` | Organisational, not sensitive | Approved endpoints per deployment policy |
| `confidential` | Contract, commercial or performance data | Local endpoint only |
| `restricted` | Personal, security or safety-sensitive data | Local endpoint only; named-role access |

Mappings from scales in use today:

| Source | Value | Canonical |
|---|---|---|
| RailMind `DataClassification` | `synthetic` | `public` |
| | `internal` | `internal` |
| | `confidential` | `confidential` |
| RailMind portfolio `DataClassificationLabel` | `PUBLIC_SYNTHETIC` / `INTERNAL` / `CONFIDENTIAL` / `RESTRICTED` | `public` / `internal` / `confidential` / `restricted` |
| `EvidenceObject.classification` | same four values | unchanged |

Rules:

1. An output's classification is the highest classification of any evidence it cites.
2. A domain never lowers a classification it received.
3. A record above the deployment's classification is invisible in that deployment, not redacted in place.
4. Public repositories hold `public` data only.

## 6. Approval record

```ts
interface ApprovalRecord {
  approvalId: string;            // apr_<ulid>
  subject: EvidenceRef;          // what was approved: finding, report package, decision
  evidenceVersion: string;       // hash or version of the evidence set at approval time
  reviewerId: string;            // authenticated principal, never free text
  reviewerRole: string;
  decision: 'approved' | 'rejected';
  conditions?: string;           // reserved, see open item
  at: string;                    // ISO 8601
  note?: string;
}
```

This is RailMind `HumanApproval` plus `approvalId`, `subject` and `evidenceVersion`, which the report approval flow already binds internally.

Mappings:

| Source | Value | Platform |
|---|---|---|
| RailMind `HumanApproval.decision` | `approved` / `rejected` | unchanged |
| VERTEX `ApprovalStatus` | `pending` | No `ApprovalRecord` yet; subject is not approved |
| | `approved` | `approved` |
| | `rejected` | `rejected` |
| | `conditional` | Treated as **not approved** for release readiness until the open item below is decided |
| ExecFlow local register | any status | No `ApprovalRecord`. ExecFlow states its register is not organisational approval. |

Rules:

1. Contractual, financial and safety-critical outputs need an `ApprovalRecord` with `decision: 'approved'` before release, on every domain.
2. An approval is bound to `evidenceVersion`. If the evidence changes, the approval is superseded automatically.
3. Approvals are append-only. A reversal is a new record.

Open item: add `'approved_with_conditions'` with mandatory `conditions`, or keep two values and model conditions as a rejection with a note. Owner decision under ADR-004 section 9.

## 7. Domain events

Domains publish facts as events. Consumers subscribe or poll. No domain reads another domain's database.

Envelope:

```ts
interface DomainEvent<T> {
  eventId: string;          // ULID
  type: string;             // from the table below
  contractVersion: '0.2';
  producer: 'railmind' | 'execflow' | 'vertex' | 'mutabasir';
  occurredAt: string;       // ISO 8601
  classification: 'public' | 'internal' | 'confidential' | 'restricted';
  evidence: EvidenceRef[];  // at least one
  payload: T;
}
```

| Event type | Producer | Typical consumer |
|---|---|---|
| `evidence.minted` | Mutabasir | VERTEX, RailMind |
| `finding.recorded` | VERTEX | RailMind (exceptions), ExecFlow |
| `compliance.verdict.changed` | VERTEX | RailMind, ExecFlow |
| `kpi.observed` | RailMind | VERTEX (penalties), ExecFlow (brief) |
| `exception.raised` | RailMind | ExecFlow |
| `report.state.changed` | RailMind | ExecFlow |
| `decision.recorded` | ExecFlow | RailMind (ledger link) |
| `commitment.overdue` | ExecFlow | RailMind shell (attention list) |
| `approval.recorded` | Any | RailMind ledger |

Rules:

1. Events are facts that already happened. Commands to another domain are out of scope for v0.2.
2. Consumers are idempotent on `eventId`.
3. An event with no `evidence` is rejected by the consumer and the rejection is audited.
4. Transport is not fixed by this version. The first implementation may be HTTP endpoints returning events since a cursor.

## 8. Language and presentation

1. Every user-facing string that crosses a boundary has Arabic and English values. Arabic is the default and the layout is RTL first.
2. Numbers are carried as numbers with a unit field, never as formatted strings.
3. Dates are ISO 8601 in transport and formatted only at display.
4. Deep links (added 2026-12-18 for ADR-004 Phase D; additive, no version change). The shell opens a domain page with three query parameters: `rm_entity` (the platform id), `rm_ref` (the `EvidenceRef` key `sourceSystem:entityType:entityId`) and `rm_lang` (`ar` or `en`). A domain may use them to highlight the record and set the language. A domain must ignore parameters it does not support and must never act on them: a deep link opens a page and changes nothing. A domain whose record id differs from the platform id adds its own parameter; ExecFlow uses `focus=<record id>`, and its `decision.recorded` payload may carry that id as the optional `sourceRecordId`. VERTEX uses `focus=<finding id>` on `/submissions/<submission id>`, and its `finding.recorded` payload may carry the finding id as the optional `sourceRecordId`. Mutabasir takes the evidence id in the path, `/evidence/<evidence_id>`, and resolves it to its project itself; `EvidenceObject` carries no project id.

## 9. Versioning

1. Contract versions follow `MAJOR.MINOR`. v0.x may change in a minor version with a migration note.
2. Every event and API response states `contractVersion`.
3. A consumer accepts the current and the previous minor version.
4. `EvidenceObject` keeps its own version under Mutabasir ownership.

## 10. Conformance checklist per domain

A domain conforms to v0.2 when it can show each item below in its own repository.

1. Vendored copies of this document and the `EvidenceObject` schema at a stated tag.
2. Outbound ids carry the prefixes in section 3.
3. Every decision-grade output carries at least one resolvable `EvidenceRef`.
4. Classification is mapped to section 5 at the boundary and never lowered.
5. Approvals map to section 6; `conditional` is not treated as approved.
6. Outbound events use the section 7 envelope.
7. A test validates outbound payloads against the vendored contract using synthetic fixtures.

## 11. Not covered in v0.2

Single sign-on, cross-domain commands, write-back to Maximo or finance, real-time transport, and a shared database. Each needs its own decision.
