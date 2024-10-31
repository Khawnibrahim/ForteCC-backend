import "module-alias/register";
import "reflect-metadata";
import { container } from "tsyringe";

import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { DynamoDBClient, PutItemCommand, PutItemCommandInput } from "@aws-sdk/client-dynamodb";
import { IS3Client, IPutItemCommandFactory, IPutObjectCommandFactory } from "./interfaces";
import { PutObjectCommandFactory, PutItemCommandFactory, GetObjectCommandFactory } from "./services/paramsFactory";
import { FileUploadService } from "./services/uploadService";
import { IFileUploadService, IRepository, IHandleCSVService, IGetObjectCommandFactory } from "./interfaces";
import { Repository } from "./repository/repository";
import { HandleCSVService } from "./services/handleCSVService";
/**
 * <p></p>
 * @public
 */
container.registerInstance('S3Client', new S3Client({}))

/**
 * <p></p>
 * @public
 */
container.registerInstance('DynamoClient', new DynamoDBClient({}))

/**
 * <p></p>
 * @public
 */
container.register(IPutObjectCommandFactory, { useClass: PutObjectCommandFactory });

/**
 * <p></p>
 * @public
 */
container.register(IPutItemCommandFactory, { useClass: PutItemCommandFactory });

/**
 * <p></p>
 * @public
 */
container.register(IGetObjectCommandFactory, { useClass: GetObjectCommandFactory });

/**
 * <p></p>
 * @public
 */
container.register(IFileUploadService, { useClass: FileUploadService });

/**
 * <p></p>
 * @public
 */
container.register(IHandleCSVService, { useClass: HandleCSVService });

/**
 * <p></p>
 * @public
 */
container.register(IRepository, { useClass: Repository });

export const fileUploadService: IFileUploadService = container.resolve<IFileUploadService>(FileUploadService);
export const handleCSVService: IHandleCSVService = container.resolve<IHandleCSVService>(HandleCSVService);