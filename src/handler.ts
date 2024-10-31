import "module-alias/register";
import "reflect-metadata";
import { container } from "tsyringe";
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { S3Client } from "@aws-sdk/client-s3";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { PutObjectCommandFactory } from './services/paramsFactory';
import { IFileUploadService, IHandleCSVService } from "./interfaces";
import { FileUploadService } from "./services/uploadService";
import { HandleCSVService } from "./services/handleCSVService";
import { fileUploadService, handleCSVService } from "./main";



export const handleFileUploadToS3 = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
      const result = await fileUploadService.uploadFileToS3(event.body);
      return {statusCode: 200,body: JSON.stringify(result)};
  } catch (err) {
    console.error(err);  
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err })
    };
  }
};

export const handleS3Event = async (event: any): Promise<void> => { // Use `any` for S3 event

  try {
    // Extract the bucket name and object key from the S3 event
    const bucketName = event.Records[0].s3.bucket.name;
    const objectKey = decodeURIComponent(event.Records[0].s3.object.key.replace(/\+/g, ' '));
    // Call the processS3Event method with the necessary parameters
    const result = await handleCSVService.processS3Event(objectKey);
    console.log('Processing result:', result);
  } catch (err) {
    console.error('Error processing S3 event:', err);
    throw new Error('Failed to process S3 event');
  }
};
