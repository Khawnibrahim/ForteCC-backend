## ✅ `main.ts` — Dependency Injection Configuration (using `tsyringe`)

```ts
import 'module-alias/register';
import 'reflect-metadata';
import { container } from 'tsyringe';
import { S3Client } from '@aws-sdk/client-s3';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { SESClient } from '@aws-sdk/client-ses';

// Symbols representing interfaces
import {
  IPutObjectCommandFactory,
  IFileUploadService,
  IPutItemCommandFactory,
  IRepository,
  IHandleCSVService,
  IGetObjectCommandFactory,
  IPatchItemCommandFactory,
  IRemoveItemCommandFactory,
  IBatchWriteItemCommandFactory,
  IDynamoQueryParamsFactory,
  IDynamoQueryWithIndexParamsFactory,
  ICardMappingService,
  INotificationsService,
  ISESCommandFactory,
  IScanCommandFactory,
  IReceiptsService
} from './interfaces';

// Concrete implementations
import {
  PutObjectCommandFactory,
  PutItemCommandFactory,
  GetObjectCommandFactory,
  BatchWriteItemCommandFactory,
  PatchItemCommandFactory,
  RemoveItemCommandFactory,
  DynamoQueryWithIndexParamsFactory,
  DynamoQueryParamsFactory,
  SESCommandFactory,
  ScanCommandFactory
} from './repository/paramsFactory';

import { FileUploadService } from './services/uploadService';
import { Repository } from './repository/repository';
import { HandleCSVService } from './services/handleCSVService';
import { CardMappingService } from './services/cardMappingService';
import { NotificationsService } from './services/notificationsService';
import { ReceiptsService } from './services/receiptsService';
```

---
When to use registeerInstance, register and resolve
```

                 ┌────────────────────────────┐
                 │      registerInstance      │
                 └────────────┬───────────────┘
                              │
      ┌──────────────────────┼────────────────────────────┐
      │                      │                            │
┌────────────┐       ┌──────────────┐             ┌────────────┐
│  S3Client  │       │ DynamoClient │             │  SESClient │
└────────────┘       └──────────────┘             └────────────┘

                 ┌────────────────────┐
                 │      register      │
                 └────────┬───────────┘
                          │
      ┌──────────────────┼─────────────────────────────┐
      │                  │                             │
┌──────────────┐  ┌────────────────────┐       ┌──────────────────────┐
│ IRepository  │  │ IFileUploadService │       │ IHandleCSVService    │
└──────────────┘  └────────────────────┘       └──────────────────────┘

                 ┌──────────────────┐
                 │     resolve      │
                 └───────┬──────────┘
                         │
        ┌───────────────┼───────────────────────┐
        │                                       │
┌────────────────────┐               ┌────────────────────┐
│ FileUploadService  │               │ HandleCSVService   │
└────────────────────┘               └────────────────────┘

```


### 1. ✅ `registerInstance` – Register Pre-created Instances (Singletons)

Used for AWS clients or any class where you instantiate it manually and want to inject the same instance throughout the app.

```ts
container.registerInstance('SESClient', new SESClient({}));
container.registerInstance('S3Client', new S3Client({}));
container.registerInstance('DynamoClient', new DynamoDBClient({}));
```

**Use When:**

* You already have a configured instance
* The class maintains state
* For third-party SDKs like AWS clients

---

### 2. ✅ `register` – Register Classes to be Auto-instantiated

Used for services and factories where `tsyringe` handles instantiation for you.

```ts
container.register(IPutObjectCommandFactory, { useClass: PutObjectCommandFactory });
container.register(IPutItemCommandFactory, { useClass: PutItemCommandFactory });
container.register(IGetObjectCommandFactory, { useClass: GetObjectCommandFactory });
container.register(IBatchWriteItemCommandFactory, { useClass: BatchWriteItemCommandFactory });
container.register(IPatchItemCommandFactory, { useClass: PatchItemCommandFactory });
container.register(IRemoveItemCommandFactory, { useClass: RemoveItemCommandFactory });
container.register(IScanCommandFactory, { useClass: ScanCommandFactory });
container.register(IDynamoQueryParamsFactory, { useClass: DynamoQueryParamsFactory });
container.register(IDynamoQueryWithIndexParamsFactory, { useClass: DynamoQueryWithIndexParamsFactory });
container.register(ISESCommandFactory, { useClass: SESCommandFactory });

container.register(IRepository, { useClass: Repository });
container.register(IFileUploadService, { useClass: FileUploadService });
container.register(IHandleCSVService, { useClass: HandleCSVService });
container.register(ICardMappingService, { useClass: CardMappingService });
container.register(INotificationsService, { useClass: NotificationsService });
container.register(IReceiptsService, { useClass: ReceiptsService });
```

**Use When:**

* You want the container to manage lifecycle and dependencies
* For stateless or injectable services
* Called services by users.

---

### 3. ✅ `resolve` – Retrieve Registered Instances

Used at runtime to get the services you've registered, usually in entry points or handlers.

```ts
export const fileUploadService: IFileUploadService = container.resolve(IFileUploadService);
export const handleCSVService: IHandleCSVService = container.resolve(IHandleCSVService);
export const cardMappingService: ICardMappingService = container.resolve(CardMappingService);
```

**Use When:**

* You're at the app’s entry point
* You’re in a context where DI can't inject (e.g., plain function files)

---

### 🔁 Summary Table

| Method             | Purpose                                | Example                                           | Lifecycle    |
| ------------------ | -------------------------------------- | ------------------------------------------------- | ------------ |
| `registerInstance` | Register pre-configured object         | `registerInstance('S3Client', new S3Client())`    | Singleton    |
| `register`         | Register a class for DI to instantiate | `register(IRepository, { useClass: Repository })` | Configurable |
| `resolve`          | Get a service instance from container  | `const repo = container.resolve(IRepository)`     | N/A          |

---

### ✅ Best Practices

#### For AWS Clients:

```ts
container.registerInstance('S3Client', new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!
  }
}));
```

#### For Your Own Services:

```ts
container.register(IFileUploadService, { useClass: FileUploadService });
```

#### For Testing:

```ts
container.register(IS3Client, {
  useValue: {
    uploadFile: jest.fn().mockResolvedValue({ success: true })
  }
});
```


