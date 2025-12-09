/**
 * @fileoverview This file contains utility functions to generate parameters for AWS services like DynamoDB and S3.
 * This are used for various operations such as querying, scanning, and uploading files.
 * It makes the standardization of parameters easier and more maintainable.
 */

import dayjs from 'dayjs';
import {PutObjectCommandInput, GetObjectCommandInput} from '@aws-sdk/client-s3';
import {
  PutItemCommandInput,
  BatchWriteItemCommandInput,
  UpdateItemCommandInput,
  BatchGetItemCommandInput,
  AttributeValue,
  QueryCommandInput,
  ScanCommandInput,
  DeleteItemCommandInput,
} from '@aws-sdk/client-dynamodb';
import {SendEmailCommandInput} from '@aws-sdk/client-ses';
import {marshall} from '@aws-sdk/util-dynamodb';

/**
 * All the rows with their index names in all the tables.
 */

export const indexMap = {
  posted_date: 'PostedDateIndex',
  card_no: 'CardNoIndex',
  user_name: 'UserNameIndex',
  email: 'UserEmailIndex',
  job_no: 'JobNoIndex',
  cost_code: 'CostCodeIndex',
  gl_account: 'GLAccountIndex',
  isReviewed: 'ReviewStatusIndex',
  isReceiptUploaded: 'ReceiptStatusIndex',
  isFormSubmitted: 'IsFormSubmittedIndex',
} as const;

/**
 * Generates parameters for querying data from DynamoDB with an index.
 *
 * @param {string} indexName - The index name to use for the query.
 * @param {string} column - The column name to query.
 * @param {string} value - The value to match against in the column.
 * @param {string} [projectionExpression] - The optional projection expression to fetch specific fields.
 * @returns {QueryCommandInput} An object containing the DynamoDB query parameters.
 */
export const DynamoQueryWithIndexParams = (
  indexName: string,
  column: string,
  value: any,
  tableName: string,
  projectionExpression?: string,
): any => {
  console.log('value', typeof value);
  const keyConditionExpression = `${column} = :attributeValue`;
  const expressionAttributeValues = {
    [`:attributeValue`]: typeof value === 'number' ? {N: value.toString()} : {S: value},
  };

  return {
    TableName: tableName,
    IndexName: indexName,
    KeyConditionExpression: keyConditionExpression,
    ExpressionAttributeValues: expressionAttributeValues,
    ProjectionExpression: projectionExpression, // ProjectionExpression is optional
  };
};

export const DynamoQueryWithIndexParamsString = (
  indexName: string,
  column: string,
  value: string,
  tableName: string,
): QueryCommandInput => {
  const placeholder = `:attributeValue`;
  const keyConditionExpression = `${column} = ${placeholder}`;
  const expressionAttributeValues = {
    [placeholder]: {S: value},
  };

  return {
    TableName: tableName,
    IndexName: indexName,
    KeyConditionExpression: keyConditionExpression,
    ExpressionAttributeValues: expressionAttributeValues,
    // ProjectionExpression: projectionExpression, // ProjectionExpression is optional
  };
};

/**
 * Generates parameters for scanning a DynamoDB table with a range filter.
 *
 * @param {string} tableName - The name of the DynamoDB table to scan.
 * @param {string} fieldName - The name of the field to filter on.
 * @param {any} startValue - The start value for the range filter.
 * @param {any} endValue - The end value for the range filter.
 * @param {string} [type='S'] - The DynamoDB attribute type ('S' for string, 'N' for number, etc.).
 * @returns {ScanCommandInput} An object containing the DynamoDB scan parameters with range filter.
 */
export const DynamoScanWithRangeParams = (
  tableName: string,
  fieldName: string,
  startValue: any,
  endValue: any,
): ScanCommandInput => {
  // Function to determine the type of the value and return the appropriate DynamoDB attribute value
  const determineType = (value: any): AttributeValue => {
    if (typeof value === 'number') {
      return {N: value.toString()}; // DynamoDB expects numbers as strings in the `N` format
    }
    return {S: value.toString()}; // Default to string (`S`) if not a number
  };
  console.log('startValue', startValue);
  console.log('endValue', endValue);
  console.log('typeof startValue', typeof startValue);
  console.log('typeof endValue', typeof endValue);

  const startAttr: AttributeValue = determineType(startValue);
  const endAttr: AttributeValue = determineType(endValue);
  console.log('startAttr', startAttr);
  console.log('endAttr', endAttr);
  console.log('fieldName', fieldName);
  console.log('tableName', tableName);
  return {
    TableName: tableName,
    FilterExpression: `${fieldName} BETWEEN :start AND :end`,
    ExpressionAttributeValues: {
      ':start': startAttr,
      ':end': endAttr,
    },
  };
};

/**
 * Generates parameters for the BatchGetItemCommand in DynamoDB.
 *
 * @param {string[]} cardNos - The array of card numbers to fetch.
 * @returns {BatchGetItemCommandInput} The generated parameters for the BatchGetItemCommand.
 */
export function DynamoBatchGetParams(cardNos: string[]): BatchGetItemCommandInput {
  const tableName = 'Credit_Card_Mappings';

  // Limit the number of keys per batch to 100 as DynamoDB has a limit of 100 items per batch request
  const keys = cardNos.map((cardNo) => ({
    CreditCardNo: {S: cardNo}, // Map each card number to the key schema
  }));

  return {
    RequestItems: {
      [tableName]: {
        Keys: keys,
        // ProjectionExpression: 'CreditCardNo, CardHolderName, ExpiryDate', // Adjust projection as needed
      },
    },
  };
}

/**
 * Generates parameters for uploading a file to S3.
 *
 * @param {File} file The file to upload.
 * @returns {PutObjectCommandInput} An object containing the S3 upload parameters.
 */
export const S3Params = (file): PutObjectCommandInput => {
  const dateKey = dayjs().format('YY-MM-DD');
  return {
    Bucket: process.env.TRANSACTION_FILE_BUCKET_NAME,
    Key: `${dateKey}_transactions.csv`,
    Body: file,
  };
};

/**
 * Generates parameters for uploading a file to S3.
 *
 * @param {File} file The receipt file to upload.
 * @returns {PutObjectCommandInput} An object containing the S3 upload parameters.
 */
export const S3ParamsForReceiptUpload = (file, filename, uniqueId): PutObjectCommandInput => {
  const dateKey = dayjs().format('YY-MM-DD');
  return {
    Bucket: process.env.RECEIPTS_BUCKET_NAME,
    Key: `${uniqueId}_${filename}`,
    Body: file,
    // ContentType: 'application/pdf',
    // ACL: 'private',
  };
};

/**
 * Generates parameters for retrieving a file from S3.
 *
 * @param {string} key The S3 object key.
 * @returns {GetObjectCommandInput} An object containing the S3 get parameters.
 */
export const S3GetParams = (key: string, bucketName): GetObjectCommandInput => ({
  Bucket: bucketName,
  Key: key,
});

/**
 * Generates parameters for putting an item into a DynamoDB table.
 *
 * @param {object} item The item to put into the table.
 * @returns {PutItemCommandInput} An object containing the DynamoDB put parameters.
 */
export const DynamoParams = (item): PutItemCommandInput => ({
  TableName: 'Credit_Card_Mappings',
  Item: marshall(item),
});

export const DynamoParamsPendingReceipts = (item): PutItemCommandInput => ({
  TableName: 'Pending_Receipts',
  Item: marshall(item),
});

/**
 * Generates parameters for putting an item into a DynamoDB table.
 *
 * @param {object} item The item to put into the table.
 * @returns {PutItemCommandInput} An object containing the DynamoDB put parameters.
 */
export const DynamoParamsCostCode = (item): PutItemCommandInput => ({
  TableName: 'CostCode_GLAccounts',
  Item: marshall(item),
});

/**
 * Generates parameters for putting an item into a DynamoDB table.
 *
 * @param {object} item The item to put into the table.
 * @returns {PutItemCommandInput} An object containing the DynamoDB put parameters.
 */
export const DynamoParamsJobSite = (item): PutItemCommandInput => ({
  TableName: 'Job_Site',
  Item: marshall(item),
});

/**
 * Generates parameters for performing a batch write operation in DynamoDB.
 *
 * @param {object[]} items An array of items to write to the table.
 * @returns {BatchWriteItemCommandInput} An object containing the DynamoDB batch write parameters.
 */
export const DynamoBatchParams = (items): BatchWriteItemCommandInput => ({
  RequestItems: {
    Transactions: items.map((item) => ({
      PutRequest: {
        Item: item,
      },
    })),
  },
});

/**
 * Generates parameters for updating (patching) an item in a DynamoDB table.
 *
 * @param {string} keyName The name of the key attribute.
 * @param {string} keyValue The value of the key attribute.
 * @param {object} updates An object containing the attributes to update and their new values.
 * @returns {UpdateItemCommandInput} An object containing the DynamoDB update parameters.
 */
export const DynamoPatchParams = (
  tableName: string,
  keyName: string,
  keyValue: string,
  updates: Record<string, AttributeValue>,
): UpdateItemCommandInput => {
  const ExpressionAttributeNames: Record<string, string> = {};
  const ExpressionAttributeValues: Record<string, AttributeValue> = {};
  const UpdateExpressionParts: string[] = [];

  // Build update expression parts
  Object.entries(updates).forEach(([field, value]) => {
    const attributeName = `#${field}`;
    const attributeValue = `:${field}`;
    ExpressionAttributeNames[attributeName] = field;
    ExpressionAttributeValues[attributeValue] = value;
    UpdateExpressionParts.push(`${attributeName} = ${attributeValue}`);
  });

  return {
    TableName: tableName, // Table name is now dynamic
    Key: {
      [keyName]: {S: keyValue}, // Assuming the key is a string; adjust if needed.
    },
    UpdateExpression: `SET ${UpdateExpressionParts.join(', ')}`,
    ExpressionAttributeNames,
    ExpressionAttributeValues,
  };
};

export const DynamoRemoveParams = (
  tableName: string,
  keyName: string,
  keyValue: string,
  attributesToRemove: string[], // List of attributes to remove
): UpdateItemCommandInput => {
  if (attributesToRemove.length === 0) {
    throw new Error('At least one attribute must be provided for removal.');
  }

  const ExpressionAttributeNames: Record<string, string> = {};
  const UpdateExpressionParts: string[] = [];

  // Build remove expression parts
  attributesToRemove.forEach((field) => {
    const attributeName = `#${field}`;
    ExpressionAttributeNames[attributeName] = field;
    UpdateExpressionParts.push(attributeName);
  });

  return {
    TableName: tableName,
    Key: {
      [keyName]: {S: keyValue}, // Assuming the key is a string; adjust if needed.
    },
    UpdateExpression: `REMOVE ${UpdateExpressionParts.join(', ')}`,
    ExpressionAttributeNames,
  };
};

export const DynamoDeleteParams = (
  tableName: string,
  keyName: string,
  keyValue: string,
): DeleteItemCommandInput => ({
  TableName: tableName,
  Key: {
    [keyName]: {S: keyValue},
  },
});

/**
 * Generates parameters for setting cost_codes array on a job.
 * Uses ConditionExpression to ensure the job exists - prevents creating new items.
 *
 * @param jobNo - The job number (primary key)
 * @param costCodes - Array of cost codes to set
 * @returns UpdateItemCommandInput for setting cost_codes on Job_Site table
 */
export const DynamoSetCostCodesForJobParams = (
  jobNo: string,
  costCodes: string[],
): UpdateItemCommandInput => {
  const costCodeList = costCodes.map((code) => ({S: code}));
  return {
    TableName: process.env.JOB_SITE_TABLE || 'Job_Site',
    Key: {
      job_no: {S: jobNo},
    },
    UpdateExpression: 'SET cost_codes = :cost_codes',
    ExpressionAttributeValues: {
      ':cost_codes': {L: costCodeList},
    },
    // ConditionExpression: Only update if job exists - prevents creating new items
    // This will throw ConditionalCheckFailedException if job_no doesn't exist
    ConditionExpression: 'attribute_exists(job_no)',
  };
};

// export const DynamoPatchParams = (
//   keyName: string,
//   keyValue: string,
//   updates: Record<string, AttributeValue>,
// ): UpdateItemCommandInput => {
//   const ExpressionAttributeNames = {};
//   const ExpressionAttributeValues = {};
//   const UpdateExpressionParts = [];

//   // Build update expression parts
//   Object.entries(updates).forEach(([field, value]) => {
//     const attributeName = `#${field}`;
//     const attributeValue = `:${field}`;
//     ExpressionAttributeNames[attributeName] = field;
//     ExpressionAttributeValues[attributeValue] = value;
//     UpdateExpressionParts.push(`${attributeName} = ${attributeValue}`);
//   });

//   return {
//     TableName: 'Credit_Card_Mappings',
//     Key: {
//       [keyName]: {S: keyValue}, // Assuming the key is of type string; adjust if needed.
//     },
//     UpdateExpression: `SET ${UpdateExpressionParts.join(', ')}`,
//     ExpressionAttributeNames,
//     ExpressionAttributeValues,
//   };
// };

// export const DynamoPatchParamsForUpdates = (
//   keyName: string,
//   keyValue: string,
//   updates: Record<string, AttributeValue>,
// ): UpdateItemCommandInput => {
//   const ExpressionAttributeNames = {};
//   const ExpressionAttributeValues = {};
//   const UpdateExpressionParts = [];

//   // Build update expression parts
//   Object.entries(updates).forEach(([field, value]) => {
//     const attributeName = `#${field}`;
//     const attributeValue = `:${field}`;
//     ExpressionAttributeNames[attributeName] = field;
//     ExpressionAttributeValues[attributeValue] = value;
//     UpdateExpressionParts.push(`${attributeName} = ${attributeValue}`);
//   });

//   return {
//     TableName: 'Transactions',
//     Key: {
//       [keyName]: {S: keyValue}, // Assuming the key is of type string; adjust if needed.
//     },
//     UpdateExpression: `SET ${UpdateExpressionParts.join(', ')}`,
//     ExpressionAttributeNames,
//     ExpressionAttributeValues,
//   };
// };

export const secondTableParams = (creditCardNos) => ({
  column: 'card_no',
  value: creditCardNos,
  projectionExpression: 'card_no', // Get the 'credit_card_no' to use in the second query
});

export const transactionParams = {
  index: 'ReceiptStatusIndex', // Assuming you have an index based on 'credit_card_no'
  column: 'isReceiptUploaded',
  value: 0,
  projectionExpression: 'card_no', // Adjust based on what you need from the second table
  table: 'Transactions',
};
export const transactionParamsDetails = {
  index: 'ReceiptStatusIndex', // Assuming you have an index based on 'credit_card_no'
  column: 'isReceiptUploaded',
  value: 0,
  projectionExpression: undefined, // Adjust based on what you need from the second table
  table: 'Transactions',
  filterExpression: 'isReviewed = :isReviewed',
  expressionAttributeValues: {
    ':isReviewed': {N: '0'}, // Assuming isReviewed is a number
  },
};

export const cardMappingByEmailParams = (value: string) => ({
  index: 'UserEmailIndex', // Assuming you have an index based on 'credit_card_no'
  column: 'email',
  value: value,
  // projectionExpression: 'card_no', // Adjust based on what you need from the second table
  table: 'Credit_Card_Mappings',
});

export const cardMappingParams = (value: string, index: string, column: string, table: string) => ({
  index: index, // Assuming you have an index based on 'credit_card_no'
  column: column,
  value: value,
  // projectionExpression: 'card_no', // Adjust based on what you need from the second table
  table: table,
});

export const cardMappingByCardNoParams = (value: string) => ({
  index: 'CardNoIndex', // Assuming you have an index based on 'credit_card_no'
  column: 'card_no',
  value: value,
  table: 'Credit_Card_Mappings',
});

export const TransacationsByCardNoParams = (value: string) => ({
  index: 'CardNoIndex', // Assuming you have an index based on 'credit_card_no'
  column: 'card_no',
  value: value,
  // projectionExpression: 'card_no', // Adjust based on what you need from the second table
  table: 'Transactions',
});

// export const TransacationsByTransactionIdParams = (value: string) => ({
//   index: undefined,
//   column: 'transaction_id',
//   value: value,
//   table: 'Transactions',
// });

export const transactionsByCardNo = (value: string) => ({
  index: 'CardNoIndex', // Assuming you have an index based on 'credit_card_no'
  column: 'card_no',
  value: value,
  // projectionExpression: 'card_no',
  table: 'Transactions',
});

/**
 * Generates parameters for scanning a DynamoDB table based on an array of card numbers.
 *
 * @param {string[]} cardNos - The array of card numbers to filter on.
 * @returns {ScanCommandInput} An object containing the DynamoDB scan parameters.
 */
export const DynamoScanParams = (tableName: string): ScanCommandInput => {
  return {
    TableName: tableName, // Your DynamoDB table name
  };
};

/**
 * Generates parameters for sending an email via SES with hardcoded values.
 *
 * @returns {SendEmailCommandInput} An object containing the SES email parameters.
 */
export const SESParams = (
  email: string,
  count: number,
  transactionDetails: any[],
): SendEmailCommandInput => ({
  Destination: {
    ToAddresses: [`${email}`],
    CcAddresses: [],
    BccAddresses: [],
  },
  Message: {
    Body: {
      Html: {
        Charset: 'UTF-8',
        Data: `
          Please upload a receipt for the transaction made. Thanks!<br/>
          Use this Link: <a href="${process.env.DOMAIN}">${process.env.DOMAIN}</a><br/>
          You have ${count} transaction(s) that require receipt upload.
        Please log in to the system to upload the receipts.<br/><br/>
          <table border="1" cellpadding="5" cellspacing="0" style="border-collapse: collapse;">
            <thead>
              <tr>
                <th>Company</th>
                <th>Amount</th>
                <th>Posted Date</th>
                <th>Category</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              ${transactionDetails
                .map(
                  (detail) => `
                  <tr>
                    <td>${detail.company}</td>
                    <td>${detail.amount}</td>
                    <td>${detail.postedDate}</td>
                    <td>${detail.category}</td>
                    <td>${detail.description}</td>
                  </tr>
                `,
                )
                .join('')}
            </tbody>
          </table>
        `,
      },
      Text: {
        Data: `Action Required: Upload Receipts for ${count} Transaction(s)`,
      },
    },
    Subject: {
      Charset: 'UTF-8',
      Data: `Action Required - Receipt Upload App(${process.env.ENVIRONMENT} Environment)`,
    },
  },
  Source: 'noreply@fortecc.com', // Make sure this sender email is verified in SES
  ReplyToAddresses: [],
  //   '', // Optional: Add reply-to address if required
  // ],
  // ReturnPath: '', // Optional: Add if you want to specify a custom return path
  // ReturnPathArn: '', // Optional: Add if you want to specify a return path ARN
  // SourceArn: '', // Optional: Specify a source ARN if you have one
});

export const FilterExpressionReviewReceiptParams = (
  isReviewedValue?: number,
  isReceiptUploadedValue?: number,
) => {
  const conditions: string[] = [];
  console.log('inside FilterExpressionReviewReceiptParams');
  console.log('isReviewedValue', isReviewedValue);
  console.log('isReceiptUploadedValue', isReceiptUploadedValue);
  if (isReviewedValue !== undefined) {
    conditions.push('isReviewed = :isReviewed');
  }

  if (isReceiptUploadedValue !== undefined) {
    conditions.push('isReceiptUploaded = :isReceiptUploaded');
  }

  return conditions.length > 0 ? conditions.join(' AND ') : undefined;
};
