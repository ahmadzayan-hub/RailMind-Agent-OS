import type { EvidenceRef } from '../agent-os/contracts.ts';
import type { KpiObservation } from '../reporting/contracts.ts';
import { PLATFORM_CONTRACT_VERSION, evidenceFingerprint, fromVertexApprovalStatus, platformId } from './contract.ts';
import type {
  DomainEvent,
  EvidenceObject,
  Figure,
  FindingRecordedPayload,
  LocalizedText,
  PlatformClassification,
  PlatformDomain,
  VertexApprovalStatus,
} from './contract.ts';

/**
 * Anti-corruption mappers from each domain's native shape to Platform Contract
 * events. The structural input types mirror the fields each repository holds
 * today, so the same mapper can move into that repository unchanged.
 */

interface EventBase {
  eventId: string;
  at: string;
  classification: PlatformClassification;
}

/** Mutabasir (or VERTEX clause segmentation) mints document evidence. */
export function evidenceMintedEvent(evidence: EvidenceObject, base: EventBase & { producer?: Extract<PlatformDomain, 'mutabasir' | 'vertex'>; statedFigure?: Figure }): DomainEvent<'evidence.minted'> {
  const producer = base.producer ?? 'mutabasir';
  const self: EvidenceRef = { sourceSystem: producer, entityType: 'evidence_object', entityId: evidence.evidence_id, observedAt: evidence.created_at, snapshotHash: evidence.source_hash };
  return {
    eventId: base.eventId,
    type: 'evidence.minted',
    contractVersion: PLATFORM_CONTRACT_VERSION,
    producer,
    occurredAt: base.at,
    classification: base.classification,
    evidence: [self],
    payload: { evidence, ...(base.statedFigure ? { statedFigure: base.statedFigure } : {}) },
  };
}

/** RailMind publishes a KPI observation it computed. RailMind is the calculation authority for contractual KPIs. */
export function kpiObservedEvent(observation: KpiObservation, base: EventBase & { kpiUlid: string; contractId: string; nameAr: string; demoOnly: boolean }): DomainEvent<'kpi.observed'> {
  const decisionGrade = observation.decisionGrade !== false && observation.readiness?.state !== 'BLOCKED';
  return {
    eventId: base.eventId,
    type: 'kpi.observed',
    contractVersion: PLATFORM_CONTRACT_VERSION,
    producer: 'railmind',
    occurredAt: base.at,
    classification: base.classification,
    evidence: observation.evidence,
    payload: {
      kpiId: platformId('kpi', base.kpiUlid),
      contractId: base.contractId,
      kpiDefinitionId: observation.definition.id,
      name: { en: observation.definition.name, ar: base.nameAr },
      figure: { value: observation.value, unit: observation.definition.unit },
      threshold: observation.definition.threshold ?? null,
      status: observation.status,
      formulaVersion: observation.definition.formulaVersion,
      periodStart: observation.periodStart,
      periodEnd: observation.periodEnd,
      decisionGrade,
      demoOnly: base.demoOnly,
    },
  };
}

/** Fields of a VERTEX `AiFinding` (vertex/src/types/index.ts) that cross the boundary. */
export interface VertexFindingLike {
  id: string;
  submission_id: string;
  finding_type: FindingRecordedPayload['findingType'];
  severity: FindingRecordedPayload['severity'];
  title: string;
  contract_clause_ref: string | null;
  evidence_id?: string | null;
}

export function findingRecordedEvent(
  finding: VertexFindingLike,
  base: EventBase & { findingUlid: string; titleAr: string; evidence: readonly EvidenceRef[]; comparison?: FindingRecordedPayload['comparison'] },
): DomainEvent<'finding.recorded'> {
  return {
    eventId: base.eventId,
    type: 'finding.recorded',
    contractVersion: PLATFORM_CONTRACT_VERSION,
    producer: 'vertex',
    occurredAt: base.at,
    classification: base.classification,
    evidence: base.evidence,
    payload: {
      findingId: platformId('finding', base.findingUlid),
      submissionId: finding.submission_id,
      findingType: finding.finding_type,
      severity: finding.severity,
      title: { en: finding.title, ar: base.titleAr },
      contractClauseRef: finding.contract_clause_ref,
      evidenceVersion: evidenceFingerprint(base.evidence),
      sourceRecordId: finding.id,
      ...(base.comparison ? { comparison: base.comparison } : {}),
    },
  };
}

/**
 * Maps a VERTEX approval to an approval event. Returns null for `pending`
 * and `conditional`: neither is approval under v0.2.
 */
export function vertexApprovalEvent(
  status: VertexApprovalStatus,
  base: EventBase & { approvalUlid: string; subject: EvidenceRef; evidenceVersion: string; reviewerId: string; reviewerRole: string; note?: string },
): { event: DomainEvent<'approval.recorded'> | null; reason: string } {
  const mapped = fromVertexApprovalStatus(status);
  if (!mapped.decision) return { event: null, reason: mapped.reason };
  return {
    reason: mapped.reason,
    event: {
      eventId: base.eventId,
      type: 'approval.recorded',
      contractVersion: PLATFORM_CONTRACT_VERSION,
      producer: 'vertex',
      occurredAt: base.at,
      classification: base.classification,
      evidence: [base.subject],
      payload: {
        approvalId: platformId('approval', base.approvalUlid),
        subject: base.subject,
        evidenceVersion: base.evidenceVersion,
        reviewerId: base.reviewerId,
        reviewerRole: base.reviewerRole,
        decision: mapped.decision,
        at: base.at,
        ...(base.note ? { note: base.note } : {}),
      },
    },
  };
}

/** Fields of an ExecFlow `Candidate` (exeflow/src/commitments/register.ts) that cross the boundary. */
export interface ExecflowCandidateLike {
  /** `Commitment.id` once the candidate is saved in the ExecFlow register. */
  id?: string;
  kind: 'action' | 'decision';
  text: string;
  owner: string | null;
  due: string | null;
}

export function decisionRecordedEvent(
  candidate: ExecflowCandidateLike,
  base: EventBase & { decisionUlid: string; exceptionRef: EvidenceRef; textAr: string; decidedBy: string; decidedByRole: string },
): DomainEvent<'decision.recorded'> {
  if (!candidate.owner) throw new Error('ExecFlow candidate has no owner; confirm the owner before publishing a decision.');
  if (!candidate.due) throw new Error('ExecFlow candidate has no due date; confirm it before publishing a decision.');
  const text: LocalizedText = { en: candidate.text, ar: base.textAr };
  return {
    eventId: base.eventId,
    type: 'decision.recorded',
    contractVersion: PLATFORM_CONTRACT_VERSION,
    producer: 'execflow',
    occurredAt: base.at,
    classification: base.classification,
    evidence: [base.exceptionRef],
    payload: {
      decisionId: platformId('decision', base.decisionUlid),
      exceptionId: base.exceptionRef.entityId,
      kind: candidate.kind,
      text,
      owner: candidate.owner,
      dueOn: candidate.due,
      decidedBy: base.decidedBy,
      decidedByRole: base.decidedByRole,
      ...(candidate.id ? { sourceRecordId: candidate.id } : {}),
    },
  };
}
