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
} from '../interfaces';
import {S3Client, PutObjectOutput, GetObjectOutput} from '@aws-sdk/client-s3';
import {
  DynamoDBClient,
  PutItemOutput,
  UpdateItemCommandOutput,
  QueryCommandInput,
  AttributeValue,
  BatchGetItemCommand,
} from '@aws-sdk/client-dynamodb'; // Import the BatchWriteItemCommand
import {
  S3Params,
  S3ParamsForReceiptUpload,
  DynamoParams,
  S3GetParams,
  DynamoBatchParams,
  DynamoPatchParams,
  DynamoPatchParamsForReceipts,
  DynamoQueryWithIndexParams,
  DynamoBatchGetParams,
  DynamoScanParams,
} from './params';
import {marshall, unmarshall} from '@aws-sdk/util-dynamodb';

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
      const params = S3GetParams(key);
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
  async uploadObject(body: any, receipt?: any, filename?: string): Promise<PutObjectOutput> {
    try {
      const params = receipt ? S3ParamsForReceiptUpload(body, filename) : S3Params(body);
      const command = this.putObjectCommandFactory.create(params);
      console.info(`uploading the object now...`);
      return await this.s3Client.send(command);
    } catch (err) {
      throw new Error(`Error while trying to upload object: ${err.message}`);
    }
  }

  /**
   * Deletes an object from S3.
   *
   * @returns {Promise<void>} - A Promise that resolves when the deletion is complete.
   */
  async deleteObject(): Promise<void> {
    // Implementation for deleting an object from S3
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
      console.log('params', params);
      const command = this.putItemCommandFactory.create(params);
      console.info(`inserting the item now...`);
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
  async patchItem(mappingId: string, item: any): Promise<UpdateItemCommandOutput> {
    try {
      const updates: Record<string, AttributeValue> = {};

      // Check if 'username' exists in the item and add to the update fields
      if (item.user_name) {
        updates.user_name = {S: item.user_name}; // Assuming username is a string type
      }

      // Check if 'email' exists in the item and add to the update fields
      if (item.email) {
        updates.email = {S: item.email}; // Assuming email is a string type
      }

      // Check if 'card_no' exists in the item and add to the update fields
      if (item.card_no) {
        updates.card_no = {S: item.card_no}; // Assuming email is a string type
      }

      // Generate DynamoDB UpdateItemCommandInput parameters for patching
      const params = DynamoPatchParams('mapping_id', mappingId, updates);
      console.log('params', params);
      if (Object.keys(updates).length === 0) {
        console.info('No fields to update');
        return;
      }
      // Create the UpdateItemCommand using the factory
      const command = this.patchItemCommandFactory.create(params);

      console.info(`Patching the item with cardNo: ${mappingId}...`);

      // Send the command using the DynamoDB client
      return await this.dynamoClient.send(command);
    } catch (err) {
      throw new Error(`Error while trying to patch Item: ${err.message}`);
    }
  }

  /**
   * Partially updates an item in DynamoDB (patch operation).
   *
   * @param {string} ID - The ID of the item to update (primary key).
   * @param {any} item - The fields and values to update. It could be { username: 'newUsername', email: 'newEmail' }.
   * @returns {Promise<UpdateItemCommandOutput>} - A Promise that resolves to the patch result.
   */
  async patchTransaction(transactionId: string, item: any): Promise<UpdateItemCommandOutput> {
    try {
      const updates: Record<string, AttributeValue> = {};
      updates.isReceiptUploaded = {N: '1'};
      updates.cost_code = {S: item.cost_code};
      updates.job_no = {S: item.job_no};
      // Generate DynamoDB UpdateItemCommandInput parameters for patching
      const params = DynamoPatchParamsForReceipts('transaction_id', transactionId, updates);
      console.log('params', params);
      if (Object.keys(updates).length === 0) {
        console.info('No fields to update');
        return;
      }
      // Create the UpdateItemCommand using the factory
      const command = this.patchItemCommandFactory.create(params);
      console.log('command', command);
      console.info(`Patching the item with transactionId: ${transactionId}...`);

      // Send the command using the DynamoDB client
      return await this.dynamoClient.send(command);
    } catch (err) {
      throw new Error(`Error while trying to patch Item: ${err.message}`);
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

  // /**
  //  * Queries items from DynamoDB.
  //  *
  //  * @param {any} params - The parameters for the query.
  //  * @returns {Promise<QueryCommandOutput>} - A Promise that resolves to the query result.
  //  */
  // async queryItems(params: any): Promise<any> {
  //   try {
  //     const {value, projectionExpression} = params;
  //     const queryParams = DynamoQueryParams(value, projectionExpression); // Generate query parameters using the params
  //     console.log('queryParams', queryParams);
  //     const command = this.dynamoQueryParamsFactory.create(queryParams); // Create the query command using the factory
  //     console.info(`Querying items...`);
  //     return await this.dynamoClient.send(command); // Send the query command
  //   } catch (err) {
  //     throw new Error(`Error while querying items: ${err.message}`);
  //   }
  // }

  /**
   * Fetches records from the Credit_Card_Mappings table using BatchGetItem.
   *
   * @param {string[]} cardNos - The array of card numbers to fetch.
   * @returns {Promise<any>} A Promise that resolves to the retrieved records.
   */
  // async getRecordsByCreditNo(cardNos: string[]): Promise<any> {
  //   try {
  //     if (cardNos.length === 0) {
  //       console.info('No card numbers provided.');
  //       return {Responses: {Credit_Card_Mappings: []}};
  //     }

  //     const command = this.batchGetItemCommandFactory.create(cardNos);
  //     console.log('Batch get command created:', command);

  //     const response = await this.dynamoClient.send(command);

  //     // Handle unprocessed keys if any
  //     let results = response.Responses?.Credit_Card_Mappings || [];
  //     let unprocessedKeys = response.UnprocessedKeys?.Credit_Card_Mappings?.Keys || [];

  //     if (unprocessedKeys.length > 0) {
  //       results = await this.handleRetry(unprocessedKeys);
  //     }

  //     return {Items: results};
  //   } catch (err) {
  //     throw new Error(`Error while fetching records by card numbers: ${err.message}`);
  //   }
  // }

  // private async handleRetry(unprocessedKeys: any[]): Promise<any[]> {
  //   let results: any[] = [];
  //   while (unprocessedKeys.length > 0) {
  //     console.warn('Retrying unprocessed keys...');

  //     // Generate retry parameters
  //     const retryParams = this.generateRetryParams(unprocessedKeys);

  //     // Create the retry command using the factory
  //     const retryCommand = this.batchGetItemCommandFactory.create(retryParams);

  //     // Send the retry command
  //     const retryResponse = await this.dynamoClient.send(retryCommand);

  //     // Append results and update unprocessed keys
  //     results = results.concat(retryResponse.Responses?.Credit_Card_Mappings || []);
  //     unprocessedKeys = retryResponse.UnprocessedKeys?.Credit_Card_Mappings?.Keys || [];
  //   }

  //   return results;
  // }

  /**
   * Scans the Credit_Card_Mappings table for records with card_no in the provided list.
   *
   * @param {string[]} cardNos - An array of card numbers to search for in the table.
   * @returns {Promise<any>} - A Promise that resolves to the scan result.
   */
  async scanCreditCardMappings(cardNos: string[]): Promise<any> {
    try {
      const params = DynamoScanParams(); // Create scan parameters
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
}
