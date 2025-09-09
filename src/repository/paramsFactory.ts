/**
* @fileoverview This file contains factories for creating parameter objects for various AWS SDK commands.
* It includes factories for S3, DynamoDB, and SES commands.
* Each factory implements a specific interface and provides a method to create the corresponding command.
* @Injectable: This decorator is used to mark classes as injectable, allowing them to be used with dependency injection.
* - This allows the classes to be easily instantiated and managed by a dependency injection container.
* - The classes can be injected into other classes or functions that require them, promoting loose coupling and better testability.
*/
import {
  PutObjectCommand,
  PutObjectCommandInput,
  GetObjectCommand,
  GetObjectCommandInput,
} from '@aws-sdk/client-s3';
import {
  PutItemCommandInput,
  PutItemCommand,
  BatchWriteItemCommandInput,
  BatchWriteItemCommand,
  UpdateItemCommand,
  UpdateItemCommandInput,
  QueryCommandInput,
  QueryCommand,
  BatchGetItemCommand,
  BatchGetItemCommandInput,
  ScanCommand,
  ScanCommandInput,
} from '@aws-sdk/client-dynamodb';
import {injectable} from 'tsyringe';
import {
  IPutObjectCommandFactory,
  IPutItemCommandFactory,
  IGetObjectCommandFactory,
  IBatchWriteItemCommandFactory,
  IPatchItemCommandFactory,
  IDynamoQueryWithIndexParamsFactory,
  IDynamoQueryParamsFactory,
  IBatchGetItemCommandFactory,
} from '../interfaces';
import {SendEmailCommand, SendEmailCommandInput} from '@aws-sdk/client-ses';
import {SESParams} from './params';

/**
 * Factory for creating PutObjectCommand instances.
 * @injectable make this class injectable so that it can be used with dependency injection
 * @inject this will inject the dependencies including this class 
 */
@injectable()
export class PutObjectCommandFactory implements IPutObjectCommandFactory {
  create(params: PutObjectCommandInput): PutObjectCommand {
    return new PutObjectCommand(params);
  }
}

/**
 * Factory for creating PutItemCommand instances.
 */
@injectable()
export class PutItemCommandFactory implements IPutItemCommandFactory {
  create(params: PutItemCommandInput): PutItemCommand {
    return new PutItemCommand(params);
  }
}

/**
 * Factory for creating GetObjectCommand instances.
 */
@injectable()
export class GetObjectCommandFactory implements IGetObjectCommandFactory {
  create(params: GetObjectCommandInput): GetObjectCommand {
    return new GetObjectCommand(params);
  }
}

/**
 * Factory for creating BatchWriteItemCommand instances.
 */
@injectable()
export class BatchWriteItemCommandFactory implements IBatchWriteItemCommandFactory {
  create(params: BatchWriteItemCommandInput): BatchWriteItemCommand {
    return new BatchWriteItemCommand(params);
  }
}

/**
 * Factory for creating UpdateItemCommand instances (Patch equivalent).
 */
@injectable()
export class PatchItemCommandFactory implements IPatchItemCommandFactory {
  create(params: UpdateItemCommandInput): UpdateItemCommand {
    return new UpdateItemCommand(params);
  }
}

@injectable()
export class RemoveItemCommandFactory {
  create(params: UpdateItemCommandInput): UpdateItemCommand {
    return new UpdateItemCommand(params);
  }
}

/**
 * Factory for creating QueryCommand instances.
 */
@injectable()
export class QueryCommandFactory {
  create(params: QueryCommandInput): QueryCommand {
    return new QueryCommand(params);
  }
}

/**
 * Factory for creating ScanCommand instances.
 */
@injectable()
export class ScanCommandFactory {
  /**
   * Creates a new ScanCommand instance with the provided parameters.
   *
   * @param params The parameters needed for the Scan operation.
   * @returns {ScanCommand} A new ScanCommand instance.
   */
  create(params: ScanCommandInput): ScanCommand {
    return new ScanCommand(params); // Returns a new ScanCommand instance with the provided params
  }
}

/**
 * Factory for creating DynamoDB query parameters (basic query without index).
 */
@injectable()
export class DynamoQueryParamsFactory implements IDynamoQueryParamsFactory {
  create(params: QueryCommandInput): QueryCommand {
    return new QueryCommand(params);
  }
}

/**
 * Factory for creating DynamoDB query parameters with index.
 */
@injectable()
export class DynamoQueryWithIndexParamsFactory implements IDynamoQueryWithIndexParamsFactory {
  create(params: QueryCommandInput): QueryCommand {
    return new QueryCommand(params);
  }
}

/**
 * Factory for creating BatchGetItemCommand instances.
 */
@injectable()
export class BatchGetItemCommandFactory implements IBatchGetItemCommandFactory {
  create(params: BatchGetItemCommandInput): BatchGetItemCommand {
    return new BatchGetItemCommand(params);
  }
}

/**
 * Factory for creating SendEmailCommand instances.
 */
@injectable()
export class SESCommandFactory {
  /**
   * Creates a new SendEmailCommand instance with the hardcoded parameters.
   *
   * @param {string} email - The recipient's email address
   * @param {number} count - The number of transactions requiring receipt upload
   * @returns {SendEmailCommand} A new SendEmailCommand instance.
   */
  create(email: string, count: number, transactionDetails: any[]): SendEmailCommand {
    const params: SendEmailCommandInput = SESParams(email, count, transactionDetails);
    return new SendEmailCommand(params);
  }
}
