import type { DataClassification, EvidenceRef } from '../agent-os/contracts.ts';
import type { DataClassificationLabel } from '../portfolio/contracts.ts';

/**
 * Platform Contract v0.2 (docs/contracts/PLATFORM_CONTRACT.md).
 *
 * Shapes that cross a domain boundary between RailMind, ExecFlow, VERTEX and
 * Mutabasir. Domains keep their own storage; only these shapes travel.
 */

export const PLATFORM_CONTRACT_VERSION = '0.2' as const;
export type PlatformContractVersion = typeof PLATFORM_CONTRACT_VERSION;

export type PlatformDomain = 'railmind' | 'execflow' | 'vertex' | 'mutabasir';

export type PlatformClassification = 'public' | 'internal' | 'confidential' | 'restricted';

export interface LocalizedText {
  ar: string;
  en: string;
}

// ---------------------------------------------------------------- identifiers

export const ID_PREFIX = {
  evidence: 'ev_',
  finding: 'fnd_',
  kpi: 'kpi_',
  exception: 'exc_',
  report: 'rpt_',
  decision: 'dec_',
  approval: 'apr_',
} as const;
export type IdKind = keyof typeof ID_PREFIX;

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const ULID_PATTERN = /^[0-9A-HJKMNP-TV-Z]{26}$/i;

/** Deterministic ULID from a timestamp and a sequence number. Synthetic fixtures use this so ids are reproducible. */
export function deterministicUlid(timeMs: number, sequence: number): string {
  if (!Number.isInteger(timeMs) || timeMs < 0) throw new Error('ULID time must be a non-negative integer.');
  if (!Number.isInteger(sequence) || sequence < 0) throw new Error('ULID sequence must be a non-negative integer.');
  let time = '';
  let t = timeMs;
  for (let i = 0; i < 10; i += 1) { time = CROCKFORD[t % 32] + time; t = Math.floor(t / 32); }
  let tail = '';
  let s = sequence;
  for (let i = 0; i < 16; i += 1) { tail = CROCKFORD[s % 32] + tail; s = Math.floor(s / 32); }
  return time + tail;
}

export function platformId(kind: IdKind, ulid: string): string {
  if (!ULID_PATTERN.test(ulid)) throw new Error(`Not a ULID: ${ulid}`);
  return `${ID_PREFIX[kind]}${ulid.toUpperCase()}`;
}

export function isPlatformId(kind: IdKind, id: string): boolean {
  const prefix = ID_PREFIX[kind];
  return id.startsWith(prefix) && ULID_PATTERN.test(id.slice(prefix.length));
}

// ----------------------------------------------------------- evidence envelope

export function refKey(ref: Pick<EvidenceRef, 'sourceSystem' | 'entityType' | 'entityId'>): string {
  return `${ref.sourceSystem}:${ref.entityType}:${ref.entityId}`;
}

/** Order-independent fingerprint of an evidence set. An approval is bound to it. */
export function evidenceFingerprint(refs: readonly EvidenceRef[]): string {
  return [...new Set(refs.map((r) => `${refKey(r)}@${r.observedAt}`))].sort().join('|');
}

export function isPlatformDomain(system: string): system is PlatformDomain {
  return system === 'railmind' || system === 'execflow' || system === 'vertex' || system === 'mutabasir';
}

// --------------------------------------------------------------- classification

const RANK: Record<PlatformClassification, number> = { public: 0, internal: 1, confidential: 2, restricted: 3 };

export function classificationRank(value: PlatformClassification): number {
  return RANK[value];
}

export function highestClassification(values: readonly PlatformClassification[]): PlatformClassification {
  return values.reduce<PlatformClassification>((max, v) => (RANK[v] > RANK[max] ? v : max), 'public');
}

/** Maps every classification scale in use today onto the canonical scale (contract section 5). */
export function toPlatformClassification(value: DataClassification | DataClassificationLabel | PlatformClassification): PlatformClassification {
  switch (value) {
    case 'synthetic':
    case 'PUBLIC_SYNTHETIC':
    case 'public':
      return 'public';
    case 'internal':
    case 'INTERNAL':
      return 'internal';
    case 'confidential':
    case 'CONFIDENTIAL':
      return 'confidential';
    case 'RESTRICTED':
    case 'restricted':
      return 'restricted';
  }
}

// ---------------------------------------------------------------- approvals

export interface ApprovalRecord {
  approvalId: string;
  subject: EvidenceRef;
  evidenceVersion: string;
  reviewerId: string;
  reviewerRole: string;
  decision: 'approved' | 'rejected';
  /** Reserved (contract section 6 open item). */
  conditions?: string;
  at: string;
  note?: string;
}

export type VertexApprovalStatus = 'pending' | 'approved' | 'conditional' | 'rejected';

/**
 * Maps a VERTEX approval status. `pending` and `conditional` produce no
 * decision: under v0.2 a conditional approval is not approval.
 */
export function fromVertexApprovalStatus(status: VertexApprovalStatus): { decision: 'approved' | 'rejected' | null; reason: string } {
  switch (status) {
    case 'approved': return { decision: 'approved', reason: 'VERTEX approved.' };
    case 'rejected': return { decision: 'rejected', reason: 'VERTEX rejected.' };
    case 'pending': return { decision: null, reason: 'VERTEX review is pending; nothing is approved yet.' };
    case 'conditional': return { decision: null, reason: 'VERTEX conditional approval is not approval under Platform Contract v0.2.' };
  }
}

// ---------------------------------------------------------------- event payloads

/** Vendored structural copy of Mutabasir EvidenceObject v0.1 (mutabasir/docs/contracts). */
export interface EvidenceObject {
  evidence_id: string;
  source_document_id: string;
  source_version: string;
  source_type: 'pdf' | 'docx' | 'pptx' | 'xlsx' | 'csv' | 'image' | 'scan' | 'email' | 'audio' | 'url' | 'other';
  page: number | null;
  section: string | null;
  locator: {
    paragraph?: number | null;
    table?: number | null;
    row?: number | null;
    cell?: string | null;
    char_start?: number | null;
    char_end?: number | null;
  } | null;
  extracted_text: string;
  source_hash: string;
  extractor_version: string;
  confidence: number;
  classification: PlatformClassification;
  access_policy: { owner_product: string; allowed_products?: string[]; allowed_roles?: string[] } | null;
  created_at: string;
}

export interface Figure {
  value: number;
  unit: string;
}

export interface EvidenceMintedPayload {
  evidence: EvidenceObject;
  /** Figure stated in the extracted text, when the fact is numeric. Read from the text, never computed. */
  statedFigure?: Figure;
}

export interface KpiObservedPayload {
  kpiId: string;
  contractId: string;
  kpiDefinitionId: string;
  name: LocalizedText;
  figure: Figure;
  threshold: number | null;
  status: 'within_target' | 'watch' | 'breach' | 'not_applicable';
  formulaVersion: string;
  periodStart: string;
  periodEnd: string;
  decisionGrade: boolean;
  /** True when the definition is demo_only and never contractual. */
  demoOnly: boolean;
}

export interface FindingRecordedPayload {
  findingId: string;
  submissionId: string;
  findingType: 'compliance_pass' | 'compliance_fail' | 'alert' | 'insight' | 'recommendation';
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  title: LocalizedText;
  contractClauseRef: string | null;
  /** Fingerprint of the evidence the finding relies on; approvals bind to it. */
  evidenceVersion: string;
  /** VERTEX's own finding id. Lets the shell highlight the finding (`/submissions/<id>?focus=<finding id>`). */
  sourceRecordId?: string;
  /** A reported figure set against the platform figure. VERTEX cites the KPI; it never recomputes it. */
  comparison?: {
    kpiId: string;
    reported: Figure;
    platform: Figure;
  };
}

export type ApprovalRecordedPayload = ApprovalRecord;

export interface ExceptionRaisedPayload {
  exceptionId: string;
  basedOnFindingId: string;
  severity: 'watch' | 'high' | 'critical';
  title: LocalizedText;
  whyItMatters: LocalizedText;
  decisionRequired: LocalizedText;
  decisionGrade: boolean;
  notDecisionGradeReasons: readonly string[];
}

export interface DecisionRecordedPayload {
  decisionId: string;
  exceptionId: string;
  kind: 'action' | 'decision';
  text: LocalizedText;
  owner: string;
  dueOn: string;
  decidedBy: string;
  decidedByRole: string;
  /** ExecFlow's own record id, when known. Lets the shell open the record itself (`#/commitments?focus=<id>`). */
  sourceRecordId?: string;
}

export interface EventPayloads {
  'evidence.minted': EvidenceMintedPayload;
  'kpi.observed': KpiObservedPayload;
  'finding.recorded': FindingRecordedPayload;
  'approval.recorded': ApprovalRecordedPayload;
  'exception.raised': ExceptionRaisedPayload;
  'decision.recorded': DecisionRecordedPayload;
}

export type PlatformEventType = keyof EventPayloads;

/** Who may publish each event type (contract section 7). Approvals come from the domain where they were given. */
export const EVENT_PRODUCERS: Readonly<Record<PlatformEventType, readonly PlatformDomain[]>> = {
  'evidence.minted': ['mutabasir', 'vertex'],
  'kpi.observed': ['railmind'],
  'finding.recorded': ['vertex'],
  'approval.recorded': ['railmind', 'vertex', 'execflow', 'mutabasir'],
  'exception.raised': ['railmind'],
  'decision.recorded': ['execflow'],
};

export interface DomainEvent<K extends PlatformEventType = PlatformEventType> {
  eventId: string;
  type: K;
  contractVersion: PlatformContractVersion;
  producer: PlatformDomain;
  occurredAt: string;
  classification: PlatformClassification;
  evidence: readonly EvidenceRef[];
  payload: EventPayloads[K];
}

export type AnyDomainEvent = { [K in PlatformEventType]: DomainEvent<K> }[PlatformEventType];
