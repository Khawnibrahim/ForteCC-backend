# 🔧 `src/interfaces.ts` – **In-Depth Breakdown**

---

## 🧩 **1. Imports and Dependencies**

```ts
import {
  PutObjectCommandInput, PutObjectCommandOutput, PutObjectCommand,
  GetObjectCommand, GetObjectCommandInput, GetObjectOutput,
} from '@aws-sdk/client-s3';

import {
  QueryCommand, QueryCommandInput, QueryCommandOutput,
  PutItemCommand, PutItemCommandInput, GetItemCommandInput,
  // ... other DynamoDB imports
} from '@aws-sdk/client-dynamodb';

import { SendEmailCommand } from '@aws-sdk/client-ses';
```

### ✅ Purpose:

* Brings in AWS SDK command classes and types for:

  * **S3:** For file upload/retrieval.
  * **DynamoDB:** For data read/write operations.
  * **SES:** For sending emails (e.g., notifications).

---

## 🧿 **2. Dependency Injection Symbols**

```ts
export const IS3Client = Symbol('IS3Client');
export const IDynamoClient = Symbol('IDynamoClient');
export const IPutObjectCommandFactory = Symbol('IPutObjectCommandFactory');
// ... more symbols
```

### ✅ Purpose:

* These `Symbol` objects act as unique keys for **dependency injection containers** (e.g., `tsyringe`).
* Ensures each service or factory can be identified and injected safely, even if named similarly.
* Enhances **modularity, testability**, and **loose coupling**.

---

## ⚙️ **3. Command Factory Interfaces**

### 📦 a. **S3 Command Factories**

```ts
export interface IPutObjectCommandFactory {
  create(params: PutObjectCommandInput): PutObjectCommand;
}

export interface IGetObjectCommandFactory {
  create(params: GetObjectCommandInput): GetObjectCommand;
}
```

* Abstract factory pattern for S3 operations.
* Decouples command creation from usage.
* Promotes consistent and testable instantiation of AWS commands.

---

### 💽 b. **DynamoDB Command Factories**

```ts
export interface IPutItemCommandFactory {
  create(params: PutItemCommandInput): PutItemCommand;
}

export interface IBatchWriteItemCommandFactory {
  create(params: BatchWriteItemCommandInput): BatchWriteItemCommand;
}

export interface IPatchItemCommandFactory {
  create(params: UpdateItemCommandInput): UpdateItemCommand;
}
```

* Factory interfaces for DynamoDB commands.
* Supports creating:

  * Single item insertions
  * Batch write operations
  * Partial updates (patches)

---

## 🔌 **4. Client Interfaces**

### ☁️ a. **S3 Client**

```ts
export interface IS3Client {
  uploadFile(params: PutObjectCommandInput): Promise<PutObjectCommandOutput>;
}
```

* Defines a simplified and abstracted S3 client.
* Focused on upload functionality, but easily extensible.

---

### 📊 b. **DynamoDB Client**

```ts
export interface IDynamoClient {
  putItem(params: PutItemCommandInput): Promise<PutItemCommandOutput>;
  getItem(params: GetItemCommandInput): Promise<GetItemCommandOutput>;
}
```

* Abstracts DynamoDB access logic.
* Provides core read/write operations.

---

## 🧰 **5. Service Interfaces**

### 🗃️ a. **File Upload Service**

```ts
export interface IFileUploadService {
  uploadFileToS3(fileData: any): Promise<PutObjectCommandOutput>;
}
```

* Orchestrates file uploads to S3.
* Handles higher-level logic beyond client interaction.

---

### 📑 b. **CSV Handling Service**

```ts
export interface IHandleCSVService {
  processS3Event(event: any): Promise<void>;
}
```

* Triggered by S3 events (e.g., file uploads).
* Parses and processes uploaded CSV files.

---

### 🧩 c. **Card Mapping Service**

```ts
export interface ICardMappingService {
  populateCardMappingTable(item: any): Promise<PutItemCommandOutput>;
  patchCardMappingTable(mappingId: any, item: any): Promise<UpdateItemCommandOutput>;
  addUserNameToTransactions(newItem: string, oldItem: string, eventName: string): Promise<any>;
}
```

* Manages mapping between cards and users.
* Handles update operations and maintains associations with transactions.

---

### 🔔 d. **Notifications Service**

```ts
export interface INotificationsService {
  getRecordsByisReceiptUploaded(): Promise<any>;
  getAllRecords(): Promise<any>;
  processNotifications(): Promise<void>;
}
```

* Manages notification logic and delivery.
* Supports filtering (e.g., by uploaded receipts).
* Can be integrated with SES for email notifications.

---

### 🧾 e. **Receipts Service**

```ts
export interface IReceiptsService {
  uploadReceipt(item): Promise<any>;
  fetchTransactionsForUser(userName): Promise<any>;
  patchTransactions(transactionId, item): Promise<any>;
  retreiveReceipt(objectKey): Promise<any>;
}
```

* Facilitates receipt upload, update, retrieval.
* Ties receipts to transaction metadata.

---

## 🗄️ **6. Repository Interface**

```ts
export interface IRepository {
  uploadObject(body: any, receipt?: any, filename?: any, transactionId?: any): Promise<PutObjectCommandOutput>;
  writeItem(item: any): Promise<PutItemCommandOutput>;
  getObject(key: any): Promise<GetObjectOutput>;
  batchWrite(items: any[]): Promise<void>;
  patchItem(tableName: string, idType: string, recordId: string, updates: any): Promise<UpdateItemCommandOutput>;
}
```

### ✅ Purpose:

* Centralized abstraction for all data access logic.
* Works as a bridge between the app logic and AWS services.
* Handles:

  * S3 object uploads/downloads
  * DynamoDB item writes and updates
  * Batch operations

---

## 🔁 **7. Handler Interface**

```ts
export interface IHandler {
  handleFileUploadToS3(fileData: any): Promise<void>;
  handleS3Event(file: any): Promise<void>;
}
```

* Entry-point interface for event-driven execution.
* Usually wired to AWS Lambda or Express routes.
* Coordinates services like file upload and CSV processing.

---

## ✅ Key Takeaways

### 1. **Type Safety**

* Strong typing prevents runtime errors and documents intent.
* Encourages reliable integration with AWS SDK.

### 2. **Dependency Injection**

* Symbols make services swappable and test-friendly.
* Promotes loose coupling and modularity.

### 3. **Separation of Concerns**

* Clear boundaries between services (e.g., CSV parsing vs notifications).
* Each interface has a narrow and focused responsibility.

### 4. **Scalability and Extensibility**

* Easy to add new services, methods, or implementations.
* No changes required to consuming code due to interface-based contracts.

### 5. **Documentation and Readability**

* Interfaces serve as live documentation.
* Simplifies onboarding for new developers.

