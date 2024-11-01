import 'module-alias/register';
import 'reflect-metadata';
import {container} from 'tsyringe';

import {S3Client} from '@aws-sdk/client-s3';
import {DynamoDBClient} from '@aws-sdk/client-dynamodb';

import {
  IPutObjectCommandFactory,
  IFileUploadService,
  IPutItemCommandFactory,
  IRepository,
  IHandleCSVService,
  IGetObjectCommandFactory,
  IBatchWriteItemCommandFactory,
} from './interfaces';

import {
  PutObjectCommandFactory,
  PutItemCommandFactory,
  GetObjectCommandFactory,
  BatchWriteItemCommandFactory,
} from './repository/paramsFactory';

import {FileUploadService} from './services/uploadService';
import {Repository} from './repository/repository';
import {HandleCSVService} from './services/handleCSVService';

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
 * Registers the FileUploadService as a dependency.
 */
container.register(IFileUploadService, {useClass: FileUploadService});

/**
 * Registers the HandleCSVService as a dependency.
 */
container.register(IHandleCSVService, {useClass: HandleCSVService});

/**
 * Registers the Repository as a dependency.
 */
container.register(IRepository, {useClass: Repository});

/**
 * Resolves the FileUploadService from the container.
 */
export const fileUploadService: IFileUploadService = container.resolve(IFileUploadService);

/**
 * Resolves the HandleCSVService from the container.
 */
export const handleCSVService: IHandleCSVService = container.resolve(IHandleCSVService);
