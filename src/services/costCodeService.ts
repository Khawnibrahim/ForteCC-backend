import {inject, injectable} from 'tsyringe';
import {IRepository} from '../interfaces';
import {
  cardMappingByEmailParams,
  cardMappingParams,
  TransacationsByCardNoParams,
  DynamoQueryWithIndexParamsString,
} from '../repository/params';
import {AttributeValue} from '@aws-sdk/client-dynamodb';
import {ValidationError} from '../errors';
import {unmarshall} from '@aws-sdk/util-dynamodb';

/**
 * Service for handling file uploads to S3.
 */
@injectable()
export class CostCodeService {
  constructor(@inject(IRepository) private repository: IRepository) {}

  /**
   * Populates CostCode Mapping Table.
   * @param item The item to be uploaded.
   * @returns A Promise that resolves to the PutObjectCommandOutput.
   */
  async populateCostCodeTable(item: any): Promise<any> {
    if (!item.cost_code || !item.gl_account) {
      throw new Error('Cost code and GL accounts are required fields.');
    }
    let params: {
      costcode: string;
      gl_accounts: string[];
    } = {
      costcode: item.cost_code,
      gl_accounts: item.gl_account,
    };
    console.log('params in populateCostCodeTable:', params);
    
    // await this.checkUniqueAttr(params);
    // Insert only if costcode and gl_accounts are all unique
    console.info(`Inserting new item...`, item);
    return await this.repository.writeItemCostCode(item);
  }

    async deleteCostCodeTable(mappingId: string): Promise<any> {
    if (!mappingId) {
      throw new Error('Mapping ID is required to delete a record.');
    }
    console.info(`Deleting mapping with ID: ${mappingId}`);
    return await this.repository.removeItem('CostCode_GLAccounts', 'cost_code', mappingId);
  }

  async patchCostCodeTable(mappingId: any, item: any): Promise<any> {
    const indexMapping: Record<string, string> = {
      gl_account: 'cost_code', // for item value gl_account, use cost_code as the index column
      job_no: 'cost_code', // for item value job_no, use job_no_index as the index column
    };
    const updates: Record<string, AttributeValue> = {};
    // Run all uniqueness checks concurrently
    await Promise.all(
      Object.entries(indexMapping)
        .filter(([key]) => item[key]) // Filter out missing fields
        .map(async ([key, indexName]) => {
          const value = item[key];
          if (Array.isArray(value)) {
            // Already DynamoDB AttributeValues
            updates[key] = {L: value};
          } else {
            updates[key] = {S: value};
          }
        }),
    );
    console.info(`Patching item with ID: ${mappingId}`, updates);
    return await this.repository.patchItem(
      'CostCode_GLAccounts',
      'cost_code',
      mappingId,
      updates,
    );
  }
}
