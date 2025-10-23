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

repository/params.ts
Contains the definition of parameters or options for querying and interacting with data repositories. This file may hold types or classes that represent various parameter configurations needed for data retrieval or storage operations.

repository/paramsFactory.ts
Implements a factory pattern to dynamically create parameter objects or configurations based on specific requirements. The factory might take inputs from services or handlers and produce parameter objects for repository operations.

repository/repository.ts
The main data access layer of the application. It defines methods for interacting with databases, APIs, or any data source. repository.ts uses parameters from params.ts and paramsFactory.ts to construct, fetch, and manage data, abstracting the data source implementation from the rest of the application.

services Folder
This folder contains service logic, handling specific parts of the application's functionality.

handleCSVService.ts
Manages all logic related to handling CSV files, such as parsing, validating, and processing CSV data. This service is likely responsible for converting CSV data into a usable format and passing it to other parts of the application, like repositories or business logic layers.

uploadService.ts
Responsible for uploading files to storage, such as an S3 bucket. This service would include methods for configuring upload parameters, handling file streams, and managing error handling for file uploads.

cardMappingService.ts
Manages the services that are responsible for editing, deleting, making changes in the card mapping table.

costCodeService.ts
Manages CostCode_GlAccount table.

jobSiteService.ts
Manages Job_site table 

notificationService.ts
Manages mail service where we group the pending transaction and send it in the email notification.

pendingReceiptService.ts
Manages the pending receits like upload to storage and associate the uploaded receipt to a transactions.

receiptsService.ts
