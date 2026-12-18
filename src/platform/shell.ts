import type { EvidenceRef } from '../agent-os/contracts.ts';
import type { LocalizedText } from './contract.ts';
import { refKey } from './contract.ts';

/**
 * Platform shell (ADR-004 Phase D): one entry point that links to each domain
 * by deep link. RailMind never embeds, proxies or writes to another domain; it
 * only builds links. A domain without a configured base URL has no link.
 *
 * Routes below are the routes each repository serves today, read from source:
 * - VERTEX (React Router, BrowserRouter): /dashboard, /submissions/:id, /submissions/:id?focus=<finding id>, /kpi, /obligations
 * - Mutabasir (Next.js app router): /projects, /projects/[id], /evidence/[evidence_id] (resolves to the project)
 * - ExecFlow (hash views): #/portfolio, #/commitments, and #/commitments?focus=<record id> for one record
 *
 * Every link carries focus parameters (`rm_entity`, `rm_ref`, `rm_lang`). All three
 * domains read them; VERTEX and ExecFlow also read their own `focus`.
 */

export type ShellDomain = 'vertex' | 'mutabasir' | 'execflow';
export const SHELL_DOMAINS: readonly ShellDomain[] = ['vertex', 'mutabasir', 'execflow'];

export type DomainBases = Readonly<Partial<Record<ShellDomain, string>>>;

/** `entity`: the page shows the record itself. `view`: the page that lists such records. */
export type LinkPrecision = 'entity' | 'view';
export type LinkStatus = 'available' | 'not_configured';

export interface DeepLink {
  domain: ShellDomain;
  status: LinkStatus;
  href: string | null;
  precision: LinkPrecision | null;
  /** Why the link is coarse or missing; English, translated by the client when known. */
  note?: string;
}

export interface DomainEntry {
  domain: ShellDomain;
  name: LocalizedText;
  role: LocalizedText;
  configured: boolean;
  home: DeepLink;
}

/** The native key a domain uses for a platform entity, when it differs from the platform id. */
export interface NativeKey {
  entityType: string;
  id: string;
  /** A record inside that entity to highlight, sent as `focus` (a VERTEX finding inside its submission). */
  record?: string;
}

const NAMES: Record<ShellDomain, { name: LocalizedText; role: LocalizedText; home: string }> = {
  vertex: { name: { ar: 'VERTEX', en: 'VERTEX' }, role: { ar: 'امتثال التقديمات للعقد', en: 'Submission compliance' }, home: '/dashboard' },
  mutabasir: { name: { ar: 'متبصّر', en: 'Mutabasir' }, role: { ar: 'استخراج الأدلة من المستندات', en: 'Document evidence' }, home: '/projects' },
  execflow: { name: { ar: 'ExecFlow', en: 'ExecFlow' }, role: { ar: 'القرارات والالتزامات', en: 'Decisions and commitments' }, home: '/#/portfolio' },
};

const SAFE_ID = /^[A-Za-z0-9._:-]{1,128}$/;
/** EvidenceObject contract pattern (Mutabasir docs/contracts/evidence-object.schema.json). */
const EVIDENCE_ID = /^ev_[0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{26}$/;

/**
 * Validates a configured base URL. Allows https, or http on a loopback host for
 * local development. Rejects credentials, query strings and fragments.
 * Returns the normalised base without a trailing slash, or throws.
 */
export function normaliseBaseUrl(domain: ShellDomain, raw: string): string {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`Base URL for ${domain} is not a valid URL.`);
  }
  const loopback = url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]';
  if (!(url.protocol === 'https:' || (url.protocol === 'http:' && loopback))) throw new Error(`Base URL for ${domain} must use https (http is allowed on localhost only).`);
  if (url.username || url.password) throw new Error(`Base URL for ${domain} must not carry credentials.`);
  if (url.search || url.hash) throw new Error(`Base URL for ${domain} must not carry a query string or fragment.`);
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}`;
}

export function normaliseBases(raw: Readonly<Partial<Record<ShellDomain, string | null | undefined>>>): DomainBases {
  const out: Partial<Record<ShellDomain, string>> = {};
  for (const domain of SHELL_DOMAINS) {
    const value = raw[domain]?.trim();
    if (value) out[domain] = normaliseBaseUrl(domain, value);
  }
  return out;
}

interface Focus {
  /** The domain's own record id, sent as `focus` (ExecFlow commitment, VERTEX finding). */
  record?: string;
  entity?: string;
  ref?: EvidenceRef;
  lang?: 'ar' | 'en';
}

function focusParams(focus: Focus): string {
  const params = new URLSearchParams();
  if (focus.record) params.set('focus', focus.record);
  if (focus.entity) params.set('rm_entity', focus.entity);
  if (focus.ref) params.set('rm_ref', refKey(focus.ref));
  params.set('rm_lang', focus.lang ?? 'ar');
  return params.toString();
}

function build(domain: ShellDomain, bases: DomainBases, route: string, precision: LinkPrecision, focus: Focus, note?: string): DeepLink {
  const base = bases[domain];
  if (!base) return { domain, status: 'not_configured', href: null, precision: null, note: `No base URL is configured for ${domain}.` };
  const query = focusParams(focus);
  // On a hash route the parameters land inside the fragment; ExecFlow reads the view name before "?" and ignores the rest.
  const href = `${base}${route}?${query}`;
  return { domain, status: 'available', href, precision, ...(note ? { note } : {}) };
}

export function domainDirectory(bases: DomainBases, lang: 'ar' | 'en' = 'ar'): DomainEntry[] {
  return SHELL_DOMAINS.map((domain) => ({
    domain,
    name: NAMES[domain].name,
    role: NAMES[domain].role,
    configured: Boolean(bases[domain]),
    home: build(domain, bases, NAMES[domain].home, 'view', { lang }),
  }));
}

/**
 * The deep link for one platform entity in the domain that owns it. Returns
 * null for RailMind's own records and for source-system records (Maximo and
 * finance), which RailMind shows itself and never links out to.
 */
export function deepLinkFor(ref: EvidenceRef, native: NativeKey | undefined, bases: DomainBases, lang: 'ar' | 'en' = 'ar'): DeepLink | null {
  const focus: Focus = { entity: ref.entityId, ref, lang };
  if (!SAFE_ID.test(ref.entityId)) return null;
  switch (ref.sourceSystem) {
    case 'vertex': {
      if (native?.entityType === 'submission' && SAFE_ID.test(native.id)) {
        const record = native.record && SAFE_ID.test(native.record) ? native.record : undefined;
        return record
          ? build('vertex', bases, `/submissions/${encodeURIComponent(native.id)}`, 'entity', { ...focus, record }, 'Opens the submission and highlights the finding.')
          : build('vertex', bases, `/submissions/${encodeURIComponent(native.id)}`, 'entity', focus, 'Opens the submission that carries the finding; the VERTEX finding id is not known.');
      }
      if (ref.entityType === 'approval') return build('vertex', bases, '/dashboard', 'view', focus, 'VERTEX has no route for a single approval.');
      return build('vertex', bases, '/dashboard', 'view', focus);
    }
    case 'mutabasir':
      // Mutabasir resolves the evidence id to its project (/evidence/[evidence_id]); EvidenceObject carries no project id.
      if (ref.entityType === 'evidence_object' && EVIDENCE_ID.test(ref.entityId)) {
        return build('mutabasir', bases, `/evidence/${encodeURIComponent(ref.entityId)}`, 'entity', focus, 'Opens the project and highlights the fact, in the browser that holds the evidence; Mutabasir keeps evidence in browser storage for now.');
      }
      return build('mutabasir', bases, '/projects', 'view', focus, 'Not a Mutabasir evidence id, so the link opens the project list.');
    case 'execflow':
      if (ref.entityType === 'decision' && native?.entityType === 'commitment' && SAFE_ID.test(native.id)) {
        return build('execflow', bases, '/#/commitments', 'entity', { ...focus, record: native.id }, 'Opens the record only on the browser that holds the ExecFlow register.');
      }
      if (ref.entityType === 'decision') return build('execflow', bases, '/#/commitments', 'view', focus, 'ExecFlow has view routes only; the link opens the commitments register.');
      return build('execflow', bases, '/#/portfolio', 'view', focus, 'ExecFlow has view routes only.');
    default:
      return null;
  }
}

export interface LinkedNode {
  ref: EvidenceRef;
  native?: NativeKey;
  children: readonly LinkedNode[];
}

/** Deep links for every node of a trace, keyed by `refKey`. Nodes RailMind shows itself are absent. */
export function deepLinksForTrace(root: LinkedNode, bases: DomainBases, lang: 'ar' | 'en' = 'ar'): Record<string, DeepLink> {
  const out: Record<string, DeepLink> = {};
  const visit = (node: LinkedNode): void => {
    const link = deepLinkFor(node.ref, node.native, bases, lang);
    if (link) out[refKey(node.ref)] = link;
    node.children.forEach(visit);
  };
  visit(root);
  return out;
}
