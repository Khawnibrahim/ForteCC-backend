import { PutObjectCommand, PutObjectCommandInput, GetObjectCommand, GetObjectCommandInput } from "@aws-sdk/client-s3";
import { PutItemCommandInput, PutItemCommand } from "@aws-sdk/client-dynamodb";
import { injectable } from "tsyringe";
import { IPutObjectCommandFactory, IPutItemCommandFactory, IGetObjectCommandFactory } from "../interfaces";

/**
 * <p></p>
 * @public
 */
@injectable()
export class PutObjectCommandFactory implements IPutObjectCommandFactory {
  create(params: PutObjectCommandInput): PutObjectCommand {
    return new PutObjectCommand(params);
  }
}
/**
 * <p></p>
 * @public
 */
@injectable()
export class PutItemCommandFactory implements IPutItemCommandFactory {
  create(params: PutItemCommandInput): PutItemCommand {
    return new PutItemCommand(params);
  }
}
/**
 * <p></p>
 * @public
 */
@injectable()
export class GetObjectCommandFactory implements IGetObjectCommandFactory {
  create(params: GetObjectCommandInput): GetObjectCommand {
    return new GetObjectCommand(params);
  }
}