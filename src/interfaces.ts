import { PutObjectCommandInput, PutObjectCommandOutput, PutObjectCommand, GetObjectCommand, GetObjectCommandInput } from "@aws-sdk/client-s3";
import { PutItemCommand, PutItemCommandInput, GetItemCommandInput, PutItemCommandOutput, GetItemCommandOutput } from "@aws-sdk/client-dynamodb";

/**
 * <p></p>
 * @symbol
 */
export const IS3Client = Symbol("IS3Client");
/**
 * <p></p>
 * @symbol
 */
export const IDynamoClient = Symbol("IDynamoClient");
/**
 * <p></p>
 * @symbol
 */
export const IPutObjectCommandFactory = Symbol("IPutObjectCommandFactory");
/**
 * <p></p>
 * @symbol
 */
export const IFileUploadService = Symbol("IFileUploadService");
/**
 * <p></p>
 * @symbol
 */
export const IPutItemCommandFactory = Symbol("IPutItemCommandFactory");
/**
 * <p></p>
 * @symbol
 */
export const IRepository = Symbol("IRepository");
/**
 * <p></p>
 * @symbol
 */
export const IHandleCSVService = Symbol("IHandleCSVService");
/**
 * <p></p>
 * @symbol
 */
export const IGetObjectCommandFactory = Symbol("IGetObjectCommandFactory");
/**
 * <p></p>
 * @public
 */
export interface IS3Client {
  uploadFile(params: PutObjectCommandInput): Promise<PutObjectCommandOutput>;
}

/**
 * <p></p>
 * @public
 */
export interface IDynamoClient {
    putItem(params: PutItemCommandInput): Promise<PutItemCommandOutput>;
    getItem(params: GetItemCommandInput): Promise<GetItemCommandOutput>;
    // Add other methods as needed
}

/**
 * <p></p>
 * @public
 */
export interface IPutObjectCommandFactory {
    create: (params: PutObjectCommandInput) => PutObjectCommand;
}

/**
 * <p></p>
 * @public
 */
export interface IPutItemCommandFactory {
    create: (params: PutItemCommandInput) => PutItemCommand;
}

/**
 * <p></p>
 * @public
 */
export interface IGetObjectCommandFactory {
    create: (params: GetObjectCommandInput) => GetObjectCommand;
}

/**
 * <p></p>
 * @public
 */
export interface IFileUploadService {
    /**
     * Upload file to S3 bucket
     */
    uploadFileToS3(fileData: any):  Promise<PutObjectCommandOutput>;
}

/**
 * <p></p>
 * @public
 */
export interface IHandleCSVService {
    processS3Event(event: any): Promise<any>
}

/**
 * <p></p>
 * @public
 */
export interface IRepository {
    /**
     * Upload file to S3 bucket
     */
    uploadObject(body: any): Promise<PutObjectCommandOutput>;
    writeItem(item: any): Promise<any>;
    getObject(key: any): Promise<any>;
    // deleteObject(): 

    // writeItem():

    // updateItem():

    // deleteItem():
}

/**
 * <p></p>
 * @public
 */
export interface IHandler {
    /**
     * Handler function for FileUploadService
     */
    handleFileUploadToS3(fileData: any): Promise<any>;
    /**
     * Handler function for invoking parseCSVFile
     */
    handleS3Event(file: any): Promise<any>;
}
