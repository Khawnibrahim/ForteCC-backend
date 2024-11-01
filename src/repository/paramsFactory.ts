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
} from '@aws-sdk/client-dynamodb';
import {injectable} from 'tsyringe';
import {
  IPutObjectCommandFactory,
  IPutItemCommandFactory,
  IGetObjectCommandFactory,
  IBatchWriteItemCommandFactory,
} from '../interfaces';

/**
 * Factory for creating PutObjectCommand instances.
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
