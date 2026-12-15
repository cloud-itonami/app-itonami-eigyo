import {
  defineCreateObjectAction,
  defineInterface,
  defineLink,
  defineObject,
  defineSharedPropertyType,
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

export const sptValidationDigest = defineSharedPropertyType({
  apiName: "validationDigest",
  displayName: "Validation Digest",
  type: "string",
  description: "SHA-256 digest binding VALIDATE_ONLY admission to VALIDATE_AND_EXECUTE.",
});
export const sptExecutionMode = defineSharedPropertyType({
  apiName: "executionMode",
  displayName: "Execution Mode",
  type: "string",
  description: "Palantir OSDK governed execution mode.",
});
export const sptEgressPermitted = defineSharedPropertyType({
  apiName: "egressPermitted",
  displayName: "Egress Permitted",
  type: "boolean",
  description: "Green-Cross ADR-2608130100 egress posture (false by default).",
});
export const sptGovernanceStatus = defineSharedPropertyType({
  apiName: "governanceStatus",
  displayName: "Governance Status",
  type: "string",
  description: "Fail-closed OSDK governance state.",
});

export const domainGovernedArtifact = defineInterface({
  apiName: "DomainGovernedArtifact",
  displayName: "DomainGovernedArtifact",
  description: "Common governed interface for cloud-itonami/app-itonami-eigyo under ADR-2608130100 and ADR-0093.",
  properties: {
    validationDigest: sptValidationDigest,
    executionMode: sptExecutionMode,
    egressPermitted: sptEgressPermitted,
    governanceStatus: sptGovernanceStatus,
  },
});

const interfaceMapping = [
  {
    implements: domainGovernedArtifact,
    propertyMapping: [
      { interfaceProperty: "validationDigest", mapsTo: "validationDigest" },
      { interfaceProperty: "executionMode", mapsTo: "executionMode" },
      { interfaceProperty: "egressPermitted", mapsTo: "egressPermitted" },
      { interfaceProperty: "governanceStatus", mapsTo: "governanceStatus" },
    ],
  },
];

export const objLeadRecord = defineObject({
  apiName: "LeadRecord",
  displayName: "Lead Record",
  pluralDisplayName: "Lead Records",
  description: "A prospective business contact tracked through the sales pipeline before deal conversion.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    sourceChannel: str(),
    contactName: str(),
    qualificationScore: int(),
    isQualified: bool(),
    firstContactedAt: ts(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objDealRecord = defineObject({
  apiName: "DealRecord",
  displayName: "Deal Record",
  pluralDisplayName: "Deal Records",
  description: "An active or closed sales opportunity derived from a qualified lead.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    dealStage: str(),
    dealValue: dbl(),
    probabilityPercent: dbl(),
    isClosed: bool(),
    closedAt: ts(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objSealedSettlementRecord = defineObject({
  apiName: "SealedSettlementRecord",
  displayName: "Sealed Settlement Record",
  pluralDisplayName: "Sealed Settlement Records",
  description: "An E2EE-encrypted on-chain settlement record created upon deal closure, stored in D1 with did:key authentication.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    didKey: str(),
    sealedPayloadHash: str(),
    ipfsCid: str(),
    settlementAmount: dbl(),
    sealedAt: ts(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objTitheDistribution = defineObject({
  apiName: "TitheDistribution",
  displayName: "Tithe Distribution",
  pluralDisplayName: "Tithe Distributions",
  description: "A tithe allocation record computed from deal settlement proceeds per the tithe module logic.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    tithePercent: dbl(),
    titheAmount: dbl(),
    isDistributed: bool(),
    distributedAt: ts(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objSfaAuthSession = defineObject({
  apiName: "SfaAuthSession",
  displayName: "SFA Auth Session",
  pluralDisplayName: "SFA Auth Sessions",
  description: "An authentication session for the sealed-form SFA (Stage-2) system using did:key challenge-response.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    sessionTokenHash: str(),
    challengeNonce: str(),
    isAuthenticated: bool(),
    issuedAt: ts(),
    expiresAt: ts(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const linkLeadToDeal = defineLink({
  apiName: "leadToDeal",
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
      apiName: "originatingLead",
      displayName: "originatingLead",
      pluralDisplayName: "originatingLead",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkDealToSettlement = defineLink({
  apiName: "dealToSettlement",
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
      apiName: "settledDeal",
      displayName: "settledDeal",
      pluralDisplayName: "settledDeal",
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
      apiName: "titheAllocations",
      displayName: "titheAllocations",
      pluralDisplayName: "titheAllocations",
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

export const linkSessionToDealAccess = defineLink({
  apiName: "sessionToDealAccess",
  one: {
    object: objSfaAuthSession,
    metadata: {
      apiName: "accessedDeals",
      displayName: "accessedDeals",
      pluralDisplayName: "accessedDeals",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objDealRecord,
    metadata: {
      apiName: "authenticatingSession",
      displayName: "authenticatingSession",
      pluralDisplayName: "authenticatingSession",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const actionQualifyLead = defineCreateObjectAction({
  objectType: objLeadRecord,
  apiName: "qualify-lead",
  displayName: "Qualify Lead",
  description: "Evaluate a lead against qualification criteria and set isQualified to true.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    sourceChannel: reqStr(),
    contactName: reqStr(),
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
  description: "Move a deal to the next pipeline stage and update probabilityPercent.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    dealStage: reqStr(),
    dealValue: reqDbl(),
    probabilityPercent: reqDbl(),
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
  description: "Create an E2EE-sealed settlement record with did:key signing and IPFS CID storage.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    didKey: reqStr(),
    sealedPayloadHash: reqStr(),
    ipfsCid: reqStr(),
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
  description: "Calculate tithe amount from a settlement record and mark as pending distribution.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    tithePercent: reqDbl(),
    titheAmount: reqDbl(),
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
  description: "Issue a new SFA authentication session with a challenge nonce for did:key verification.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    sessionTokenHash: reqStr(),
    challengeNonce: reqStr(),
    isAuthenticated: reqBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});
