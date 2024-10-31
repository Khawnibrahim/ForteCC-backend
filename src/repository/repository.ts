import { inject, injectable } from "tsyringe";
import { IPutObjectCommandFactory, IPutItemCommandFactory, IGetObjectCommandFactory } from "../interfaces";
import { S3Client } from "@aws-sdk/client-s3";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { S3Params, DynamoParams, S3GetParams } from "../services/params";

@injectable()
export class Repository {
    constructor(
        @inject('S3Client') private s3Client: S3Client,
        @inject('DynamoClient') private dynamoClient: DynamoDBClient,
        @inject(IPutObjectCommandFactory) private putObjectCommandFactory: IPutObjectCommandFactory,
        @inject(IPutItemCommandFactory) private putItemCommandFactory: IPutItemCommandFactory,
        @inject(IGetObjectCommandFactory) private getObjectCommandFactory: IGetObjectCommandFactory

    ) {}
    async getObject(key) {
        let params = S3GetParams(key);
        const command = this.getObjectCommandFactory.create(params);
        return await this.s3Client.send(command)
    }
    async uploadObject(body) {
        let params = S3Params(body);
        const command = this.putObjectCommandFactory.create(params);
        return await this.s3Client.send(command);
    }

    async deleteObject() {

    }

    async writeItem(item) {
        let params = DynamoParams(item);
        const command = this.putItemCommandFactory.create(params);
        return await this.dynamoClient.send(command);
    }

    async updateItem() {

    }

    async deleteItem() {

    }


}