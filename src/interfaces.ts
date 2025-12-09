import {
  PutObjectCommandInput,
  PutObjectCommandOutput,
  PutObjectCommand,
  GetObjectCommand,
  GetObjectCommandInput,
  GetObjectOutput,
} from '@aws-sdk/client-s3';

import {
  QueryCommand,
  QueryCommandInput,
  QueryCommandOutput,
  PutItemCommand,
  PutItemCommandInput,
  GetItemCommandInput,
  PutItemCommandOutput,
  GetItemCommandOutput,
  UpdateItemCommandInput,
  UpdateItemCommand,
  BatchWriteItemCommandInput,
  BatchWriteItemCommand,
  UpdateItemCommandOutput,
  BatchGetItemCommand,
  BatchGetItemCommandInput,
  ScanCommandInput,
  ScanCommand,
} from '@aws-sdk/client-dynamodb';
import {SendEmailCommand} from '@aws-sdk/client-ses';
/**
 * Symbol for the S3 client.
 * runtime token for the S3 client.
 * This symbol is used to register the S3 client in the dependency injection container.
 */
export const IS3Client = Symbol('IS3Client');

/**
 * Symbol for the DynamoDB client.
 */
export const IDynamoClient = Symbol('IDynamoClient');

/**
 * Factory for creating PutObjectCommand instances.
 */
export const IPutObjectCommandFactory = Symbol('IPutObjectCommandFactory');

/**
 * Service for handling file uploads to S3.
 */
export const IFileUploadService = Symbol('IFileUploadService');

/**
 * Service for handeling card mapping table.
 */
export const ICardMappingService = Symbol('ICardMappingService');
/**
 * Service for handeling cost code gl account table.
 */
export const ICostCodeService = Symbol('ICostCodeService');
/**
 * Service for handeling job site table.
 */
export const IJobSiteService = Symbol('IJobSiteService');

export const INotificationsService = Symbol('INotificationsService');
/**
 * Repository interface.
 */
export const IRepository = Symbol('IRepository');

/**
 * Service for handling CSV file processing.
 */
export const IHandleCSVService = Symbol('IHandleCSVService');

/**
 * Factory for creating PutItemCommand instances.
 */
export const IPutItemCommandFactory = Symbol('IPutItemCommandFactory');

/**
 * Factory for creating GetObjectCommand instances.
 */
export const IGetObjectCommandFactory = Symbol('IGetObjectCommandFactory');

/**
 * Factory for creating BatchWriteItemCommand instances.
 */
export const IBatchWriteItemCommandFactory = Symbol('IBatchWriteItemCommandFactory');

/**
 * Factory for creating BatchGetItemCommand instances.
 */
export const IBatchGetItemCommandFactory = Symbol('IBatchGetItemCommandFactory');

/**
 * Factory for creating PatchItemCommandFactory instances.
 */
export const IPatchItemCommandFactory = Symbol('IPatchItemCommandFactory');

export const IRemoveItemCommandFactory = Symbol('IRemoveItemCommandFactory');
/**
 * Factory for creating IScanCommandFactory instances.
 */
export const IScanCommandFactory = Symbol('IScanCommandFactory');

/**
 * Factory for creating DynamoQueryWithIndexParamsFactory instances.
 */
export const IDynamoQueryWithIndexParamsFactory = Symbol('IDynamoQueryWithIndexParamsFactory');

/**
 * Factory for creating DynamoQueryParamsFactory instances.
 */
export const IDynamoQueryParamsFactory = Symbol('IDynamoQueryParamsFactory');

/**
 * Factory for creating DynamoQueryParamsFactory instances.
 */
export const ISESCommandFactory = Symbol('ISESCommandFactory');

export const IReceiptsService = Symbol('IReceiptsService');

export const IPendingReceiptsService = Symbol('IPendingReceiptsService');

export const IS3ListService = Symbol('IS3ListService');

/**
 * Factory for creating PutObjectCommand instances.
 */
export interface IPutObjectCommandFactory {
  create(params: PutObjectCommandInput): PutObjectCommand;
}

/**
 * Factory for creating PutItemCommand instances.
 */
export interface IPutItemCommandFactory {
  create(params: PutItemCommandInput): PutItemCommand;
}

/**
 * Factory for creating GetObjectCommand instances.
 */
export interface IGetObjectCommandFactory {
  create(params: GetObjectCommandInput): GetObjectCommand;
}

/**
 * Factory for creating BatchWriteItemCommand instances.
 */
export interface IBatchWriteItemCommandFactory {
  create(params: BatchWriteItemCommandInput): BatchWriteItemCommand;
}

/**
 * Factory for creating BatchWriteItemCommand instances.
 */
export interface IPatchItemCommandFactory {
  create(params: UpdateItemCommandInput): UpdateItemCommand;
}

export interface IRemoveItemCommandFactory {
  create(params: UpdateItemCommandInput): UpdateItemCommand;
}

export interface IScanCommandFactory {
  create(params: ScanCommandInput): ScanCommand;
}

/**
 * Interface for BatchGetItemCommandFactory.
 */
export interface IBatchGetItemCommandFactory {
  /**
   * Creates a BatchGetItemCommand instance with the provided parameters.
   *
   * @param params - The parameters for the BatchGetItemCommand.
   * @returns A new BatchGetItemCommand instance.
   */
  create(params: BatchGetItemCommandInput): BatchGetItemCommand;
}

/**
 * Factory for creating DynamoDB query parameters.
 */
export interface IDynamoQueryParamsFactory {
  /**
   * Creates the parameters for a basic DynamoDB query.
   *
   * @param params - The parameters for the DynamoDB query.
   * @returns The query parameters.
   */
  create(params: QueryCommandInput): QueryCommand;
}

/**
 * Interface for the SESCommandFactory.
 * Defines the method for creating a SendEmailCommand instance.
 */
export interface ISESCommandFactory {
  /**
   * Creates a new SendEmailCommand instance with hardcoded parameters.
   *
   * @param {string} email - The recipient's email address
   * @param {number} count - The number of transactions requiring receipt upload
   * @returns {SendEmailCommand} A new SendEmailCommand instance.
   */
  create(email: string, count: number, transactionDetails: any[]): SendEmailCommand;
}

/**
 * Factory for creating QueryCommandInput instances with index-based query parameters.
 */
export interface IDynamoQueryWithIndexParamsFactory {
  /**
   * Creates a QueryCommandInput with index query parameters.
   *
   * @param params - The parameters to construct the QueryCommandInput.
   * @returns A QueryCommandInput instance.
   */
  create(params: QueryCommandInput): QueryCommand;
}

/**
 * Interface for S3 client operations.
 * Compile time contract for S3 client operations.
 * This interface defines the methods that the S3 client should implement.
 */
export interface IS3Client {
  /**
   * Uploads an object to S3.
   *
   * @param params - Parameters for the PutObjectCommand.
   * @returns A Promise that resolves to the PutObjectCommandOutput.
   */
  uploadFile(params: PutObjectCommandInput): Promise<PutObjectCommandOutput>;
}

/**
 * Interface for DynamoDB client operations.
 */
export interface IDynamoClient {
  /**
   * Puts an item into a DynamoDB table.
   *
   * @param params - Parameters for the PutItemCommand.
   * @returns A Promise that resolves to the PutItemCommandOutput.
   */
  putItem(params: PutItemCommandInput): Promise<PutItemCommandOutput>;

  /**
   * Gets an item from a DynamoDB table.
   *
   * @param params - Parameters for the GetItemCommand.
   * @returns A Promise that resolves to the GetItemCommandOutput.
   */
  getItem(params: GetItemCommandInput): Promise<GetItemCommandOutput>;
}

/**
 * Service for handling file uploads to S3.
 */
export interface IFileUploadService {
  /**
   * Uploads a file to S3.
   *
   * @param fileData - The file data to upload.
   * @returns A Promise that resolves to the PutObjectCommandOutput.
   */
  uploadFileToS3(fileData: any): Promise<PutObjectCommandOutput>;
}

/**
 * Service for handling CSV file processing.
 */
export interface IHandleCSVService {
  /**
   * Processes an S3 event.
   *
   * @param event - The S3 event.
   * @returns A Promise that resolves when the processing is complete.
   */
  processS3Event(event: any): Promise<void>;
}

/**
 * Service for handling CSV file processing.
 */
export interface ICardMappingService {
  /**
   * Populates the CardMappingTable.
   *
   * @param record - The item to be put.
   * @returns A Promise that resolves when the processing is complete.
   */
  populateCardMappingTable(item: any): Promise<PutItemCommandOutput>;
  /**
   * Processes an S3 event.
   *
   * @param event - The S3 event.
   * @returns A Promise that resolves when the processing is complete.
   */
  patchCardMappingTable(mappingId: any, item: any): Promise<UpdateItemCommandOutput>;
  addAttributeToTransactions(
    userName: string,
    email: string,
    cardNo: string,
    company: string,
  ): Promise<any>;
  processCardMappingUpdate(
    newUserName: string,
    newEmail: string,
    newCardNo: string,
    oldCardNo: string,
    changedAttributes: string[],
    newCompany: string,
  ): Promise<any>;
  updateTransactionsWithUserNameEmail(
    cardNo: string,
    userName: string,
    email: string,
    company: string,
  ): Promise<void>;
  removeUserNameFromCard(cardNo: string): Promise<void>;
  manageDynamodbStream(oldImage: any, newImage: any, record: any): Promise<void>;
  checkAttrChange(oldImage: any, newImage: any);
  // getRecordsByJoinValues(joinValues: string[]): Promise<any[]>;
  deleteCardMappingTable(mappingId: string): Promise<UpdateItemCommandOutput>;
}

/**
 * Service for handling CSV file processing.
 */
export interface ICostCodeService {
  /**
   * Populates the CostCodeTable.
   *
   * @param record - The item to be put.
   * @returns A Promise that resolves when the processing is complete.
   */
  populateCostCodeTable(item: any): Promise<any>;

  /**
   * Deletes a cost code from the CostCodeTable.
   *
   * @param mappingId - The cost code to delete.
   * @returns A Promise that resolves when the deletion is complete.
   */
  deleteCostCodeTable(mappingId: string): Promise<any>;

  /**
   * Patches/updates a cost code in the CostCodeTable.
   *
   * @param mappingId - The cost code to update.
   * @param item - The fields to update.
   * @returns A Promise that resolves when the update is complete.
   */
  patchCostCodeTable(mappingId: any, item: any): Promise<any>;

  /**
   * Manages DynamoDB stream events for CostCode_GLAccounts table.
   * Automatically syncs cost_codes array in Job_Site table when cost codes change.
   *
   * @param oldImage - The old image from DynamoDB stream (before change).
   * @param newImage - The new image from DynamoDB stream (after change).
   * @param eventName - The event type: INSERT, MODIFY, or REMOVE.
   * @returns A Promise that resolves when the processing is complete.
   */
  manageDynamodbStream(oldImage?: any, newImage?: any, eventName?: string): Promise<void>;
}

/**
 * Service for handling CSV file processing.
 */
export interface IJobSiteService {
  /**
   * Populates the JobSiteTable.
   *
   * @param record - The item to be put.
   * @returns A Promise that resolves when the processing is complete.
   */
  populateJobSiteTable(item: any): Promise<PutItemCommandOutput>;
  deleteJobSiteTable(mappingId: string): Promise<UpdateItemCommandOutput>;
  patchJobSiteTable(mappingId: string, body: any): Promise<any>;
}

/**
 * Service for handling Notifications.
 */
export interface INotificationsService {
  /**
   * Processes the notifications.
   *
   * @param record - The item to be put.
   * @returns A Promise that resolves when the processing is complete.
   */
  getRecordsByisReceiptUploaded(): Promise<any>;
  getAllRecords(): Promise<any>;
  processNotifications(): Promise<void>;
}

export interface IReceiptsService {
  /**
   * Processes the notifications.
   *
   * @param record - The item to be put.
   * @returns A Promise that resolves when the processing is complete.
   */
  uploadReceipt(item): Promise<any>;
  fetchTransactionsForUser(userName): Promise<any>;
  patchTransactions(transactionId, item): Promise<any>;
  retreiveReceipt(objectKey): Promise<any>;
}

export interface IPendingReceiptsService {
  /**
   * Processes the notifications.
   *
   * @param record - The item to be put.
   * @returns A Promise that resolves when the processing is complete.
   */
  // uploadReceipt(item): Promise<any>;
  // fetchTransactionsForUser(userName): Promise<any>;
  patchTransactions(transactionId, item): Promise<any>;
  // retreiveReceipt(objectKey): Promise<any>;
}

/**
 * Service for listing S3 objects by email prefix.
 */
export interface IS3ListService {
  /**
   * Lists all S3 objects under the specified email prefix.
   *
   * @param email - The email address to use as prefix for listing objects.
   * @returns A Promise that resolves to the list of S3 objects.
   */
  listObjectsByEmail(email: string): Promise<any>;

  copyObject(sourceKey: string, destinationKey: string, bucketName: string): Promise<void>;

  deleteObject(key: string, bucketName: string): Promise<void>;
}

/**
 * Repository interface for interacting with S3 and DynamoDB.
 */
export interface IRepository {
  /**
   * Uploads an object to S3.
   *
   * @param body - The object body to upload.
   * @returns A Promise that resolves to the PutObjectCommandOutput.
   */
  uploadObject(
    body: any,
    receipt?: any,
    filename?: any,
    transactionId?: any,
  ): Promise<PutObjectCommandOutput>;

  deleteObject(key: string): Promise<void>;

  copyObject(sourceKey: string, destinationKey: string): Promise<void>;
  /**
   * Writes an item to DynamoDB.
   *
   * @param item - The item to write.
   * @returns A Promise that resolves to the PutItemCommandOutput.
   */
  writeItem(item: any): Promise<PutItemCommandOutput>;

  /**
   * Writes an item to DynamoDB.
   *
   * @param item - The item to write.
   * @returns A Promise that resolves to the PutItemCommandOutput.
   */
  writeItemCostCode(item: any): Promise<PutItemCommandOutput>;

  /**
   * Writes an item to DynamoDB table JobSite.
   *
   * @param item - The item to write.
   * @returns A Promise that resolves to the PutItemCommandOutput.
   */

  writeItemJobSite(item: any): Promise<PutItemCommandOutput>;

  /**
   * @param item - The item to write.
   * @returns A Promise that resolves to the PutItemCommandOutput.
   */
  writeItemPendingReceipt(item: any): Promise<PutItemCommandOutput>;
  /**
   * Gets an object from S3.
   *
   * @param key - The object key.
   * @returns A Promise that resolves to the GetObjectOutput.
   */
  getObject(key: any): Promise<GetObjectOutput>;

  /**
   * Writes a batch of items to DynamoDB.
   *
   * @param items - The items to write.
   * @returns A Promise that resolves when the batch write is complete.
   */
  batchWrite(items: any[]): Promise<void>;

  /**
   * Gets a batch of items from DynamoDB.
   *
   * @param params - The parameters for the batch get operation.
   * @returns A Promise that resolves to the batch get result.
   */
  batchGetItems(params: any): Promise<any>;

  /**
   * Partially updates an item in DynamoDB (patch operation).
   *
   * @param id - The primary key of the item to update.
   * @param record - The fields and values to update.
   * @returns A Promise that resolves to the UpdateItemCommandOutput.
   */
  patchItem(
    tableName: string,
    idType: string,
    recordId: string,
    updates: any,
  ): Promise<UpdateItemCommandOutput>;
  patchTransaction(transactionId: string, item: any): Promise<any>;
  queryItems(params: any): Promise<any>;
  queryItemsWithIndex(params: any): Promise<any>;
  scanTable(tableName: string): Promise<any>;
  retrieveReceipt(key: any): Promise<any>;
  updateTransactionsWithUserName(transactions: any, item: any): Promise<any>;
  removeAttr(tableName: string, idType: string, id: string, removeAttrs: string[]);
  scanItemsWithRange(params: any): Promise<any>;
  removeItem(tableName: string, idType: string, id: string): Promise<UpdateItemCommandOutput>;

  /**
   * Lists objects in S3 bucket with the specified prefix.
   *
   * @param prefix - The prefix to filter objects by.
   * @returns A Promise that resolves to the list of S3 objects.
   */
  listS3Objects(prefix: string): Promise<any>;

  /**
   * Gets a job from Job_Site table by job_no.
   *
   * @param jobNo - The job number (primary key)
   * @returns A Promise that resolves to the job item or null if not found
   */
  getJob(jobNo: string): Promise<any>;

  /**
   * Updates the cost_codes array for a job in Job_Site table.
   *
   * @param jobNo - The job number (primary key)
   * @param costCodes - Array of cost codes to set
   * @returns A Promise that resolves to the update result
   */
  updateJobCostCodes(jobNo: string, costCodes: string[]): Promise<UpdateItemCommandOutput>;
}

/**
 * Handler interface.
 */
export interface IHandler {
  /**
   * Handles file uploads to S3.
   *
   * @param fileData - The file data to upload.
   * @returns A Promise that resolves when the upload is complete.
   */
  handleFileUploadToS3(fileData: any): Promise<void>;

  /**
   * Handles S3 events.
   *
   * @param file - The S3 event.
   * @returns A Promise that resolves when the event is processed.
   */
  handleS3Event(file: any): Promise<void>;
}

export interface IFilterTransactionsParams {
  card_no?: string;
  user_name?: string;
  email?: string;
  job_no?: string;
  cost_code?: string;
  gl_account?: string;
  posted_date?: any;
  site?: string;
  isReviewed?: number;
  isReceiptUploaded?: number;
  isFormSubmitted?: number;
  isSplitted?: number;
}
