import {
  type InterfaceType,
  type ObjectType,
  OntologyEntityTypeEnum,
  defineCreateObjectAction,
  defineLink,
  defineObject,
  importOntologyEntity,
  importSharedPropertyType,
} from "@osdk/maker";

const str = () => ({ type: "string" as const });
const int = () => ({ type: "integer" as const });
const dbl = () => ({ type: "double" as const });
const bool = () => ({ type: "boolean" as const });
const ts = () => ({ type: "timestamp" as const });

const oneOf = (values: readonly string[]) => ({
  type: "oneOf" as const,
  oneOf: values.map((value) => ({
    label: value,
    value: { type: "string" as const, string: value },
  })),
});

const reqStr = () => ({ customParameterType: "string" as const, required: true });
const reqInt = () => ({ customParameterType: "integer" as const, required: true });
const reqDbl = () => ({ customParameterType: "double" as const, required: true });
const reqBool = () => ({ customParameterType: "boolean" as const, required: true });
const reqTs = () => ({ customParameterType: "timestamp" as const, required: true });
const reqChoice = (values: readonly string[]) => ({
  customParameterType: "string" as const,
  required: true,
  allowedValues: oneOf(values),
});

// Canonical SharedPropertyTypes imported from com-junkawasaki/west-manifest governance-core (zero local duplication)
export const sptValidationDigest = importSharedPropertyType({
  apiName: "validationDigest",
  packageName: "gov",
  typeHint: "string",
});
export const sptExecutionMode = importSharedPropertyType({
  apiName: "executionMode",
  packageName: "gov",
  typeHint: "string",
});
export const sptEgressPermitted = importSharedPropertyType({
  apiName: "egressPermitted",
  packageName: "gov",
  typeHint: "boolean",
});
export const sptGovernanceStatus = importSharedPropertyType({
  apiName: "governanceStatus",
  packageName: "gov",
  typeHint: "string",
});

// Canonical InterfaceType imported from west-manifest.governance-core
export const extDomainGovernedArtifact = {
  __type: OntologyEntityTypeEnum.INTERFACE_TYPE,
  apiName: "gov.DomainGovernedArtifact",
  displayMetadata: {
    displayName: "DomainGovernedArtifact",
    description: "Canonical governed artifact interface imported from west-manifest governance-core.",
  },
  status: { type: "active" as const },
  extendsInterfaces: [],
  links: [],
  propertiesV2: {
    "gov.validationDigest": { required: true, sharedPropertyType: sptValidationDigest },
    "gov.executionMode": { required: true, sharedPropertyType: sptExecutionMode },
    "gov.egressPermitted": { required: true, sharedPropertyType: sptEgressPermitted },
    "gov.governanceStatus": { required: true, sharedPropertyType: sptGovernanceStatus },
  },
  propertiesV3: {
    "gov.validationDigest": { required: true, sharedPropertyType: sptValidationDigest },
    "gov.executionMode": { required: true, sharedPropertyType: sptExecutionMode },
    "gov.egressPermitted": { required: true, sharedPropertyType: sptEgressPermitted },
    "gov.governanceStatus": { required: true, sharedPropertyType: sptGovernanceStatus },
  },
} as const;
importOntologyEntity(extDomainGovernedArtifact as unknown as Parameters<typeof importOntologyEntity>[0]);

// Canonical parent ObjectTypes imported for cross-ontology defineLink
export const extRepositoryAnchor = {
  __type: OntologyEntityTypeEnum.OBJECT_TYPE,
  apiName: "gov.RepositoryAnchor",
  displayName: "Repository Anchor",
  pluralDisplayName: "Repository Anchors",
  primaryKeyPropertyApiName: "repoId",
  titlePropertyApiName: "repoId",
  properties: [
    { apiName: "repoId", type: "string", displayName: "Repository ID" },
    { apiName: "org", type: "string", displayName: "Owned Organization" },
    { apiName: "verificationState", type: "string", displayName: "Verification State" },
  ],
} as const;
importOntologyEntity(extRepositoryAnchor as unknown as Parameters<typeof importOntologyEntity>[0]);

export const extCanonicalParent = {
  __type: OntologyEntityTypeEnum.OBJECT_TYPE,
  apiName: "oac.SekaiShushuDomain",
  displayName: "Sekai Shushu Domain",
  pluralDisplayName: "Sekai Shushu Domains",
  primaryKeyPropertyApiName: "domainId",
  titlePropertyApiName: "domainId",
  properties: [
    { apiName: "domainId", type: "string", displayName: "Canonical Parent ID" },
    { apiName: "canonicalCode", type: "string", displayName: "Canonical Code" },
  ],
} as const;
importOntologyEntity(extCanonicalParent as unknown as Parameters<typeof importOntologyEntity>[0]);

const interfaceMapping = [
  {
    implements: extDomainGovernedArtifact as unknown as InterfaceType,
    propertyMapping: [
      { interfaceProperty: "gov.validationDigest", mapsTo: "validationDigest" },
      { interfaceProperty: "gov.executionMode", mapsTo: "executionMode" },
      { interfaceProperty: "gov.egressPermitted", mapsTo: "egressPermitted" },
      { interfaceProperty: "gov.governanceStatus", mapsTo: "governanceStatus" },
    ],
  },
];

export const objLeadRecord = defineObject({
  apiName: "LeadRecord",
  displayName: "Lead Record",
  pluralDisplayName: "Lead Records",
  description: "A prospective business contact tracked through the qualification pipeline.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    contactName: str(),
    companyName: str(),
    qualificationScore: int(),
    isQualified: bool(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objDealRecord = defineObject({
  apiName: "DealRecord",
  displayName: "Deal Record",
  pluralDisplayName: "Deal Records",
  description: "An active sales opportunity progressing through defined pipeline stages.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    dealStage: str(),
    dealValue: dbl(),
    isClosed: bool(),
    closedAt: ts(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objSealedSettlementRecord = defineObject({
  apiName: "SealedSettlementRecord",
  displayName: "Sealed Settlement Record",
  pluralDisplayName: "Sealed Settlement Records",
  description: "An on-chain settlement record sealed with cryptographic attestation upon deal closure.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    settlementDigest: str(),
    sealedAt: ts(),
    isSealed: bool(),
    settlementAmount: dbl(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objTitheDistribution = defineObject({
  apiName: "TitheDistribution",
  displayName: "Tithe Distribution",
  pluralDisplayName: "Tithe Distributions",
  description: "A computed tithe allocation derived from a sealed settlement.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    titheAmount: dbl(),
    titheRate: dbl(),
    isDistributed: bool(),
    distributedAt: ts(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objSfaAuthSession = defineObject({
  apiName: "SfaAuthSession",
  displayName: "SFA Auth Session",
  pluralDisplayName: "SFA Auth Sessions",
  description: "An authentication session for the Sealed File Archive (SFA) using DID-key challenge/response.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    didKey: str(),
    challengeDigest: str(),
    isAuthenticated: bool(),
    issuedAt: ts(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const linkQualifiedLeadToDeal = defineLink({
  apiName: "qualifiedLeadToDeal",
  one: {
    object: objLeadRecord,
    metadata: {
      apiName: "deals",
      displayName: "deals",
      pluralDisplayName: "deals",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objDealRecord,
    metadata: {
      apiName: "sourceLead",
      displayName: "sourceLead",
      pluralDisplayName: "sourceLead",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkClosedDealToSettlement = defineLink({
  apiName: "closedDealToSettlement",
  one: {
    object: objDealRecord,
    metadata: {
      apiName: "settlements",
      displayName: "settlements",
      pluralDisplayName: "settlements",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objSealedSettlementRecord,
    metadata: {
      apiName: "sourceDeal",
      displayName: "sourceDeal",
      pluralDisplayName: "sourceDeal",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkSettlementToTithe = defineLink({
  apiName: "settlementToTithe",
  one: {
    object: objSealedSettlementRecord,
    metadata: {
      apiName: "tithes",
      displayName: "tithes",
      pluralDisplayName: "tithes",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objTitheDistribution,
    metadata: {
      apiName: "sourceSettlement",
      displayName: "sourceSettlement",
      pluralDisplayName: "sourceSettlement",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkAuthSessionToSettlement = defineLink({
  apiName: "authSessionToSettlement",
  one: {
    object: objSfaAuthSession,
    metadata: {
      apiName: "authorizedSettlements",
      displayName: "authorizedSettlements",
      pluralDisplayName: "authorizedSettlements",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objSealedSettlementRecord,
    metadata: {
      apiName: "authorizingSession",
      displayName: "authorizingSession",
      pluralDisplayName: "authorizingSession",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkToRepositoryAnchor = defineLink({
  apiName: "eigyoSalesPipelineToRepositoryAnchor",
  one: {
    object: extRepositoryAnchor as unknown as ObjectType,
    metadata: {
      apiName: "eigyoSalesPipelineGovernedRecords",
      displayName: "eigyoSalesPipelineGovernedRecords",
      pluralDisplayName: "eigyoSalesPipelineGovernedRecords",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objLeadRecord,
    metadata: {
      apiName: "repositoryAnchor",
      displayName: "repositoryAnchor",
      pluralDisplayName: "repositoryAnchor",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "repositoryAnchorId",
});

export const linkToCanonicalParent = defineLink({
  apiName: "eigyoSalesPipelineToCanonicalParent",
  one: {
    object: extCanonicalParent as unknown as ObjectType,
    metadata: {
      apiName: "eigyoSalesPipelineDomainItems",
      displayName: "eigyoSalesPipelineDomainItems",
      pluralDisplayName: "eigyoSalesPipelineDomainItems",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objLeadRecord,
    metadata: {
      apiName: "canonicalDomain",
      displayName: "canonicalDomain",
      pluralDisplayName: "canonicalDomain",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "canonicalTargetId",
});

export const actionQualifyLead = defineCreateObjectAction({
  objectType: objLeadRecord,
  apiName: "qualify-lead",
  displayName: "Qualify Lead",
  description: "Evaluate a lead's qualification score and mark it as qualified or disqualified.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    contactName: reqStr(),
    companyName: reqStr(),
    qualificationScore: reqInt(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionAdvanceDealStage = defineCreateObjectAction({
  objectType: objDealRecord,
  apiName: "advance-deal-stage",
  displayName: "Advance Deal Stage",
  description: "Move a deal to the next pipeline stage or mark it as closed.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    dealStage: reqStr(),
    dealValue: reqDbl(),
    isClosed: reqBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionSealSettlement = defineCreateObjectAction({
  objectType: objSealedSettlementRecord,
  apiName: "seal-settlement",
  displayName: "Seal Settlement",
  description: "Apply a cryptographic seal to a settlement record, computing its SHA-256 digest.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    settlementDigest: reqStr(),
    sealedAt: reqTs(),
    isSealed: reqBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionComputeTithe = defineCreateObjectAction({
  objectType: objTitheDistribution,
  apiName: "compute-tithe",
  displayName: "Compute Tithe",
  description: "Calculate the tithe amount from a sealed settlement using the configured rate.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    titheAmount: reqDbl(),
    titheRate: reqDbl(),
    isDistributed: reqBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionIssueAuthChallenge = defineCreateObjectAction({
  objectType: objSfaAuthSession,
  apiName: "issue-auth-challenge",
  displayName: "Issue Auth Challenge",
  description: "Issue a DID-key challenge for a new SFA authentication session.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    didKey: reqStr(),
    challengeDigest: reqStr(),
    isAuthenticated: reqBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});
