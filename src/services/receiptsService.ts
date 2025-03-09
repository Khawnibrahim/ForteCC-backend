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
export class ReceiptsService {
  constructor(@inject(IRepository) private repository: IRepository) {}

  async uploadReceipt(item: any): Promise<any> {
    console.log(item.mimetype);
    const fileName = item?.originalname;
    console.log(fileName);
    const receipt = item?.buffer;
    console.log('receipt', receipt);
    const transactionId = item?.transactionId;
    return await this.repository.uploadObject(receipt, true, fileName, transactionId);
  }

  async fetchCardMappings(email): Promise<any> {
    const {index, column, value, table} = cardMappingByEmailParams(email);
    const queryParams = DynamoQueryWithIndexParamsString(index, column, value, table);
    return await this.repository.queryItemsWithIndex(queryParams);
  }

  async fetchTransactions(cardNo) {
    const {index, column, value, table} = transactionsByCardNo(cardNo);
    const queryParams = DynamoQueryWithIndexParamsString(index, column, value, table);
    console.log(queryParams);
    return await this.repository.queryItemsWithIndex(queryParams);
  }

  async fetchTransactionsForUser(email: string): Promise<any> {
    // First fetch the card_no against the user email
    const cardNo = await this.fetchCardMappings(email);
    console.log('result', cardNo.Items[0]);
    console.log('cardNo', cardNo.Items[0].card_no.S);

    // Secondly fetch the transaction for that card_no in the transactions table
    const transactions = await this.fetchTransactions(cardNo.Items[0].card_no.S);
    const items = transactions.Items.map((item) => unmarshall(item));
    console.log(items);
    return items;
  }

  async patchTransactions(transactionId, item) {
    if (!item) {
      throw new Error('Item is not present');
    }
    const updates: Record<string, AttributeValue> = {};
    if (typeof item === 'string') {
      updates.receiptObjectKey = {S: item};
    } else {
      // If item is an object, check for cost_code and job_no, and add isReceiptUploaded if both are present
      if (item.cost_code && item.job_no) {
        updates.cost_code = {S: item.cost_code};
        updates.job_no = {S: item.job_no};
        updates.isReceiptUploaded = {N: '1'}; // Only set this if both cost_code and job_no are present
      }
      // Optional fields are updated independently
      if (item.category) updates.category = {S: item.category};
      if (item.site) updates.site = {S: item.site};
      if (item.gl_account) updates.gl_account = {S: item.gl_account};
      if (item.comment) updates.comment = {S: item.comment};

      console.log('category', updates.category);
      console.log('site', updates.site);
      console.log('gl_account', updates.gl_account);
      console.log('comment', updates.comment);
    }
    return await this.repository.patchItem(
      'Transactions',
      'transaction_id',
      transactionId,
      updates,
    );
  }

  async retreiveReceipt(key) {
    console.log('Key', key);
    return await this.repository.retrieveReceipt(key);
  }

  async saveObjectUrl(key) {
    console.log('Key', key);
    return await this.repository.retrieveReceipt(key);
  }
}
