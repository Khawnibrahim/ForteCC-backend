**Project Overview:**
This is a serverless application built for accounting credit card processing. It's designed to handle CSV file uploads, process credit card transactions, and store the data in AWS DynamoDB. The project is built using TypeScript and follows a well-organized, modular architecture.

**Key Components:**

1. **Architecture:**
   - Serverless architecture using Serverless Framework
   - TypeScript-based implementation
   - Follows a clean, modular structure with clear separation of concerns

2. **Main Features:**
   - CSV file processing for credit card transactions
   - File upload functionality to AWS S3
   - Data storage in DynamoDB
   - Transaction processing and management

3. **Technical Stack:**
   - AWS Services:
     - Lambda (for serverless functions)
     - S3 (for file storage)
     - DynamoDB (for data storage)
     - SES (for email notifications)
   - TypeScript
   - Serverless Framework
   - Various AWS SDKs for interacting with AWS services

4. **Project Structure:**
   - `src/`: Main source code directory
     - `handler.ts`: Main Lambda handlers list
     - `interfaces.ts`: TypeScript interfaces
     - `main.ts`: Application entry point and dependecy registration in IOC containers.[link](../3.CodeFileNotes/main.md)
     - `repository/`: Data access layer
     - `services/`: Business logic services
     - `tests/`: Test files

# Notes:
   - We have the interfaces that the class is extending.
   - We have the registered these classes to the container.
   - We add @injectable for the classes we want to add/register to the container.