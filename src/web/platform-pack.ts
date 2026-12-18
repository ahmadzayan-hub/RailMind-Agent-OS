import { runPlatformDemoWorkflow, type PlatformWorkflowResult } from '../platform/demo-workflow.ts';

/**
 * Static decision-trace pack for the browser preview: the Phase C synthetic
 * workflow run in its three variants. Generated at build time from the same
 * code the API serves; `npm run check:web-data` fails when the committed file drifts.
 */
export interface PlatformPack {
  variants: {
    approved: PlatformWorkflowResult;
    conditional: PlatformWorkflowResult;
    changeEvidence: PlatformWorkflowResult;
  };
}

export async function buildPlatformPack(): Promise<PlatformPack> {
  return {
    variants: {
      approved: await runPlatformDemoWorkflow(),
      conditional: await runPlatformDemoWorkflow({ vertexApproval: 'conditional' }),
      changeEvidence: await runPlatformDemoWorkflow({ changeEvidenceAfterApproval: true }),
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
