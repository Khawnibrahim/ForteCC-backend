
# Notes:
   - We have the interfaces that the class is extending.
   - We have the registered these classes to the container.
   - We add @injectable for the classes we want to add/register to the container.

---

1. **Symbol Definition and Purpose:**
```typescript
// In interfaces.ts
export const IS3Client = Symbol('IS3Client');
export const IDynamoClient = Symbol('IDynamoClient');
export const IFileUploadService = Symbol('IFileUploadService');
```

These symbols serve as unique identifiers for dependency injection. They're used instead of strings to avoid naming conflicts and provide better type safety.

2. **Dependency Injection Setup:**

Let me explain how symbols and dependency injection work in this project:

1. **Symbols in TypeScript:**
```typescript
export const IS3Client = Symbol('IS3Client');
export const IDynamoClient = Symbol('IDynamoClient');

```
- Symbols are unique and immutable values
- They're used as unique identifiers for dependency injection
- Each symbol is unique, even if they have the same description
- They help avoid naming conflicts in the dependency injection container

2. **Dependency Injection Setup:**
The project uses `tsyringe` for dependency injection. Here's how it's implemented:

a. **Service Registration:**
```typescript
// In container.ts (typically)
import { container } from 'tsyringe';
import { S3Client } from './clients/s3Client';
import { DynamoClient } from './clients/dynamoClient';

// Register implementations
container.register(IS3Client, { useClass: S3Client });
container.register(IDynamoClient, { useClass: DynamoClient });
```

b. **Service Usage:**
```typescript
@injectable()
export class Repository {
  constructor(
    @inject(IS3Client) private s3Client: IS3Client,
    @inject(IDynamoClient) private dynamoClient: IDynamoClient
  ) {}
}
```

3. **Real Examples from the Codebase:**

a. **Repository Class:**
```typescript
@injectable()
export class Repository {
  constructor(
    @inject(IS3Client) private s3Client: IS3Client,
    @inject(IDynamoClient) private dynamoClient: IDynamoClient,
    @inject(IPutObjectCommandFactory) private putObjectCommandFactory: IPutObjectCommandFactory,
    // ... other dependencies
  ) {}
}
```

b. **HandleCSVService:**
```typescript
@injectable()
export class HandleCSVService implements IHandleCSVService {
  constructor(@inject(IRepository) private repository: IRepository) {}
}
```

4. **Benefits of This Approach:**

a. **Loose Coupling:**
- Services don't need to know about concrete implementations
- Dependencies can be easily swapped
- Makes testing easier

b. **Testability:**
```typescript
// Example of testing with mocked dependencies
const mockRepository = {
  writeItem: jest.fn(),
  batchWrite: jest.fn()
};

container.register(IRepository, { useValue: mockRepository });
```

c. **Maintainability:**
- Clear dependencies are visible in the constructor
- Easy to understand what a class needs
- Changes to implementations don't affect consumers

5. **Factory Pattern with Dependency Injection:**
```typescript
@injectable()
export class PutObjectCommandFactory implements IPutObjectCommandFactory {
  create(params: PutObjectCommandInput): PutObjectCommand {
    return new PutObjectCommand(params);
  }
}
```

6. **Service Implementation Example:**
```typescript
@injectable()
export class NotificationsService implements INotificationsService {
  constructor(
    @inject(IRepository) private repository: IRepository,
    @inject('SESClient') private sesClient: SESClient,
    @inject(ISESCommandFactory) private sESCommandFactory: ISESCommandFactory,
  ) {}
}
```

7. **Key Concepts:**

a. **@injectable() Decorator:**
- Marks a class as available for dependency injection
- Tells the container that this class can be instantiated

b. **@inject() Decorator:**
- Specifies which dependency to inject
- Can use symbols or string tokens
- Matches the registered implementation

c. **Container:**
- Manages the lifecycle of dependencies
- Resolves dependencies when needed
- Handles the creation of instances

8. **Practical Usage Example:**
```typescript
// 1. Define the interface
export interface IFileUploadService {
  uploadFileToS3(fileData: any): Promise<PutObjectCommandOutput>;
}

// 2. Create the implementation
@injectable()
export class FileUploadService implements IFileUploadService {
  constructor(
    @inject(IS3Client) private s3Client: IS3Client,
    @inject(IPutObjectCommandFactory) private commandFactory: IPutObjectCommandFactory
  ) {}

  async uploadFileToS3(fileData: any): Promise<PutObjectCommandOutput> {
    const command = this.commandFactory.create({ /* params */ });
    return await this.s3Client.send(command);
  }
}

// 3. Use the service
@injectable()
export class SomeOtherService {
  constructor(
    @inject(IFileUploadService) private fileUploadService: IFileUploadService
  ) {}

  async doSomething() {
    await this.fileUploadService.uploadFileToS3(/* data */);
  }
}
```

This dependency injection pattern provides several advantages:
1. **Testability**: Easy to mock dependencies
2. **Maintainability**: Clear dependencies and interfaces
3. **Flexibility**: Easy to swap implementations
4. **Scalability**: New features can be added without modifying existing code
5. **Organization**: Clear separation of concerns

---

# How Factory Interface is used:


Let me explain the `IPutObjectCommandFactory` interface and its purpose in detail.

1. **Interface Definition:**
```typescript
export interface IPutObjectCommandFactory {
  create(params: PutObjectCommandInput): PutObjectCommand;
}
```

This interface defines a factory pattern for creating AWS S3 PutObject commands. Let's break it down:

2. **Purpose:**
- It's a factory interface that creates AWS S3 commands for uploading objects
- Follows the Factory Pattern design principle
- Provides a standardized way to create PutObject commands

3. **Components:**
```typescript
// Input type from AWS SDK
PutObjectCommandInput: {
  Bucket: string;      // S3 bucket name
  Key: string;         // Object key (path)
  Body: any;           // File content
  ContentType?: string;// Optional content type
  // ... other S3 upload parameters
}

// Output type from AWS SDK
PutObjectCommand: {
  // AWS S3 command for uploading objects
}
```

4. **Implementation Example:**
Let me show you how this is implemented in the codebase.


Search files...
Let me show you how this factory pattern is implemented and used in the codebase:

1. **Implementation:**
```typescript
@injectable()
export class PutObjectCommandFactory implements IPutObjectCommandFactory {
  create(params: PutObjectCommandInput): PutObjectCommand {
    return new PutObjectCommand(params);
  }
}
```

2. **Registration in Container:**
```typescript
// In main.ts
container.register(IPutObjectCommandFactory, { useClass: PutObjectCommandFactory });
```

3. **Usage in Repository:**
```typescript
@injectable()
export class Repository {
  constructor(
    @inject(IPutObjectCommandFactory) private putObjectCommandFactory: IPutObjectCommandFactory,
    // ... other dependencies
  ) {}

  async uploadObject(body: any, receipt?: any, filename?: string, transactionId?: string): Promise<PutObjectOutput> {
    try {
      const params = receipt
        ? S3ParamsForReceiptUpload(body, filename, transactionId)
        : S3Params(body);
      const command = this.putObjectCommandFactory.create(params);
      return await this.s3Client.send(command);
    } catch (err) {
      throw new Error(`Error while trying to upload object: ${err.message}`);
    }
  }
}
```

4. **Flow of Usage:**
```typescript
// 1. Service needs to upload a file
@injectable()
export class FileUploadService {
  constructor(@inject(IRepository) private repository: IRepository) {}

  async uploadFileToS3(fileData: any) {
    return await this.repository.uploadObject(fileData);
  }
}

// 2. Repository uses the factory to create the command
// 3. Factory creates the AWS command
// 4. Command is executed by the S3 client
```

5. **Benefits of This Pattern:**

a. **Separation of Concerns:**
- Factory handles command creation
- Repository handles business logic
- Service handles high-level operations

b. **Testability:**
```typescript
// Easy to mock in tests
const mockFactory = {
  create: jest.fn().mockReturnValue(mockCommand)
};
```

c. **Flexibility:**
- Easy to modify command creation logic
- Can add validation or transformation
- Can switch implementations

d. **Type Safety:**
- Strong typing ensures correct parameters
- Compile-time checking
- Clear interface contract

6. **Real-World Example:**
```typescript
// 1. Define parameters
const params = {
  Bucket: 'my-bucket',
  Key: 'path/to/file.txt',
  Body: fileContent,
  ContentType: 'text/plain'
};

// 2. Create command using factory
const command = putObjectCommandFactory.create(params);

// 3. Execute command
const result = await s3Client.send(command);
```

7. **Error Handling:**
```typescript
try {
  const command = this.putObjectCommandFactory.create(params);
  return await this.s3Client.send(command);
} catch (err) {
  throw new Error(`Error while trying to upload object: ${err.message}`);
}
```

This factory pattern provides several advantages:
1. **Consistency**: All S3 upload commands are created the same way
2. **Maintainability**: Easy to modify command creation logic
3. **Testability**: Easy to mock and test
4. **Type Safety**: Strong typing ensures correct usage
5. **Separation of Concerns**: Clear division of responsibilities


---
# Difference between Constant and Symbol in Interface:

1. **Constants (Symbols) in the Codebase:**
```typescript
// In interfaces.ts
export const IS3Client = Symbol('IS3Client');
export const IDynamoClient = Symbol('IDynamoClient');
export const IPutObjectCommandFactory = Symbol('IPutObjectCommandFactory');
```

2. **Interfaces in the Codebase:**
```typescript
// In interfaces.ts
export interface IPutObjectCommandFactory {
  create(params: PutObjectCommandInput): PutObjectCommand;
}

export interface IS3Client {
  uploadFile(params: PutObjectCommandInput): Promise<PutObjectCommandOutput>;
}
```

Let me break down the key differences:

1. **Purpose:**

   a. **Constants (Symbols):**
   - Used as unique identifiers for dependency injection
   - Act as tokens to identify services in the DI container
   - Help avoid naming conflicts
   - Example:
   ```typescript
   // Used for registration
   container.register(IS3Client, { useClass: S3Client });
   
   // Used for injection
   constructor(@inject(IS3Client) private s3Client: IS3Client) {}
   ```

   b. **Interfaces:**
   - Define the structure and contract of a class or object
   - Specify what methods and properties must be implemented
   - Provide type checking
   - Example:
   ```typescript
   // Defines what a S3Client must implement
   export interface IS3Client {
     uploadFile(params: PutObjectCommandInput): Promise<PutObjectCommandOutput>;
   }
   
   // Class must implement all interface methods
   class S3Client implements IS3Client {
     uploadFile(params: PutObjectCommandInput): Promise<PutObjectCommandOutput> {
       // Implementation
     }
   }
   ```

2. **Usage in Dependency Injection:**

   a. **Constants (Symbols):**
   ```typescript
   // 1. Define the symbol
   export const IS3Client = Symbol('IS3Client');
   
   // 2. Register implementation
   container.register(IS3Client, { useClass: S3Client });
   
   // 3. Inject using the symbol
   constructor(@inject(IS3Client) private s3Client: IS3Client) {}
   ```

   b. **Interfaces:**
   ```typescript
   // 1. Define the interface
   export interface IS3Client {
     uploadFile(params: PutObjectCommandInput): Promise<PutObjectCommandOutput>;
   }
   
   // 2. Implement the interface
   class S3Client implements IS3Client {
     uploadFile(params: PutObjectCommandInput): Promise<PutObjectCommandOutput> {
       // Implementation
     }
   }
   ```

3. **Type Checking:**

   a. **Constants (Symbols):**
   - Don't provide type checking themselves
   - Used with interfaces to provide type safety
   - Example:
   ```typescript
   // Symbol alone doesn't provide type checking
   const IS3Client = Symbol('IS3Client');
   
   // Used with interface for type safety
   constructor(@inject(IS3Client) private s3Client: IS3Client) {}
   ```

   b. **Interfaces:**
   - Provide compile-time type checking
   - Ensure implementations match the contract
   - Example:
   ```typescript
   interface IS3Client {
     uploadFile(params: PutObjectCommandInput): Promise<PutObjectCommandOutput>;
   }
   
   // TypeScript will error if methods don't match
   class S3Client implements IS3Client {
     // Must implement uploadFile with correct signature
   }
   ```

4. **Real Example from the Codebase:**

```typescript
// 1. Define both symbol and interface
export const IS3Client = Symbol('IS3Client');

export interface IS3Client {
  uploadFile(params: PutObjectCommandInput): Promise<PutObjectCommandOutput>;
}

// 2. Register implementation
container.register(IS3Client, { useClass: S3Client });

// 3. Use in a service
@injectable()
export class FileUploadService {
  constructor(
    @inject(IS3Client) private s3Client: IS3Client  // Uses both symbol and interface
  ) {}
}
```

5. **Key Differences Summary:**

| Aspect | Constants (Symbols) | Interfaces |
|--------|-------------------|------------|
| Purpose | Unique identifiers for DI | Define structure and contract |
| Type Checking | No (used with interfaces) | Yes (compile-time) |
| Runtime | Exist at runtime | Don't exist at runtime |
| Usage | DI token | Type definition |
| Implementation | No implementation | Must be implemented |
| Example | `Symbol('IS3Client')` | `interface IS3Client { ... }` |

6. **Why Both Are Needed:**
```typescript
// 1. Symbol for DI identification
export const IS3Client = Symbol('IS3Client');

// 2. Interface for type safety
export interface IS3Client {
  uploadFile(params: PutObjectCommandInput): Promise<PutObjectCommandOutput>;
}

// 3. Together they provide:
// - Unique identification for DI
// - Type safety
// - Clear contract for implementations
```

7. **Practical Example:**
```typescript
// 1. Define both
export const IRepository = Symbol('IRepository');

export interface IRepository {
  uploadObject(body: any): Promise<PutObjectOutput>;
  writeItem(item: any): Promise<PutItemOutput>;
}

// 2. Register implementation
container.register(IRepository, { useClass: Repository });

// 3. Use in service
@injectable()
export class FileUploadService {
  constructor(
    @inject(IRepository) private repository: IRepository
  ) {}

  async uploadFile(fileData: any) {
    // Type-safe access to repository methods
    return await this.repository.uploadObject(fileData);
  }
}
```

Foot Notes:
- **Constants (Symbols)** are used for dependency injection identification
- **Interfaces** define the structure and contract of implementations
- Together they provide both runtime identification and compile-time type safety
- This combination is a powerful pattern for building maintainable, type-safe applications