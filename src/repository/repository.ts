import {inject, injectable} from 'tsyringe';
import {
  IPutObjectCommandFactory,
  IPutItemCommandFactory,
  IGetObjectCommandFactory,
  IBatchWriteItemCommandFactory,
  IPatchItemCommandFactory,
  IDynamoQueryWithIndexParamsFactory,
  IDynamoQueryParamsFactory,
  IBatchGetItemCommandFactory,
  IScanCommandFactory,
  IRemoveItemCommandFactory,
} from '../interfaces';
import {
  S3Client,
  PutObjectOutput,
  GetObjectOutput,
  ListObjectsV2CommandOutput,
  ListObjectsV2Command,
  CopyObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import {getSignedUrl} from '@aws-sdk/s3-request-presigner';
import {
  DynamoDBClient,
  PutItemOutput,
  UpdateItemCommandOutput,
  QueryCommandInput,
  AttributeValue,
  BatchGetItemCommand,
  DeleteItemCommand,
  DeleteItemCommandOutput,
  GetItemCommand,
  UpdateItemCommand,
} from '@aws-sdk/client-dynamodb'; // Import the BatchWriteItemCommand
import {
  S3Params,
  S3ParamsForReceiptUpload,
  DynamoParams,
  DynamoParamsCostCode,
  DynamoParamsJobSite,
  S3GetParams,
  DynamoBatchParams,
  DynamoPatchParams,
  DynamoScanParams,
  DynamoRemoveParams,
  DynamoDeleteParams,
  DynamoParamsPendingReceipts,
  DynamoSetCostCodesForJobParams,
} from './params';
import {unmarshall} from '@aws-sdk/util-dynamodb';

@injectable()
export class Repository {
  constructor(
    @inject('S3Client') private s3Client: S3Client,
    @inject('DynamoClient') private dynamoClient: DynamoDBClient,
    @inject(IPutObjectCommandFactory) private putObjectCommandFactory: IPutObjectCommandFactory,
    @inject(IPutItemCommandFactory) private putItemCommandFactory: IPutItemCommandFactory,
    @inject(IGetObjectCommandFactory) private getObjectCommandFactory: IGetObjectCommandFactory,
    @inject(IBatchWriteItemCommandFactory)
    private batchWriteItemCommandFactory: IBatchWriteItemCommandFactory,
    @inject(IPatchItemCommandFactory) private patchItemCommandFactory: IPatchItemCommandFactory,
    @inject(IRemoveItemCommandFactory) private removeItemCommandFactory: IRemoveItemCommandFactory,
    @inject(IDynamoQueryWithIndexParamsFactory)
    private dynamoQueryWithIndexParamsFactory: IDynamoQueryWithIndexParamsFactory,
    @inject(IDynamoQueryParamsFactory) private dynamoQueryParamsFactory: IDynamoQueryParamsFactory,
    @inject(IScanCommandFactory)
    private scanCommandFactory: IScanCommandFactory,
  ) {}

  /**
   * Retrieves an object from S3.
   *
   * @param {string} key - The key of the object to retrieve.
   * @returns {Promise<GetObjectOutput>} - A Promise that resolves to the retrieved object.
   */
  async getObject(key: string): Promise<GetObjectOutput> {
    try {
      const params = S3GetParams(key, process.env.TRANSACTION_FILE_BUCKET_NAME);
      const command = this.getObjectCommandFactory.create(params);
      console.info(`retrieving the object now...`);
      return await this.s3Client.send(command);
    } catch (err) {
      throw new Error(`Error while trying to get object from s3: ${err.message}`);
    }
  }

  /**
   * Uploads an object to S3.
   *
   * @param {any} body - The object body to upload.
   * @returns {Promise<PutObjectOutput>} - A Promise that resolves to the upload result.
   */
  async uploadObject(
    body: any,
    receipt?: any,
    filename?: string,
    transactionId?: string,
  ): Promise<PutObjectOutput> {
    try {
      const params = receipt
        ? S3ParamsForReceiptUpload(body, filename, transactionId)
        : S3Params(body);
      const command = this.putObjectCommandFactory.create(params);
      console.info(`uploading the object now...`);
      return await this.s3Client.send(command);
    } catch (err) {
      throw new Error(`Error while trying to upload object: ${err.message}`);
    }
  }

  /**
   * Lists objects in S3 bucket with the specified prefix.
   *
   * @param prefix - The prefix to filter objects by.
   * @returns {Promise<ListObjectsV2CommandOutput>} - A Promise that resolves to the list of S3 objects.
   */
  async listS3Objects(prefix: string): Promise<ListObjectsV2CommandOutput> {
    try {
      console.log(`🔍 Listing S3 objects with prefix: ${prefix}`);

      const params = {
        Bucket: process.env.BUCKET_NAME,
        Prefix: prefix,
        MaxKeys: 1000, // Limit to 1000 objects per request
      };

      const command = new ListObjectsV2Command(params);
      console.info(`Listing objects from S3 bucket: ${process.env.BUCKET_NAME}`);

      const result = await this.s3Client.send(command);
      console.log(`✅ Found ${result.Contents?.length || 0} objects with prefix: ${prefix}`);

      return result;
    } catch (error) {
      console.error(`❌ Error listing S3 objects with prefix ${prefix}:`, error);
      throw new Error(`Error while listing S3 objects: ${error.message}`);
    }
  }

  /**
   * Deletes an object from S3.
   *
   * @returns {Promise<void>} - A Promise that resolves when the deletion is complete.
   */
  async deleteObject(key: string): Promise<void> {
    try {
      const params = {
        Bucket: process.env.BUCKET_NAME,
        Key: key,
      };
      const command = new DeleteObjectCommand(params);
      console.info(`deleting the object now...`);
      await this.s3Client.send(command);
    } catch (err) {
      throw new Error(`Error while trying to delete object: ${err.message}`);
    }
  }

  /**
   * Copies an object within S3.
   *
   * @param sourceKey - The key of the source object.
   * @param destinationKey - The key of the destination object.
   * @returns A Promise that resolves when the copy operation is complete.
   */

  async copyObject(sourceKey: string, destinationKey: string): Promise<void> {
    try {
      const params = {
        Bucket: process.env.BUCKET_NAME,
        CopySource: `${process.env.BUCKET_NAME}/${sourceKey}`,
        Key: destinationKey,
      };
      const command = new CopyObjectCommand(params);
      console.info(`copying the object from ${sourceKey} to ${destinationKey}...`);
      await this.s3Client.send(command);
    } catch (err) {
      throw new Error(`Error while trying to copy object: ${err.message}`);
    }
  }

  /**
   * Writes an item to DynamoDB.
   *
   * @param {any} item - The item to write to DynamoDB.
   * @returns {Promise<PutItemOutput>} - A Promise that resolves to the write result.
   */
  async writeItem(item: any): Promise<PutItemOutput> {
    try {
      console.log('item', JSON.stringify(item, null, 2));
      const params = DynamoParams(item);
      console.log('params', JSON.stringify(params, null, 2));
      const command = this.putItemCommandFactory.create(params);
      console.info(`inserting the item now...`);
      console.info('command', JSON.stringify(command, null, 2));
      return await this.dynamoClient.send(command);
    } catch (err) {
      throw new Error(`Error while trying to write Item: ${err.message}`);
    }
  }

  /**
   * Writes an item to DynamoDB.
   *
   * @param {any} item - The item to write to DynamoDB.
   * @returns {Promise<PutItemOutput>} - A Promise that resolves to the write result.
   */
  async writeItemCostCode(item: any): Promise<PutItemOutput> {
    try {
      console.log('item', JSON.stringify(item, null, 2));
      const params = DynamoParamsCostCode(item);
      console.log('params', JSON.stringify(params, null, 2));
      const command = this.putItemCommandFactory.create(params);
      console.info(`inserting the item now...`);
      console.info('command', JSON.stringify(command, null, 2));
      return await this.dynamoClient.send(command);
    } catch (err) {
      throw new Error(`Error while trying to write Item: ${err.message}`);
    }
  }

  /**
   * Writes an item to DynamoDB.
   *
   * @param {any} item - The item to write to DynamoDB.
   * @returns {Promise<PutItemOutput>} - A Promise that resolves to the write result.
   */
  async writeItemJobSite(item: any): Promise<PutItemOutput> {
    try {
      console.log('item', JSON.stringify(item, null, 2));
      const params = DynamoParamsJobSite(item);
      console.log('params', JSON.stringify(params, null, 2));
      const command = this.putItemCommandFactory.create(params);
      console.info(`inserting the item now...`);
      console.info('command', JSON.stringify(command, null, 2));
      return await this.dynamoClient.send(command);
    } catch (err) {
      throw new Error(`Error while trying to write Item: ${err.message}`);
    }
  }

  /**
   * Writes an item to DynamoDB.
   *
   * @param {any} item - The item to write to DynamoDB.
   * @returns {Promise<PutItemOutput>} - A Promise that resolves to the write result.
   */
  async writeItemPendingReceipt(item: any): Promise<PutItemOutput> {
    try {
      console.log('item', JSON.stringify(item, null, 2));
      const params = DynamoParamsPendingReceipts(item);
      console.log('params', JSON.stringify(params, null, 2));
      const command = this.putItemCommandFactory.create(params);
      console.info(`inserting the item now...`);
      console.info('command', JSON.stringify(command, null, 2));
      return await this.dynamoClient.send(command);
    } catch (err) {
      throw new Error(`Error while trying to write Item: ${err.message}`);
    }
  }

  /**
   * Partially updates an item in DynamoDB (patch operation).
   *
   * @param {string} ID - The ID of the item to update (primary key).
   * @param {any} item - The fields and values to update. It could be { username: 'newUsername', email: 'newEmail' }.
   * @returns {Promise<UpdateItemCommandOutput>} - A Promise that resolves to the patch result.
   */
  async patchItem(
    tableName: string,
    idType: string,
    id: string,
    updates: any,
  ): Promise<UpdateItemCommandOutput> {
    try {
      // Generate DynamoDB UpdateItemCommandInput parameters for patching
      console.log('Updates', updates);
      const params = DynamoPatchParams(tableName, idType, id, updates);
      console.log('params');
      if (Object.keys(updates).length === 0) {
        console.info('No fields to update');
        return;
      }
      // Create the UpdateItemCommand using the factory
      const command = this.patchItemCommandFactory.create(params);
      console.info(`Patching the item with ${idType}: ${id}...`);
      // Send the command using the DynamoDB client
      return await this.dynamoClient.send(command);
    } catch (err) {
      throw new Error(`Error while trying to patch Item: ${err.message}`);
    }
  }

  async removeAttr(tableName: string, idType: string, id: string, removeAttrs: string[]) {
    try {
      const params = DynamoRemoveParams(tableName, idType, id, removeAttrs);
      const command = this.removeItemCommandFactory.create(params);
      return await this.dynamoClient.send(command);
    } catch (err) {}
  }

  /**
   * Removes an item from DynamoDB.
   * 'Credit_Card_Mappings', 'mapping_id', mappingId
   *
   * @returns {Promise<UpdateItemCommandOutput>} - A Promise that resolves to the removal result.
   */

  async removeItem(
    tableName: string,
    keyName: string, // e.g., 'mappingId'
    keyValue: string,
  ): Promise<DeleteItemCommandOutput> {
    try {
      const params = DynamoDeleteParams(tableName, keyName, keyValue);
      console.log('params', params);
      const command = new DeleteItemCommand(params); // or use your factory if you have one
      console.log('command', command);
      console.info(`Deleting item with ${keyName}: ${keyValue}...`);
      return await this.dynamoClient.send(command);
    } catch (err: any) {
      throw new Error(`Error while trying to delete item: ${err.message}`);
    }
  }

  /**
   * Writes a batch of items to DynamoDB.
   *
   * @param {any[]} items - An array of items to write to DynamoDB.
   * @returns {Promise<void>} - A Promise that resolves when the batch write is complete.
   */
  async batchWrite(items: any[]): Promise<void> {
    try {
      const params = DynamoBatchParams(items);
      const command = this.batchWriteItemCommandFactory.create(params);
      console.log('Sending batch write command...');
      await this.dynamoClient.send(command);
      console.log('Batch write completed successfully.');
    } catch (err) {
      throw new Error(`Error while trying to write batch Items: ${err.message}`);
    }
  }

  /**
   * Deletes an item from DynamoDB.
   *
   * @returns {Promise<void>} - A Promise that resolves when the deletion is complete.
   */
  async deleteItem(): Promise<void> {
    // Implementation for deleting an item in DynamoDB
  }

  /**
   * Scans the Credit_Card_Mappings table for records with card_no in the provided list.
   *
   * @param {string[]} cardNos - An array of card numbers to search for in the table.
   * @returns {Promise<any>} - A Promise that resolves to the scan result.
   */
  async scanTable(tableName: string): Promise<any> {
    try {
      const params = DynamoScanParams(tableName); // Create scan parameters
      console.log('Scan parameters:', params);
      const command = this.scanCommandFactory.create(params); // Create scan command using the factory
      console.log('command', command);
      console.info('Scanning Credit_Card_Mappings table...');

      // Send the scan command using DynamoDB client
      const result = await this.dynamoClient.send(command);
      const items = result.Items.map((item) => unmarshall(item));
      return items || []; // Return the result of the scan
    } catch (err) {
      throw new Error(`Error while scanning Credit_Card_Mappings: ${err.message}`);
    }
  }

  /**
   * Scans the Credit_Card_Mappings table for records with card_no in the provided list.
   *
   * @param {string[]} cardNos - An array of card numbers to search for in the table.
   * @returns {Promise<any>} - A Promise that resolves to the scan result.
   */
  async scanTableWithUserProfile(tableName: string): Promise<any> {
    try {
      const params = DynamoScanParams(tableName); // Create scan parameters
      console.log('Scan parameters:', params);
      const command = this.scanCommandFactory.create(params); // Create scan command using the factory
      console.log('command', command);
      console.info('Scanning Credit_Card_Mappings table...');

      // Send the scan command using DynamoDB client
      const result = await this.dynamoClient.send(command);
      const items = result.Items.map((item) => unmarshall(item));
      return items || []; // Return the result of the scan
    } catch (err) {
      throw new Error(`Error while scanning Credit_Card_Mappings: ${err.message}`);
    }
  }

  /**
   * Queries items with index from DynamoDB.
   *
   * @param {any} params - The parameters for the query.
   * @returns {Promise<QueryCommandOutput>} - A Promise that resolves to the query result.
   */
  async queryItemsWithIndex(queryParams: any): Promise<any> {
    try {
      console.log('queryparams', queryParams);
      const command = this.dynamoQueryWithIndexParamsFactory.create(queryParams); // Create the query command using the factory
      console.log('command', command);
      console.info(`Querying items...`);
      return await this.dynamoClient.send(command); // Send the query command
    } catch (err) {
      throw new Error(`Error while querying items: ${err.message}`);
    }
  }

  /**
   * Queries items with index from DynamoDB.
   *
   * @param {any} params - The parameters for the query.
   * @returns {Promise<QueryCommandOutput>} - A Promise that resolves to the query result.
   */
  async retrieveReceipt(key: any): Promise<any> {
    try {
      console.log('key', key);
      const params = S3GetParams(key, process.env.RECEIPTS_BUCKET_NAME);
      const command = this.getObjectCommandFactory.create(params);
      console.log('command', command);
      // Set a URL expiration time (e.g., 1 hour)
      const presignedUrl = await getSignedUrl(this.s3Client, command, {expiresIn: 3600});
      return presignedUrl;
    } catch (err) {
      throw new Error(`Error while querying items: ${err.message}`);
    }
  }

  // async batchGetItems(params: any): Promise<any> {
  //   try {
  //     const command = new BatchGetItemCommand(params);
  //     return await this.dynamoClient.send(command);
  //   } catch (err) {
  //     throw new Error(`Error while trying to batch get items: ${err.message}`);
  //   }
  // }

  async scanItemsWithRange(scanParams: any): Promise<any> {
    try {
      console.log('scanParams', scanParams);
      const command = this.scanCommandFactory.create(scanParams); // Create the scan command using the factory
      console.log('command', command);
      console.info(`Scanning items...`);
      return await this.dynamoClient.send(command); // Send the scan command
    } catch (err) {
      throw new Error(`Error while scanning items: ${err.message}`);
    }
  }

  /**
   * Gets a job from Job_Site table by job_no.
   *
   * @param jobNo - The job number (primary key)
   * @returns A Promise that resolves to the job item or null if not found
   */
  async getJob(jobNo: string): Promise<any> {
    try {
      const params = {
        TableName: process.env.JOB_SITE_TABLE || 'Job_Site',
        Key: {
          job_no: {S: jobNo},
        },
      };
      const command = new GetItemCommand(params);
      const result = await this.dynamoClient.send(command);
      if (result.Item) {
        return unmarshall(result.Item);
      }
      return null;
    } catch (err) {
      throw new Error(`Error while getting job: ${err.message}`);
    }
  }

  /**
   * Updates the cost_codes array for a job in Job_Site table.
   *
   * @param jobNo - The job number (primary key)
   * @param costCodes - Array of cost codes to set
   * @returns A Promise that resolves to the update result
   */
  async updateJobCostCodes(jobNo: string, costCodes: string[]): Promise<UpdateItemCommandOutput> {
    try {
      const params = DynamoSetCostCodesForJobParams(jobNo, costCodes);
      const command = new UpdateItemCommand(params);
      console.info(`Updating cost_codes for job: "${jobNo}"...`);
      return await this.dynamoClient.send(command);
    } catch (err: any) {
      // Handle ConditionalCheckFailedException (job doesn't exist)
      if (err.name === 'ConditionalCheckFailedException') {
        throw new Error(`Job "${jobNo}" does not exist. Cannot update cost_codes.`);
      }
      throw new Error(`Error while updating job cost codes: ${err.message}`);
    }
  }
}
