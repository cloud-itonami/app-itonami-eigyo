export const REPO_FULL_NAME = "cloud-itonami/app-itonami-eigyo" as const;
export const ONTOLOGY_RID = "ri.ontology.main.ontology.cloud-itonami-app-itonami-eigyo-v1" as const;
export const ONTOLOGY_NAMESPACE = "cloud.itonami.eigyosalespipeline" as const;
export const ONTOLOGY_API_NAME = "cloudItonamiAppItonamiEigyo" as const;
export const ONTOLOGY_DISPLAY_NAME = "Eigyo Sales Pipeline Ontology" as const;
export const ONTOLOGY_SUMMARY = "Ontology for the eigyo sales pipeline covering lead qualification, deal stage management, sealed on-chain settlement records, tithe distribution, and SFA authentication." as const;
export const INTERFACE_API_NAME = "DomainGovernedArtifact" as const;
export const SDK_PACKAGE_NAME = "@itonami/eigyo-sales-pipeline-osdk/1" as const;
export const GREEN_CROSS_ADR = "ADR-2608130100" as const;
export const CREDENTIAL_CARDS_ADR = "ADR-0093" as const;
export const RESERVED_YATAVERSE_PORT = 8788 as const;

export const EXECUTION_MODES = ["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"] as const;
export type ExecutionMode = (typeof EXECUTION_MODES)[number];

export const GOVERNANCE_STATUSES = ["admitted", "passed", "recorded", "blocked"] as const;
export type GovernanceStatus = (typeof GOVERNANCE_STATUSES)[number];

export const OBJECT_TYPE_PRIMARY_KEYS = {
  "LeadRecord": "entityId",
  "DealRecord": "entityId",
  "SealedSettlementRecord": "entityId",
  "TitheDistribution": "entityId",
  "SfaAuthSession": "entityId"
} as const;
export const ACTION_BINDINGS = {
  "qualify-lead": {
    "objectType": "LeadRecord",
    "primaryKey": "entityId"
  },
  "advance-deal-stage": {
    "objectType": "DealRecord",
    "primaryKey": "entityId"
  },
  "seal-settlement": {
    "objectType": "SealedSettlementRecord",
    "primaryKey": "entityId"
  },
  "compute-tithe": {
    "objectType": "TitheDistribution",
    "primaryKey": "entityId"
  },
  "issue-auth-challenge": {
    "objectType": "SfaAuthSession",
    "primaryKey": "entityId"
  }
} as const;
export type ActionApiName = keyof typeof ACTION_BINDINGS;
