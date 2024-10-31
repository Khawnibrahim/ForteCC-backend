// s3DynamoParams.js
import dayjs from 'dayjs'; // Make sure to install dayjs via npm

export const S3Params = (file) => {
    const dateKey = dayjs().format('YY-MM-DD'); // Format the date as yy-mm-dd
    return {
      Bucket: 'accounting-ccp-bucket-dev',
      Key: `${dateKey}_transactions.csv`, // Use the formatted date in the key
      Body: file,
    };
  };

export const S3GetParams = (key) => ({

    Bucket: 'accounting-ccp-bucket-dev',
    Key: key,

})

// You can add more functions for DynamoDB params here
export const DynamoParams = (item) => ({
  TableName: 'Transactions',
  Item: item
});