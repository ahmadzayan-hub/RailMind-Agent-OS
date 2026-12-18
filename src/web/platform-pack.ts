import { runPlatformDemoWorkflow, type PlatformWorkflowOptions, type PlatformWorkflowResult } from '../platform/demo-workflow.ts';
import { deepLinksForTrace, domainDirectory, type DeepLink, type DomainEntry } from '../platform/shell.ts';

/**
 * Static decision-trace pack for the browser preview: the Phase C synthetic
 * workflow run in its three variants. Generated at build time from the same
 * code the API serves; `npm run check:web-data` fails when the committed file drifts.
 *
 * The public pack carries no domain base URLs: every deep link is reported as
 * not configured. Real links come from the API of a deployment that sets them.
 */
export type PackVariant = PlatformWorkflowResult & { links: Record<string, DeepLink> };

export interface PlatformPack {
  domains: DomainEntry[];
  variants: {
    approved: PackVariant;
    conditional: PackVariant;
    changeEvidence: PackVariant;
  };
}

async function variant(options: PlatformWorkflowOptions = {}): Promise<PackVariant> {
  const result = await runPlatformDemoWorkflow(options);
  return { ...result, links: deepLinksForTrace(result.trace.root, {}) };
}

export async function buildPlatformPack(): Promise<PlatformPack> {
  return {
    domains: domainDirectory({}),
    variants: {
      approved: await variant(),
      conditional: await variant({ vertexApproval: 'conditional' }),
      changeEvidence: await variant({ changeEvidenceAfterApproval: true }),
    },
  };
}

export function renderPlatformPackModule(pack: PlatformPack): string {
  return [
    '// GENERATED FILE. Do not edit by hand.',
    '// Source: src/web/platform-pack.ts via `npm run build:web-data`. Verified by `npm run check:web-data`.',
    '// Synthetic cross-domain workflow (ADR-004 Phase C). Every value is invented; the KPI definition is demo_only.',
    `export const PLATFORM_PACK = ${JSON.stringify(pack, null, 2)};`,
    '',
  ].join('\n');
}
