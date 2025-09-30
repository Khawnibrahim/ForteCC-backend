import 'module-alias/register';
import 'reflect-metadata';
import {container} from 'tsyringe';
import {S3Client} from '@aws-sdk/client-s3';
import {DynamoDBClient} from '@aws-sdk/client-dynamodb';
import {SESClient} from '@aws-sdk/client-ses';


// import the symbol containers from interfaces.ts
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
  IReceiptsService,
  ICostCodeService,
  IJobSiteService,
  IPendingReceiptsService,
  IS3ListService,
} from './interfaces';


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
  ScanCommandFactory,
} from './repository/paramsFactory';

import {FileUploadService} from './services/uploadService';
import {Repository} from './repository/repository';
import {HandleCSVService} from './services/handleCSVService';
import {CardMappingService} from './services/cardMappingService';
import {NotificationsService} from './services/notificationsService';
import {ReceiptsService} from './services/receiptsService';
import {TransactionsService} from './services/transactionsService';
import {CostCodeService} from './services/costCodeService';
import {JobSiteService} from './services/jobSiteService';
// import {PendingReceiptsService} from './services/pendingReceiptsService';
import {S3ListService} from './services/s3ListService';
/**
 * Registers the S3 client as a dependency.
 */
container.registerInstance('SESClient', new SESClient({}));

/**
 * Registers the S3 client as a dependency.
 */
container.registerInstance('S3Client', new S3Client({}));

/**
 * Registers the DynamoDB client as a dependency.
 */
container.registerInstance('DynamoClient', new DynamoDBClient({}));

/**
 * Registers the PutObjectCommandFactory as a dependency.
 */
container.register(IPutObjectCommandFactory, {useClass: PutObjectCommandFactory});

/**
 * Registers the PutItemCommandFactory as a dependency.
 */
container.register(IPutItemCommandFactory, {useClass: PutItemCommandFactory});

/**
 * Registers the GetObjectCommandFactory as a dependency.
 */
container.register(IGetObjectCommandFactory, {useClass: GetObjectCommandFactory});

/**
 * Registers the BatchWriteItemCommandFactory as a dependency.
 */
container.register(IBatchWriteItemCommandFactory, {useClass: BatchWriteItemCommandFactory});

/**
 * Registers the PatchItemCommandFactory as a dependency.
 */
container.register(IPatchItemCommandFactory, {useClass: PatchItemCommandFactory});

container.register(IRemoveItemCommandFactory, {useClass: RemoveItemCommandFactory});
/**
 * Registers the ScanCommandFactory as a dependency.
 */
container.register(IScanCommandFactory, {useClass: ScanCommandFactory});

/**
 * Registers the DynamoQueryParamsFactory as a dependency.
 */
container.register(IDynamoQueryParamsFactory, {useClass: DynamoQueryParamsFactory});

/**
 * Registers the DynamoQueryWithIndexParamsFactory as a dependency.
 */
container.register(IDynamoQueryWithIndexParamsFactory, {
  useClass: DynamoQueryWithIndexParamsFactory,
});

/**
 * Registers the SESCommandFactory as a dependency.
 * ISESCommandFactory : This is symbol that represents the interface for the SES command factory
 */
container.register(ISESCommandFactory, {useClass: SESCommandFactory});

/**
 * Registers the FileUploadService as a dependency.
 */
container.register(IFileUploadService, {useClass: FileUploadService});

/**
 * Registers the HandleCSVService as a dependency.
 */
container.register(IHandleCSVService, {useClass: HandleCSVService});

/**
 * Registers the ReceiptsService as a dependency.
 */
container.register(IReceiptsService, {useClass: ReceiptsService});


/**
 * Registers the PendingReceiptsService as a dependency.
 */
// container.register(IPendingReceiptsService, {useClass: PendingReceiptsService});

/**
 * Registers the S3ListService as a dependency.
 */
container.register(IS3ListService, {useClass: S3ListService});

/**
 * Registers the CardMappingService as a dependency.
 */
container.register(ICardMappingService, {useClass: CardMappingService});

/**
 * Registers the CostCodeService as a dependency.
 */
container.register(ICostCodeService, {useClass: CostCodeService});

/**
 * Registers the NotificationsService as a dependency.
 */
container.register(INotificationsService, {useClass: NotificationsService});

/**
 * Registers the Repository as a dependency.
 */
container.register(IRepository, {useClass: Repository});

/**
 * Resolves the FileUploadService from the container.
 * container.resolve():
 * - resolve(): This method asks the container to give us an instance of a service
 * - IFileUploadService: This is like a "name tag" the container uses to find the right service (technically a Symbol)
 * : IFileUploadService
 * - This part tells TypeScript what type of object we expect to get back from the container.
 * export means other files can import and use this service
 */
export const fileUploadService: IFileUploadService = container.resolve(IFileUploadService);

/**
 * Resolves the HandleCSVService from the container.
 */
export const handleCSVService: IHandleCSVService = container.resolve(IHandleCSVService);

/**
 * Resolves the CardMappingService from the container.
 */
export const cardMappingService: ICardMappingService = container.resolve(CardMappingService);

/**
 * Resolves the CostCodeService from the container.
 */
export const costCodeService: ICostCodeService = container.resolve(CostCodeService);

export const jobSiteService: IJobSiteService = container.resolve(JobSiteService);
/**
 * Resolves the NotificationsService from the container.
 */
export const notificationsService: INotificationsService = container.resolve(NotificationsService);

/**
 * Resolves the ReceiptsService from the container.
 */
export const receiptsService: IReceiptsService = container.resolve(ReceiptsService);

export const transactionsService: any = container.resolve(TransactionsService);

// export const pendingReceiptsService: IPendingReceiptsService = container.resolve(PendingReceiptsService);

export const s3ListService: IS3ListService = container.resolve(IS3ListService);
