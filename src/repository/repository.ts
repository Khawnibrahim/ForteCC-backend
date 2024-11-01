import {inject, injectable} from 'tsyringe';
import {
  IPutObjectCommandFactory,
  IPutItemCommandFactory,
  IGetObjectCommandFactory,
  IBatchWriteItemCommandFactory,
} from '../interfaces';
import {S3Client, PutObjectOutput, GetObjectOutput} from '@aws-sdk/client-s3';
import {DynamoDBClient, PutItemOutput} from '@aws-sdk/client-dynamodb'; // Import the BatchWriteItemCommand
import {S3Params, DynamoParams, S3GetParams, DynamoBatchParams} from '../services/params';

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
  ) {}

  /**
   * Retrieves an object from S3.
   *
   * @param {string} key - The key of the object to retrieve.
   * @returns {Promise<GetObjectOutput>} - A Promise that resolves to the retrieved object.
   */
  async getObject(key: string): Promise<GetObjectOutput> {
    const params = S3GetParams(key);
    const command = this.getObjectCommandFactory.create(params);
    return await this.s3Client.send(command);
  }

  /**
   * Uploads an object to S3.
   *
   * @param {any} body - The object body to upload.
   * @returns {Promise<PutObjectOutput>} - A Promise that resolves to the upload result.
   */
  async uploadObject(body: any): Promise<PutObjectOutput> {
    const params = S3Params(body);
    const command = this.putObjectCommandFactory.create(params);
    return await this.s3Client.send(command);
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
    const params = DynamoParams(item);
    const command = this.putItemCommandFactory.create(params);
    return await this.dynamoClient.send(command);
  }

  /**
   * Writes a batch of items to DynamoDB.
   *
   * @param {any[]} items - An array of items to write to DynamoDB.
   * @returns {Promise<void>} - A Promise that resolves when the batch write is complete.
   */
  async batchWrite(items: any[]): Promise<void> {
    const params = DynamoBatchParams(items);
    const command = this.batchWriteItemCommandFactory.create(params);
    console.log('Sending batch write command...');
    await this.dynamoClient.send(command);
    console.log('Batch write completed successfully.');
  }

  /**
   * Updates an item in DynamoDB.
   *
   * @returns {Promise<void>} - A Promise that resolves when the update is complete.
   */
  async updateItem(): Promise<void> {
    // Implementation for updating an item in DynamoDB
  }

  /**
   * Deletes an item from DynamoDB.
   *
   * @returns {Promise<void>} - A Promise that resolves when the deletion is complete.
   */
  async deleteItem(): Promise<void> {
    // Implementation for deleting an item in DynamoDB
  }
}
