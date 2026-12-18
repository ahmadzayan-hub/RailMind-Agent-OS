import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deepLinkFor, deepLinksForTrace, domainDirectory, normaliseBaseUrl, normaliseBases } from '../src/platform/shell.ts';
import { runPlatformDemoWorkflow } from '../src/platform/demo-workflow.ts';
import { refKey } from '../src/platform/contract.ts';

const BASES = normaliseBases({ vertex: 'https://vertex.example.test/', mutabasir: 'https://mutabasir.example.test', execflow: 'http://localhost:5173/app/' });

test('base URLs are normalised and unsafe ones are refused', () => {
  assert.equal(BASES.vertex, 'https://vertex.example.test');
  assert.equal(BASES.execflow, 'http://localhost:5173/app');
  assert.throws(() => normaliseBaseUrl('vertex', 'http://vertex.example.test'), /https/);
  assert.throws(() => normaliseBaseUrl('vertex', 'javascript:alert(1)'), /https/);
  assert.throws(() => normaliseBaseUrl('vertex', 'https://user:pw@vertex.example.test'), /credentials/);
  assert.throws(() => normaliseBaseUrl('vertex', 'https://vertex.example.test/?x=1'), /query/);
  assert.throws(() => normaliseBaseUrl('vertex', 'not a url'), /valid URL/);
  assert.deepEqual(normaliseBases({ vertex: '  ', mutabasir: undefined }), {});
});

test('the domain directory links home only where a base URL is configured', () => {
  const none = domainDirectory({});
  assert.deepEqual(none.map((d) => d.domain), ['vertex', 'mutabasir', 'execflow']);
  assert.ok(none.every((d) => !d.configured && d.home.status === 'not_configured' && d.home.href === null));
  const some = domainDirectory({ vertex: BASES.vertex as string }, 'en');
  assert.equal(some[0]?.home.href, 'https://vertex.example.test/dashboard?rm_lang=en');
  assert.equal(some[1]?.home.status, 'not_configured');
});

test('every domain node of the demo trace gets a deep link; source records and RailMind records do not', async () => {
  const result = await runPlatformDemoWorkflow();
  const links = deepLinksForTrace(result.trace.root, BASES);
  const values = Object.values(links);
  assert.ok(values.every((l) => l.status === 'available' && l.href !== null));
  assert.deepEqual([...new Set(values.map((l) => l.domain))].sort(), ['execflow', 'mutabasir', 'vertex']);
  assert.ok(!Object.keys(links).some((k) => k.startsWith('maximo') || k.startsWith('railmind')));

  const finding = values.find((l) => l.domain === 'vertex');
  assert.equal(finding?.precision, 'entity');
  assert.match(finding?.href ?? '', /^https:\/\/vertex\.example\.test\/submissions\/DEMO-SUBMISSION-2026-08\?focus=vertex-local-finding-1&rm_entity=fnd_/);
  assert.match(finding?.note ?? '', /highlights the finding/);

  const decision = values.find((l) => l.domain === 'execflow');
  assert.equal(decision?.precision, 'entity');
  assert.match(decision?.href ?? '', /^http:\/\/localhost:5173\/app\/#\/commitments\?focus=c0ffee00-0000-4000-8000-000000000001&rm_entity=dec_/);
  assert.match(decision?.note ?? '', /browser/);

  const evidence = values.find((l) => l.domain === 'mutabasir');
  assert.equal(evidence?.precision, 'entity');
  assert.match(evidence?.href ?? '', /^https:\/\/mutabasir\.example\.test\/evidence\/ev_[0-9A-Z]{26}\?rm_entity=ev_/);
  assert.match(evidence?.note ?? '', /browser/);
  const other = deepLinkFor({ sourceSystem: 'mutabasir', entityType: 'document', entityId: 'doc_1', observedAt: '2026-09-01T00:00:00Z' }, undefined, BASES);
  assert.equal(other?.precision, 'view');
  assert.match(other?.href ?? '', /\/projects\?/);
});

test('without configured bases every link is reported, never invented', async () => {
  const result = await runPlatformDemoWorkflow();
  const links = Object.values(deepLinksForTrace(result.trace.root, {}));
  assert.ok(links.length >= 3);
  assert.ok(links.every((l) => l.status === 'not_configured' && l.href === null));
});

test('an ExecFlow decision without its record id links to the register, not a record', () => {
  const ref = { sourceSystem: 'execflow' as const, entityType: 'decision', entityId: 'dec_01', observedAt: '2026-09-01T00:00:00Z' };
  const link = deepLinkFor(ref, undefined, BASES);
  assert.equal(link?.precision, 'view');
  assert.ok(!link?.href?.includes('focus='));
  assert.equal(deepLinkFor(ref, { entityType: 'commitment', id: 'bad id' }, BASES)?.precision, 'view');
});

test('unsafe entity ids never become links', () => {
  const ref = { sourceSystem: 'vertex' as const, entityType: 'finding', entityId: 'fnd_x"><script>', observedAt: '2026-09-01T00:00:00Z' };
  assert.equal(deepLinkFor(ref, undefined, BASES), null);
  const ok = { ...ref, entityId: 'fnd_01' };
  assert.equal(deepLinkFor(ok, { entityType: 'submission', id: '../../admin' }, BASES)?.precision, 'view');
  const unsafeRecord = deepLinkFor(ok, { entityType: 'submission', id: 'SUB-1', record: 'f1"><x' }, BASES);
  assert.equal(unsafeRecord?.precision, 'entity');
  assert.doesNotMatch(unsafeRecord?.href ?? '', /focus=/);
  assert.equal(refKey(ok).includes('fnd_01'), true);
});
