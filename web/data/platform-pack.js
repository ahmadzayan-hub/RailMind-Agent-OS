// GENERATED FILE. Do not edit by hand.
// Source: src/web/platform-pack.ts via `npm run build:web-data`. Verified by `npm run check:web-data`.
// Synthetic cross-domain workflow (ADR-004 Phase C). Every value is invented; the KPI definition is demo_only.
export const PLATFORM_PACK = {
  "domains": [
    {
      "domain": "vertex",
      "name": {
        "ar": "VERTEX",
        "en": "VERTEX"
      },
      "role": {
        "ar": "امتثال التقديمات للعقد",
        "en": "Submission compliance"
      },
      "configured": false,
      "home": {
        "domain": "vertex",
        "status": "not_configured",
        "href": null,
        "precision": null,
        "note": "No base URL is configured for vertex."
      }
    },
    {
      "domain": "mutabasir",
      "name": {
        "ar": "متبصّر",
        "en": "Mutabasir"
      },
      "role": {
        "ar": "استخراج الأدلة من المستندات",
        "en": "Document evidence"
      },
      "configured": false,
      "home": {
        "domain": "mutabasir",
        "status": "not_configured",
        "href": null,
        "precision": null,
        "note": "No base URL is configured for mutabasir."
      }
    },
    {
      "domain": "execflow",
      "name": {
        "ar": "ExecFlow",
        "en": "ExecFlow"
      },
      "role": {
        "ar": "القرارات والالتزامات",
        "en": "Decisions and commitments"
      },
      "configured": false,
      "home": {
        "domain": "execflow",
        "status": "not_configured",
        "href": null,
        "precision": null,
        "note": "No base URL is configured for execflow."
      }
    }
  ],
  "variants": {
    "approved": {
      "synthetic": true,
      "notice": {
        "en": "Synthetic workflow. Every value is invented; the KPI definition is demo_only and never contractual.",
        "ar": "سير عمل تجريبي. جميع القيم افتراضية، وتعريف المؤشر للعرض فقط وليس تعريفاً تعاقدياً."
      },
      "steps": [
        {
          "step": "evidence.minted",
          "domain": "mutabasir",
          "result": {
            "status": "accepted",
            "eventId": "01M1RCQKM00000000000000034"
          }
        },
        {
          "step": "kpi.observed",
          "domain": "railmind",
          "result": {
            "status": "accepted",
            "eventId": "01M1RG5F800000000000000034"
          }
        },
        {
          "step": "finding.recorded",
          "domain": "vertex",
          "result": {
            "status": "accepted",
            "eventId": "01M1TXDCT00000000000000034"
          }
        },
        {
          "step": "approval.recorded",
          "domain": "vertex",
          "result": {
            "status": "accepted",
            "eventId": "01M1V601W00000000000000034"
          }
        },
        {
          "step": "exception.raised",
          "domain": "railmind",
          "result": {
            "status": "accepted",
            "eventId": "01M1VB4VA00000000000000034"
          }
        },
        {
          "step": "decision.recorded",
          "domain": "execflow",
          "result": {
            "status": "accepted",
            "eventId": "01M1XHH1M00000000000000034"
          }
        }
      ],
      "ids": {
        "evidenceId": "ev_01M1RCQKM00000000000000001",
        "kpiId": "kpi_01M1RG5F800000000000000001",
        "findingId": "fnd_01M1TXDCT00000000000000001",
        "exceptionId": "exc_01M1VB4VA00000000000000001",
        "decisionId": "dec_01M1XHH1M00000000000000001"
      },
      "decision": {
        "decisionId": "dec_01M1XHH1M00000000000000001",
        "exceptionId": "exc_01M1VB4VA00000000000000001",
        "kind": "decision",
        "text": {
          "en": "Request a corrected August availability report with root cause from the contractor.",
          "ar": "طلب تقرير إتاحية مصحّح لشهر أغسطس من المقاول مع تحليل السبب الجذري."
        },
        "owner": "demo-contract-owner",
        "dueOn": "2026-09-21",
        "decidedBy": "demo-director",
        "decidedByRole": "director",
        "sourceRecordId": "c0ffee00-0000-4000-8000-000000000001"
      },
      "trace": {
        "decisionId": "dec_01M1XHH1M00000000000000001",
        "root": {
          "ref": {
            "sourceSystem": "execflow",
            "entityType": "decision",
            "entityId": "dec_01M1XHH1M00000000000000001",
            "observedAt": "2026-09-07T09:00:00Z"
          },
          "resolved": true,
          "kind": "platform_record",
          "producer": "execflow",
          "label": {
            "en": "Request a corrected August availability report with root cause from the contractor.",
            "ar": "طلب تقرير إتاحية مصحّح لشهر أغسطس من المقاول مع تحليل السبب الجذري."
          },
          "native": {
            "entityType": "commitment",
            "id": "c0ffee00-0000-4000-8000-000000000001"
          },
          "children": [
            {
              "ref": {
                "sourceSystem": "railmind",
                "entityType": "exception",
                "entityId": "exc_01M1VB4VA00000000000000001",
                "observedAt": "2026-09-06T12:30:00Z"
              },
              "resolved": true,
              "kind": "platform_record",
              "producer": "railmind",
              "label": {
                "en": "Reported Availability contradicts the platform KPI",
                "ar": "الإتاحية المُبلَّغ عنه يخالف مؤشر المنصة"
              },
              "children": [
                {
                  "ref": {
                    "sourceSystem": "vertex",
                    "entityType": "finding",
                    "entityId": "fnd_01M1TXDCT00000000000000001",
                    "observedAt": "2026-09-06T08:30:00Z"
                  },
                  "resolved": true,
                  "kind": "platform_record",
                  "producer": "vertex",
                  "label": {
                    "en": "Contractor-reported availability does not match the platform KPI",
                    "ar": "الإتاحية التي أبلغ عنها المقاول لا تطابق مؤشر المنصة"
                  },
                  "native": {
                    "entityType": "submission",
                    "id": "DEMO-SUBMISSION-2026-08",
                    "record": "vertex-local-finding-1"
                  },
                  "children": [
                    {
                      "ref": {
                        "sourceSystem": "mutabasir",
                        "entityType": "evidence_object",
                        "entityId": "ev_01M1RCQKM00000000000000001",
                        "observedAt": "2026-09-05T09:00:00Z",
                        "snapshotHash": "sha256:0000000000000000000000000000000000000000000000000000000000000001"
                      },
                      "resolved": true,
                      "kind": "document_evidence",
                      "producer": "mutabasir",
                      "label": {
                        "ar": "رقم مذكور في مستند المقاول",
                        "en": "Figure stated in contractor document"
                      },
                      "figure": {
                        "value": 99.6,
                        "unit": "%"
                      },
                      "document": {
                        "source_document_id": "DEMO-CONTRACTOR-MONTHLY-REPORT-2026-08",
                        "source_version": "v1",
                        "source_type": "pdf",
                        "page": 4,
                        "section": "2.1 Fleet availability (synthetic)",
                        "locator": {
                          "paragraph": 2,
                          "char_start": 0,
                          "char_end": 88
                        },
                        "extracted_text": "Fleet availability for August 2026 was 99.6%, meeting the contractual target of 99.5%.",
                        "source_hash": "sha256:0000000000000000000000000000000000000000000000000000000000000001"
                      },
                      "children": []
                    },
                    {
                      "ref": {
                        "sourceSystem": "railmind",
                        "entityType": "kpi_observation",
                        "entityId": "kpi_01M1RG5F800000000000000001",
                        "observedAt": "2026-08-31T23:59:59Z"
                      },
                      "resolved": true,
                      "kind": "platform_record",
                      "producer": "railmind",
                      "label": {
                        "en": "Availability",
                        "ar": "الإتاحية"
                      },
                      "figure": {
                        "value": 97.883,
                        "unit": "%"
                      },
                      "children": [
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1001",
                            "observedAt": "2026-08-03T08:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1002",
                            "observedAt": "2026-08-10T10:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1003",
                            "observedAt": "2026-08-17T09:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1004",
                            "observedAt": "2026-08-25T06:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1005",
                            "observedAt": "2026-08-29T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1006",
                            "observedAt": "2026-08-30T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1007",
                            "observedAt": "2026-08-12T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1008",
                            "observedAt": "2026-08-18T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1009",
                            "observedAt": "2026-08-06T14:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1010",
                            "observedAt": "2026-08-08T04:30:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1011",
                            "observedAt": "2026-08-04T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1012",
                            "observedAt": "2026-08-15T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1013",
                            "observedAt": "2026-08-11T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1014",
                            "observedAt": "2026-08-21T09:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1015",
                            "observedAt": "2026-08-20T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        }
                      ]
                    }
                  ]
                }
              ]
            }
          ]
        },
        "figures": [
          {
            "entity": "mutabasir:evidence_object:ev_01M1RCQKM00000000000000001",
            "label": {
              "ar": "رقم مذكور في مستند المقاول",
              "en": "Figure stated in contractor document"
            },
            "figure": {
              "value": 99.6,
              "unit": "%"
            },
            "sources": [
              {
                "sourceSystem": "mutabasir",
                "entityType": "evidence_object",
                "entityId": "ev_01M1RCQKM00000000000000001",
                "observedAt": "2026-09-05T09:00:00Z",
                "snapshotHash": "sha256:0000000000000000000000000000000000000000000000000000000000000001"
              }
            ],
            "opensSource": true
          },
          {
            "entity": "railmind:kpi_observation:kpi_01M1RG5F800000000000000001",
            "label": {
              "en": "Availability",
              "ar": "الإتاحية"
            },
            "figure": {
              "value": 97.883,
              "unit": "%"
            },
            "sources": [
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1001",
                "observedAt": "2026-08-03T08:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1002",
                "observedAt": "2026-08-10T10:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1003",
                "observedAt": "2026-08-17T09:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1004",
                "observedAt": "2026-08-25T06:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1005",
                "observedAt": "2026-08-29T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1006",
                "observedAt": "2026-08-30T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1007",
                "observedAt": "2026-08-12T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1008",
                "observedAt": "2026-08-18T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1009",
                "observedAt": "2026-08-06T14:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1010",
                "observedAt": "2026-08-08T04:30:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1011",
                "observedAt": "2026-08-04T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1012",
                "observedAt": "2026-08-15T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1013",
                "observedAt": "2026-08-11T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1014",
                "observedAt": "2026-08-21T09:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1015",
                "observedAt": "2026-08-20T07:00:00Z"
              }
            ],
            "opensSource": true
          }
        ],
        "unresolved": [],
        "decisionGrade": true,
        "reasons": []
      },
      "links": {
        "execflow:decision:dec_01M1XHH1M00000000000000001": {
          "domain": "execflow",
          "status": "not_configured",
          "href": null,
          "precision": null,
          "note": "No base URL is configured for execflow."
        },
        "vertex:finding:fnd_01M1TXDCT00000000000000001": {
          "domain": "vertex",
          "status": "not_configured",
          "href": null,
          "precision": null,
          "note": "No base URL is configured for vertex."
        },
        "mutabasir:evidence_object:ev_01M1RCQKM00000000000000001": {
          "domain": "mutabasir",
          "status": "not_configured",
          "href": null,
          "precision": null,
          "note": "No base URL is configured for mutabasir."
        }
      }
    },
    "conditional": {
      "synthetic": true,
      "notice": {
        "en": "Synthetic workflow. Every value is invented; the KPI definition is demo_only and never contractual.",
        "ar": "سير عمل تجريبي. جميع القيم افتراضية، وتعريف المؤشر للعرض فقط وليس تعريفاً تعاقدياً."
      },
      "steps": [
        {
          "step": "evidence.minted",
          "domain": "mutabasir",
          "result": {
            "status": "accepted",
            "eventId": "01M1RCQKM00000000000000034"
          }
        },
        {
          "step": "kpi.observed",
          "domain": "railmind",
          "result": {
            "status": "accepted",
            "eventId": "01M1RG5F800000000000000034"
          }
        },
        {
          "step": "finding.recorded",
          "domain": "vertex",
          "result": {
            "status": "accepted",
            "eventId": "01M1TXDCT00000000000000034"
          }
        },
        {
          "step": "approval.recorded",
          "domain": "vertex",
          "result": {
            "status": "skipped",
            "reason": "VERTEX conditional approval is not approval under Platform Contract v0.2."
          }
        },
        {
          "step": "exception.raised",
          "domain": "railmind",
          "result": {
            "status": "accepted",
            "eventId": "01M1VB4VA00000000000000034"
          }
        },
        {
          "step": "decision.recorded",
          "domain": "execflow",
          "result": {
            "status": "accepted",
            "eventId": "01M1XHH1M00000000000000034"
          }
        }
      ],
      "ids": {
        "evidenceId": "ev_01M1RCQKM00000000000000001",
        "kpiId": "kpi_01M1RG5F800000000000000001",
        "findingId": "fnd_01M1TXDCT00000000000000001",
        "exceptionId": "exc_01M1VB4VA00000000000000001",
        "decisionId": "dec_01M1XHH1M00000000000000001"
      },
      "decision": {
        "decisionId": "dec_01M1XHH1M00000000000000001",
        "exceptionId": "exc_01M1VB4VA00000000000000001",
        "kind": "decision",
        "text": {
          "en": "Request a corrected August availability report with root cause from the contractor.",
          "ar": "طلب تقرير إتاحية مصحّح لشهر أغسطس من المقاول مع تحليل السبب الجذري."
        },
        "owner": "demo-contract-owner",
        "dueOn": "2026-09-21",
        "decidedBy": "demo-director",
        "decidedByRole": "director",
        "sourceRecordId": "c0ffee00-0000-4000-8000-000000000001"
      },
      "trace": {
        "decisionId": "dec_01M1XHH1M00000000000000001",
        "root": {
          "ref": {
            "sourceSystem": "execflow",
            "entityType": "decision",
            "entityId": "dec_01M1XHH1M00000000000000001",
            "observedAt": "2026-09-07T09:00:00Z"
          },
          "resolved": true,
          "kind": "platform_record",
          "producer": "execflow",
          "label": {
            "en": "Request a corrected August availability report with root cause from the contractor.",
            "ar": "طلب تقرير إتاحية مصحّح لشهر أغسطس من المقاول مع تحليل السبب الجذري."
          },
          "native": {
            "entityType": "commitment",
            "id": "c0ffee00-0000-4000-8000-000000000001"
          },
          "children": [
            {
              "ref": {
                "sourceSystem": "railmind",
                "entityType": "exception",
                "entityId": "exc_01M1VB4VA00000000000000001",
                "observedAt": "2026-09-06T12:30:00Z"
              },
              "resolved": true,
              "kind": "platform_record",
              "producer": "railmind",
              "label": {
                "en": "Reported Availability contradicts the platform KPI",
                "ar": "الإتاحية المُبلَّغ عنه يخالف مؤشر المنصة"
              },
              "children": [
                {
                  "ref": {
                    "sourceSystem": "vertex",
                    "entityType": "finding",
                    "entityId": "fnd_01M1TXDCT00000000000000001",
                    "observedAt": "2026-09-06T08:30:00Z"
                  },
                  "resolved": true,
                  "kind": "platform_record",
                  "producer": "vertex",
                  "label": {
                    "en": "Contractor-reported availability does not match the platform KPI",
                    "ar": "الإتاحية التي أبلغ عنها المقاول لا تطابق مؤشر المنصة"
                  },
                  "native": {
                    "entityType": "submission",
                    "id": "DEMO-SUBMISSION-2026-08",
                    "record": "vertex-local-finding-1"
                  },
                  "children": [
                    {
                      "ref": {
                        "sourceSystem": "mutabasir",
                        "entityType": "evidence_object",
                        "entityId": "ev_01M1RCQKM00000000000000001",
                        "observedAt": "2026-09-05T09:00:00Z",
                        "snapshotHash": "sha256:0000000000000000000000000000000000000000000000000000000000000001"
                      },
                      "resolved": true,
                      "kind": "document_evidence",
                      "producer": "mutabasir",
                      "label": {
                        "ar": "رقم مذكور في مستند المقاول",
                        "en": "Figure stated in contractor document"
                      },
                      "figure": {
                        "value": 99.6,
                        "unit": "%"
                      },
                      "document": {
                        "source_document_id": "DEMO-CONTRACTOR-MONTHLY-REPORT-2026-08",
                        "source_version": "v1",
                        "source_type": "pdf",
                        "page": 4,
                        "section": "2.1 Fleet availability (synthetic)",
                        "locator": {
                          "paragraph": 2,
                          "char_start": 0,
                          "char_end": 88
                        },
                        "extracted_text": "Fleet availability for August 2026 was 99.6%, meeting the contractual target of 99.5%.",
                        "source_hash": "sha256:0000000000000000000000000000000000000000000000000000000000000001"
                      },
                      "children": []
                    },
                    {
                      "ref": {
                        "sourceSystem": "railmind",
                        "entityType": "kpi_observation",
                        "entityId": "kpi_01M1RG5F800000000000000001",
                        "observedAt": "2026-08-31T23:59:59Z"
                      },
                      "resolved": true,
                      "kind": "platform_record",
                      "producer": "railmind",
                      "label": {
                        "en": "Availability",
                        "ar": "الإتاحية"
                      },
                      "figure": {
                        "value": 97.883,
                        "unit": "%"
                      },
                      "children": [
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1001",
                            "observedAt": "2026-08-03T08:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1002",
                            "observedAt": "2026-08-10T10:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1003",
                            "observedAt": "2026-08-17T09:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1004",
                            "observedAt": "2026-08-25T06:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1005",
                            "observedAt": "2026-08-29T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1006",
                            "observedAt": "2026-08-30T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1007",
                            "observedAt": "2026-08-12T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1008",
                            "observedAt": "2026-08-18T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1009",
                            "observedAt": "2026-08-06T14:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1010",
                            "observedAt": "2026-08-08T04:30:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1011",
                            "observedAt": "2026-08-04T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1012",
                            "observedAt": "2026-08-15T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1013",
                            "observedAt": "2026-08-11T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1014",
                            "observedAt": "2026-08-21T09:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1015",
                            "observedAt": "2026-08-20T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        }
                      ]
                    }
                  ]
                }
              ]
            }
          ]
        },
        "figures": [
          {
            "entity": "mutabasir:evidence_object:ev_01M1RCQKM00000000000000001",
            "label": {
              "ar": "رقم مذكور في مستند المقاول",
              "en": "Figure stated in contractor document"
            },
            "figure": {
              "value": 99.6,
              "unit": "%"
            },
            "sources": [
              {
                "sourceSystem": "mutabasir",
                "entityType": "evidence_object",
                "entityId": "ev_01M1RCQKM00000000000000001",
                "observedAt": "2026-09-05T09:00:00Z",
                "snapshotHash": "sha256:0000000000000000000000000000000000000000000000000000000000000001"
              }
            ],
            "opensSource": true
          },
          {
            "entity": "railmind:kpi_observation:kpi_01M1RG5F800000000000000001",
            "label": {
              "en": "Availability",
              "ar": "الإتاحية"
            },
            "figure": {
              "value": 97.883,
              "unit": "%"
            },
            "sources": [
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1001",
                "observedAt": "2026-08-03T08:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1002",
                "observedAt": "2026-08-10T10:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1003",
                "observedAt": "2026-08-17T09:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1004",
                "observedAt": "2026-08-25T06:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1005",
                "observedAt": "2026-08-29T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1006",
                "observedAt": "2026-08-30T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1007",
                "observedAt": "2026-08-12T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1008",
                "observedAt": "2026-08-18T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1009",
                "observedAt": "2026-08-06T14:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1010",
                "observedAt": "2026-08-08T04:30:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1011",
                "observedAt": "2026-08-04T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1012",
                "observedAt": "2026-08-15T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1013",
                "observedAt": "2026-08-11T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1014",
                "observedAt": "2026-08-21T09:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1015",
                "observedAt": "2026-08-20T07:00:00Z"
              }
            ],
            "opensSource": true
          }
        ],
        "unresolved": [],
        "decisionGrade": false,
        "reasons": [
          "Exception is not decision-grade: Finding has no recorded approval."
        ]
      },
      "links": {
        "execflow:decision:dec_01M1XHH1M00000000000000001": {
          "domain": "execflow",
          "status": "not_configured",
          "href": null,
          "precision": null,
          "note": "No base URL is configured for execflow."
        },
        "vertex:finding:fnd_01M1TXDCT00000000000000001": {
          "domain": "vertex",
          "status": "not_configured",
          "href": null,
          "precision": null,
          "note": "No base URL is configured for vertex."
        },
        "mutabasir:evidence_object:ev_01M1RCQKM00000000000000001": {
          "domain": "mutabasir",
          "status": "not_configured",
          "href": null,
          "precision": null,
          "note": "No base URL is configured for mutabasir."
        }
      }
    },
    "changeEvidence": {
      "synthetic": true,
      "notice": {
        "en": "Synthetic workflow. Every value is invented; the KPI definition is demo_only and never contractual.",
        "ar": "سير عمل تجريبي. جميع القيم افتراضية، وتعريف المؤشر للعرض فقط وليس تعريفاً تعاقدياً."
      },
      "steps": [
        {
          "step": "evidence.minted",
          "domain": "mutabasir",
          "result": {
            "status": "accepted",
            "eventId": "01M1RCQKM00000000000000034"
          }
        },
        {
          "step": "kpi.observed",
          "domain": "railmind",
          "result": {
            "status": "accepted",
            "eventId": "01M1RG5F800000000000000034"
          }
        },
        {
          "step": "finding.recorded",
          "domain": "vertex",
          "result": {
            "status": "accepted",
            "eventId": "01M1TXDCT00000000000000034"
          }
        },
        {
          "step": "approval.recorded",
          "domain": "vertex",
          "result": {
            "status": "accepted",
            "eventId": "01M1V601W00000000000000034"
          }
        },
        {
          "step": "finding.recorded (revised evidence)",
          "domain": "vertex",
          "result": {
            "status": "accepted",
            "eventId": "01M1V9DXG00000000000000034"
          }
        },
        {
          "step": "exception.raised",
          "domain": "railmind",
          "result": {
            "status": "accepted",
            "eventId": "01M1VB4VA00000000000000034"
          }
        },
        {
          "step": "decision.recorded",
          "domain": "execflow",
          "result": {
            "status": "accepted",
            "eventId": "01M1XHH1M00000000000000034"
          }
        }
      ],
      "ids": {
        "evidenceId": "ev_01M1RCQKM00000000000000001",
        "kpiId": "kpi_01M1RG5F800000000000000001",
        "findingId": "fnd_01M1V9DXG00000000000000001",
        "exceptionId": "exc_01M1VB4VA00000000000000001",
        "decisionId": "dec_01M1XHH1M00000000000000001"
      },
      "decision": {
        "decisionId": "dec_01M1XHH1M00000000000000001",
        "exceptionId": "exc_01M1VB4VA00000000000000001",
        "kind": "decision",
        "text": {
          "en": "Request a corrected August availability report with root cause from the contractor.",
          "ar": "طلب تقرير إتاحية مصحّح لشهر أغسطس من المقاول مع تحليل السبب الجذري."
        },
        "owner": "demo-contract-owner",
        "dueOn": "2026-09-21",
        "decidedBy": "demo-director",
        "decidedByRole": "director",
        "sourceRecordId": "c0ffee00-0000-4000-8000-000000000001"
      },
      "trace": {
        "decisionId": "dec_01M1XHH1M00000000000000001",
        "root": {
          "ref": {
            "sourceSystem": "execflow",
            "entityType": "decision",
            "entityId": "dec_01M1XHH1M00000000000000001",
            "observedAt": "2026-09-07T09:00:00Z"
          },
          "resolved": true,
          "kind": "platform_record",
          "producer": "execflow",
          "label": {
            "en": "Request a corrected August availability report with root cause from the contractor.",
            "ar": "طلب تقرير إتاحية مصحّح لشهر أغسطس من المقاول مع تحليل السبب الجذري."
          },
          "native": {
            "entityType": "commitment",
            "id": "c0ffee00-0000-4000-8000-000000000001"
          },
          "children": [
            {
              "ref": {
                "sourceSystem": "railmind",
                "entityType": "exception",
                "entityId": "exc_01M1VB4VA00000000000000001",
                "observedAt": "2026-09-06T12:30:00Z"
              },
              "resolved": true,
              "kind": "platform_record",
              "producer": "railmind",
              "label": {
                "en": "Reported Availability contradicts the platform KPI",
                "ar": "الإتاحية المُبلَّغ عنه يخالف مؤشر المنصة"
              },
              "children": [
                {
                  "ref": {
                    "sourceSystem": "vertex",
                    "entityType": "finding",
                    "entityId": "fnd_01M1V9DXG00000000000000001",
                    "observedAt": "2026-09-06T12:00:00Z"
                  },
                  "resolved": true,
                  "kind": "platform_record",
                  "producer": "vertex",
                  "label": {
                    "en": "Contractor-reported availability does not match the platform KPI",
                    "ar": "الإتاحية التي أبلغ عنها المقاول لا تطابق مؤشر المنصة (معدّل)"
                  },
                  "native": {
                    "entityType": "submission",
                    "id": "DEMO-SUBMISSION-2026-08",
                    "record": "vertex-local-finding-1"
                  },
                  "children": [
                    {
                      "ref": {
                        "sourceSystem": "mutabasir",
                        "entityType": "evidence_object",
                        "entityId": "ev_01M1RCQKM00000000000000001",
                        "observedAt": "2026-09-05T09:00:00Z",
                        "snapshotHash": "sha256:0000000000000000000000000000000000000000000000000000000000000001"
                      },
                      "resolved": true,
                      "kind": "document_evidence",
                      "producer": "mutabasir",
                      "label": {
                        "ar": "رقم مذكور في مستند المقاول",
                        "en": "Figure stated in contractor document"
                      },
                      "figure": {
                        "value": 99.6,
                        "unit": "%"
                      },
                      "document": {
                        "source_document_id": "DEMO-CONTRACTOR-MONTHLY-REPORT-2026-08",
                        "source_version": "v1",
                        "source_type": "pdf",
                        "page": 4,
                        "section": "2.1 Fleet availability (synthetic)",
                        "locator": {
                          "paragraph": 2,
                          "char_start": 0,
                          "char_end": 88
                        },
                        "extracted_text": "Fleet availability for August 2026 was 99.6%, meeting the contractual target of 99.5%.",
                        "source_hash": "sha256:0000000000000000000000000000000000000000000000000000000000000001"
                      },
                      "children": []
                    },
                    {
                      "ref": {
                        "sourceSystem": "railmind",
                        "entityType": "kpi_observation",
                        "entityId": "kpi_01M1RG5F800000000000000001",
                        "observedAt": "2026-08-31T23:59:59Z"
                      },
                      "resolved": true,
                      "kind": "platform_record",
                      "producer": "railmind",
                      "label": {
                        "en": "Availability",
                        "ar": "الإتاحية"
                      },
                      "figure": {
                        "value": 97.883,
                        "unit": "%"
                      },
                      "children": [
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1001",
                            "observedAt": "2026-08-03T08:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1002",
                            "observedAt": "2026-08-10T10:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1003",
                            "observedAt": "2026-08-17T09:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1004",
                            "observedAt": "2026-08-25T06:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1005",
                            "observedAt": "2026-08-29T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1006",
                            "observedAt": "2026-08-30T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1007",
                            "observedAt": "2026-08-12T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1008",
                            "observedAt": "2026-08-18T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1009",
                            "observedAt": "2026-08-06T14:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1010",
                            "observedAt": "2026-08-08T04:30:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1011",
                            "observedAt": "2026-08-04T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1012",
                            "observedAt": "2026-08-15T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1013",
                            "observedAt": "2026-08-11T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1014",
                            "observedAt": "2026-08-21T09:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        },
                        {
                          "ref": {
                            "sourceSystem": "maximo",
                            "entityType": "work-order",
                            "entityId": "WO-1015",
                            "observedAt": "2026-08-20T07:00:00Z"
                          },
                          "resolved": true,
                          "kind": "source_record",
                          "children": []
                        }
                      ]
                    },
                    {
                      "ref": {
                        "sourceSystem": "maximo",
                        "entityType": "work-order",
                        "entityId": "WO-1001",
                        "observedAt": "2026-08-03T08:00:00Z"
                      },
                      "resolved": true,
                      "kind": "source_record",
                      "children": []
                    }
                  ]
                }
              ]
            }
          ]
        },
        "figures": [
          {
            "entity": "mutabasir:evidence_object:ev_01M1RCQKM00000000000000001",
            "label": {
              "ar": "رقم مذكور في مستند المقاول",
              "en": "Figure stated in contractor document"
            },
            "figure": {
              "value": 99.6,
              "unit": "%"
            },
            "sources": [
              {
                "sourceSystem": "mutabasir",
                "entityType": "evidence_object",
                "entityId": "ev_01M1RCQKM00000000000000001",
                "observedAt": "2026-09-05T09:00:00Z",
                "snapshotHash": "sha256:0000000000000000000000000000000000000000000000000000000000000001"
              }
            ],
            "opensSource": true
          },
          {
            "entity": "railmind:kpi_observation:kpi_01M1RG5F800000000000000001",
            "label": {
              "en": "Availability",
              "ar": "الإتاحية"
            },
            "figure": {
              "value": 97.883,
              "unit": "%"
            },
            "sources": [
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1001",
                "observedAt": "2026-08-03T08:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1002",
                "observedAt": "2026-08-10T10:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1003",
                "observedAt": "2026-08-17T09:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1004",
                "observedAt": "2026-08-25T06:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1005",
                "observedAt": "2026-08-29T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1006",
                "observedAt": "2026-08-30T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1007",
                "observedAt": "2026-08-12T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1008",
                "observedAt": "2026-08-18T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1009",
                "observedAt": "2026-08-06T14:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1010",
                "observedAt": "2026-08-08T04:30:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1011",
                "observedAt": "2026-08-04T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1012",
                "observedAt": "2026-08-15T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1013",
                "observedAt": "2026-08-11T07:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1014",
                "observedAt": "2026-08-21T09:00:00Z"
              },
              {
                "sourceSystem": "maximo",
                "entityType": "work-order",
                "entityId": "WO-1015",
                "observedAt": "2026-08-20T07:00:00Z"
              }
            ],
            "opensSource": true
          }
        ],
        "unresolved": [],
        "decisionGrade": false,
        "reasons": [
          "Exception is not decision-grade: Finding has no recorded approval."
        ]
      },
      "links": {
        "execflow:decision:dec_01M1XHH1M00000000000000001": {
          "domain": "execflow",
          "status": "not_configured",
          "href": null,
          "precision": null,
          "note": "No base URL is configured for execflow."
        },
        "vertex:finding:fnd_01M1V9DXG00000000000000001": {
          "domain": "vertex",
          "status": "not_configured",
          "href": null,
          "precision": null,
          "note": "No base URL is configured for vertex."
        },
        "mutabasir:evidence_object:ev_01M1RCQKM00000000000000001": {
          "domain": "mutabasir",
          "status": "not_configured",
          "href": null,
          "precision": null,
          "note": "No base URL is configured for mutabasir."
        }
      }
    }
  }
};
