Here's an improved and expanded version of the API documentation:

# Accounting Credit Card Processing API Documentation

## Documentation Index

### 1. Introduction
- [Project Overview](Documents/1.Intro/01_intro.md)
  - **Architecture**: Serverless architecture using AWS Lambda, API Gateway, DynamoDB, and S3
  - **Technical Stack**: Node.js, TypeScript, Serverless Framework, AWS SDK
  - **Key Features**:
    - Transaction processing
    - Receipt storage
    - Credit card mapping management
    - Email notifications via SES
  - Project structure and organization

### 2. Getting Started
1. **Prerequisites**:
   - Node.js 16.x+
   - AWS CLI v2+
   - Serverless Framework 3.x+
   - npm 8.x+

2. **Installation**:
   [Installation Guide](./Documents/02_InstallationGuide/Local_setup_AWSCLI.md)
   ```bash
   git clone https://github.com/your-repo/accounting-api.git
   cd accounting-api
   npm install
   ```

### 3. Configuration
- **AWS Setup**:
  - Refer [Guide For Fresh Install](./Documents/02_InstallationGuide/Local_setup_AWSCLI.md)
  - Configure AWS credentials:
    ```bash
    aws configure --profile XYZ_AdministratorAccess
    ```
  - Set up temporary credentials for IAM roles

### 4. Local Development

- [Code Guide](./Documents/03_CodeFileNotes/)
- **Environment Variables**:
  
  ```env
  # .env.example
  RECEIPT_BUCKET_NAME=accounting-receipts-prod
  BUCKET_NAME=accounting-uploads-prod
  TRANSACTIONS_TABLE=transactions_prod
  CREDIT_CARD_MAPPINGS_TABLE=card_mappings_prod
  SES_SENDER_EMAIL=notifications@yourdomain.com
  ```
- **Install Dependecies**

    ```bash
    # Start local development server
    npm run dev

    # Run tests
    npm test

    # Start local DynamoDB (if using local DB)
    docker-compose up -d
    ```


**Local Testing**:
- [Testing Guide](./Documents/04_Testing/)
<!-- - Use Postman collection (`docs/Postman_Collection.json`)
- Example curl request:
  ```bash
  curl -X POST http://localhost:3000/transactions \
    -H 'Content-Type: application/json' \
    -H 'Authorization: Bearer YOUR_TOKEN' \
    -d '{"amount": 100.50, "cardId": "card_123"}'
  ``` -->

### 5. Deployment

**Build the project**:
   ```bash
   npm run build
   ```


**Staging Environment**:
```bash
sls deploy --config serverless.dev.yaml --stage dev \
  --aws-profile XYZ_AdministratorAccess
```

**Production Environment**:
```bash
sls deploy --config serverless.prod.yaml --stage prod \
  --aws-profile XYZ_AdministratorAccess
```

<!-- **Deployment Architecture**:
```
API Gateway → Lambda → DynamoDB
                ↓     
                S3   
``` -->
<!-- 
### 6. API Reference

#### Endpoints
| Method | Path               | Description                     |
|--------|--------------------|---------------------------------|
| POST   | /transactions      | Create new transaction         |
| GET    | /transactions/{id} | Retrieve transaction details   |
| POST   | /receipts/upload   | Upload receipt document        |
| GET    | /cards             | List credit card mappings      |

**Example Request/Response**:
```json
// POST /transactions
{
  "amount": 249.99,
  "merchant": "Cloud Services Inc",
  "cardId": "cc_12345"
}

// Response
{
  "id": "txn_67890",
  "status": "processed",
  "timestamp": "2023-07-15T12:34:56Z"
}
``` -->

### 6. Security
**Authentication**:
- AWS IAM authentication required
- Requests must be signed using AWS Signature Version 4
- Required headers:
  ```http
  Authorization: AWS4-HMAC-SHA256 Credential=...
  X-Amz-Date: 20230715T123456Z
  ```

**Authorization**:
- IAM policies attached to Lambda execution role
- Least privilege access to:
  - DynamoDB tables
  - S3 buckets
  - SES service

**CORS Configuration**:
```yaml
allowedOrigins:
  - https://<AWS-AMPLIFY-domain>.com
allowedHeaders:
  - Content-Type
  - Authorization
  - X-Amz-Date
```

### 7. Error Handling
**Common HTTP Status Codes**:
- 400 Bad Request - Invalid request body
- 403 Forbidden - Missing/invalid credentials
- 404 Not Found - Resource not found
- 500 Internal Server Error - Unexpected error
<!-- 
**Error Response Format**:
```json
{
  "error": "ValidationError",
  "message": "Missing required field: amount",
  "code": 400,
  "requestId": "abc123-xyz456"
}
``` -->

### 8. Monitoring & Troubleshooting
**CloudWatch Metrics**:
- API Gateway: 4xx/5xx errors, latency
- Lambda: Invocation count, duration, errors
- DynamoDB: Read/Write capacity usage

**Common Issues**:
1. "Missing Credentials" error:
   - Verify AWS profile configuration
   - Check AWS_SDK_LOAD_CONFIG environment variable

2. CORS errors:
   - Verify allowed origins in serverless config
   - Check required headers in requests

3. S3 upload failures:
   - Verify bucket policies
   - Check IAM permissions for PutObject

<!-- ### 10. Versioning
**API Versions**:
- Current version: v1
- Versioned through API Gateway stages
- Access via custom header:
  ```http
  Accept: application/vnd.your-api.v1+json
  ```

### 11. Rate Limits
| Environment    | Requests/second |
|----------------|-----------------|
| Development    | 10              |
| Production     | 100             |

### 12. Support
- Production Support: api-support@yourcompany.com
- Emergency Pager: +1-555-123-4567
- SLA: 99.9% uptime guaranteed
 -->
<!-- ---

## Appendix

### A. Database Schema
**Transactions Table**:
| Attribute | Type     | Description           |
|-----------|----------|-----------------------|
| id        | String   | UUID primary key      |
| amount    | Number   | Transaction amount    |
| status    | String   | (pending/processed)   |
| createdAt | DateTime | ISO 8601 timestamp    |

**Credit Card Mappings**:
| Attribute | Type   | Description               |
|-----------|--------|---------------------------|
| cardId    | String | Unique card identifier    |
| lastFour  | String | Last 4 digits of card     |
| userId    | String | Associated user ID        |

### B. Data Flow Diagram
```
[Client] → [API Gateway]
           ↓
        [Lambda]
           ↓
[DynamoDB] ←→ [S3]
           ↓
         [SES]
```

### C. Change Log
| Version | Date       | Changes                     |
|---------|------------|-----------------------------|
| 1.0.1   | 2023-07-01 | Initial production release  |
| 1.0.2   | 2023-07-10 | Added receipt upload feature|

This expanded documentation provides:
1. Clear installation and configuration instructions
2. Detailed API specifications with examples
3. Comprehensive security guidelines
4. Troubleshooting procedures
5. Operational monitoring information
6. Database schema documentation
7. Support and maintenance details

The structure follows industry best practices for API documentation while maintaining the original organization's specific implementation details. -->