import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace qualifyLead {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    contactName: {
      displayName: 'ContactName';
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
    firstContactedAt: {
      displayName: 'FirstContactedAt';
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
    isQualified: {
      displayName: 'IsQualified';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    qualificationScore: {
      displayName: 'QualificationScore';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    sourceChannel: {
      displayName: 'SourceChannel';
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
   * Evaluate a lead against qualification criteria and set isQualified to true.
   */
  export interface Params {
    readonly contactName: ActionParam.PrimitiveType<'string'>;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly firstContactedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly isQualified?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly qualificationScore: ActionParam.PrimitiveType<'integer'>;

    readonly sourceChannel: ActionParam.PrimitiveType<'string'>;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Evaluate a lead against qualification criteria and set isQualified to true.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: qualifyLead.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<qualifyLead.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Evaluate a lead against qualification criteria and set isQualified to true.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} contactName
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"timestamp">} [firstContactedAt]
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"boolean">} [isQualified]
 * @param {ActionParam.PrimitiveType<"integer">} qualificationScore
 * @param {ActionParam.PrimitiveType<"string">} sourceChannel
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface qualifyLead extends ActionDefinition<qualifyLead.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'qualifyLead';
    description: 'Evaluate a lead against qualification criteria and set isQualified to true.';
    displayName: 'Qualify Lead';
    modifiedEntities: {
      LeadRecord: {
        created: true;
        modified: false;
      };
    };
    parameters: qualifyLead.ParamsDefinition;
    rid: 'ri.action.qualify-lead';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'qualify-lead';

    signatures: qualifyLead.Signatures;
  };
  apiName: 'qualifyLead';
  type: 'action';
  unsanitizedApiName: 'qualify-lead';
  osdkMetadata: typeof $osdkMetadata;
}

export const qualifyLead: qualifyLead = {
  apiName: 'qualifyLead',
  type: 'action',
  unsanitizedApiName: 'qualify-lead',
  osdkMetadata: $osdkMetadata,
};
