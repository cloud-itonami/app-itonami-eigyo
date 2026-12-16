export const REPO_FULL_NAME = "cloud-itonami/app-itonami-eigyo" as const;
export const ONTOLOGY_RID = "ri.ontology.main.ontology.cloud-itonami-app-itonami-eigyo-v1" as const;
export const ONTOLOGY_NAMESPACE = "cloud.itonami.eigyosalespipeline" as const;
export const ONTOLOGY_API_NAME = "cloudItonamiAppItonamiEigyo" as const;
export const ONTOLOGY_DISPLAY_NAME = "Eigyo Sales Pipeline" as const;
export const ONTOLOGY_SUMMARY = "Ontology for the eigyo sales pipeline covering lead qualification, deal lifecycle, sealed on-chain settlements, tithe distribution, and SFA authentication sessions." as const;
export const INTERFACE_API_NAME = "gov.DomainGovernedArtifact" as const;
export const CROSS_ONTOLOGY_MODE = true as const;
export const ONTOLOGY_VERIFICATION_STATE = "hypothesis" as const;
export const CANONICAL_PARENT_OBJECT = "oac.SekaiShushuDomain" as const;
export const CANONICAL_PARENT_INTERFACE = "gov.DomainGovernedArtifact" as const;
export const IMPORTED_ONTOLOGY_REFS = ["west-manifest.governance-core (gov.DomainGovernedArtifact, gov.RepositoryAnchor)","itonami.oac.keisan.shushu (oac.SekaiShushuDomain)"] as const;
export const CROSS_ONTOLOGY_LINKS = [
  {
    "apiName": "eigyoSalesPipelineToRepositoryAnchor",
    "fromObject": "LeadRecord",
    "targetObject": "gov.RepositoryAnchor",
    "targetOntology": "west-manifest.governance-core",
    "foreignKey": "repositoryAnchorId"
  },
  {
    "apiName": "eigyoSalesPipelineToCanonicalParent",
    "fromObject": "LeadRecord",
    "targetObject": "oac.SekaiShushuDomain",
    "targetOntology": "itonami.oac.keisan.shushu",
    "foreignKey": "canonicalTargetId"
  }
] as const;
export const MD_DOCS_INDEXED = 4 as const;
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
