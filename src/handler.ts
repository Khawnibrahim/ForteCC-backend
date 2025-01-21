import 'module-alias/register';
import 'reflect-metadata';
import {APIGatewayProxyEvent, APIGatewayProxyResult} from 'aws-lambda';
import {v4 as uuidv4} from 'uuid'; // Import the UUID library
import {
  fileUploadService,
  handleCSVService,
  cardMappingService,
  notificationsService,
  receiptsService,
} from './main';
import {createSuccessResponse, createErrorResponse} from './response';
import {jwtAuthMiddleware} from './jwt';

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
  }
};

/**
 * Lambda handler for processing transaction notifications.
 *
 * @param event The Dynamo Streams event data received by the Lambda function.
 * @returns A Promise that resolves when the processing is complete.
 */
export const handleNotifications = async (event: any): Promise<void> => {
  try {
    await notificationsService.processNotifications();
  } catch (err) {
    console.error('Error processing Notification Service:', err.message);
  }
};

export const processReceipts = async (event: any): Promise<any> => {
  try {
    const objectKey = decodeURIComponent(event.Records[0].s3.object.key.replace(/\+/g, ' '));
    const transactionId = objectKey.split('_')[0];
    const patchItem = await receiptsService.patchTransactions(transactionId, objectKey);
    return patchItem;
  } catch (err) {
    console.error('Error processing S3 event:', err);
  }
};

/**
 * Lambda handler for file upload to S3.
 *
 * @param event The APIGatewayProxyEvent object containing the request data.
 * @returns A Promise that resolves to an APIGatewayProxyResult object with the response.
 */
export const fileUploadToS3Handler = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
    await jwtAuthMiddleware(event);
    console.log(event.body);
    const result = await fileUploadService.uploadFileToS3(event.body);
    return createSuccessResponse(200, result);
  } catch (err) {
    console.error(`Error processing file upload to s3`);
    return createErrorResponse(500, err.message);
  }
};

export const fetchTransactionsHandler = async (event: any): Promise<any> => {
  try {
    await jwtAuthMiddleware(event);
    console.log('Event', event.body);
    const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
    const transactions = await receiptsService.fetchTransactionsForUser(body.user_name);
    console.log('Inside handlers', transactions);
    return createSuccessResponse(200, transactions);
  } catch (err) {
    console.error('Error processing Receipts Service:', err.message);
  }
};

export const patchTransactionsHandler = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
    await jwtAuthMiddleware(event);
    console.log('here');
    const transactionId = event.pathParameters.transactionId;
    console.log('transactionId', transactionId);
    console.log('event', event);
    const body = JSON.parse(event.body);
    console.log('body', body);
    const patchItem = await receiptsService.patchTransactions(transactionId, body);
    return createSuccessResponse(200, patchItem);
  } catch (err) {
    console.error(`Error processing handleCreditCardMappings`);
    return createErrorResponse(500, err.message);
  }
};

export const previewReceiptHandler = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
    await jwtAuthMiddleware(event);
    console.log('event', event);
    const body = JSON.parse(event.body);
    const objectKey = body.objectKey;
    console.log('body', body);
    const presignedUrl = await receiptsService.retreiveReceipt(objectKey);
    return createSuccessResponse(200, presignedUrl);
  } catch (err) {
    console.error(`Error processing handleCreditCardMappings`);
    return createErrorResponse(500, err.message);
  }
};

/**
 * Lambda handler for inserting and patching credit card mappings.
 *
 * @param event The APIGatewayProxyEvent object containing the request data.
 * @returns A Promise that resolves when the processing is complete.
 */
export const creditCardMappingsHandler = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
    await jwtAuthMiddleware(event);
    const httpMethod = event.httpMethod;
    console.log(httpMethod);
    if (httpMethod === 'POST') {
      const {user_name, credit_card_no, email} = JSON.parse(event.body);
      const mapping_id = uuidv4();
      const item = {mapping_id, user_name: user_name, card_no: credit_card_no, email: email};
      const result = await cardMappingService.populateCardMappingTable(item);
      return createSuccessResponse(200, result);
    } else if (httpMethod === 'PATCH') {
      console.log('here');
      const mappingId = event.pathParameters.mappingId;
      console.log('mapping_id', mappingId);
      const body = JSON.parse(event.body);
      const patchItem = await cardMappingService.patchCardMappingTable(mappingId, body);
      return createSuccessResponse(200, patchItem);
    }
  } catch (err) {
    console.error(`Error processing handleCreditCardMappings`);
    return createErrorResponse(500, err);
  }
};
