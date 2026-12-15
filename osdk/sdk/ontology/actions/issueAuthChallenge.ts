import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace issueAuthChallenge {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    challengeNonce: {
      displayName: 'ChallengeNonce';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    createdAt: {
      displayName: 'CreatedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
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
    expiresAt: {
      displayName: 'ExpiresAt';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    governanceStatus: {
      displayName: 'GovernanceStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    isAuthenticated: {
      displayName: 'IsAuthenticated';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    issuedAt: {
      displayName: 'IssuedAt';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    sessionTokenHash: {
      displayName: 'SessionTokenHash';
      multiplicity: false;
      nullable: false;
      type: 'string';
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
   * Issue a new SFA authentication session with a challenge nonce for did:key verification.
   */
  export interface Params {
    readonly challengeNonce: ActionParam.PrimitiveType<'string'>;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly expiresAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly isAuthenticated: ActionParam.PrimitiveType<'boolean'>;

    readonly issuedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly sessionTokenHash: ActionParam.PrimitiveType<'string'>;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Issue a new SFA authentication session with a challenge nonce for did:key verification.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: issueAuthChallenge.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<issueAuthChallenge.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Issue a new SFA authentication session with a challenge nonce for did:key verification.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} challengeNonce
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"timestamp">} [expiresAt]
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"boolean">} isAuthenticated
 * @param {ActionParam.PrimitiveType<"timestamp">} [issuedAt]
 * @param {ActionParam.PrimitiveType<"string">} sessionTokenHash
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface issueAuthChallenge extends ActionDefinition<issueAuthChallenge.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'issueAuthChallenge';
    description: 'Issue a new SFA authentication session with a challenge nonce for did:key verification.';
    displayName: 'Issue Auth Challenge';
    modifiedEntities: {
      SfaAuthSession: {
        created: true;
        modified: false;
      };
    };
    parameters: issueAuthChallenge.ParamsDefinition;
    rid: 'ri.action.issue-auth-challenge';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'issue-auth-challenge';

    signatures: issueAuthChallenge.Signatures;
  };
  apiName: 'issueAuthChallenge';
  type: 'action';
  unsanitizedApiName: 'issue-auth-challenge';
  osdkMetadata: typeof $osdkMetadata;
}

export const issueAuthChallenge: issueAuthChallenge = {
  apiName: 'issueAuthChallenge',
  type: 'action',
  unsanitizedApiName: 'issue-auth-challenge',
  osdkMetadata: $osdkMetadata,
};
