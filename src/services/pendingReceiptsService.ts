import {inject, injectable} from 'tsyringe';
import {IRepository} from '../interfaces';
import {
  cardMappingByEmailParams,
  transactionsByCardNo,
  DynamoQueryWithIndexParamsString,
} from '../repository/params';
import {unmarshall} from '@aws-sdk/util-dynamodb';
import {AttributeValue} from '@aws-sdk/client-dynamodb';

/**
 * Service for handling file uploads to S3.
 */
@injectable()
export class PendingReceiptsService {
  constructor(@inject(IRepository) private repository: IRepository) {}

    /**
   * Populates JobSite Mapping Table.
   * @param item The item to be uploaded.
   * @returns A Promise that resolves to the PutObjectCommandOutput.
   */
  async populatePendingReceiptsTable(item: any): Promise<any> {
    console.log('item in populatePendingReceiptsTable:', item);
    if (!item.email || !item.receiptObjectKey) {
      throw new Error('Email and receipt object key are required fields.');
    }
    let params: {
      email: string;
      receiptObjectKey: string;
      receipt_id: string;
    } = {
      email: item.email,
      receiptObjectKey: item.receiptObjectKey,
      receipt_id: item.receipt_id,
    };
    console.log('params in populatePendingReceiptsTable:', params);
    console.info(`Inserting new item...`, item);
    return await this.repository.writeItemPendingReceipt(item);
  }
}
