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
  transactionsService,
  costCodeService,
  jobSiteService,
  pendingReceiptsService,
  s3ListService,
} from './main';
import {createSuccessResponse, createErrorResponse} from './response';
import {jwtAuthMiddleware} from './jwt';
import {ValidationError} from './errors';

// Load environment variables from .env file
import * as dotenv from 'dotenv';
// import { PendingReceiptsService } from './services/pendingReceiptsService';
dotenv.config();

/**
 * Lambda handler for processing S3 events.
 *
 * @param event The S3 event data received by the Lambda function.
 * @returns A Promise that resolves when the processing is complete.
 */
export const handleS3Event = async (event: any): Promise<void> => {
  try {
    console.log('event in handleS3Event:', event);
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
    console.log('event in handleNotifications:', event);
    await notificationsService.processNotifications();
  } catch (err) {
    console.error('Error processing Notification Service:', err.message);
  }
};

// listen to s3 event for receipts uploads
export const processReceipts = async (event: any): Promise<any> => {
  try {
    console.log('event in processReciepts:', event);
    const objectKey = decodeURIComponent(event.Records[0].s3.object.key.replace(/\+/g, ' '));
    if (objectKey.startsWith('pending/')) {
      console.log('objectKey in processReceipts (pending):', objectKey);
      const receiptId = uuidv4(); // Import the UUID library to generate unique IDs
      // process the pending receipt
      const patchItem = await pendingReceiptsService.patchTransactions(receiptId, objectKey);
      return patchItem;
    } else {
      console.log('objectKey in processReceipts:', objectKey);
      const transactionId = objectKey.split('_')[0];
      const patchItem = await receiptsService.patchTransactions(transactionId, objectKey);
      return patchItem;
    }
  } catch (err) {
    console.error('Error processing S3 event:', err);
  }
};

/**
 * Lambda handler for listing S3 objects by email prefix.
 *
 * @param event The APIGatewayProxyEvent object containing the request data.
 * @returns A Promise that resolves to an APIGatewayProxyResult object with the response.
 */
export const listS3ObjectsByEmailHandler = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  let body: any;
  try {
    console.log('🚀 listS3ObjectsByEmailHandler triggered');
    console.log('📋 Full event:', JSON.stringify(event, null, 2));
    if (typeof event.body === 'string') {
      body = JSON.parse(event.body);
    } else {
      body = event.body; // already an object
    }
    console.log('body in listS3ObjectsByEmailHandler:', JSON.stringify(body));
    const email = body.path;
    if (!email) {
      return createErrorResponse(400, 'Email path parameter is required');
    }
    console.log(`📧 Listing S3 objects for email: ${email}`);
    let result = await s3ListService.listObjectsByEmail(email);

    console.log(
      `✅ Successfully listed ${
        result.Contents?.length || result.totalObjects || 0
      } objects for email: ${email}`,
    );
    return createSuccessResponse(200, result);
  } catch (err) {
    console.error('❌ Error listing S3 objects by email:', err);

    if (err instanceof ValidationError) {
      return createErrorResponse(400, err.message);
    }

    return createErrorResponse(500, 'Internal Server Error');
  }
};

/**
 * Lambda handler for file upload to S3.
 *
 * @param event The APIGatewayProxyEvent object containing the request data.
 * @returns A Promise that resolves to an APIGatewayProxyResult object with the response.
 * @description This handler processes file uploads to S3. It expects the event body to contain the file data.
 */
export const fileUploadToS3Handler = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
    // await jwtAuthMiddleware(event);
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
    // await jwtAuthMiddleware(event);
    console.log('event', event);
    const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
    const transactions = await receiptsService.fetchTransactionsForUser(body.email);
    return createSuccessResponse(200, transactions);
  } catch (err) {
    console.error('Error processing Receipts Service:', err.message);
  }
};

export const scanTableHandler = async (event: any): Promise<any> => {
  try {
    // await jwtAuthMiddleware(event);
    console.log('body in scanTableHandler:', event);
    const tableName = event.pathParameters.tableName;
    const transactions = await transactionsService.scanTable(tableName);
    return createSuccessResponse(200, transactions);
  } catch (err) {
    console.error('Error processing Receipts Service:', err.message);
  }
};

/**
 * Lambda handler for joining two tables.
 *
 * @param event The APIGatewayProxyEvent object containing the request data.
 * @returns A Promise that resolves to an APIGatewayProxyResult object with the response.
 */
export const scanJoinTablesHandler = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
    console.log('event in scanJoinTablesHandler:', event);
    const body = JSON.parse(event.body);
    const {table1, table2, joinColumn, attributesToKeep} = body;

    if (!table1 || !table2 || !joinColumn || !attributesToKeep) {
      return createErrorResponse(400, 'Missing required parameters');
    }

    // Scan primary and secondary tables
    const primaryTableData = await transactionsService.scanTable(table1);
    const secondaryTableData = await transactionsService.scanTable(table2);

    // Build a Map for fast lookups
    const joinValueToRecordMap = new Map(
      secondaryTableData.map((record) => [record[joinColumn], record]),
    );

    // Join and filter
    const joinedResults = primaryTableData.map((primaryRecord) => {
      const joinValue = primaryRecord[joinColumn];
      const secondaryRecord = joinValueToRecordMap.get(joinValue); // ✅ Corrected

      const result: any = {};

      attributesToKeep.forEach((attr) => {
        if (primaryRecord[attr] !== undefined) {
          result[attr] = primaryRecord[attr];
        }
        if (secondaryRecord && secondaryRecord[attr] !== undefined) {
          result[attr] = secondaryRecord[attr];
        }
      });

      return result;
    });

    console.log('joinedResults', joinedResults);

    return createSuccessResponse(200, joinedResults);
  } catch (err) {
    console.error('Error in scanJoinTablesHandler:', err);
    return createErrorResponse(500, err.message);
  }
};

/**
 *
 * @param event The APIGatewayProxyEvent object containing the request data.
 * @returns A Promise that resolves to an APIGatewayProxyResult object with the response.
 */
export const handleTransactionDynamoDBStream = async (event: any): Promise<void> => {
  try {
    console.log('event in handleMappingsDynamoDBStream:', event);
    const record = event.Records[0];
    if (!record) {
      console.error('No DynamoDB record found');
    }
    console.log('record', event.Records[0]);
    await transactionsService.manageDynamodbStream(
      record.dynamodb.OldImage,
      record.dynamodb.NewImage,
      record.eventName,
    );
  } catch (err) {
    console.error('Error processing DynamoDB Stream:', err.message);
  }
};

/**
 *
 * @param event
 * Changes are in Card_Mappings table, so we need to update the transactions table
 */
export const handleMappingsDynamoDBStream = async (event: any): Promise<void> => {
  try {
    console.log('🚀 handleMappingsDynamoDBStream triggered');
    console.log('📋 Full event:', JSON.stringify(event, null, 2));

    const record = event.Records[0];
    if (!record) {
      console.error('❌ No DynamoDB record found in event');
      return;
    }

    console.log('📝 Processing record:', {
      eventName: record.eventName,
      eventID: record.eventID,
      eventVersion: record.eventVersion,
      eventSource: record.eventSource,
      awsRegion: record.awsRegion,
      dynamodb: {
        ApproximateCreationDateTime: record.dynamodb.ApproximateCreationDateTime,
        Keys: record.dynamodb.Keys,
        NewImage: record.dynamodb.NewImage,
        OldImage: record.dynamodb.OldImage,
        SequenceNumber: record.dynamodb.SequenceNumber,
        SizeBytes: record.dynamodb.SizeBytes,
        StreamViewType: record.dynamodb.StreamViewType,
      },
    });

    await cardMappingService.manageDynamodbStream(
      record.dynamodb.OldImage,
      record.dynamodb.NewImage,
      record.eventName,
    );

    console.log('✅ handleMappingsDynamoDBStream completed successfully');
  } catch (err) {
    console.error('❌ Error processing DynamoDB Stream:', err);
    console.error('❌ Error stack:', err.stack);
    throw err; // Re-throw to ensure Lambda marks the invocation as failed
  }
};

/**
 * Lambda handler for processing CostCode_GLAccounts DynamoDB stream events.
 * When cost codes are created/updated/deleted, automatically syncs cost_codes array in Job_Site table.
 *
 * @param event The DynamoDB Streams event data received by the Lambda function.
 * @returns A Promise that resolves when the processing is complete.
 */
export const handleCostCodeDynamoDBStream = async (event: any): Promise<void> => {
  try {
    console.log('🚀 handleCostCodeDynamoDBStream triggered');
    console.log('📋 Full event:', JSON.stringify(event, null, 2));

    const record = event.Records[0];
    if (!record) {
      console.error('❌ No DynamoDB record found in event');
      return;
    }

    console.log('📝 Processing record:', {
      eventName: record.eventName,
      eventID: record.eventID,
      eventVersion: record.eventVersion,
      eventSource: record.eventSource,
      awsRegion: record.awsRegion,
      dynamodb: {
        ApproximateCreationDateTime: record.dynamodb.ApproximateCreationDateTime,
        Keys: record.dynamodb.Keys,
        NewImage: record.dynamodb.NewImage,
        OldImage: record.dynamodb.OldImage,
        SequenceNumber: record.dynamodb.SequenceNumber,
        SizeBytes: record.dynamodb.SizeBytes,
        StreamViewType: record.dynamodb.StreamViewType,
      },
    });

    await costCodeService.manageDynamodbStream(
      record.dynamodb.OldImage,
      record.dynamodb.NewImage,
      record.eventName,
    );

    console.log('✅ handleCostCodeDynamoDBStream completed successfully');
  } catch (err) {
    console.error('❌ Error processing CostCode DynamoDB Stream:', err);
    console.error('❌ Error stack:', err.stack);
    throw err; // Re-throw to ensure Lambda marks the invocation as failed
  }
};

// add data to transactions table
export const patchTransactionsHandler = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
    console.log('event in patchTransactionsHandler:', event);
    // await jwtAuthMiddleware(event);
    const transactionId = event.pathParameters.transactionId;
    const body = JSON.parse(event.body);
    const patchItem = await receiptsService.patchTransactions(transactionId, body);
    return createSuccessResponse(200, patchItem);
  } catch (err) {
    console.error(`Error processing handleCreditCardMappings`);
    return createErrorResponse(500, err.message);
  }
};

export const associatePendingReceipts = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
    console.log('event in associatePendingReceipts:', event);
    // await jwtAuthMiddleware(event);
    const body = JSON.parse(event.body);
    const receiptObjectKey = body.receiptObjectKey;
    const transactionId = body.transactionId;
    const receiptId_FileName = receiptObjectKey.split('/')[2]; // Extract the receiptId_FileName from pending/email/receiptId_FileName
    const FileName = receiptId_FileName.split('_').slice(1).join('_'); // Extract the filename part after receiptId_
    console.log('FileName in associatePendingReceipts:', FileName);
    const newObjectKey = transactionId + '_' + FileName;
    console.log('newObjectKey in associatePendingReceipts:', newObjectKey);
    // copy the file from pending/ to receipts/ in s3
    await s3ListService.copyObject(receiptObjectKey, newObjectKey, process.env.S3_BUCKET_NAME!);
    // call the patchTransactions method to add data to transactions table
    const patchItem = await receiptsService.patchTransactions(transactionId, body);
    // delete the file from pending/ in s3 after successful patch
    await s3ListService.deleteObject(receiptObjectKey, process.env.S3_BUCKET_NAME!);
    return createSuccessResponse(200, patchItem);
  } catch (err) {
    console.error(`Error processing associatePendingReceipts:`, err);
    return createErrorResponse(500, err.message);
  }
};

export const filterTransactionsHandler = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
    // await jwtAuthMiddleware(event);
    console.log('event in filterTransactionsHandler:', event);
    const {
      card_no,
      user_name,
      email,
      job_no,
      cost_code,
      gl_account,
      start_posted_date,
      end_posted_date,
      site,
      isReviewed,
      isReceiptUploaded,
      isFormSubmitted,
      isSplitted,
    } = event.queryStringParameters || {};
    if (
      !card_no &&
      !user_name &&
      !email &&
      !cost_code &&
      !job_no &&
      !gl_account &&
      !start_posted_date &&
      !end_posted_date &&
      !site &&
      !isReviewed &&
      !isReceiptUploaded &&
      !isFormSubmitted &&
      !isSplitted
    ) {
      return createErrorResponse(400, 'At least one filter parameter is required');
    }
    console.log('isReceiptUploaded in filter transaction:', isReceiptUploaded);
    // Call the extracted service method
    const response = await transactionsService.filterTransactions({
      card_no,
      user_name,
      email,
      job_no,
      cost_code,
      gl_account,
      posted_date:
        start_posted_date && end_posted_date ? [start_posted_date, end_posted_date] : undefined,
      site,
      isReviewed,
      isReceiptUploaded,
      isFormSubmitted,
      isSplitted,
    });
    return createSuccessResponse(200, response);
  } catch (err) {
    console.error('Error filtering transactions:', err);
    return createErrorResponse(500, 'Internal Server Error');
  }
};

export const isReviewedHandler = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
    console.log('event in isReviewedHandler:', event);
    // await jwtAuthMiddleware(event);
    const transactionId = event.pathParameters.transactionId;
    const body = JSON.parse(event.body);
    const patchItem = await transactionsService.patchIsReviewed(transactionId, body);
    return createSuccessResponse(200, patchItem);
  } catch (err) {
    console.error(`Error processing handleCreditCardMappings`);
    return createErrorResponse(500, err.message);
  }
};

export const isReviewedBatchHandler = async (event: any) => {
  try {
    console.log('event in isReviewedBatchHandler:', event);
    // await jwtAuthMiddleware(event);
    const body = JSON.parse(event.body); // contains transactionIds and isReviewed status
    const response = await transactionsService.patchBulkIsReviewed(body);
    // Determine response code
    const statusCode = response.success ? 200 : 207; // 207 = Multi-Status (for partial success)
    return createSuccessResponse(statusCode, response);
  } catch (error) {
    console.error('Error in isReviewedBatchHandler:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({message: 'Internal server error', error: error.message}),
    };
  }
};

export const previewReceiptHandler = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
    console.log('event in previewReceiptHandler:', event);
    // await jwtAuthMiddleware(event);
    const body = JSON.parse(event.body);
    const objectKey = body.objectKey;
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
    console.log('event in creditCardMappingsHandler:', event);
    // await jwtAuthMiddleware(event);
    const httpMethod = event.httpMethod;
    if (httpMethod === 'POST') {
      const {user_name, credit_card_no, email, approver, company} = JSON.parse(event.body);
      const mapping_id = uuidv4();
      const item = {
        mapping_id,
        user_name: user_name,
        card_no: credit_card_no,
        email: email,
        approver: approver,
        company: company,
      };
      console.log('result in creditCardMappingsHandler:', item);
      const result = await cardMappingService.populateCardMappingTable(item);
      return createSuccessResponse(200, result);
    } else if (httpMethod === 'PATCH') {
      const mappingId = event.pathParameters.mappingId;
      const body = JSON.parse(event.body);
      const patchItem = await cardMappingService.patchCardMappingTable(mappingId, body);
      return createSuccessResponse(200, patchItem);
    }
  } catch (err) {
    console.error(`Error processing handleCreditCardMappings:`, err);

    if (err instanceof ValidationError) {
      return createErrorResponse(400, err.message);
    }
    return createErrorResponse(500, 'Internal Server Error');
  }
};

/**
 * Lambda handler for inserting and patching costCode table.
 *
 * @param event The APIGatewayProxyEvent object containing the request data.
 * @returns A Promise that resolves when the processing is complete.
 */
export const costCodeMappingsHandler = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
    console.log('event in costCodeMappingsHandler:', event);
    // await jwtAuthMiddleware(event);
    const httpMethod = event.httpMethod;
    if (httpMethod === 'POST') {
      let {cost_code, gl_account, job_no} = JSON.parse(event.body);
      if (!job_no) {
        job_no = [];
      }
      console.log('cost_code in costCodeMappingsHandler:', cost_code);
      console.log('gl_account in costCodeMappingsHandler:', gl_account);
      console.log('job_no in costCodeMappingsHandler:', job_no);
      const item = {cost_code, gl_account, job_no};
      console.log('result in costCodeMappingsHandler:', item);
      const result = await costCodeService.populateCostCodeTable(item);
      return createSuccessResponse(200, result);
    } else if (httpMethod === 'PATCH') {
      const mappingId = decodeURIComponent(event.pathParameters.mappingId);
      const body = JSON.parse(decodeURIComponent(event.body));
      console.log('mappingId in costCodeMappingsHandler:', mappingId);
      console.log('body in costCodeMappingsHandler:', body);
      const patchItem = await costCodeService.patchCostCodeTable(mappingId, body); //mappingId in costCodeMappingsHandler: 01-B0-20-Jobsite Security,  body{ gl_account: [ { S: '67800-Jobsite Security' } ] }
      // const patchItem = {message: "PATCH method not implemented yet"};
      return createSuccessResponse(200, patchItem);
    }
  } catch (err) {
    console.error(`Error processing handleCreditCardMappings:`, err);

    if (err instanceof ValidationError) {
      return createErrorResponse(400, err.message);
    }
    return createErrorResponse(500, 'Internal Server Error');
  }
};

/**
 * Lambda handler for inserting and patching credit card mappings.
 * @param event The APIGatewayProxyEvent object containing the request data.
 * @returns A Promise that resolves when the processing is complete.
 */
export const jobSiteMappingsHandler = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
    console.log('event in jobSiteMappingsHandler:', event);
    // await jwtAuthMiddleware(event);
    const httpMethod = event.httpMethod;
    if (httpMethod === 'POST') {
      const {job_no, site} = JSON.parse(event.body);
      const item = {job_no, site};
      console.log('result in jobSiteMappingsHandler:', item);
      const result = await jobSiteService.populateJobSiteTable(item);
      return createSuccessResponse(200, result);
    } else if (httpMethod === 'PATCH') {
      const mappingId = decodeURIComponent(event.pathParameters.mappingId);
      const body = JSON.parse(decodeURIComponent(event.body));
      console.log('mappingId in jobSiteMappingsHandler:', mappingId);
      console.log('body in jobSiteMappingsHandler:', body);
      const patchItem = await jobSiteService.patchJobSiteTable(mappingId, body);
      return createSuccessResponse(200, patchItem);
    }
  } catch (err) {
    console.error(`Error processing jobSiteMappingsHandler:`, err);

    if (err instanceof ValidationError) {
      return createErrorResponse(400, err.message);
    }
    return createErrorResponse(500, 'Internal Server Error');
  }
};

export const deleteCreditCardMappingsHandler = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
    console.log('event in deleteCreditCardMappingsHandler:', event);
    // await jwtAuthMiddleware(event);
    const mappingId = event.pathParameters.mappingId;
    console.log('mappingId in deleteCreditCardMappingsHandler:', mappingId);
    const result = await cardMappingService.deleteCardMappingTable(mappingId);
    console.log('result in deleteCreditCardMappingsHandler:', result);
    return createSuccessResponse(200, result);
  } catch (err) {
    console.error(`Error processing deleteCreditCardMappingsHandler:`, err);
    return createErrorResponse(500, 'Internal Server Error');
  }
};

export const deleteCostCodeMappingsHandler = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
    console.log('event in deleteCostCodeMappingsHandler:', event);
    // await jwtAuthMiddleware(event);
    const mappingId = decodeURIComponent(event.pathParameters.mappingId);
    console.log('mappingId in deleteCostCodeMappingsHandler:', mappingId);
    const result = await costCodeService.deleteCostCodeTable(mappingId);
    console.log('result in deleteCostCodeMappingsHandler:', result);
    return createSuccessResponse(200, result);
  } catch (err) {
    console.error(`Error processing deleteCostCodeMappingsHandler:`, err);
    return createErrorResponse(500, 'Internal Server Error');
  }
};

export const deleteJobSiteMappingsHandler = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> => {
  try {
    console.log('event in deleteJobSiteMappingsHandler:', event);
    // await jwtAuthMiddleware(event);
    const mappingId = decodeURIComponent(event.pathParameters.mappingId);
    console.log('mappingId in deleteJobSiteMappingsHandler:', mappingId);
    const result = await jobSiteService.deleteJobSiteTable(mappingId);
    console.log('result in deleteJobSiteMappingsHandler:', result);
    return createSuccessResponse(200, result);
  } catch (err) {
    console.error(`Error processing deleteJobSiteMappingsHandler:`, err);
    return createErrorResponse(500, 'Internal Server Error');
  }
};
