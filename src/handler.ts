import 'module-alias/register';
import 'reflect-metadata';
import {APIGatewayProxyEvent, APIGatewayProxyResult} from 'aws-lambda';
import {fileUploadService, handleCSVService} from './main';
import {createSuccessResponse, createErrorResponse} from './response';

/**
 * Lambda handler for file upload to S3.
 *
 * @param event The APIGatewayProxyEvent object containing the request data.
 * @returns A Promise that resolves to an APIGatewayProxyResult object with the response.
 */
export const handleFileUploadToS3 = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
    const result = await fileUploadService.uploadFileToS3(event.body);
    return createSuccessResponse(200, result);
  } catch (err) {
    console.error(err);
    return createErrorResponse(500, err);
  }
};

/**
 * Lambda handler for processing S3 events.
 *
 * @param event The S3 event data received by the Lambda function.
 * @returns A Promise that resolves when the processing is complete.
 */
export const handleS3Event = async (event: any): Promise<void> => {
  try {
    const objectKey = decodeURIComponent(event.Records[0].s3.object.key.replace(/\+/g, ' '));
    await handleCSVService.processS3Event(objectKey);
  } catch (err) {
    console.error('Error processing S3 event:', err);
    throw new Error('Failed to process S3 event');
  }
};
