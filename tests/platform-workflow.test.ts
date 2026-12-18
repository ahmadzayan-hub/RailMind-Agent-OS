import test from 'node:test';
import assert from 'node:assert/strict';

import type { EvidenceRef } from '../src/agent-os/contracts.ts';
import { InMemoryAuditLog } from '../src/audit/log.ts';
import { InMemoryDecisionLedger } from '../src/ledger/contracts.ts';
import {
  DEMO_CONTRACTOR_EVIDENCE,
  PlatformHub,
  deterministicUlid,
  evidenceMintedEvent,
  findingRecordedEvent,
  fromVertexApprovalStatus,
  isPlatformId,
  kpiObservedEvent,
  platformId,
  runPlatformDemoWorkflow,
  toPlatformClassification,
} from '../src/platform/index.ts';
import type { AnyDomainEvent, TraceNode } from '../src/platform/index.ts';
import { DEMO_REPORT } from '../src/demo.ts';

const AT = '2026-09-06T08:00:00Z';
const u = (seq: number): string => deterministicUlid(Date.parse(AT), seq);
const availability = DEMO_REPORT.kpis.find((k) => k.definition.id === 'availability');
if (!availability) throw new Error('fixture: demo availability KPI missing');

function flatten(node: TraceNode): TraceNode[] {
  return [node, ...node.children.flatMap(flatten)];
}

async function seededHub(options: { audit?: InMemoryAuditLog } = {}) {
  const hub = new PlatformHub(options.audit ? { audit: options.audit } : {});
  const minted = evidenceMintedEvent(DEMO_CONTRACTOR_EVIDENCE, { eventId: u(1), at: AT, classification: 'public', statedFigure: { value: 99.6, unit: '%' } });
  const kpi = kpiObservedEvent(availability!, { eventId: u(2), at: AT, classification: 'public', kpiUlid: u(3), contractId: 'DEMO-CONTRACT', nameAr: 'الإتاحية', demoOnly: true });
  assert.equal((await hub.receive(minted)).status, 'accepted');
  assert.equal((await hub.receive(kpi)).status, 'accepted');
  const evidenceRef = minted.evidence[0] as EvidenceRef;
  const kpiRef: EvidenceRef = { sourceSystem: 'railmind', entityType: 'kpi_observation', entityId: kpi.payload.kpiId, observedAt: kpi.payload.periodEnd };
  return { hub, minted, kpi, evidenceRef, kpiRef };
}

const vertexFinding = { id: 'local-1', submission_id: 'S-1', finding_type: 'compliance_fail' as const, severity: 'high' as const, title: 'Reported availability mismatch', contract_clause_ref: null };

test('ids, classification and VERTEX approval mappings follow the contract', () => {
  const id = platformId('evidence', deterministicUlid(1, 1));
  assert.ok(isPlatformId('evidence', id));
  assert.equal(isPlatformId('finding', id), false);
  assert.throws(() => platformId('kpi', 'not-a-ulid'), /Not a ULID/);
  assert.equal(toPlatformClassification('synthetic'), 'public');
  assert.equal(toPlatformClassification('RESTRICTED'), 'restricted');
  assert.equal(toPlatformClassification('confidential'), 'confidential');
  assert.equal(fromVertexApprovalStatus('approved').decision, 'approved');
  assert.equal(fromVertexApprovalStatus('conditional').decision, null, 'conditional is not approval');
  assert.equal(fromVertexApprovalStatus('pending').decision, null);
});

test('end to end: submission to decision, every figure opens its source, ledger lineage holds', async () => {
  const ledger = new InMemoryDecisionLedger();
  const audit = new InMemoryAuditLog();
  const result = await runPlatformDemoWorkflow({ ledger, audit });

  assert.deepEqual(result.steps.map((s) => s.result.status), ['accepted', 'accepted', 'accepted', 'accepted', 'accepted', 'accepted']);
  assert.equal(result.synthetic, true);
  assert.equal(result.trace.decisionGrade, true, result.trace.reasons.join('; '));
  assert.equal(result.trace.unresolved.length, 0);

  // Both figures in the dispute open a source: the contractor document and the Maximo records behind the KPI.
  const byValue = new Map(result.trace.figures.map((f) => [f.figure.value, f]));
  const reported = byValue.get(99.6);
  const computed = byValue.get(availability.value);
  assert.ok(reported?.opensSource && computed?.opensSource);
  assert.equal(reported?.sources[0]?.entityId, DEMO_CONTRACTOR_EVIDENCE.evidence_id);
  assert.equal(computed?.sources.length, availability.evidence.length);
  assert.ok(computed?.sources.every((s) => s.sourceSystem === 'maximo'));

  // The document node shows exactly where the claim is.
  const doc = flatten(result.trace.root).find((n) => n.kind === 'document_evidence');
  assert.equal(doc?.document?.page, 4);
  assert.match(doc?.document?.extracted_text ?? '', /99\.6%/);

  // The chain runs decision -> exception -> finding -> (document, KPI -> Maximo).
  assert.deepEqual(flatten(result.trace.root).filter((n) => n.kind === 'platform_record').map((n) => n.ref.entityType), ['decision', 'exception', 'finding', 'kpi_observation']);

  // Ledger: recommendation by RailMind, decision by the named director, linked.
  const records = await ledger.all();
  assert.deepEqual(records.map((r) => r.kind), ['recommendation', 'decision']);
  assert.equal(records[1]?.follows, records[0]?.ledgerId);
  assert.equal(records[1]?.actorId, 'demo-director');
  assert.deepEqual(records[0]?.kpiVersions, { availability: 'demo-v1' });
  assert.equal(result.trace.ledgerId, records[1]?.ledgerId);
  const ledgerTrace = await ledger.trace(records[1]!.ledgerId);
  assert.equal(ledgerTrace?.lineage[0]?.kind, 'recommendation');

  // Every accepted event is audited and the chain verifies.
  const events = await audit.all();
  assert.equal(events.filter((e) => e.action === 'platform.event_accepted').length, 6);
  assert.equal((await audit.verifyChain()).valid, true);
});

test('VERTEX conditional approval leaves the exception and the decision not decision-grade', async () => {
  const result = await runPlatformDemoWorkflow({ vertexApproval: 'conditional' });
  const approvalStep = result.steps.find((s) => s.step === 'approval.recorded');
  assert.equal(approvalStep?.result.status, 'skipped');
  assert.equal(result.trace.decisionGrade, false);
  assert.ok(result.trace.reasons.some((r) => /no recorded approval/.test(r)));
});

test('evidence changed after approval: the approval does not carry over to the revised finding', async () => {
  const result = await runPlatformDemoWorkflow({ changeEvidenceAfterApproval: true });
  assert.ok(result.steps.every((s) => s.result.status === 'accepted'));
  assert.equal(result.trace.decisionGrade, false);
  assert.ok(result.trace.reasons.some((r) => /no recorded approval/.test(r)));
});

test('intake rejects events that break the contract, and audits each rejection', async () => {
  const audit = new InMemoryAuditLog();
  const { hub, evidenceRef, kpiRef, kpi } = await seededHub({ audit });
  const good = findingRecordedEvent(vertexFinding, { eventId: u(10), at: AT, classification: 'public', findingUlid: u(11), titleAr: 'عدم تطابق', evidence: [evidenceRef, kpiRef], comparison: { kpiId: kpi.payload.kpiId, reported: { value: 99.6, unit: '%' }, platform: kpi.payload.figure } });

  const cases: [string, AnyDomainEvent, RegExp][] = [
    ['no evidence', { ...good, eventId: u(20), evidence: [] }, /no evidence/],
    ['wrong version', { ...good, eventId: u(21), contractVersion: '0.1' as never }, /Unsupported contract version/],
    ['wrong producer', { ...good, eventId: u(22), producer: 'execflow' }, /may not publish/],
    ['VERTEX recomputes the KPI', { ...good, eventId: u(23), payload: { ...good.payload, findingId: platformId('finding', u(23)), comparison: { ...good.payload.comparison!, platform: { value: 99.1, unit: '%' } } } }, /calculation authority/],
    ['reported figure not in document', { ...good, eventId: u(24), payload: { ...good.payload, findingId: platformId('finding', u(24)), comparison: { ...good.payload.comparison!, reported: { value: 99.9, unit: '%' } } } }, /stated in the cited document/],
    ['unknown platform evidence', { ...good, eventId: u(25), evidence: [evidenceRef, { ...kpiRef, entityId: platformId('kpi', u(99)) }] }, /not a known platform record/],
    ['tampered evidence version', { ...good, eventId: u(26), payload: { ...good.payload, findingId: platformId('finding', u(26)), evidenceVersion: 'x' } }, /evidenceVersion/],
  ];
  for (const [label, event, pattern] of cases) {
    const result = await hub.receive(event);
    assert.equal(result.status, 'rejected', label);
    assert.ok(result.status === 'rejected' && result.reasons.some((r) => pattern.test(r)), `${label}: ${result.status === 'rejected' ? result.reasons.join(' | ') : ''}`);
  }
  assert.equal((await audit.all()).filter((e) => e.action === 'platform.event_rejected').length, cases.length);

  assert.equal((await hub.receive(good)).status, 'accepted');
  assert.equal((await hub.receive(good)).status, 'duplicate', 'idempotent on eventId');
  const sameId = await hub.receive({ ...good, eventId: u(30) });
  assert.ok(sameId.status === 'rejected' && sameId.reasons.some((r) => /immutable/.test(r)));
});

test('classification is never lowered and a stated figure must come from the text', async () => {
  const hub = new PlatformHub();
  const confidential = { ...DEMO_CONTRACTOR_EVIDENCE, evidence_id: platformId('evidence', u(40)), classification: 'confidential' as const };
  const lowered = evidenceMintedEvent(confidential, { eventId: u(41), at: AT, classification: 'public' });
  const r1 = await hub.receive(lowered);
  assert.ok(r1.status === 'rejected' && r1.reasons.some((r) => /lower than the evidence object/.test(r)));

  const composed = evidenceMintedEvent({ ...DEMO_CONTRACTOR_EVIDENCE, evidence_id: platformId('evidence', u(42)) }, { eventId: u(43), at: AT, classification: 'public', statedFigure: { value: 97, unit: '%' } });
  const r2 = await hub.receive(composed);
  assert.ok(r2.status === 'rejected' && r2.reasons.some((r) => /never composed/.test(r)));

  const ok = evidenceMintedEvent(confidential, { eventId: u(44), at: AT, classification: 'confidential' });
  assert.equal((await hub.receive(ok)).status, 'accepted');
  const kpi = kpiObservedEvent(availability!, { eventId: u(45), at: AT, classification: 'public', kpiUlid: u(46), contractId: 'DEMO-CONTRACT', nameAr: 'الإتاحية', demoOnly: true });
  await hub.receive(kpi);
  const citing = findingRecordedEvent(vertexFinding, { eventId: u(47), at: AT, classification: 'public', findingUlid: u(48), titleAr: 'ملاحظة', evidence: [ok.evidence[0] as EvidenceRef] });
  const r3 = await hub.receive(citing);
  assert.ok(r3.status === 'rejected' && r3.reasons.some((r) => /never lowered/.test(r)));
});

test('a decision must cite its exception and name its decision-maker', async () => {
  const result = await runPlatformDemoWorkflow();
  const hub = new PlatformHub();
  const decisionStep = result.steps.find((s) => s.step === 'decision.recorded');
  assert.equal(decisionStep?.result.status, 'accepted');
  // Against an empty hub, the same decision cites an unknown exception.
  const { decisionRecordedEvent } = await import('../src/platform/adapters.ts');
  const orphan = decisionRecordedEvent({ kind: 'decision', text: 'x', owner: 'o', due: '2026-09-30' }, { eventId: u(60), at: AT, classification: 'public', decisionUlid: u(61), exceptionRef: { sourceSystem: 'railmind', entityType: 'exception', entityId: result.ids.exceptionId, observedAt: AT }, textAr: 'س', decidedBy: ' ', decidedByRole: 'director' });
  const r = await hub.receive(orphan);
  assert.ok(r.status === 'rejected');
  assert.ok(r.reasons.some((x) => /not a known platform record/.test(x)));
  assert.ok(r.reasons.some((x) => /named decision-maker/.test(x)));
  assert.throws(() => decisionRecordedEvent({ kind: 'action', text: 'x', owner: null, due: '2026-09-30' }, { eventId: u(62), at: AT, classification: 'public', decisionUlid: u(63), exceptionRef: orphan.evidence[0] as EvidenceRef, textAr: 'س', decidedBy: 'd', decidedByRole: 'r' }), /no owner/);
});
