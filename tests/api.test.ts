import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

import { InMemoryMemoryStore } from '../src/agent-os/memory.ts';
import { createApiHandler } from '../src/api/router.ts';
import { InMemoryAuditLog } from '../src/audit/log.ts';
import { DemoTokenDirectory } from '../src/auth/token-directory.ts';
import { DEMO_REPORT } from '../src/demo.ts';
import { InMemoryReportStore } from '../src/reporting/store.ts';
import { InMemoryDecisionLedger } from '../src/ledger/contracts.ts';

async function startApi() {
  const auditLog = new InMemoryAuditLog();
  const memoryStore = new InMemoryMemoryStore();
  const ledger = new InMemoryDecisionLedger();
  const handler = createApiHandler({ reportStore: new InMemoryReportStore(), auditLog, memoryStore, ledger, seedReport: DEMO_REPORT, persistence: 'in-memory', now: () => '2026-09-09T12:00:00Z', tokenDirectory: new DemoTokenDirectory() });
  const server = createServer(async (req, res) => {
    if (await handler(req, res)) return;
    res.writeHead(404); res.end();
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const call = async (method: string, path: string, body?: unknown, token: string | null = 'demo-admin') => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`${base}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, json: await response.json() as Record<string, any> };
  };
  return { call, auditLog, memoryStore, ledger, close: () => new Promise<void>((resolve) => server.close(() => resolve())) };
}

test('API serves the seeded report with readiness and an empty audit trail', async () => {
  const api = await startApi();
  try {
    const health = await api.call('GET', '/api/health');
    assert.equal(health.json.persistence, 'in-memory');
    const report = await api.call('GET', '/api/report');
    assert.equal(report.status, 200);
    assert.equal(report.json.report.status, 'draft');
    assert.deepEqual(report.json.readiness.nextTransitions, ['submit_for_review']);
    assert.deepEqual(report.json.audit, []);
  } finally { await api.close(); }
});

test('API drives the full approval lifecycle and records a valid audit chain', async () => {
  const api = await startApi();
  try {
    const submitted = await api.call('POST', '/api/report/transition', { type: 'submit_for_review' }, 'demo-engineer');
    assert.equal(submitted.status, 200);
    assert.equal(submitted.json.report.status, 'under_review');
    assert.equal(submitted.json.audit.actorId, 'demo.engineer');
    assert.equal(submitted.json.audit.actorRole, 'maintenance_engineer');

    const engineerApproval = await api.call('POST', '/api/report/transition', { type: 'approve', note: 'x' }, 'demo-engineer');
    assert.equal(engineerApproval.status, 403);

    const refused = await api.call('POST', '/api/report/transition', { type: 'approve' }, 'demo-approver');
    assert.equal(refused.status, 409);
    assert.equal(refused.json.ok, false);
    assert.match(refused.json.blockers.join(' '), /critical exception/);

    const approved = await api.call('POST', '/api/report/transition', { type: 'approve', actorId: 'spoofed', note: 'Mitigation reviewed.' }, 'demo-approver');
    assert.equal(approved.json.report.status, 'approved');
    assert.equal(approved.json.report.approval.reviewerId, 'demo.approver');

    const engineerLock = await api.call('POST', '/api/report/transition', { type: 'lock' }, 'demo-engineer');
    assert.equal(engineerLock.status, 403);
    const locked = await api.call('POST', '/api/report/transition', { type: 'lock' }, 'demo-approver');
    assert.equal(locked.json.report.status, 'locked');
    assert.equal(locked.json.report.lockedAt, '2026-09-09T12:00:00Z');

    const persisted = await api.call('GET', '/api/report');
    assert.equal(persisted.json.report.status, 'locked');
    assert.deepEqual(persisted.json.audit.map((e: { action: string }) => e.action), ['report.submitted_for_review', 'report.transition_refused', 'report.approved', 'report.locked']);

    const audit = await api.call('GET', '/api/audit');
    assert.deepEqual(audit.json.chain, { valid: true });
    assert.equal(audit.json.events[3].previousHash, audit.json.events[2].hash);

    const ledger = await api.call('GET', '/api/ledger?subjectType=report&subjectId=DEMO-2026-08');
    assert.deepEqual(ledger.json.records.map((r: { kind: string }) => r.kind), ['review', 'approval', 'report_release']);
    const approval = ledger.json.records[1];
    assert.equal(approval.actorId, 'demo.approver');
    assert.equal(approval.evidenceVersion, approved.json.evidenceVersion);
    assert.equal(approval.kpiVersions.mttr, 'demo-v1');
    assert.ok(approval.evidence.length > 0);
    const trace = await api.call('GET', `/api/ledger/${approval.ledgerId}/trace`);
    assert.equal(trace.status, 200);
    assert.ok(trace.json.sources.length > 0);
    assert.equal(trace.json.supersededBy, null);
  } finally { await api.close(); }
});

test('API supersedes an approval automatically when the evidence behind it changes', async () => {
  const auditLog = new InMemoryAuditLog();
  const ledger = new InMemoryDecisionLedger();
  const reportStore = new InMemoryReportStore();
  const { ControlTowerService } = await import('../src/app/control-tower-service.ts');
  const { createSyntheticProviders } = await import('../src/providers/synthetic.ts');
  const { DEMO_ASSETS, DEMO_CONDITION_PROFILES, DEMO_CONTRACT_KPI_SET, DEMO_PM_RECORDS, DEMO_SCOPE, DEMO_WORK_ORDERS } = await import('../src/demo.ts');
  const workOrders = [...DEMO_WORK_ORDERS];
  const providers = createSyntheticProviders({ assets: DEMO_ASSETS, workOrders, preventiveMaintenance: DEMO_PM_RECORDS, conditionProfiles: DEMO_CONDITION_PROFILES, kpiSets: [DEMO_CONTRACT_KPI_SET] });
  const mutable = { ...providers, maintenance: { ...providers.maintenance, listWorkOrders: async (ids: readonly string[], since: string) => { const rows = await createSyntheticProviders({ assets: DEMO_ASSETS, workOrders, preventiveMaintenance: DEMO_PM_RECORDS, conditionProfiles: DEMO_CONDITION_PROFILES, kpiSets: [DEMO_CONTRACT_KPI_SET] }).maintenance.listWorkOrders(ids, since); return rows; } } };
  const controlTower = new ControlTowerService(mutable, reportStore, DEMO_REPORT, () => '2026-09-09T12:00:00Z');
  const handler = createApiHandler({ reportStore, auditLog, memoryStore: new InMemoryMemoryStore(), ledger, seedReport: DEMO_REPORT, persistence: 'in-memory', now: () => '2026-09-09T12:00:00Z', tokenDirectory: new DemoTokenDirectory(), controlTower, scope: DEMO_SCOPE, mode: 'synthetic' });
  const server = createServer(async (req, res) => { if (await handler(req, res)) return; res.writeHead(404); res.end(); });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const call = async (method: string, path: string, body: unknown, token: string) => { const response = await fetch(`${base}${path}`, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body === undefined ? undefined : JSON.stringify(body) }); return { status: response.status, json: await response.json() as Record<string, any> }; };
  try {
    await call('POST', '/api/report/transition', { type: 'submit_for_review' }, 'demo-engineer');
    const approved = await call('POST', '/api/report/transition', { type: 'approve', note: 'Reviewed.' }, 'demo-approver');
    assert.equal(approved.json.report.status, 'approved');
    // Source changes: WO-1004 closes with a longer repair. The evidence version moves.
    workOrders[3] = { ...workOrders[3]!, status: 'COMP', completedAt: '2026-09-02T06:00:00Z', downtimeMinutes: 400 };
    const view = await call('GET', '/api/report', undefined, 'demo-viewer');
    assert.equal(view.json.report.status, 'superseded');
    assert.match(view.json.report.supersession.reason, /evidence changed/i);
    assert.equal(view.json.readiness.nextTransitions[0], 'revise');
    const events = (await auditLog.all()).map((e) => e.action);
    assert.ok(events.includes('report.superseded'));
    const ledgerRows = await ledger.bySubject('report', 'DEMO-2026-08');
    assert.equal(ledgerRows[ledgerRows.length - 1]?.kind, 'supersession');
    assert.equal(ledgerRows[ledgerRows.length - 1]?.actorId, 'system.evidence-monitor');
  } finally { await new Promise<void>((resolve) => server.close(() => resolve())); }
});

test('API refuses unauthenticated, under-privileged and malformed requests without touching the report', async () => {
  const api = await startApi();
  try {
    const anonymous = await api.call('POST', '/api/report/transition', { type: 'submit_for_review' }, null);
    assert.equal(anonymous.status, 401);
    const badToken = await api.call('GET', '/api/report', undefined, 'not-a-token');
    assert.equal(badToken.status, 401);
    const viewer = await api.call('POST', '/api/report/transition', { type: 'submit_for_review' }, 'demo-viewer');
    assert.equal(viewer.status, 403);
    const denied = (await api.auditLog.all()).find((e) => e.action === 'auth.denied');
    assert.equal(denied?.actorId, 'demo.viewer');
    const crossScope = await api.call('POST', '/api/report/transition', { type: 'submit_for_review' }, 'demo-other-contract');
    assert.equal(crossScope.status, 403, 'an engineer scoped to another contract cannot touch this report');
    assert.match(crossScope.json.error, /not scoped/);
    const crossRead = await api.call('GET', '/api/report', undefined, 'demo-other-contract');
    assert.equal(crossRead.status, 403);
    const crossRun = await api.call('POST', '/api/agent/run', { capability: 'maintenance-kpi', goal: 'x', riskClass: 'operational', actionMode: 'analyse', context: { contractId: 'DEMO-CONTRACT' } }, 'demo-other-contract');
    assert.equal(crossRun.status, 403);
    const unknown = await api.call('POST', '/api/report/transition', { type: 'publish', actorId: 'x' });
    assert.equal(unknown.status, 400);
    const report = await api.call('GET', '/api/report');
    assert.equal(report.json.report.status, 'draft');
    const missing = await api.call('GET', '/api/nothing');
    assert.equal(missing.status, 404);
  } finally { await api.close(); }
});

test('API audits agent planning and blocks unsupported action modes', async () => {
  const api = await startApi();
  try {
    const blocked = await api.call('POST', '/api/agent/task', { capability: 'maintenance-kpi', goal: 'Explain MTTR', riskClass: 'operational', actionMode: 'execute_write' }, 'demo-engineer');
    assert.equal(blocked.status, 403);
    assert.equal(blocked.json.ok, false);
    assert.equal(blocked.json.audit.action, 'agent.run_blocked');

    const planned = await api.call('POST', '/api/agent/task', { capability: 'maintenance-kpi', goal: 'Explain MTTR', riskClass: 'operational', actionMode: 'analyse' }, 'demo-engineer');
    assert.equal(planned.json.audit.actorId, 'demo.engineer');
    assert.equal(planned.status, 200);
    assert.equal(planned.json.plan.agent.id, 'maintenance-kpi');
    assert.equal(planned.json.audit.action, 'agent.run_planned');

    const invalid = await api.call('POST', '/api/agent/task', { capability: 'maintenance-kpi', actorId: 'engineer-1', goal: 'x', riskClass: 'urgent', actionMode: 'analyse' });
    assert.equal(invalid.status, 400);

    const episodic = await api.memoryStore.byKind('episodic');
    assert.equal(episodic.length, 2);
    assert.deepEqual(await api.auditLog.verifyChain(), { valid: true });
  } finally { await api.close(); }
});

test('API reset restores the seed and is itself audited', async () => {
  const api = await startApi();
  try {
    await api.call('POST', '/api/report/transition', { type: 'submit_for_review', actorId: 'engineer-1' });
    const reset = await api.call('POST', '/api/report/reset', {});
    assert.equal(reset.json.report.status, 'draft');
    assert.equal(reset.json.audit.action, 'report.reset');
    assert.equal(reset.json.audit.fromState, 'under_review');
    assert.equal(reset.json.audit.actorId, 'demo.admin');
    const denied = await api.call('POST', '/api/report/reset', {}, 'demo-approver');
    assert.equal(denied.status, 403);
  } finally { await api.close(); }
});

test('API executes a governed agent run through the composition root and audits it', async () => {
  const { composeApplication } = await import('../src/app/compose.ts');
  const { loadConfig } = await import('../src/config.ts');
  const app = await composeApplication(loadConfig({}), { now: () => '2026-09-09T12:00:00Z' });
  const handler = createApiHandler(app.api);
  const server = createServer(async (req, res) => { if (await handler(req, res)) return; res.writeHead(404); res.end(); });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const auth = { 'Content-Type': 'application/json', Authorization: 'Bearer demo-engineer' };
    const health = await (await fetch(`${base}/api/health`)).json() as { capabilities: string[]; auth: string };
    assert.ok(health.capabilities.includes('maintenance-kpi'));
    assert.equal(health.auth, 'demo');
    const me = await (await fetch(`${base}/api/auth/me`, { headers: auth })).json() as { principal: { principalId: string }; permissions: string[] };
    assert.equal(me.principal.principalId, 'demo.engineer');
    assert.ok(me.permissions.includes('agent.run:maintenance'));
    assert.deepEqual(me.principal.scopes[0], { type: 'contract', id: 'DEMO-CONTRACT' });
    const run = await fetch(`${base}/api/agent/run`, { method: 'POST', headers: auth, body: JSON.stringify({ capability: 'maintenance-kpi', goal: 'KPIs', riskClass: 'operational', actionMode: 'analyse' }) });
    assert.equal(run.status, 200);
    const record = await run.json() as { status: string; releaseReady: boolean; toolCalls: unknown[]; auditSequences: number[]; task: { actorId: string } };
    assert.equal(record.status, 'completed');
    assert.equal(record.task.actorId, 'demo.engineer');
    assert.equal(record.releaseReady, true);
    assert.equal(record.toolCalls.length, 4);
    const viewerRun = await fetch(`${base}/api/agent/run`, { method: 'POST', headers: { ...auth, Authorization: 'Bearer demo-viewer' }, body: JSON.stringify({ capability: 'maintenance-kpi', goal: 'KPIs', riskClass: 'operational', actionMode: 'analyse' }) });
    assert.equal(viewerRun.status, 403);
    const financeRunsAsset = await fetch(`${base}/api/agent/run`, { method: 'POST', headers: { ...auth, Authorization: 'Bearer demo-finance' }, body: JSON.stringify({ capability: 'asset-health', goal: 'x', riskClass: 'operational', actionMode: 'analyse' }) });
    assert.equal(financeRunsAsset.status, 403, 'finance reviewer cannot run asset capabilities');
    const reliabilityRunsReport = await fetch(`${base}/api/agent/run`, { method: 'POST', headers: { ...auth, Authorization: 'Bearer demo-reliability' }, body: JSON.stringify({ capability: 'monthly-report', goal: 'x', riskClass: 'contractual', actionMode: 'draft' }) });
    assert.equal(reliabilityRunsReport.status, 403, 'reliability engineer cannot draft contractual reports');
    const blocked = await fetch(`${base}/api/agent/run`, { method: 'POST', headers: auth, body: JSON.stringify({ capability: 'asset-health', goal: 'x', riskClass: 'operational', actionMode: 'control' }) });
    assert.equal(blocked.status, 403);
    const runs = await (await fetch(`${base}/api/runs`, { headers: auth })).json() as { runs: { runId: string }[]; persistence: string };
    assert.equal(runs.runs.length, 2);
    assert.equal(runs.persistence, 'in-memory');
    assert.equal((await app.runtime.record(runs.runs[0]!.runId))?.runId, runs.runs[0]!.runId);
    const audit = await (await fetch(`${base}/api/audit`, { headers: auth })).json() as { chain: { valid: boolean } };
    assert.equal(audit.chain.valid, true);
  } finally { await new Promise<void>((resolve) => server.close(() => resolve())); await app.close(); }
});

test('API serves the synthetic portfolio DTO to scoped principals only', async () => {
  const { composeApplication } = await import('../src/app/compose.ts');
  const { loadConfig } = await import('../src/config.ts');
  const app = await composeApplication(loadConfig({}), { now: () => '2026-09-09T12:00:00Z' });
  const handler = createApiHandler(app.api);
  const server = createServer(async (req, res) => { if (await handler(req, res)) return; res.writeHead(404); res.end(); });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const ok = await fetch(`${base}/api/portfolio`, { headers: { Authorization: 'Bearer demo-finance' } });
    assert.equal(ok.status, 200);
    const dto = await ok.json() as { classification: string; cells: unknown[]; forecastMeta: { confidence: string } };
    assert.equal(dto.classification, 'PUBLIC_SYNTHETIC');
    assert.ok(dto.cells.length > 0);
    const outOfScope = await fetch(`${base}/api/portfolio`, { headers: { Authorization: 'Bearer demo-other-contract' } });
    assert.equal(outOfScope.status, 403);
    const anonymous = await fetch(`${base}/api/portfolio`);
    assert.equal(anonymous.status, 401);
  } finally { await new Promise<void>((resolve) => server.close(() => resolve())); await app.close(); }
});

test('API runs a declared sequence with per-task permission checks and rejects malformed lists', async () => {
  const { composeApplication } = await import('../src/app/compose.ts');
  const { loadConfig } = await import('../src/config.ts');
  const app = await composeApplication(loadConfig({}), { now: () => '2026-09-09T12:00:00Z' });
  const handler = createApiHandler(app.api);
  const server = createServer(async (req, res) => { if (await handler(req, res)) return; res.writeHead(404); res.end(); });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const post = async (token: string, body: unknown) => { const response = await fetch(`${base}/api/agent/sequence`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) }); return { status: response.status, json: await response.json() as Record<string, any> }; };
  try {
    const steps = [
      { capability: 'data-quality', goal: 'quality', riskClass: 'operational', actionMode: 'analyse' },
      { capability: 'maintenance-kpi', goal: 'KPIs', riskClass: 'operational', actionMode: 'analyse' },
      { capability: 'exception-analysis', goal: 'exceptions', riskClass: 'operational', actionMode: 'analyse' },
    ];
    const ok = await post('demo-engineer', { tasks: steps });
    assert.equal(ok.status, 200);
    assert.equal(ok.json.status, 'completed');
    assert.equal(ok.json.runs.length, 3);
    assert.ok(ok.json.runs.every((r: { sequenceId: string; task: { actorId: string } }) => r.sequenceId === ok.json.sequenceId && r.task.actorId === 'demo.engineer'));

    const viewer = await post('demo-viewer', { tasks: steps });
    assert.equal(viewer.status, 403);
    const outOfScope = await post('demo-other-contract', { tasks: steps });
    assert.equal(outOfScope.status, 403);
    const mixed = await post('demo-reliability', { tasks: [steps[0], { capability: 'monthly-report', goal: 'x', riskClass: 'contractual', actionMode: 'draft' }] });
    assert.equal(mixed.status, 403, 'every task in the list is permission-checked before any run starts');
    const runs = await (await fetch(`${base}/api/runs`, { headers: { Authorization: 'Bearer demo-engineer' } })).json() as { runs: unknown[] };
    assert.equal(runs.runs.length, 3, 'a refused sequence never starts a run');

    assert.equal((await post('demo-engineer', { tasks: [] })).status, 400);
    assert.equal((await post('demo-engineer', { tasks: 'maintenance-kpi' })).status, 400);
    assert.equal((await post('demo-engineer', { tasks: [1] })).status, 400);
    assert.equal((await post('demo-engineer', { tasks: Array.from({ length: 9 }, () => steps[0]) })).status, 400);

    const stopped = await post('demo-engineer', { tasks: [steps[0], { capability: 'asset-health', goal: 'x', riskClass: 'operational', actionMode: 'control' }] });
    assert.equal(stopped.status, 422);
    assert.equal(stopped.json.status, 'stopped');
    assert.equal(stopped.json.stoppedAt, 1);
    const audit = await (await fetch(`${base}/api/audit`, { headers: { Authorization: 'Bearer demo-engineer' } })).json() as { chain: { valid: boolean }; events: { action: string }[] };
    assert.equal(audit.chain.valid, true);
    assert.ok(audit.events.some((e) => e.action === 'agent.sequence_stopped'));
  } finally { await new Promise<void>((resolve) => server.close(() => resolve())); await app.close(); }
});

test('API scopes every report package to its contract: listing, reads, transitions, Control Tower and reset by report id', async () => {
  const { composeApplication } = await import('../src/app/compose.ts');
  const { loadConfig } = await import('../src/config.ts');
  const app = await composeApplication(loadConfig({}), { now: () => '2026-09-09T12:00:00Z' });
  const handler = createApiHandler(app.api);
  const server = createServer(async (req, res) => { if (await handler(req, res)) return; res.writeHead(404); res.end(); });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const call = async (method: string, path: string, body: unknown, token: string) => { const response = await fetch(`${base}${path}`, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body === undefined ? undefined : JSON.stringify(body) }); return { status: response.status, json: await response.json() as Record<string, any> }; };
  try {
    const admin = await call('GET', '/api/reports', undefined, 'demo-admin');
    assert.equal(admin.status, 200);
    assert.deepEqual(admin.json.reports.map((r: { reportId: string; isDefault: boolean }) => [r.reportId, r.isDefault]), [['DEMO-2026-08', true], ['DEMO-2026-Q3', false], ['OTHER-2026-08', false]]);
    assert.deepEqual(admin.json.contractIds, ['DEMO-CONTRACT', 'OTHER-CONTRACT']);
    const engineer = await call('GET', '/api/reports', undefined, 'demo-engineer');
    assert.deepEqual(engineer.json.reports.map((r: { reportId: string }) => r.reportId), ['DEMO-2026-08', 'DEMO-2026-Q3']);
    const other = await call('GET', '/api/reports', undefined, 'demo-other-contract');
    assert.deepEqual(other.json.reports.map((r: { reportId: string; status: string }) => [r.reportId, r.status]), [['OTHER-2026-08', 'draft']]);

    // Reads: an explicit report id is scope-checked against its own contract, not the deployment default.
    const ownRead = await call('GET', '/api/report?reportId=OTHER-2026-08', undefined, 'demo-other-contract');
    assert.equal(ownRead.status, 200);
    assert.equal(ownRead.json.report.contractId, 'OTHER-CONTRACT');
    assert.equal(ownRead.json.report.kpis.length, 6);
    assert.equal((await call('GET', '/api/report?reportId=OTHER-2026-08', undefined, 'demo-engineer')).status, 403);
    assert.equal((await call('GET', '/api/report?reportId=DEMO-2026-Q3', undefined, 'demo-other-contract')).status, 403);
    assert.equal((await call('GET', '/api/report?reportId=NOPE', undefined, 'demo-admin')).status, 404);

    // Transitions are per package: submitting the quarterly package leaves the monthly one in draft.
    const submitted = await call('POST', '/api/report/transition', { reportId: 'DEMO-2026-Q3', type: 'submit_for_review' }, 'demo-engineer');
    assert.equal(submitted.status, 200, JSON.stringify(submitted.json));
    assert.equal(submitted.json.report.reportId, 'DEMO-2026-Q3');
    assert.equal(submitted.json.report.status, 'under_review');
    assert.equal((await call('GET', '/api/report', undefined, 'demo-engineer')).json.report.status, 'draft');
    assert.equal((await call('GET', '/api/report?reportId=DEMO-2026-Q3', undefined, 'demo-engineer')).json.report.status, 'under_review');
    assert.equal((await call('POST', '/api/report/transition', { reportId: 'OTHER-2026-08', type: 'submit_for_review' }, 'demo-engineer')).status, 403);
    const otherSubmit = await call('POST', '/api/report/transition', { reportId: 'OTHER-2026-08', type: 'submit_for_review' }, 'demo-other-contract');
    assert.equal(otherSubmit.status, 200, JSON.stringify(otherSubmit.json));

    // Control Tower by report or by contract, scope enforced the same way.
    const quarterly = await call('GET', '/api/control-tower?reportId=DEMO-2026-Q3', undefined, 'demo-engineer');
    assert.equal(quarterly.status, 200);
    assert.equal(quarterly.json.report.reportId, 'DEMO-2026-Q3');
    assert.equal(quarterly.json.report.status, 'under_review');
    assert.equal(quarterly.json.report.periodStart, '2026-07-01T00:00:00Z');
    const byContract = await call('GET', '/api/control-tower?contractId=OTHER-CONTRACT', undefined, 'demo-other-contract');
    assert.equal(byContract.status, 200);
    assert.equal(byContract.json.report.reportId, 'OTHER-2026-08');
    assert.equal(byContract.json.freshness.records, 3);
    assert.equal((await call('GET', '/api/control-tower?contractId=OTHER-CONTRACT', undefined, 'demo-engineer')).status, 403);
    assert.equal((await call('GET', '/api/control-tower?contractId=UNKNOWN', undefined, 'demo-admin')).status, 404);
    const defaultTower = await call('GET', '/api/control-tower', undefined, 'demo-engineer');
    assert.equal(defaultTower.json.report.reportId, 'DEMO-2026-08');

    // Agent runs honour the same boundary through task context.
    const otherRun = await call('POST', '/api/agent/run', { capability: 'maintenance-kpi', goal: 'x', riskClass: 'operational', actionMode: 'analyse', context: { contractId: 'OTHER-CONTRACT' } }, 'demo-other-contract');
    assert.equal(otherRun.status, 200, JSON.stringify(otherRun.json));
    assert.equal(otherRun.json.output.value.contractId, 'OTHER-CONTRACT');
    assert.equal(otherRun.json.output.value.workOrderCount, 3);
    assert.equal((await call('POST', '/api/agent/run', { capability: 'maintenance-kpi', goal: 'x', riskClass: 'operational', actionMode: 'analyse', context: { contractId: 'OTHER-CONTRACT' } }, 'demo-engineer')).status, 403);

    // Reset by report id restores only that package.
    const reset = await call('POST', '/api/report/reset', { reportId: 'DEMO-2026-Q3' }, 'demo-admin');
    assert.equal(reset.status, 200);
    assert.equal(reset.json.report.reportId, 'DEMO-2026-Q3');
    assert.equal(reset.json.audit.fromState, 'under_review');
    assert.equal((await call('GET', '/api/report?reportId=OTHER-2026-08', undefined, 'demo-admin')).json.report.status, 'under_review');
    const audit = await call('GET', '/api/audit', undefined, 'demo-admin');
    assert.equal(audit.json.chain.valid, true);
  } finally { await new Promise<void>((resolve) => server.close(() => resolve())); await app.close(); }
});

test('API serves the GIS view per report within scope and fails closed without a schematic adapter', async () => {
  const { composeApplication } = await import('../src/app/compose.ts');
  const { loadConfig } = await import('../src/config.ts');
  const app = await composeApplication(loadConfig({}), { now: () => '2026-09-09T12:00:00Z' });
  const handler = createApiHandler(app.api);
  const bare = createApiHandler({ ...app.api, gis: undefined });
  const server = createServer(async (req, res) => { if (await ((req.url ?? '').includes('bare=1') ? bare(req, res) : handler(req, res))) return; res.writeHead(404); res.end(); });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const get = async (path: string, token: string) => { const response = await fetch(`${base}${path}`, { headers: { Authorization: `Bearer ${token}` } }); return { status: response.status, json: await response.json() as Record<string, any> }; };
  try {
    const view = await get('/api/gis', 'demo-viewer');
    assert.equal(view.status, 200);
    assert.equal(view.json.provenance.positionsAreCoordinates, false);
    assert.equal(view.json.provenance.reportId, 'DEMO-2026-08');
    assert.equal(view.json.generatedAt, '2026-09-09T12:00:00Z');
    assert.ok(view.json.nodes.every((n: { status: string }) => ['stable', 'watch', 'critical'].includes(n.status)));
    const quarterly = await get('/api/gis?reportId=DEMO-2026-Q3', 'demo-engineer');
    assert.equal(quarterly.json.provenance.reportId, 'DEMO-2026-Q3');
    assert.equal((await get('/api/gis?reportId=OTHER-2026-08', 'demo-engineer')).status, 403);
    assert.equal((await get('/api/gis?reportId=NOPE', 'demo-admin')).status, 404);
    assert.equal((await get('/api/gis?lineId=NOPE', 'demo-admin')).status, 404);
    assert.equal((await get('/api/gis?bare=1', 'demo-admin')).status, 503, 'no schematic adapter: fail closed');
    assert.equal((await fetch(`${base}/api/gis`)).status, 401);
  } finally { await new Promise<void>((resolve) => server.close(() => resolve())); await app.close(); }
});

test('API evaluates the contract digital twin per report within scope', async () => {
  const { composeApplication } = await import('../src/app/compose.ts');
  const { loadConfig } = await import('../src/config.ts');
  const app = await composeApplication(loadConfig({}), { now: () => '2026-09-12T12:00:00Z' });
  const handler = createApiHandler(app.api);
  const server = createServer(async (req, res) => { if (await handler(req, res)) return; res.writeHead(404); res.end(); });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const get = async (path: string, token: string) => { const response = await fetch(`${base}${path}`, { headers: { Authorization: `Bearer ${token}` } }); return { status: response.status, json: await response.json() as Record<string, any> }; };
  try {
    const twin = await get('/api/contract-twin', 'demo-viewer');
    assert.equal(twin.status, 200);
    assert.equal(twin.json.contractual, false);
    assert.equal(twin.json.period.reportId, 'DEMO-2026-08');
    assert.equal(twin.json.evaluatedAt, '2026-09-12T12:00:00Z');
    assert.equal(twin.json.reportingDuties.find((d: { dutyId: string }) => d.dutyId === 'DUTY-MONTHLY').status, 'overdue', 'the monthly package is still draft two days after its demo due date');
    assert.ok(twin.json.obligations.every((o: { status: string }) => ['met', 'breached', 'not_decision_grade', 'unavailable', 'not_effective', 'not_evaluated'].includes(o.status)));
    const quarterly = await get('/api/contract-twin?reportId=DEMO-2026-Q3', 'demo-engineer');
    assert.equal(quarterly.json.period.cadence, 'quarterly');
    assert.equal(quarterly.json.reportingDuties.find((d: { dutyId: string }) => d.dutyId === 'DUTY-QUARTERLY').reportId, 'DEMO-2026-Q3');
    assert.equal((await get('/api/contract-twin?reportId=OTHER-2026-08', 'demo-other-contract')).status, 404, 'no twin is published for the second demo contract');
    assert.equal((await get('/api/contract-twin?reportId=OTHER-2026-08', 'demo-engineer')).status, 403);
    assert.equal((await fetch(`${base}/api/contract-twin`)).status, 401);
  } finally { await new Promise<void>((resolve) => server.close(() => resolve())); await app.close(); }
});

test('API review workflow: comment sheet, disagreement positions, named resolution, and approval held while a disagreement is open', async () => {
  const { composeApplication } = await import('../src/app/compose.ts');
  const { loadConfig } = await import('../src/config.ts');
  const app = await composeApplication(loadConfig({}), { now: () => '2026-09-09T12:00:00Z' });
  const handler = createApiHandler(app.api);
  const server = createServer(async (req, res) => { if (await handler(req, res)) return; res.writeHead(404); res.end(); });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const call = async (method: string, path: string, body: unknown, token: string) => { const response = await fetch(`${base}${path}`, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body === undefined ? undefined : JSON.stringify(body) }); return { status: response.status, json: await response.json() as Record<string, any> }; };
  try {
    // Comment sheet: the owner asks, the contractor answers, the sheet is scoped to the package's contract.
    const comment = await call('POST', '/api/review/comment', { subject: { type: 'kpi', id: 'mttr' }, text: 'Confirm the repair clock for WO-1003.' }, 'demo-contract');
    assert.equal(comment.status, 200, JSON.stringify(comment.json));
    assert.equal(comment.json.record.actor.party, 'owner');
    assert.equal(comment.json.record.commentId, 'CMT-DEMO-2026-08-001');
    assert.equal((await call('POST', '/api/review/comment', { subject: { type: 'kpi', id: 'mttr' }, text: 'x' }, 'demo-viewer')).status, 403);
    assert.equal((await call('POST', '/api/review/comment', { subject: { type: 'kpi', id: 'mttr' }, text: 'x' }, 'demo-other-contract')).status, 403);
    assert.equal((await call('POST', '/api/review/comment', { subject: { type: 'kpi', id: 'mttr' }, text: 'x' }, 'demo-admin')).status, 400, 'an administrator must declare the party');
    assert.equal((await call('POST', '/api/review/comment', { subject: { type: 'nope', id: 'x' }, text: 'x' }, 'demo-engineer')).status, 400);
    const responded = await call('POST', '/api/review/comment/transition', { commentId: 'CMT-DEMO-2026-08-001', type: 'respond', text: 'Clock starts at the Maximo reported time.' }, 'demo-engineer');
    assert.equal(responded.json.record.status, 'responded');
    assert.equal(responded.json.record.responses[0].actor.party, 'contractor');

    // Disagreement raised by the contractor with evidence; the package can be submitted but not approved while it is open.
    const raised = await call('POST', '/api/review/disagreement', { subject: { type: 'kpi', id: 'mttr' }, summary: 'MTTR includes an owner-caused access delay.', text: 'WO-1004 waited for track access.', evidence: [{ sourceSystem: 'maximo', entityType: 'work-order', entityId: 'WO-1004', observedAt: '2026-08-25T06:00:00Z' }] }, 'demo-engineer');
    assert.equal(raised.status, 200, JSON.stringify(raised.json));
    const id = raised.json.record.disagreementId as string;
    assert.equal(id, 'DSG-DEMO-2026-08-001');
    assert.equal(raised.json.record.status, 'raised');
    assert.ok(raised.json.record.ledgerId, 'raising writes a ledger record');
    assert.equal((await call('POST', '/api/review/disagreement', { subject: { type: 'kpi', id: 'mttr' }, summary: 's', text: 't', evidence: [{ sourceSystem: 'facebook', entityType: 'x', entityId: 'y', observedAt: '2026-08-25T06:00:00Z' }] }, 'demo-engineer')).status, 400);
    const review = await call('GET', '/api/review', undefined, 'demo-viewer');
    assert.equal(review.json.comments.length, 1);
    assert.equal(review.json.disagreements.length, 1);
    assert.equal(review.json.approvalBlockers.length, 1);
    const report = await call('GET', '/api/report', undefined, 'demo-viewer');
    assert.ok(report.json.readiness.blockers.some((b: string) => b.includes(id)));

    assert.equal((await call('POST', '/api/report/transition', { type: 'submit_for_review' }, 'demo-engineer')).status, 200);
    const held = await call('POST', '/api/report/transition', { type: 'approve', note: 'Reviewed.' }, 'demo-approver');
    assert.equal(held.status, 409);
    assert.ok(held.json.blockers[0].includes(id));
    assert.equal((await call('GET', '/api/report', undefined, 'demo-viewer')).json.report.status, 'under_review', 'the refused approval did not move the package');

    // Resolution needs both positions and the review.resolve permission; a contractor cannot resolve.
    const tooEarly = await call('POST', '/api/review/disagreement/transition', { disagreementId: id, type: 'resolve', outcome: 'agreed_compromise', text: 'x' }, 'demo-approver');
    assert.equal(tooEarly.status, 409);
    assert.equal((await call('POST', '/api/review/disagreement/transition', { disagreementId: id, type: 'resolve', outcome: 'agreed_compromise', text: 'x' }, 'demo-engineer')).status, 403);
    const ownerPosition = await call('POST', '/api/review/disagreement/transition', { disagreementId: id, type: 'record_position', text: 'Access was granted inside the contractual window.' }, 'demo-reliability');
    assert.equal(ownerPosition.status, 200, JSON.stringify(ownerPosition.json));
    assert.equal(ownerPosition.json.record.status, 'positions_recorded');
    const resolved = await call('POST', '/api/review/disagreement/transition', { disagreementId: id, type: 'resolve', outcome: 'agreed_compromise', text: 'Exclude 90 minutes of access delay; the remainder stands.' }, 'demo-approver');
    assert.equal(resolved.status, 200, JSON.stringify(resolved.json));
    assert.equal(resolved.json.record.status, 'resolved');
    assert.equal(resolved.json.record.resolution.actor.principalId, 'demo.approver');

    const approved = await call('POST', '/api/report/transition', { type: 'approve', note: 'Reviewed after resolution.' }, 'demo-approver');
    assert.equal(approved.status, 200, JSON.stringify(approved.json));
    assert.equal(approved.json.report.status, 'approved');

    const ledger = await call('GET', `/api/ledger?subjectType=disagreement&subjectId=${id}`, undefined, 'demo-admin');
    assert.deepEqual(ledger.json.records.map((r: { kind: string }) => r.kind), ['disagreement', 'resolution']);
    assert.equal(ledger.json.records[1].follows, ledger.json.records[0].ledgerId);
    const audit = await call('GET', '/api/audit', undefined, 'demo-admin');
    assert.equal(audit.json.chain.valid, true);
    const actions = audit.json.events.map((e: { action: string }) => e.action);
    for (const expected of ['review.comment_created', 'review.comment_responded', 'disagreement.raised', 'report.transition_refused', 'disagreement.transition_refused', 'disagreement.position_recorded', 'disagreement.resolved', 'report.approved']) assert.ok(actions.includes(expected), expected);
    assert.equal((await call('GET', '/api/review?reportId=OTHER-2026-08', undefined, 'demo-engineer')).status, 403);
  } finally { await new Promise<void>((resolve) => server.close(() => resolve())); await app.close(); }
});

test('API knowledge retrieval lists and searches within the deployment classification and contract scope', async () => {
  const { composeApplication } = await import('../src/app/compose.ts');
  const { loadConfig } = await import('../src/config.ts');
  const app = await composeApplication(loadConfig({}), { now: () => '2026-09-09T12:00:00Z' });
  const handler = createApiHandler(app.api);
  const server = createServer(async (req, res) => { if (await handler(req, res)) return; res.writeHead(404); res.end(); });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const get = async (path: string, token: string) => { const response = await fetch(`${base}${path}`, { headers: { Authorization: `Bearer ${token}` } }); return { status: response.status, json: await response.json() as Record<string, any> }; };
  try {
    const list = await get('/api/knowledge', 'demo-viewer');
    assert.equal(list.status, 200);
    assert.equal(list.json.classification, 'synthetic');
    assert.deepEqual(list.json.documents.map((d: { documentId: string }) => d.documentId), ['KB-DEMO-CONTRACT-NOTES', 'KB-DEMO-KPI-GUIDE', 'KB-DEMO-REVIEW-PROCEDURE']);
    const hits = await get('/api/knowledge?query=MTTR%20repair%20clock&limit=2', 'demo-viewer');
    assert.equal(hits.json.hits.length, 2);
    assert.equal(hits.json.hits[0].evidence.entityId, 'KB-DEMO-KPI-GUIDE/P1');
    const scoped = await get('/api/knowledge?query=clause%2012.2&contractId=DEMO-CONTRACT', 'demo-engineer');
    assert.equal(scoped.json.hits[0].documentId, 'KB-DEMO-CONTRACT-NOTES');
    assert.equal((await get('/api/knowledge?query=clause&contractId=DEMO-CONTRACT', 'demo-other-contract')).status, 403);
    assert.equal((await get('/api/knowledge?query=x&limit=99', 'demo-viewer')).status, 400);
    assert.equal((await fetch(`${base}/api/knowledge`)).status, 401);
  } finally { await new Promise<void>((resolve) => server.close(() => resolve())); await app.close(); }
});

test('API serves the synthetic platform workflow read-only and fails closed without it', async () => {
  const { composeApplication } = await import('../src/app/compose.ts');
  const { loadConfig } = await import('../src/config.ts');
  const app = await composeApplication(loadConfig({ RAILMIND_DOMAIN_VERTEX_URL: 'https://vertex.example.test' }), { now: () => '2026-09-09T12:00:00Z' });
  const handler = createApiHandler(app.api);
  const server = createServer(async (req, res) => { if (await handler(req, res)) return; res.writeHead(404); res.end(); });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const get = async (path: string, token: string | null = 'demo-viewer') => {
    const response = await fetch(`${base}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    return { status: response.status, json: await response.json() as Record<string, any> };
  };
  try {
    const ledgerBefore = (await app.api.ledger?.all())?.length ?? 0;
    const ok = await get('/api/platform/workflow-demo');
    assert.equal(ok.status, 200);
    assert.equal(ok.json.synthetic, true);
    assert.equal(ok.json.trace.decisionGrade, true);
    assert.equal(ok.json.trace.figures.length, 2);
    const links = Object.values(ok.json.links as Record<string, { domain: string; status: string; href: string | null }>);
    assert.ok(links.some((l) => l.domain === 'vertex' && l.status === 'available' && l.href?.startsWith('https://vertex.example.test/submissions/')));
    assert.ok(links.filter((l) => l.domain !== 'vertex').every((l) => l.status === 'not_configured' && l.href === null));
    const shell = await get('/api/platform/shell?lang=en');
    assert.equal(shell.status, 200);
    assert.deepEqual(shell.json.domains.map((d: { domain: string; configured: boolean }) => [d.domain, d.configured]), [['vertex', true], ['mutabasir', false], ['execflow', false]]);
    assert.equal(shell.json.domains[0].home.href, 'https://vertex.example.test/dashboard?rm_lang=en');
    assert.equal((await get('/api/platform/shell', null)).status, 401);
    const conditional = await get('/api/platform/workflow-demo?vertexApproval=conditional');
    assert.equal(conditional.json.trace.decisionGrade, false);
    assert.equal((await get('/api/platform/workflow-demo?vertexApproval=maybe')).status, 400);
    assert.equal((await get('/api/platform/workflow-demo', null)).status, 401);
    assert.equal((await app.api.ledger?.all())?.length ?? 0, ledgerBefore, 'the demo never writes to the deployment ledger');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  assert.throws(() => loadConfig({ RAILMIND_DOMAIN_EXECFLOW_URL: 'http://execflow.example.test' }), /https/);

  const { call, close } = await startApi();
  try {
    assert.equal((await call('GET', '/api/platform/workflow-demo')).status, 503);
  } finally {
    await close();
  }
});
