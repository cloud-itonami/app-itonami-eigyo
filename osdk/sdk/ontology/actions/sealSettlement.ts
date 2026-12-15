import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace sealSettlement {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    createdAt: {
      displayName: 'CreatedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    didKey: {
      displayName: 'DidKey';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    egressPermitted: {
      displayName: 'EgressPermitted';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    entityId: {
      displayName: 'EntityId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    executionMode: {
      displayName: 'ExecutionMode';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    governanceStatus: {
      displayName: 'GovernanceStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    ipfsCid: {
      displayName: 'IpfsCid';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    sealedAt: {
      displayName: 'SealedAt';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    sealedPayloadHash: {
      displayName: 'SealedPayloadHash';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    settlementAmount: {
      displayName: 'SettlementAmount';
      multiplicity: false;
      nullable: true;
      type: 'double';
    };
    updatedAt: {
      displayName: 'UpdatedAt';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    validationDigest: {
      displayName: 'ValidationDigest';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
  };

  /**
   * Create an E2EE-sealed settlement record with did:key signing and IPFS CID storage.
   */
  export interface Params {
    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly didKey: ActionParam.PrimitiveType<'string'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly ipfsCid: ActionParam.PrimitiveType<'string'>;

    readonly sealedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly sealedPayloadHash: ActionParam.PrimitiveType<'string'>;

    readonly settlementAmount?: ActionParam.PrimitiveType<'double'> | null;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Create an E2EE-sealed settlement record with did:key signing and IPFS CID storage.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: sealSettlement.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<sealSettlement.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Create an E2EE-sealed settlement record with did:key signing and IPFS CID storage.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"string">} didKey
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"string">} ipfsCid
 * @param {ActionParam.PrimitiveType<"timestamp">} [sealedAt]
 * @param {ActionParam.PrimitiveType<"string">} sealedPayloadHash
 * @param {ActionParam.PrimitiveType<"double">} [settlementAmount]
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface sealSettlement extends ActionDefinition<sealSettlement.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'sealSettlement';
    description: 'Create an E2EE-sealed settlement record with did:key signing and IPFS CID storage.';
    displayName: 'Seal Settlement';
    modifiedEntities: {
      SealedSettlementRecord: {
        created: true;
        modified: false;
      };
    };
    parameters: sealSettlement.ParamsDefinition;
    rid: 'ri.action.seal-settlement';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'seal-settlement';

    signatures: sealSettlement.Signatures;
  };
  apiName: 'sealSettlement';
  type: 'action';
  unsanitizedApiName: 'seal-settlement';
  osdkMetadata: typeof $osdkMetadata;
}

export const sealSettlement: sealSettlement = {
  apiName: 'sealSettlement',
  type: 'action',
  unsanitizedApiName: 'seal-settlement',
  osdkMetadata: $osdkMetadata,
};
