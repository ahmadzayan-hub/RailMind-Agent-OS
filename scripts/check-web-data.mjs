import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildDemoPack, renderDemoPackModule } from '../src/web/demo-pack.ts';
import { buildGisPack, renderGisPackModule } from '../src/web/gis-pack.ts';
import { buildContractTwinPack, renderContractTwinPackModule } from '../src/web/contract-twin-pack.ts';
import { buildPlatformPack, renderPlatformPackModule } from '../src/web/platform-pack.ts';

const target = new URL('../web/data/demo-pack.js', import.meta.url);
const committed = readFileSync(target, 'utf8');
const pack = await buildDemoPack();
assert.equal(committed, renderDemoPackModule(pack), 'web/data/demo-pack.js has drifted from the Control Tower service. Run `npm run build:web-data` and commit the result.');

assert.equal(pack.provenance.synthetic, true);
assert.equal(pack.provenance.mode, 'synthetic');
assert.equal(pack.kpis.length, 6);
assert.ok(pack.timeline.length >= 2, 'Timeline must contain at least one event and the period close.');
const close = pack.timeline[pack.timeline.length - 1];
for (const kpi of pack.kpis) {
  const replayed = close.kpis.find((item) => item.id === kpi.id);
  assert.ok(replayed, `Timeline close is missing KPI ${kpi.id}.`);
  assert.equal(replayed.value, kpi.value, `Timeline close value for ${kpi.id} must equal the report value.`);
  assert.equal(replayed.status, kpi.status, `Timeline close status for ${kpi.id} must equal the report status.`);
  assert.ok(['READY', 'PROVISIONAL', 'BLOCKED'].includes(kpi.readiness.state), `KPI ${kpi.id} must carry readiness.`);
}
for (const exception of pack.exceptions) {
  assert.ok(exception.kind === 'readiness' || pack.kpis.some((kpi) => kpi.id === exception.kpiId), `Exception ${exception.id} must map to a KPI.`);
  assert.ok(exception.evidence.length > 0, `Exception ${exception.id} must carry evidence.`);
}
const gisTarget = new URL('../web/data/gis-pack.js', import.meta.url);
const gis = await buildGisPack();
assert.equal(readFileSync(gisTarget, 'utf8'), renderGisPackModule(gis), 'web/data/gis-pack.js has drifted from the GIS service. Run `npm run build:web-data` and commit the result.');
assert.equal(gis.provenance.positionsAreCoordinates, false);
assert.equal(gis.provenance.schematic.kind, 'synthetic_schematic');
assert.equal(gis.provenance.reportId, pack.report.reportId);
for (const node of gis.nodes) {
  assert.ok(['stable', 'watch', 'critical'].includes(node.status), `GIS node ${node.nodeId} must carry a status.`);
  if (node.kind === 'asset') assert.ok(pack.assets.some((a) => a.assetId === node.refs.assetIds[0]), `GIS asset node ${node.nodeId} must point at a pack asset.`);
  if (node.kind === 'work-order') assert.ok(pack.workOrders.some((w) => w.workOrderId === node.refs.workOrderId), `GIS work-order node ${node.nodeId} must point at a pack work order.`);
  if (node.kind === 'train') assert.equal(node.simulated, true, 'train markers are simulated');
}
const twinTarget = new URL('../web/data/contract-twin-pack.js', import.meta.url);
const twin = await buildContractTwinPack();
assert.equal(readFileSync(twinTarget, 'utf8'), renderContractTwinPackModule(twin), 'web/data/contract-twin-pack.js has drifted from the contract twin service. Run `npm run build:web-data` and commit the result.');
assert.equal(twin.approvalStatus, 'demo_only');
assert.equal(twin.contractual, false, 'the demo twin must never be contractual');
assert.equal(twin.period.reportId, pack.report.reportId);
for (const obligation of twin.obligations) {
  if (obligation.kind === 'kpi' && obligation.status !== 'not_effective') for (const k of obligation.kpis) assert.ok(k.status === 'unavailable' || pack.kpis.some((kpi) => kpi.id === k.kpiId && kpi.value === k.value), `Twin obligation ${obligation.obligationId} must cite the pack value of ${k.kpiId}.`);
}
const platformTarget = new URL('../web/data/platform-pack.js', import.meta.url);
const platform = await buildPlatformPack();
assert.equal(readFileSync(platformTarget, 'utf8'), renderPlatformPackModule(platform), 'web/data/platform-pack.js has drifted from the platform workflow. Run `npm run build:web-data` and commit the result.');
const { approved, conditional, changeEvidence } = platform.variants;
assert.ok(JSON.stringify(platform).match(/https?:\/\//) === null, 'the public platform pack must not carry any domain URL');
assert.ok(Object.values(approved.links).length >= 3 && Object.values(approved.links).every((l) => l.status === 'not_configured'), 'public pack links must report not_configured');
assert.equal(approved.synthetic, true);
assert.equal(approved.trace.decisionGrade, true, 'the approved variant must be decision-grade');
assert.equal(conditional.trace.decisionGrade, false, 'a conditional approval is not approval');
assert.equal(changeEvidence.trace.decisionGrade, false, 'changed evidence drops the approval');
const availability = pack.kpis.find((k) => k.id === 'availability');
assert.ok(approved.trace.figures.some((f) => f.figure.value === availability.value && f.opensSource), 'the trace must cite the pack availability value and open its source');
for (const f of approved.trace.figures) assert.ok(f.opensSource, `figure ${f.entity} must open a source`);
console.log('PASS: web data packs match the Control Tower, GIS, contract twin and platform workflow services.');
