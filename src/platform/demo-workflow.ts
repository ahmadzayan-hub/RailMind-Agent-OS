import type { EvidenceRef } from '../agent-os/contracts.ts';
import type { AuditLog } from '../audit/log.ts';
import { DEMO_REPORT, DEMO_SCOPE } from '../demo.ts';
import type { DecisionLedger } from '../ledger/contracts.ts';
import { deterministicUlid, platformId } from './contract.ts';
import type { DecisionRecordedPayload, EvidenceObject, VertexApprovalStatus } from './contract.ts';
import { decisionRecordedEvent, evidenceMintedEvent, findingRecordedEvent, kpiObservedEvent, vertexApprovalEvent } from './adapters.ts';
import { PlatformHub } from './hub.ts';
import type { DecisionTrace, IntakeResult } from './hub.ts';

/**
 * Phase C synthetic workflow (ADR-004 section 7).
 *
 * contractor submission -> Mutabasir evidence -> RailMind KPI -> VERTEX finding
 * -> VERTEX approval -> RailMind exception -> ExecFlow decision -> trace.
 *
 * Every value here is synthetic. The KPI comes from the demo engine run in
 * src/demo.ts and its definition is demo_only, never contractual.
 */

export interface PlatformWorkflowStep {
  step: string;
  domain: 'mutabasir' | 'railmind' | 'vertex' | 'execflow';
  result: IntakeResult | { status: 'skipped'; reason: string };
}

export interface PlatformWorkflowResult {
  synthetic: true;
  notice: { ar: string; en: string };
  steps: readonly PlatformWorkflowStep[];
  ids: { evidenceId: string; kpiId: string; findingId: string; exceptionId: string; decisionId: string };
  decision: DecisionRecordedPayload;
  trace: DecisionTrace;
}

export interface PlatformWorkflowOptions {
  /** VERTEX review outcome for the finding. Default `approved`. */
  vertexApproval?: VertexApprovalStatus;
  /** Re-record the finding with new evidence after approval, to show supersession. */
  changeEvidenceAfterApproval?: boolean;
  ledger?: DecisionLedger;
  audit?: AuditLog;
}

const T = {
  minted: '2026-09-05T09:00:00Z',
  kpi: '2026-09-05T10:00:00Z',
  finding: '2026-09-06T08:30:00Z',
  approval: '2026-09-06T11:00:00Z',
  findingRevised: '2026-09-06T12:00:00Z',
  exception: '2026-09-06T12:30:00Z',
  decision: '2026-09-07T09:00:00Z',
} as const;

const ulid = (at: string, seq: number): string => deterministicUlid(Date.parse(at), seq);

export const DEMO_CONTRACTOR_EVIDENCE: EvidenceObject = {
  evidence_id: platformId('evidence', ulid(T.minted, 1)),
  source_document_id: 'DEMO-CONTRACTOR-MONTHLY-REPORT-2026-08',
  source_version: 'v1',
  source_type: 'pdf',
  page: 4,
  section: '2.1 Fleet availability (synthetic)',
  locator: { paragraph: 2, char_start: 0, char_end: 88 },
  extracted_text: 'Fleet availability for August 2026 was 99.6%, meeting the contractual target of 99.5%.',
  source_hash: 'sha256:0000000000000000000000000000000000000000000000000000000000000001',
  extractor_version: 'mutabasir-extract@0.1.0',
  confidence: 0.92,
  classification: 'public',
  access_policy: { owner_product: 'mutabasir', allowed_products: ['vertex', 'railmind', 'execflow'] },
  created_at: T.minted,
};

export async function runPlatformDemoWorkflow(options: PlatformWorkflowOptions = {}): Promise<PlatformWorkflowResult> {
  const hub = new PlatformHub({ ...(options.ledger ? { ledger: options.ledger } : {}), ...(options.audit ? { audit: options.audit } : {}) });
  const steps: PlatformWorkflowStep[] = [];
  const classification = 'public' as const;

  // 1. Mutabasir extracts the figure the contractor reported.
  const minted = evidenceMintedEvent(DEMO_CONTRACTOR_EVIDENCE, { eventId: ulid(T.minted, 100), at: T.minted, classification, statedFigure: { value: 99.6, unit: '%' } });
  steps.push({ step: 'evidence.minted', domain: 'mutabasir', result: await hub.receive(minted) });
  const evidenceRef = minted.evidence[0] as EvidenceRef;

  // 2. RailMind publishes the KPI it computed from Maximo work orders.
  const observation = DEMO_REPORT.kpis.find((k) => k.definition.id === 'availability');
  if (!observation) throw new Error('Demo report has no availability KPI.');
  const kpi = kpiObservedEvent(observation, { eventId: ulid(T.kpi, 100), at: T.kpi, classification, kpiUlid: ulid(T.kpi, 1), contractId: DEMO_SCOPE.contractId, nameAr: 'الإتاحية', demoOnly: true });
  steps.push({ step: 'kpi.observed', domain: 'railmind', result: await hub.receive(kpi) });
  const kpiRef: EvidenceRef = { sourceSystem: 'railmind', entityType: 'kpi_observation', entityId: kpi.payload.kpiId, observedAt: kpi.payload.periodEnd };

  // 3. VERTEX records a finding: the reported figure contradicts the platform KPI.
  const findingUlid = ulid(T.finding, 1);
  const vertexFinding = {
    id: 'vertex-local-finding-1',
    submission_id: 'DEMO-SUBMISSION-2026-08',
    finding_type: 'compliance_fail' as const,
    severity: 'high' as const,
    title: 'Contractor-reported availability does not match the platform KPI',
    contract_clause_ref: 'DEMO clause 7.2 (synthetic)',
    evidence_id: DEMO_CONTRACTOR_EVIDENCE.evidence_id,
  };
  const comparison = { kpiId: kpi.payload.kpiId, reported: { value: 99.6, unit: '%' }, platform: kpi.payload.figure };
  const finding = findingRecordedEvent(vertexFinding, {
    eventId: ulid(T.finding, 100), at: T.finding, classification, findingUlid,
    titleAr: 'الإتاحية التي أبلغ عنها المقاول لا تطابق مؤشر المنصة',
    evidence: [evidenceRef, kpiRef], comparison,
  });
  steps.push({ step: 'finding.recorded', domain: 'vertex', result: await hub.receive(finding) });
  const findingRef: EvidenceRef = { sourceSystem: 'vertex', entityType: 'finding', entityId: finding.payload.findingId, observedAt: T.finding };

  // 4. A named VERTEX reviewer decides on the finding.
  const approval = vertexApprovalEvent(options.vertexApproval ?? 'approved', {
    eventId: ulid(T.approval, 100), at: T.approval, classification, approvalUlid: ulid(T.approval, 1),
    subject: findingRef, evidenceVersion: finding.payload.evidenceVersion,
    reviewerId: 'demo-contract-reviewer', reviewerRole: 'contract_manager',
  });
  steps.push({ step: 'approval.recorded', domain: 'vertex', result: approval.event ? await hub.receive(approval.event) : { status: 'skipped', reason: approval.reason } });

  // Optional: evidence changes after approval. VERTEX records a new finding id; the approval does not carry over.
  let decidedFindingId = finding.payload.findingId;
  if (options.changeEvidenceAfterApproval) {
    const extraWorkOrder = observation.evidence[0];
    const revisedEvidence: EvidenceRef[] = [evidenceRef, kpiRef, ...(extraWorkOrder ? [extraWorkOrder] : [])];
    const revised = findingRecordedEvent(vertexFinding, {
      eventId: ulid(T.findingRevised, 100), at: T.findingRevised, classification, findingUlid: ulid(T.findingRevised, 1),
      titleAr: 'الإتاحية التي أبلغ عنها المقاول لا تطابق مؤشر المنصة (معدّل)', evidence: revisedEvidence, comparison,
    });
    steps.push({ step: 'finding.recorded (revised evidence)', domain: 'vertex', result: await hub.receive(revised) });
    decidedFindingId = revised.payload.findingId;
  }

  // 5. RailMind raises the cross-domain exception and writes the ledger recommendation.
  const exceptionUlid = ulid(T.exception, 1);
  steps.push({ step: 'exception.raised', domain: 'railmind', result: await hub.raiseExceptionFromFinding(decidedFindingId, { exceptionUlid, eventUlid: ulid(T.exception, 100), at: T.exception }) });
  const exceptionId = platformId('exception', exceptionUlid);
  const exceptionRef: EvidenceRef = { sourceSystem: 'railmind', entityType: 'exception', entityId: exceptionId, observedAt: T.exception };

  // 6. ExecFlow records the director's decision against the exception.
  const decision = decisionRecordedEvent(
    { id: 'c0ffee00-0000-4000-8000-000000000001', kind: 'decision', text: 'Request a corrected August availability report with root cause from the contractor.', owner: 'demo-contract-owner', due: '2026-09-21' },
    { eventId: ulid(T.decision, 100), at: T.decision, classification, decisionUlid: ulid(T.decision, 1), exceptionRef, textAr: 'طلب تقرير إتاحية مصحّح لشهر أغسطس من المقاول مع تحليل السبب الجذري.', decidedBy: 'demo-director', decidedByRole: 'director' },
  );
  steps.push({ step: 'decision.recorded', domain: 'execflow', result: await hub.receive(decision) });

  return {
    synthetic: true,
    notice: {
      en: 'Synthetic workflow. Every value is invented; the KPI definition is demo_only and never contractual.',
      ar: 'سير عمل تجريبي. جميع القيم افتراضية، وتعريف المؤشر للعرض فقط وليس تعريفاً تعاقدياً.',
    },
    steps,
    ids: { evidenceId: DEMO_CONTRACTOR_EVIDENCE.evidence_id, kpiId: kpi.payload.kpiId, findingId: decidedFindingId, exceptionId, decisionId: decision.payload.decisionId },
    decision: decision.payload,
    trace: hub.traceDecision(decision.payload.decisionId),
  };
}
