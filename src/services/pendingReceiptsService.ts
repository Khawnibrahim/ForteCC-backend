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

  async patchTransactions(receipt_id, item) { // triggered automatically when file uploaded on s3 and also when form is submitted
    if (!item) {
      throw new Error('Item is not present');
    }
    const updates: Record<string, AttributeValue> = {};
    if (typeof item === 'string') { // If item is a string, it's the receipt key address that needs to be updated
      let emailObjectKey = item.split('/')[1];
      updates.emailId = {S: emailObjectKey};
      updates.receiptObjectKey = {S: item};
    } else {
      if (!item.cost_code || !item.job_no) {
        throw new Error('Both cost_code and job_no are mandatory');
      }
      // If item is an object, check for cost_
      updates.cost_code = {S: item.cost_code};
      updates.job_no = {S: item.job_no};
      updates.isReceiptUploaded = {N: item.isReceiptUploaded || '1'}; // for pending receipts, isReceiptUploaded is always 1
      // Optional fields are updated independently
      updates.category = {S: item.category || 'N/A'};
      updates.site = {S: item.site || 'N/A'};
      updates.gl_account = {S: item.gl_account || 'N/A'};
      updates.comment = {S: item.comment || 'N/A'};
      updates.isFormSubmitted = {N: item.isFormSubmitted || '0'};
      console.log('category', updates.category);
      console.log('site', updates.site);
      console.log('gl_account', updates.gl_account);
      console.log('comment', updates.comment);
    }
    return await this.repository.patchItem(
      'Pending_Receipts',
      'receipt_id',
      receipt_id,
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
