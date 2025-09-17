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
export class JobSiteService {
  constructor(@inject(IRepository) private repository: IRepository) {}

  /**
   * Populates JobSite Mapping Table.
   * @param item The item to be uploaded.
   * @returns A Promise that resolves to the PutObjectCommandOutput.
   */
  async populateJobSiteTable(item: any): Promise<any> {
    console.log('item in populateJobSiteTable:', item);
    if (!item.job_no || !item.site) {
      throw new Error('Job number and site are required fields.');
    }
    let params: {
      job_no: string;
      site: string[];
    } = {
      job_no: item.job_no,
      site: item.site,
    };
    console.log('params in populateJobSiteTable:', params);
    console.info(`Inserting new item...`, item);
    return await this.repository.writeItemJobSite(item);
  }

async deleteJobSiteTable(mappingId: string): Promise<any> {
    if (!mappingId) {
      throw new Error('Mapping ID is required to delete a record.');
    }
    console.info(`Deleting mapping with ID: ${mappingId}`);
    return await this.repository.removeItem('Job_Site', 'job_no', mappingId);
  }

}
