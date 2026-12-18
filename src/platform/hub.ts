import type { EvidenceRef } from '../agent-os/contracts.ts';
import type { AuditLog } from '../audit/log.ts';
import type { DecisionLedger } from '../ledger/contracts.ts';
import type { NativeKey } from './shell.ts';
import {
  EVENT_PRODUCERS,
  evidenceFingerprint,
  PLATFORM_CONTRACT_VERSION,
  classificationRank,
  highestClassification,
  isPlatformDomain,
  isPlatformId,
  platformId,
  refKey,
} from './contract.ts';
import type {
  AnyDomainEvent,
  ApprovalRecord,
  DomainEvent,
  EvidenceObject,
  ExceptionRaisedPayload,
  Figure,
  FindingRecordedPayload,
  KpiObservedPayload,
  LocalizedText,
  PlatformClassification,
  PlatformDomain,
} from './contract.ts';

/**
 * Platform hub: RailMind's side of the Platform Contract.
 *
 * Validates inbound domain events, keeps an index of every platform record so
 * any evidence reference can be resolved, raises cross-domain exceptions from
 * approved findings, links decisions into the append-only ledger, and traces a
 * decision back to the source of every figure it relies on.
 */

export interface IndexedEntity {
  ref: EvidenceRef;
  producer: PlatformDomain;
  eventId: string;
  classification: PlatformClassification;
  children: readonly EvidenceRef[];
  label?: LocalizedText;
  figure?: Figure;
  document?: Pick<EvidenceObject, 'source_document_id' | 'source_version' | 'source_type' | 'page' | 'section' | 'locator' | 'extracted_text' | 'source_hash'>;
  /** The owning domain's own key for the record, when it differs from the platform id (used for deep links). */
  native?: NativeKey;
}

export type IntakeResult =
  | { status: 'accepted'; eventId: string; ledgerId?: string }
  | { status: 'duplicate'; eventId: string }
  | { status: 'rejected'; eventId: string; reasons: readonly string[] };

export interface TraceNode {
  ref: EvidenceRef;
  resolved: boolean;
  kind: 'source_record' | 'document_evidence' | 'platform_record';
  producer?: PlatformDomain;
  label?: LocalizedText;
  figure?: Figure;
  document?: IndexedEntity['document'];
  native?: NativeKey;
  children: readonly TraceNode[];
}

export interface FigureSource {
  entity: string;
  label?: LocalizedText;
  figure: Figure;
  /** Terminal records a reviewer opens to check the figure. */
  sources: readonly EvidenceRef[];
  opensSource: boolean;
}

export interface DecisionTrace {
  decisionId: string;
  root: TraceNode;
  figures: readonly FigureSource[];
  unresolved: readonly EvidenceRef[];
  decisionGrade: boolean;
  reasons: readonly string[];
  ledgerId?: string;
}

const ENTITY_TYPE = {
  evidence: 'evidence_object',
  kpi: 'kpi_observation',
  finding: 'finding',
  approval: 'approval',
  exception: 'exception',
  decision: 'decision',
} as const;

export interface PlatformHubOptions {
  ledger?: DecisionLedger;
  audit?: AuditLog;
}

export class PlatformHub {
  readonly #entities = new Map<string, IndexedEntity>();
  readonly #events = new Map<string, AnyDomainEvent>();
  readonly #approvals: ApprovalRecord[] = [];
  readonly #ledgerIds = new Map<string, string>();
  readonly #rejections: { eventId: string; reasons: readonly string[] }[] = [];
  readonly #ledger?: DecisionLedger;
  readonly #audit?: AuditLog;

  constructor(options: PlatformHubOptions = {}) {
    this.#ledger = options.ledger;
    this.#audit = options.audit;
  }

  entity(ref: Pick<EvidenceRef, 'sourceSystem' | 'entityType' | 'entityId'>): IndexedEntity | undefined {
    return this.#entities.get(refKey(ref));
  }

  get rejections(): readonly { eventId: string; reasons: readonly string[] }[] {
    return [...this.#rejections];
  }

  get events(): readonly AnyDomainEvent[] {
    return [...this.#events.values()];
  }

  /** Validates and records one inbound event. Idempotent on eventId. */
  async receive(event: AnyDomainEvent): Promise<IntakeResult> {
    if (this.#events.has(event.eventId)) return { status: 'duplicate', eventId: event.eventId };
    const reasons = this.#validate(event);
    if (reasons.length > 0) {
      this.#rejections.push({ eventId: event.eventId, reasons });
      await this.#auditEvent(event, 'platform.event_rejected', reasons.join(' '));
      return { status: 'rejected', eventId: event.eventId, reasons };
    }
    this.#events.set(event.eventId, event);
    this.#index(event);
    const ledgerId = await this.#linkLedger(event);
    await this.#auditEvent(event, 'platform.event_accepted', `${event.type} from ${event.producer}`);
    return ledgerId ? { status: 'accepted', eventId: event.eventId, ledgerId } : { status: 'accepted', eventId: event.eventId };
  }

  /**
   * RailMind raises a cross-domain exception from a VERTEX finding. The
   * exception is decision-grade only when the finding is approved for its
   * current evidence and the KPI it cites is decision-grade.
   */
  async raiseExceptionFromFinding(findingId: string, options: { exceptionUlid: string; eventUlid: string; at: string }): Promise<IntakeResult> {
    const findingEntity = this.entity({ sourceSystem: 'vertex', entityType: ENTITY_TYPE.finding, entityId: findingId });
    const findingEvent = findingEntity ? this.#events.get(findingEntity.eventId) : undefined;
    if (!findingEntity || !findingEvent || findingEvent.type !== 'finding.recorded') throw new Error(`Unknown finding ${findingId}.`);
    const finding = findingEvent.payload;

    const reasons: string[] = [];
    const approval = this.latestApproval(findingEntity.ref);
    if (!approval) reasons.push('Finding has no recorded approval.');
    else if (approval.decision !== 'approved') reasons.push(`Finding approval decision is ${approval.decision}.`);
    else if (approval.evidenceVersion !== finding.evidenceVersion) reasons.push('Finding evidence changed after approval; the approval is superseded.');

    let kpi: KpiObservedPayload | undefined;
    if (finding.comparison) {
      const kpiEntity = this.entity({ sourceSystem: 'railmind', entityType: ENTITY_TYPE.kpi, entityId: finding.comparison.kpiId });
      const kpiEvent = kpiEntity ? this.#events.get(kpiEntity.eventId) : undefined;
      kpi = kpiEvent?.type === 'kpi.observed' ? kpiEvent.payload : undefined;
      if (!kpi) reasons.push(`KPI ${finding.comparison.kpiId} is unknown.`);
      else if (!kpi.decisionGrade) reasons.push(`KPI ${kpi.kpiDefinitionId} is not decision-grade (BLOCKED).`);
    }

    const payload: ExceptionRaisedPayload = {
      exceptionId: platformId('exception', options.exceptionUlid),
      basedOnFindingId: findingId,
      severity: finding.severity === 'critical' ? 'critical' : finding.severity === 'high' ? 'high' : 'watch',
      ...exceptionText(finding, kpi),
      decisionGrade: reasons.length === 0,
      notDecisionGradeReasons: reasons,
    };
    const event: DomainEvent<'exception.raised'> = {
      eventId: options.eventUlid,
      type: 'exception.raised',
      contractVersion: PLATFORM_CONTRACT_VERSION,
      producer: 'railmind',
      occurredAt: options.at,
      classification: findingEntity.classification,
      evidence: [findingEntity.ref],
      payload,
    };
    return this.receive(event);
  }

  latestApproval(subject: EvidenceRef): ApprovalRecord | undefined {
    const key = refKey(subject);
    return this.#approvals
      .filter((a) => refKey(a.subject) === key)
      .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
      .at(-1);
  }

  /** "Show me the source": resolves every reference under a decision down to terminal records. */
  traceDecision(decisionId: string): DecisionTrace {
    const decisionRef = this.entity({ sourceSystem: 'execflow', entityType: ENTITY_TYPE.decision, entityId: decisionId })?.ref;
    if (!decisionRef) throw new Error(`Unknown decision ${decisionId}.`);
    const unresolved: EvidenceRef[] = [];
    const figures: FigureSource[] = [];
    const root = this.#traceNode(decisionRef, new Set(), unresolved, figures);

    const reasons: string[] = [];
    if (unresolved.length > 0) reasons.push(`${unresolved.length} evidence reference(s) cannot be resolved.`);
    for (const f of figures) if (!f.opensSource) reasons.push(`Figure on ${f.entity} does not open a source record.`);
    const decisionEvent = this.#eventFor(decisionRef);
    const exceptionId = decisionEvent?.type === 'decision.recorded' ? decisionEvent.payload.exceptionId : undefined;
    const exceptionEvent = exceptionId ? this.#eventFor({ sourceSystem: 'railmind', entityType: ENTITY_TYPE.exception, entityId: exceptionId }) : undefined;
    if (exceptionEvent?.type === 'exception.raised' && !exceptionEvent.payload.decisionGrade) {
      reasons.push(...exceptionEvent.payload.notDecisionGradeReasons.map((r) => `Exception is not decision-grade: ${r}`));
    }
    const ledgerId = this.#ledgerIds.get(decisionId);
    return { decisionId, root, figures, unresolved, decisionGrade: reasons.length === 0, reasons, ...(ledgerId ? { ledgerId } : {}) };
  }

  // ------------------------------------------------------------ internals

  #eventFor(ref: Pick<EvidenceRef, 'sourceSystem' | 'entityType' | 'entityId'>): AnyDomainEvent | undefined {
    const entity = this.entity(ref);
    return entity ? this.#events.get(entity.eventId) : undefined;
  }

  #traceNode(ref: EvidenceRef, seen: Set<string>, unresolved: EvidenceRef[], figures: FigureSource[]): TraceNode {
    const key = refKey(ref);
    if (!isPlatformDomain(ref.sourceSystem)) return { ref, resolved: true, kind: 'source_record', children: [] };
    const entity = this.#entities.get(key);
    if (!entity) {
      unresolved.push(ref);
      return { ref, resolved: false, kind: 'platform_record', children: [] };
    }
    if (seen.has(key)) return { ref: entity.ref, resolved: true, kind: entity.document ? 'document_evidence' : 'platform_record', producer: entity.producer, children: [] };
    seen.add(key);
    const children = entity.children.map((child) => this.#traceNode(child, seen, unresolved, figures));
    const node: TraceNode = {
      ref: entity.ref,
      resolved: true,
      kind: entity.document ? 'document_evidence' : 'platform_record',
      producer: entity.producer,
      ...(entity.label ? { label: entity.label } : {}),
      ...(entity.figure ? { figure: entity.figure } : {}),
      ...(entity.document ? { document: entity.document } : {}),
      ...(entity.native ? { native: entity.native } : {}),
      children,
    };
    if (entity.figure) {
      const sources = entity.document ? [entity.ref] : terminalSources(node);
      figures.push({ entity: key, ...(entity.label ? { label: entity.label } : {}), figure: entity.figure, sources, opensSource: sources.length > 0 });
    }
    return node;
  }

  #validate(event: AnyDomainEvent): string[] {
    const reasons: string[] = [];
    if (event.contractVersion !== PLATFORM_CONTRACT_VERSION) reasons.push(`Unsupported contract version ${String(event.contractVersion)}.`);
    const producers = EVENT_PRODUCERS[event.type] as readonly string[] | undefined;
    if (!producers) return [...reasons, `Unknown event type ${String(event.type)}.`];
    if (!producers.includes(event.producer)) reasons.push(`${event.producer} may not publish ${event.type}.`);
    if (!event.eventId.trim()) reasons.push('Event id is required.');
    if (Number.isNaN(Date.parse(event.occurredAt))) reasons.push('occurredAt must be an ISO timestamp.');
    if (event.evidence.length === 0) reasons.push('Event carries no evidence; an event without evidence is rejected.');

    const own = ownRef(event);
    const cited: PlatformClassification[] = [];
    for (const ref of event.evidence) {
      if (own && refKey(ref) === refKey(own)) continue;
      if (!isPlatformDomain(ref.sourceSystem)) continue;
      const entity = this.#entities.get(refKey(ref));
      if (!entity) reasons.push(`Evidence ${refKey(ref)} is not a known platform record.`);
      else cited.push(entity.classification);
    }
    if (own && this.#entities.has(refKey(own))) reasons.push(`${refKey(own)} already exists; ids are immutable.`);
    const floor = highestClassification(cited);
    if (classificationRank(event.classification) < classificationRank(floor)) reasons.push(`Classification ${event.classification} is lower than cited evidence (${floor}); a classification is never lowered.`);

    reasons.push(...this.#validatePayload(event));
    return reasons;
  }

  #validatePayload(event: AnyDomainEvent): string[] {
    const reasons: string[] = [];
    switch (event.type) {
      case 'evidence.minted': {
        const e = event.payload.evidence;
        if (!isPlatformId('evidence', e.evidence_id)) reasons.push('evidence_id must be ev_<ulid>.');
        if (!/^sha256:[0-9a-f]{64}$/.test(e.source_hash)) reasons.push('source_hash must be sha256:<64 hex>.');
        if (!e.extracted_text.trim()) reasons.push('extracted_text is required.');
        if (e.confidence < 0 || e.confidence > 1) reasons.push('confidence must be between 0 and 1.');
        if (classificationRank(event.classification) < classificationRank(e.classification)) reasons.push('Event classification is lower than the evidence object classification.');
        const stated = event.payload.statedFigure;
        if (stated && !e.extracted_text.includes(String(stated.value))) reasons.push('Stated figure does not appear in the extracted text; a figure is read from the source, never composed.');
        break;
      }
      case 'kpi.observed':
        if (!isPlatformId('kpi', event.payload.kpiId)) reasons.push('kpiId must be kpi_<ulid>.');
        if (!Number.isFinite(event.payload.figure.value)) reasons.push('KPI value must be a finite number.');
        if (!event.evidence.some((r) => !isPlatformDomain(r.sourceSystem))) reasons.push('KPI observation must cite source-system records.');
        break;
      case 'finding.recorded': {
        const p = event.payload;
        if (!isPlatformId('finding', p.findingId)) reasons.push('findingId must be fnd_<ulid>.');
        if (!p.title.ar.trim() || !p.title.en.trim()) reasons.push('Finding title needs Arabic and English.');
        if (p.comparison) {
          const kpiRef = event.evidence.find((r) => r.sourceSystem === 'railmind' && r.entityType === ENTITY_TYPE.kpi && r.entityId === p.comparison?.kpiId);
          if (!kpiRef) reasons.push('A finding that compares against a KPI must cite that KPI as evidence.');
          const kpiEvent = kpiRef ? this.#eventFor(kpiRef) : undefined;
          if (kpiEvent?.type === 'kpi.observed') {
            const authority = kpiEvent.payload.figure;
            if (authority.value !== p.comparison.platform.value || authority.unit !== p.comparison.platform.unit) {
              reasons.push(`Platform figure ${p.comparison.platform.value} ${p.comparison.platform.unit} differs from the calculation authority (${authority.value} ${authority.unit}); VERTEX cites the KPI, it does not recompute it.`);
            }
          }
          const reportedSource = event.evidence.map((r) => this.#eventFor(r)).find((e) => e?.type === 'evidence.minted');
          const stated = reportedSource?.type === 'evidence.minted' ? reportedSource.payload.statedFigure : undefined;
          if (!stated) reasons.push('The reported figure must cite document evidence that states it.');
          else if (stated.value !== p.comparison.reported.value || stated.unit !== p.comparison.reported.unit) reasons.push('Reported figure differs from the figure stated in the cited document evidence.');
        }
        if (p.evidenceVersion !== evidenceFingerprint(event.evidence)) reasons.push('evidenceVersion does not match the cited evidence.');
        break;
      }
      case 'approval.recorded': {
        const a = event.payload;
        if (!isPlatformId('approval', a.approvalId)) reasons.push('approvalId must be apr_<ulid>.');
        if (!a.reviewerId.trim() || !a.reviewerRole.trim()) reasons.push('Approval requires a named reviewer and role.');
        if (!this.#entities.has(refKey(a.subject))) reasons.push('Approval subject is not a known platform record.');
        if (!event.evidence.some((r) => refKey(r) === refKey(a.subject))) reasons.push('Approval must cite its subject as evidence.');
        if (a.subject.sourceSystem !== event.producer) reasons.push('An approval is recorded by the domain that owns its subject.');
        break;
      }
      case 'exception.raised':
        if (!isPlatformId('exception', event.payload.exceptionId)) reasons.push('exceptionId must be exc_<ulid>.');
        break;
      case 'decision.recorded': {
        const d = event.payload;
        if (!isPlatformId('decision', d.decisionId)) reasons.push('decisionId must be dec_<ulid>.');
        if (!d.decidedBy.trim() || !d.decidedByRole.trim()) reasons.push('A decision requires a named decision-maker and role.');
        if (!d.owner.trim()) reasons.push('A decision requires an owner.');
        if (Number.isNaN(Date.parse(d.dueOn))) reasons.push('dueOn must be an ISO date.');
        if (!event.evidence.some((r) => r.sourceSystem === 'railmind' && r.entityType === ENTITY_TYPE.exception && r.entityId === d.exceptionId)) reasons.push('A decision must cite the exception it decides.');
        break;
      }
    }
    return reasons;
  }

  #index(event: AnyDomainEvent): void {
    const own = ownRef(event);
    if (!own) return;
    const children = event.evidence.filter((r) => refKey(r) !== refKey(own));
    const base = { ref: own, producer: event.producer, eventId: event.eventId, classification: event.classification, children };
    switch (event.type) {
      case 'evidence.minted': {
        const e = event.payload.evidence;
        this.#put({
          ...base,
          label: { ar: 'رقم مذكور في مستند المقاول', en: 'Figure stated in contractor document' },
          ...(event.payload.statedFigure ? { figure: event.payload.statedFigure } : {}),
          document: { source_document_id: e.source_document_id, source_version: e.source_version, source_type: e.source_type, page: e.page, section: e.section, locator: e.locator, extracted_text: e.extracted_text, source_hash: e.source_hash },
        });
        break;
      }
      case 'kpi.observed':
        this.#put({ ...base, label: event.payload.name, figure: event.payload.figure });
        break;
      case 'finding.recorded':
        this.#put({ ...base, label: event.payload.title, native: { entityType: 'submission', id: event.payload.submissionId, ...(event.payload.sourceRecordId ? { record: event.payload.sourceRecordId } : {}) } });
        break;
      case 'approval.recorded':
        this.#approvals.push(event.payload);
        this.#put(base);
        break;
      case 'exception.raised':
        this.#put({ ...base, label: event.payload.title });
        break;
      case 'decision.recorded':
        this.#put({ ...base, label: event.payload.text, ...(event.payload.sourceRecordId ? { native: { entityType: 'commitment', id: event.payload.sourceRecordId } } : {}) });
        break;
    }
  }

  #put(entity: IndexedEntity): void {
    this.#entities.set(refKey(entity.ref), entity);
  }

  async #linkLedger(event: AnyDomainEvent): Promise<string | undefined> {
    if (!this.#ledger) return undefined;
    if (event.type === 'exception.raised') {
      const p = event.payload;
      const record = await this.#ledger.append({
        kind: 'recommendation',
        subjectType: 'exception',
        subjectId: p.exceptionId,
        at: event.occurredAt,
        actorId: 'service:railmind',
        actorRole: 'platform',
        payload: { title: p.title, severity: p.severity, decisionRequired: p.decisionRequired, decisionGrade: p.decisionGrade, notDecisionGradeReasons: p.notDecisionGradeReasons, basedOnFindingId: p.basedOnFindingId },
        evidence: event.evidence,
        kpiVersions: this.#kpiVersionsUnder(event.evidence),
        evidenceVersion: this.#findingEvidenceVersion(p.basedOnFindingId),
      });
      this.#ledgerIds.set(p.exceptionId, record.ledgerId);
      return record.ledgerId;
    }
    if (event.type === 'decision.recorded') {
      const p = event.payload;
      const follows = this.#ledgerIds.get(p.exceptionId);
      const record = await this.#ledger.append({
        kind: 'decision',
        subjectType: 'exception',
        subjectId: p.exceptionId,
        at: event.occurredAt,
        actorId: p.decidedBy,
        actorRole: p.decidedByRole,
        payload: { decisionId: p.decisionId, kind: p.kind, text: p.text, owner: p.owner, dueOn: p.dueOn, producer: 'execflow' },
        evidence: event.evidence,
        kpiVersions: this.#kpiVersionsUnder(event.evidence),
        ...(follows ? { follows } : {}),
      });
      this.#ledgerIds.set(p.decisionId, record.ledgerId);
      return record.ledgerId;
    }
    return undefined;
  }

  #findingEvidenceVersion(findingId: string): string | undefined {
    const e = this.#eventFor({ sourceSystem: 'vertex', entityType: ENTITY_TYPE.finding, entityId: findingId });
    return e?.type === 'finding.recorded' ? e.payload.evidenceVersion : undefined;
  }

  #kpiVersionsUnder(refs: readonly EvidenceRef[]): Record<string, string> {
    const versions: Record<string, string> = {};
    const seen = new Set<string>();
    const walk = (ref: EvidenceRef): void => {
      const key = refKey(ref);
      if (seen.has(key)) return;
      seen.add(key);
      const event = this.#eventFor(ref);
      if (event?.type === 'kpi.observed') versions[event.payload.kpiDefinitionId] = event.payload.formulaVersion;
      for (const child of this.#entities.get(key)?.children ?? []) walk(child);
    };
    refs.forEach(walk);
    return versions;
  }

  async #auditEvent(event: AnyDomainEvent, action: 'platform.event_accepted' | 'platform.event_rejected', reason: string): Promise<void> {
    if (!this.#audit) return;
    await this.#audit.append({
      action,
      actorId: `service:${event.producer}`,
      actorRole: 'platform-domain',
      subjectType: 'platform_event',
      subjectId: event.eventId || '(missing)',
      at: Number.isNaN(Date.parse(event.occurredAt)) ? new Date(0).toISOString() : event.occurredAt,
      reason,
      evidence: event.evidence,
    });
  }
}

function ownRef(event: AnyDomainEvent): EvidenceRef | undefined {
  const at = event.occurredAt;
  switch (event.type) {
    case 'evidence.minted': {
      const e = event.payload.evidence;
      return { sourceSystem: event.producer, entityType: ENTITY_TYPE.evidence, entityId: e.evidence_id, observedAt: e.created_at, snapshotHash: e.source_hash };
    }
    case 'kpi.observed': return { sourceSystem: 'railmind', entityType: ENTITY_TYPE.kpi, entityId: event.payload.kpiId, observedAt: event.payload.periodEnd };
    case 'finding.recorded': return { sourceSystem: 'vertex', entityType: ENTITY_TYPE.finding, entityId: event.payload.findingId, observedAt: at };
    case 'approval.recorded': return { sourceSystem: event.producer, entityType: ENTITY_TYPE.approval, entityId: event.payload.approvalId, observedAt: event.payload.at };
    case 'exception.raised': return { sourceSystem: 'railmind', entityType: ENTITY_TYPE.exception, entityId: event.payload.exceptionId, observedAt: at };
    case 'decision.recorded': return { sourceSystem: 'execflow', entityType: ENTITY_TYPE.decision, entityId: event.payload.decisionId, observedAt: at };
  }
}

function terminalSources(node: TraceNode): EvidenceRef[] {
  if (node.kind === 'source_record' || node.kind === 'document_evidence') return node.resolved ? [node.ref] : [];
  return node.children.flatMap(terminalSources);
}

function fmt(value: number): string {
  return String(value);
}

function exceptionText(finding: FindingRecordedPayload, kpi: KpiObservedPayload | undefined): Pick<ExceptionRaisedPayload, 'title' | 'whyItMatters' | 'decisionRequired'> {
  const decisionRequired: LocalizedText = {
    en: 'Named contract owner to decide on the contractor submission: request a corrected report with root cause, or accept it with a recorded justification.',
    ar: 'يقرر مالك العقد المسمّى بشأن مستند المقاول: طلب تقرير مصحّح مع تحليل السبب الجذري، أو قبوله مع تسجيل المبرر.',
  };
  const c = finding.comparison;
  if (!c || !kpi) return { title: finding.title, whyItMatters: finding.title, decisionRequired };
  const threshold = kpi.threshold === null ? { en: 'not set', ar: 'غير محدد' } : { en: fmt(kpi.threshold), ar: fmt(kpi.threshold) };
  return {
    title: {
      en: `Reported ${kpi.name.en} contradicts the platform KPI`,
      ar: `${kpi.name.ar} المُبلَّغ عنه يخالف مؤشر المنصة`,
    },
    whyItMatters: {
      en: `The contractor reported ${fmt(c.reported.value)} ${c.reported.unit}. RailMind computed ${fmt(c.platform.value)} ${c.platform.unit} from Maximo records against a threshold of ${threshold.en} (${kpi.status}).`,
      ar: `أبلغ المقاول عن ${fmt(c.reported.value)} ${c.reported.unit}، بينما احتسب RailMind القيمة ${fmt(c.platform.value)} ${c.platform.unit} من سجلات Maximo مقابل حد ${threshold.ar} (${kpi.status}).`,
    },
    decisionRequired,
  };
}
