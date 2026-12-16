<!-- Auto-generated from osdk/ontology.mts + osdk/ontology.oac.kotoba. Do not hand-edit. -->
# cloud-itonami/app-itonami-eigyo — Palantir OSDK & Kotoba OaC

- **Ontology RID**: `ri.ontology.main.ontology.cloud-itonami-app-itonami-eigyo-v1`
- **Display Name**: Eigyo Sales Pipeline
- **Verification State**: `hypothesis`
- **Canonical Interface**: `gov.DomainGovernedArtifact` (zero local interface duplication)
- **Canonical Parent Target**: `oac.SekaiShushuDomain`
- **Cross-Ontology Links (2)**: `eigyoSalesPipelineToRepositoryAnchor` -> `gov.RepositoryAnchor`, `eigyoSalesPipelineToCanonicalParent` -> `oac.SekaiShushuDomain`
- **Indexed Markdown Artifacts**: 4 (`osdk/docs-manifest.oac.kotoba`)

## Local ObjectTypes (5)
- `LeadRecord` (PK: `entityId`) — A prospective business contact tracked through the qualification pipeline.
- `DealRecord` (PK: `entityId`) — An active sales opportunity progressing through defined pipeline stages.
- `SealedSettlementRecord` (PK: `entityId`) — An on-chain settlement record sealed with cryptographic attestation upon deal closure.
- `TitheDistribution` (PK: `entityId`) — A computed tithe allocation derived from a sealed settlement.
- `SfaAuthSession` (PK: `entityId`) — An authentication session for the Sealed File Archive (SFA) using DID-key challenge/response.
