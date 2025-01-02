import {inject, injectable} from 'tsyringe';
import {IRepository} from '../interfaces';
import {transactionParams, secondTableParams} from '../repository/params';
import {INotificationsService} from '../interfaces';
import {SESClient, SendEmailCommand} from '@aws-sdk/client-ses';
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
    const {index, column, value, projectionExpression, table} = transactionParams;
    const queryParams = DynamoQueryWithIndexParams(
      index,
      column,
      value,
      table,
      projectionExpression,
    ); // Generate query parameters using the params
    console.log('working here');
    console.log('queryParams1', queryParams);
    const transactions = await this.repository.queryItemsWithIndex(queryParams);
    console.log('Transactions without receipt:', transactions);
    return transactions;
  }

  async getAllRecords() {
    const scanTable = await this.repository.scanCreditCardMappings();
    console.log('secondTableData:', scanTable);
    return scanTable;
  }

  /**
   * Sends an email to a list of recipients.
   *
   * @param {string[]} emailList - List of email addresses to send the email to.
   * @returns {Promise<void>}
   */
  async sendEmail(emailList: string[]): Promise<void> {
    for (const email of emailList) {
      const command = this.sESCommandFactory.create(email);
      console.log('command', command);
      await this.sesClient.send(command);
      console.log(`Email sent successfully to ${email}`);
    }
  }

  filterRecordsByCreditNos(scanResults: any, creditCardNos: string[]): any[] {
    if (!scanResults || scanResults.length === 0) {
      console.info('No records found in scan results');
      return [];
    }
    console.log(creditCardNos);
    // Extract credit card numbers from creditCardNos array

    // Filter the scan results to include only the records whose card_no is in the creditCardNosList
    const filteredRecords = scanResults.filter((item) => creditCardNos.includes(item.card_no));
    return filteredRecords;
  }

  /**
   * Process notifications and fetch records from DynamoDB.
   */
  async processNotifications(): Promise<any> {
    const transactions = await this.getRecordsByisReceiptUploaded();
    console.log('transactions', transactions);

    const creditCardNos = transactions.Items.map((transaction) => transaction.card_no.S);
    if (creditCardNos.length === 0) {
      console.info('No transactions found with isReceiptUploaded=false');
      return;
    }

    const allRecords = await this.getAllRecords(); // Fetch all records from the table
    console.log('allRecords', allRecords);

    // Filter records containing credit_no from transactions
    const filteredRecords = this.filterRecordsByCreditNos(allRecords, creditCardNos);
    console.log('filteredRecords', filteredRecords);

    const emailAddresses = filteredRecords.map((item) => item.email); // Assuming `email` is the field name
    console.log(emailAddresses);
    if (emailAddresses.length === 0) {
      console.info('No email addresses found to send notifications');
      return;
    }

    await this.sendEmail(emailAddresses);
  }
}
