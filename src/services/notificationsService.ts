import {inject, injectable} from 'tsyringe';
import {IRepository} from '../interfaces';
import {transactionParams} from '../repository/params';
import {INotificationsService} from '../interfaces';
import {SESClient} from '@aws-sdk/client-ses';
import {ISESCommandFactory} from '../interfaces';
import {DynamoQueryWithIndexParams} from '../repository/params';
/**
 * Service for handling file uploads to S3.
 */
@injectable()
export class NotificationsService implements INotificationsService {
  constructor(
    @inject(IRepository) private repository: IRepository,
    @inject('SESClient') private sesClient: SESClient,
    @inject(ISESCommandFactory) private sESCommandFactory: ISESCommandFactory,
  ) {}

  async getRecordsByisReceiptUploaded() {
    const {index, column, value, table, projectionExpression} = transactionParams;
    const queryParams = DynamoQueryWithIndexParams(
      index,
      column,
      value,
      table,
      projectionExpression,
    ); // Generate query parameters using the params
    console.log('queryParams1', queryParams);
    const transactions = await this.repository.queryItemsWithIndex(queryParams);
    console.log('Transactions without receipt:', transactions);
    return transactions;
  }

  async getAllRecords() {
    const scanTable = await this.repository.scanTable('Credit_Card_Mappings');
    console.log('secondTableData:', scanTable);
    return scanTable;
  }

  /**
   * Sends an email to the specified list of email addresses.
   *
   * @param {[string, number][]} emailCounts - Array of [email, count] pairs
   * @returns {Promise<void>}
   */
  async sendEmail(emailCounts: [string, number][]): Promise<void> {
    for (const [email, count] of emailCounts) {
      const command = this.sESCommandFactory.create(email, count);
      await this.sesClient.send(command);
    }
  }

  filterRecordsByCreditNos(scanResults: any, creditCardNos: string[]): any[] {
    if (!scanResults || scanResults.length === 0) {
      console.info('No records found in scan results');
      return [];
    }
    console.log(creditCardNos); // list of all the credit cards from transactions table with no receipts.
    // Extract credit card numbers from creditCardNos array

    const cardCountMap: Record<string,number> = {}
    for (const card of creditCardNos){
      cardCountMap[card] = (cardCountMap[card] || 0) + 1;
    }

    // Filter the scan results to include only the records whose card_no is in the creditCardNosList
    // const filteredRecords = scanResults.filter((item) => creditCardNos.includes(item.card_no));
    // return filteredRecords;
    
    const filteredRecords = scanResults
    .filter(item => cardCountMap[item.card_no])
    .map(item => ({
      ...item,
      usageCount: cardCountMap[item.card_no],  // add how many times it was found
    }));

  return filteredRecords;

  }

  /**
   * Process notifications and fetch records from DynamoDB with users who have not uploaded the receipt.
   */
  async processNotifications(): Promise<any> {
    const transactions = await this.getRecordsByisReceiptUploaded();
    console.log('transactions', transactions);

    const creditCardNos = transactions.Items.map((transaction) => transaction.card_no.S);
    if (creditCardNos.length === 0) {
      console.info('No transactions found with isReceiptUploaded=false');
      return;
    }

    const allRecords = await this.getAllRecords(); // Fetch all records from the table ccmapping
    console.log('allRecords:', allRecords);

    // Filter records containing credit_no from transactions
    const filteredRecords = this.filterRecordsByCreditNos(allRecords, creditCardNos);
    console.log('filteredRecords:', filteredRecords);

    // Count transactions per email
    const emailTransactionCounts = new Map<string, number>();
    filteredRecords.forEach(record => {
      const email = record.email;
      const count = emailTransactionCounts.get(email) || 0;
      emailTransactionCounts.set(email, count + 1);
    });

    // Convert Map to array of [email, count] pairs
    const emailCounts = Array.from(emailTransactionCounts.entries());
    
    // Send one email with all the information
    await this.sendEmail(emailCounts);
  }
}
