import {inject, injectable} from 'tsyringe';
import {IRepository, ICostCodeService} from '../interfaces';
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
 * Service for handling cost code operations.
 */
@injectable()
export class CostCodeService implements ICostCodeService {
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
    return await this.repository.patchItem('CostCode_GLAccounts', 'cost_code', mappingId, updates);
  }

  /**
   * Extracts job_no array from DynamoDB stream image
   * Normalizes job numbers by trimming whitespace to avoid lookup mismatches
   */
  private extractJobNos(image: any): string[] {
    if (!image || !image.job_no) return [];
    const jobNoAttr = image.job_no;
    if (jobNoAttr.L && Array.isArray(jobNoAttr.L)) {
      return jobNoAttr.L.map((item: any) => item.S)
        .filter(Boolean)
        .map((jobNo: string) => jobNo.trim()); // Normalize whitespace
    }
    return [];
  }

  /**
   * Extracts cost_code from DynamoDB stream image
   */
  private extractCostCode(image: any): string | null {
    if (!image || !image.cost_code) return null;
    return image.cost_code.S || null;
  }

  /**
   * Adds a cost code to a job's cost_codes array (handles duplicates)
   */
  private async addCostCodeToJob(jobNo: string, costCode: string): Promise<void> {
    try {
      // Normalize job number (trim whitespace/tabs to match DB format)
      const normalizedJobNo = jobNo.trim();
      console.log(`🔍 Looking up job: "${normalizedJobNo}" (original: "${jobNo}")`);

      const job = await this.repository.getJob(normalizedJobNo);

      // If job doesn't exist, skip (don't create incomplete job records)
      if (!job) {
        console.log(
          `⚠️ Job "${normalizedJobNo}" does not exist in Job_Site table. Skipping cost code addition.`,
        );
        console.log(`   This prevents creating duplicate/incomplete job records.`);
        return;
      }

      const currentCostCodes = job.cost_codes || [];
      console.log(`📋 Current cost_codes for job "${normalizedJobNo}":`, currentCostCodes);

      // Check if cost code already exists
      if (currentCostCodes.includes(costCode)) {
        console.log(`Cost code ${costCode} already exists in job ${normalizedJobNo}, skipping.`);
        return;
      }

      // Add cost code to the array
      const updatedCostCodes = [...currentCostCodes, costCode];
      console.log(`🔄 Patching job "${normalizedJobNo}" with cost_codes:`, updatedCostCodes);

      // Use patchItem to update the existing job (simpler and consistent with rest of codebase)
      const updates: Record<string, AttributeValue> = {
        cost_codes: {L: updatedCostCodes.map((code) => ({S: code}))},
      };
      await this.repository.patchItem('Job_Site', 'job_no', normalizedJobNo, updates);
      console.log(`✅ Added cost code ${costCode} to job ${normalizedJobNo}`);
    } catch (err) {
      console.error(`❌ Error adding cost code ${costCode} to job ${jobNo}:`, err.message);
      console.error(`   Error details:`, err);
      // Continue processing other jobs even if one fails
    }
  }

  /**
   * Removes a cost code from a job's cost_codes array
   */
  private async removeCostCodeFromJob(jobNo: string, costCode: string): Promise<void> {
    try {
      // Normalize job number (trim whitespace/tabs to match DB format)
      const normalizedJobNo = jobNo.trim();
      const job = await this.repository.getJob(normalizedJobNo);
      if (!job) {
        console.log(`Job "${normalizedJobNo}" not found, skipping removal.`);
        return;
      }

      const currentCostCodes = job.cost_codes || [];
      const updatedCostCodes = currentCostCodes.filter((code: string) => code !== costCode);

      // Only update if there was a change
      if (updatedCostCodes.length !== currentCostCodes.length) {
        // Use patchItem to update the existing job
        const updates: Record<string, AttributeValue> = {
          cost_codes: {L: updatedCostCodes.map((code) => ({S: code}))},
        };
        await this.repository.patchItem('Job_Site', 'job_no', normalizedJobNo, updates);
        console.log(`✅ Removed cost code ${costCode} from job ${normalizedJobNo}`);
      } else {
        console.log(`Cost code ${costCode} not found in job ${normalizedJobNo}, skipping.`);
      }
    } catch (err) {
      console.error(`❌ Error removing cost code ${costCode} from job ${jobNo}:`, err.message);
      // Continue processing other jobs even if one fails
    }
  }

  /**
   * Manages DynamoDB stream events for CostCode_GLAccounts table.
   * When cost codes are created/updated/deleted, automatically syncs cost_codes array in Job_Site table.
   *
   * @param oldImage - The old image from DynamoDB stream (before change)
   * @param newImage - The new image from DynamoDB stream (after change)
   * @param eventName - The event type: INSERT, MODIFY, or REMOVE
   */
  async manageDynamodbStream(oldImage?: any, newImage?: any, eventName?: string): Promise<void> {
    console.log(`🚀 manageDynamodbStream triggered for event: ${eventName}`);

    const costCode = this.extractCostCode(newImage || oldImage);
    if (!costCode) {
      console.log('⚠️ No cost_code found in stream image, skipping processing.');
      return;
    }

    switch (eventName) {
      case 'INSERT':
        // Add cost code to all jobs in job_no array
        const newJobNos = this.extractJobNos(newImage);
        if (newJobNos.length === 0) {
          console.log(`No job_no values found for cost code ${costCode}, skipping.`);
          return;
        }
        console.log(`Adding cost code ${costCode} to ${newJobNos.length} job(s)...`);
        await Promise.all(newJobNos.map((jobNo) => this.addCostCodeToJob(jobNo, costCode)));
        break;

      case 'MODIFY':
        // Calculate diff: add to new jobs, remove from old jobs
        const oldJobNos = this.extractJobNos(oldImage);
        const modifiedJobNos = this.extractJobNos(newImage);

        // Jobs to remove cost code from (in old but not in new)
        const jobsToRemove = oldJobNos.filter((jobNo) => !modifiedJobNos.includes(jobNo));
        // Jobs to add cost code to (in new but not in old)
        const jobsToAdd = modifiedJobNos.filter((jobNo) => !oldJobNos.includes(jobNo));

        console.log(`Processing MODIFY for cost code ${costCode}:`);
        console.log(`  - Removing from ${jobsToRemove.length} job(s)`);
        console.log(`  - Adding to ${jobsToAdd.length} job(s)`);

        // Process removals and additions in parallel
        await Promise.all([
          ...jobsToRemove.map((jobNo) => this.removeCostCodeFromJob(jobNo, costCode)),
          ...jobsToAdd.map((jobNo) => this.addCostCodeToJob(jobNo, costCode)),
        ]);
        break;

      case 'REMOVE':
        // Remove cost code from all jobs in old job_no array
        const removedJobNos = this.extractJobNos(oldImage);
        if (removedJobNos.length === 0) {
          console.log(`No job_no values found in old image for cost code ${costCode}, skipping.`);
          return;
        }
        console.log(`Removing cost code ${costCode} from ${removedJobNos.length} job(s)...`);
        await Promise.all(
          removedJobNos.map((jobNo) => this.removeCostCodeFromJob(jobNo, costCode)),
        );
        break;

      default:
        console.log(`⚠️ Unhandled event type: ${eventName}`);
    }

    console.log(`✅ manageDynamodbStream completed for cost code ${costCode}`);
  }
}
