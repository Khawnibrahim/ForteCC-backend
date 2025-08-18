import {inject, injectable} from 'tsyringe';
import {IRepository} from '../interfaces';
import {transactionParams, transactionParamsDetails} from '../repository/params';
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
    const {index, column, value, table, projectionExpression} = transactionParamsDetails;
    const queryParams = DynamoQueryWithIndexParams(
      index,
      column,
      value,
      table,
      projectionExpression,
    ); // Generate query parameters using the params
    console.log('queryParams1', queryParams);
    const transactions = await this.repository.queryItemsWithIndex(queryParams);
    console.log('Transactions without receipt:', JSON.stringify(transactions, null, 2)); // list of card numbers with no receipts from transactions table (has duplicate card numbers as well)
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
  async sendEmail(emailCounts: [string, number, any[]][]): Promise<void> {
    for (const [email, count, transactionDetails] of emailCounts) {
      const command = this.sESCommandFactory.create(email, count, transactionDetails);
      await this.sesClient.send(command);
    }
  }

  filterRecordsByCreditNos(
    scanResults: any,
    creditCardNos: string[],
    transactionMap: Map<string, any[]>,
  ): any[] {
    if (!scanResults || scanResults.length === 0) {
      console.info('No records found in scan results');
      return [];
    }
    console.log(creditCardNos); // list of all the credit cards from transactions table with no receipts.
    // Extract credit card numbers from creditCardNos array

    const cardCountMap: Record<string, number> = {};
    for (const card of creditCardNos) {
      cardCountMap[card] = (cardCountMap[card] || 0) + 1;
    }

    console.log('transactionMap:', JSON.stringify(Array.from(transactionMap.entries()), null, 2));

    // const filteredRecords = scanResults
    //   .filter((item) => cardCountMap[item.card_no])
    //   .map((item) => ({
    //     ...item,
    //     usageCount: cardCountMap[item.card_no], // add how many times it was found
    //     transactionDetails: transactionMap.get(item.card_no) || [], // get the transaction details for this card number
    //   }));
    
    const filteredRecords = scanResults
      .filter((item) => cardCountMap[item.card_no])
      .map((item) => {
        console.log('Processing item:', item); // <-- log each item here
        console.log("item in transactionMap:", transactionMap.get(item.card_no)); // <-- log the transaction details for this item
        return {
          ...item,
          usageCount: cardCountMap[item.card_no], // how many times it was found
          transactionDetails: transactionMap.get(item.card_no) || [], // transaction details
        };
      });

    return filteredRecords;
  }

  /**
   * Process notifications and fetch records from DynamoDB with users who have not uploaded the receipt.
   */
  async processNotifications(): Promise<any> {
    const transactions = await this.getRecordsByisReceiptUploaded();
    console.log('transactions', transactions);

    const creditCardNos = transactions.Items.map((transaction) => transaction.card_no.S); // Extract credit card numbers from transactions
    console.log('creditCardNos:', creditCardNos); // list of card numbers with no receipts
    if (creditCardNos.length === 0) {
      console.info('No transactions found with isReceiptUploaded=false');
      return;
    }
    // // group transactions by card number and extract relevant details
    // const groupedData = transactions.Items.reduce((acc, item) => {
    //   const cardNo = item.card_no.S;

    //   // Create the entry if it doesn't exist
    //   if (!acc[cardNo]) {
    //     acc[cardNo] = [];
    //   }

    //   // Push relevant details
    //   acc[cardNo].push({
    //     isReviewed: Number(item.isReviewed.N),
    //     transactionDate: item.transaction_date.S,
    //     postedDate: item.posted_date.S,
    //     description: item.description.S,
    //     amount: Number(item.amount.N),
    //     email: item.email.S,
    //     userName: item.user_name.S,
    //     isReceiptUploaded: Number(item.isReceiptUploaded.N),
    //     isFormSubmitted: Number(item.isFormSubmitted.N),
    //     category: item.category.S,
    //     company: item.company.S
    //   });

    //   return acc;
    // }, {});
    // Group transactions by card number and extract relevant details

    const groupedData = new Map<string, any[]>();
    for (const item of transactions.Items) {
      console.log('item:', item);
      if (!item.card_no) {
        console.warn('Skipping item with missing card_no:', item);
        continue; // Skip items without card_no
      }
      const cardNo = item.card_no.S;
      if (!groupedData.has(cardNo)) {
        groupedData.set(cardNo, []);
      }
      groupedData.get(cardNo).push({
        isReviewed: Number(item.isReviewed?.N ?? 0),
        transactionDate: item.transaction_date?.S ?? '',
        postedDate: item.posted_date?.S ?? '',
        description: item.description?.S ?? '',
        amount: Number(item.amount?.N ?? 0),
        email: item.email?.S ?? '', //safe if missing
        userName: item.user_name?.S ?? '', //safe if missing
        isReceiptUploaded: Number(item.isReceiptUploaded?.N ?? 0),
        isFormSubmitted: Number(item.isFormSubmitted?.N ?? 0),
        category: item.category?.S ?? '',
        company: item.company?.S ?? '', //safe if missing
      });
    }

    console.log('groupedData:', JSON.stringify(Array.from(groupedData.entries()), null, 2));
    const allRecords = await this.getAllRecords(); // Fetch all records from the table ccmapping
    console.log('allRecords:', allRecords); // list of card numbers from card mapping table
    // Filter records containing credit_no and their details in mapping from transactions
    const filteredRecords = this.filterRecordsByCreditNos(allRecords, creditCardNos, groupedData);
    console.log('filteredRecords:', filteredRecords); // list of card number from card mapping table
    // Count transactions per email
    const emailCounts: [string, number, any[]][] = filteredRecords.map((record) => [
      record.email,
      record.usageCount || 0,
      record.transactionDetails || [],
    ]);
    // Send one email with all the information
    await this.sendEmail(emailCounts);
  }
}
