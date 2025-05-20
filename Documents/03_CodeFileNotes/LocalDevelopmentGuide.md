# Development and Deployment Guide

## Local Development

### Prerequisites
- Node.js and npm installed
- AWS CLI configured
- Serverless Framework installed globally

### Setup Steps
1. Install dependencies:
   ```bash
   npm install
   ```

2. Build the project:
   ```bash
   npm run build
   ```

3. Run locally:
   ```bash
   npm run dev
   ```

4. Access Swagger UI:
   - Open [http://localhost:3000/api-docs](http://localhost:3000/api-docs)

## Deployment

### AWS Configuration
1. Configure AWS CLI:
   ```bash
   aws configure
   ```
   Refer to [AWS CLI Setup Guide](../2.InstallationGuide/Local_setup_AWSCLI.md) for detailed instructions.

2. Install global dependencies:
   ```bash
   npm install -g serverless
   ```

### Deployment Commands

#### Production Environment
```bash
sls deploy --config serverless.prod.yaml --stage prod --aws-profile 194722423385_AdministratorAccess
```

#### Development Environment
```bash
sls deploy --config serverless.dev.yaml --stage dev --aws-profile 194722423385_AdministratorAccess
```

Note: The AWS profile name may vary based on your configuration.

## Environment Variables

The following environment variables need to be configured:

- `RECEIPT_BUCKET_NAME`: S3 bucket for receipts
- `BUCKET_NAME`: S3 bucket for file uploads
- `TRANSACTIONS_TABLE`: DynamoDB table for transactions
- `CREDIT_CARD_MAPPINGS_TABLE`: DynamoDB table for credit card mappings
- `SES_SENDER_EMAIL`: Email address for notifications

## Security Configuration

### API Security
- CORS is enabled for all endpoints
- Required headers:
  - Authorization
  - Content-Type

### AWS IAM Configuration
The following AWS services are configured with appropriate IAM roles and policies:
- DynamoDB access
- S3 access
- SES access

## Testing

### API Testing with Postman

1. Set up the request:
   - URL: Your API endpoint
   - Method: POST

2. Configure the request body:
   - Select "form-data"
   - Add key: `fileData`
   - Type: File
   - Select your file to upload

3. Send the request:
   - Click "Send"
   - Successful response will include metadata and ETag
   - Verify data in DynamoDB console

### Response Format
Successful upload response example:
```json
{
  "$metadata": {
    "httpStatusCode": 200,
    "requestId": "B13PD2SMEG8423T1",
    "extendedRequestId": "JhRahEWr5M6l5t0ePooznQwcjrd22eQI7r6WJtcLCvQ70NX8yO/WTwRTuZLN4CtsvAEbAgFeiP0=",
    "attempts": 1,
    "totalRetryDelay": 0
  },
  "ETag": "\"715af245c8383792f92aef89eff2f5ca\"",
  "ServerSideEncryption": "AES256"
}
``` 