# Accounting_Credit_card_processing

This project is organized with a clear separation of concerns:

File and Folder Descriptions

├── handler.ts
├── interfaces.ts
├── main.ts
├── repository
│ ├── params.ts
│ ├── paramsFactory.ts
│ └── repository.ts
├── response.ts
├── services
│ ├── handleCSVService.ts
│ └── uploadService.ts
└── tests

main.ts
This is the entry point of the application, initializing and configuring necessary components and services. It typically handles application startup logic, such as setting up dependencies, handling environment configurations, and starting the server or function.

handler.ts
The main handler function for the application, particularly if this is used within a serverless or Lambda environment. This file manages incoming requests or events, processes them with the help of services, and prepares responses.

interfaces.ts
Contains TypeScript interfaces that define the types and structures of various data used across the application. Interfaces help ensure consistent data structures and enable strong typing, making the code more maintainable and less error-prone.

response.ts
Defines the structure and formatting for responses returned by the application. It might include utility functions for creating standardized response objects (e.g., success, error, or specific data formats) to ensure consistency across different parts of the application.

params.ts
Contains the definition of parameters or options for querying and interacting with data repositories. This file may hold types or classes that represent various parameter configurations needed for data retrieval or storage operations.

paramsFactory.ts
Implements a factory pattern to dynamically create parameter objects or configurations based on specific requirements. The factory might take inputs from services or handlers and produce parameter objects for repository operations.

repository.ts
The main data access layer of the application. It defines methods for interacting with databases, APIs, or any data source. repository.ts uses parameters from params.ts and paramsFactory.ts to construct, fetch, and manage data, abstracting the data source implementation from the rest of the application.

services Folder
This folder contains service logic, handling specific parts of the application's functionality.

handleCSVService.ts
Manages all logic related to handling CSV files, such as parsing, validating, and processing CSV data. This service is likely responsible for converting CSV data into a usable format and passing it to other parts of the application, like repositories or business logic layers.

uploadService.ts
Responsible for uploading files to storage, such as an S3 bucket. This service would include methods for configuring upload parameters, handling file streams, and managing error handling for file uploads.

# Running locally

`npm install`

`npm install -g serverless`

`sls offline start`

# Deploying to Aws

1. configure the Aws cloud

   `aws configure`
   
   [Detailed Configuration on AWS CLI setup](./ReadMe/2.InstallationGuide/Local_setup_AWSCLI.md)

2. install dependencies

   `npm install`

   `npm install -g serverless`

3. Deploy in different Env:

   **Production**:
   ` sls deploy --config serverless.prod.yaml --stage prod --aws-profile <example_Profile_Name> `

   **Dev**:
   ` sls deploy --config serverless.dev.yaml --stage dev --aws-profile <example_Profile_Name> `

   - Profile can change so keep that in consideration.
---


# Testing

1. Open an api testing tool like postman. In the following example I have used postman.

   a. Input the url in the address bar as shown in this picture
   b. Select the api call method as `POST` as shown

![ImageOne](assets/Forte-SS-One.png)

2. Click on the body as shown in the picture and then choose form-data as shown

![ImageTwo](assets/Forte-SS-Two.png)

3. In the form-data enter the key name as `fileData` and select `File` as shown in the picture. Once you choose file you will be prompted to upload a file from your system. Select the file.

![ImageThree](assets/Forte-SS-Three.png)

4. Now click the send button and the file should be uploaded. After the Api call is successfull and returns some data like this
   `{ "$metadata": { "httpStatusCode": 200, "requestId": "B13PD2SMEG8423T1", "extendedRequestId": "JhRahEWr5M6l5t0ePooznQwcjrd22eQI7r6WJtcLCvQ70NX8yO/WTwRTuZLN4CtsvAEbAgFeiP0=", "attempts": 1, "totalRetryDelay": 0 }, "ETag": "\"715af245c8383792f92aef89eff2f5ca\"", "ServerSideEncryption": "AES256" }`
   You can check the dynamodb in the Aws console. The records should be inserted with unique transaction_ids.
