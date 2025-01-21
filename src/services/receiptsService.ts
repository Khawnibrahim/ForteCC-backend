import {inject, injectable} from 'tsyringe';
import {IRepository} from '../interfaces';
import {cardMappingByUsernameParams, transactionsByCardNo} from '../repository/params';
import {DynamoQueryWithIndexParamsString} from '../repository/params';
import {unmarshall} from '@aws-sdk/util-dynamodb';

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

  async fetchCardNo(userName): Promise<any> {
    const {index, column, value, table} = cardMappingByUsernameParams(userName);
    const queryParams = DynamoQueryWithIndexParamsString(index, column, value, table);
    return await this.repository.queryItemsWithIndex(queryParams);
  }

  async fetchTransactions(cardNo) {
    const {index, column, value, table} = transactionsByCardNo(cardNo);
    const queryParams = DynamoQueryWithIndexParamsString(index, column, value, table);
    console.log(queryParams);
    return await this.repository.queryItemsWithIndex(queryParams);
  }

  async fetchTransactionsForUser(userName: string): Promise<any> {
    // First fetch the card_no against the user_name
    const cardNo = await this.fetchCardNo(userName);
    console.log('cardNo', cardNo.Items[0].card_no.S);

    // Secondly fetch the transaction for that card_no in the transactions table
    const transactions = await this.fetchTransactions(cardNo.Items[0].card_no.S);
    const items = transactions.Items.map((item) => unmarshall(item));
    console.log(items);
    return items;
  }

  async patchTransactions(transactionId, item) {
    console.log('item', item);
    return await this.repository.patchTransaction(transactionId, item);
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
