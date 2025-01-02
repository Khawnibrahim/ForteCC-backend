import 'module-alias/register';
import 'reflect-metadata';
import {APIGatewayProxyEvent, APIGatewayProxyResult, Context} from 'aws-lambda';
import express from 'express';
import serverless from 'serverless-http';
import {v4 as uuidv4} from 'uuid'; // Import the UUID library
import multer from 'multer';
import multerS3 from 'multer-s3';
import {S3Client} from '@aws-sdk/client-s3';
import {
  fileUploadService,
  handleCSVService,
  cardMappingService,
  notificationsService,
  receiptsService,
} from './main';
import {createSuccessResponse, createErrorResponse} from './response';

// Express App for a specific handler
const app = express();
// Initialize S3 Client
const s3 = new S3Client();

// Set up multer-s3 storage
const s3Storage = multerS3({
  s3: s3,
  bucket: 'stack-accounting-ccp-tworeceipts-bucket-dev',
  metadata: (req, file, cb) => {
    cb(null, {fieldName: file.fieldname});
  },
  key: (req, file, cb) => {
    const uniqueFileName = `${uuidv4()}-${file.originalname}`;
    cb(null, uniqueFileName);
  },
});

// Set up multer with S3 storage
const upload = multer({storage: s3Storage});

app.use(express.json()); // For parsing JSON requests

// Example of an Express route
app.post('/upload/receipts', upload.single('data'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({message: 'No file uploaded'});
    }

    console.log('File uploaded:', req.file);
    const fileDetails = {
      bucket: req.file.bucket,
      key: req.file.key,
      location: `${req.file.location}`, // Public URL if S3 bucket is public
    };
    // You can perform additional actions with the uploaded file here
    // Example: Save metadata in a database or notify a service
    res
      .set({
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'OPTIONS,POST,GET',
      })
      .status(200)
      .json({
        message: 'File uploaded successfully',
        fileDetails,
      });
  } catch (err) {
    console.error('Error uploading file:', err.message);
    res.status(500).json({message: 'Error uploading file', error: err.message});
  }
});
// Set up serverless-http to handle the Express app
const server = serverless(app);

// Lambda handler to proxy requests to Express
export const uploadReceipts = async (
  event: APIGatewayProxyEvent,
  context: Context,
): Promise<any> => {
  return server(event, context);
};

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
    console.log(event.body);
    const result = await fileUploadService.uploadFileToS3(event.body);
    return createSuccessResponse(200, result);
  } catch (err) {
    console.error(`Error processing file upload to s3`);
    return createErrorResponse(500, err.message);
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

export const handleReceipts = async (event: any): Promise<any> => {
  try {
    console.log('Event', event.body);
    const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
    const transactions = await receiptsService.fetchTransactionsForUser(body.user_name);
    console.log('Inside handlers', transactions);
    return createSuccessResponse(200, transactions);
  } catch (err) {
    console.error('Error processing Receipts Service:', err.message);
  }
};

export const patchTransactions = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
    console.log('here');
    const transactionId = event.pathParameters.transactionId;
    console.log('transactionId', transactionId);
    console.log('event', event);
    // let body;
    // if (event.isBase64Encoded) {
    //   // Decode the base64-encoded body
    //   const decodedBody = Buffer.from(event.body, 'base64').toString('utf-8');
    //   body = JSON.parse(decodedBody);
    // } else {

    // }
    const body = JSON.parse(event.body);
    console.log('body', body);
    const patchItem = await receiptsService.patchTransactions(transactionId, body);
    return createSuccessResponse(200, patchItem);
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
export const handleCreditCardMappings = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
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
