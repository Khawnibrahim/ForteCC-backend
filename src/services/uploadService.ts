import { inject, injectable } from "tsyringe";
import { IS3Client, IDynamoClient } from "../interfaces";
import { S3Client, PutObjectCommandOutput } from "@aws-sdk/client-s3";
import { IFileUploadService } from "../interfaces";
import { IRepository } from "../interfaces";

@injectable()
export class FileUploadService implements IFileUploadService {
    constructor(
        @inject(IRepository) private repository: IRepository
    ) {}

    private base64Decoder (fileData: any) {
        return Buffer.from(fileData, 'base64');
    }

    async uploadFileToS3 (fileData: any): Promise<PutObjectCommandOutput> {
        const file = this.base64Decoder(fileData);
        return await this.repository.uploadObject(file);
    }
}