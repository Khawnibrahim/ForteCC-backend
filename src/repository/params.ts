import dayjs from 'dayjs';
import {PutObjectCommandInput, GetObjectCommandInput} from '@aws-sdk/client-s3';
import {PutItemCommandInput, BatchWriteItemCommandInput} from '@aws-sdk/client-dynamodb';

/**
 * Generates parameters for uploading a file to S3.
 *
 * @param {File} file The file to upload.
 * @returns {PutObjectCommandInput} An object containing the S3 upload parameters.
 */
export const S3Params = (file): PutObjectCommandInput => {
  const dateKey = dayjs().format('YY-MM-DD'); // Format the date as yy-mm-dd
  return {
    Bucket: 'stack-accounting-ccp-bucket-dev',
    Key: `${dateKey}_transactions.csv`, // Use the formatted date in the key
    Body: file,
  };
};

/**
 * Generates parameters for retrieving a file from S3.
 *
 * @param {string} key The S3 object key.
 * @returns {GetObjectCommandInput} An object containing the S3 get parameters.
 */
export const S3GetParams = (key: string): GetObjectCommandInput => ({
  Bucket: 'stack-accounting-ccp-bucket-dev',
  Key: key,
});

// You can add more functions for DynamoDB params here

/**
 * Generates parameters for putting an item into a DynamoDB table.
 *
 * @param {object} item The item to put into the table.
 * @returns {PutItemCommandInput} An object containing the DynamoDB put parameters.
 */
export const DynamoParams = (item): PutItemCommandInput => ({
  TableName: 'Transactions',
  Item: item,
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
