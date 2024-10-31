import { inject, injectable } from "tsyringe";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { DynamoDBClient, PutItemCommand } from "@aws-sdk/client-dynamodb";
import { S3Event } from 'aws-lambda';
import { IRepository, IHandleCSVService } from "../interfaces";

@injectable()
export class HandleCSVService implements IHandleCSVService {
    constructor(
        @inject(IRepository) private repository: IRepository
    ) {}

    private parseCSV() {

    }

    private async putItemInDynamo(item) {
        return await this.repository.writeItem(item);
    }

    async processS3Event(key) {
       return await this.repository.getObject(key);
    }
}
