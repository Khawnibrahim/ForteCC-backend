import {inject, injectable} from 'tsyringe';
import csv from 'csv-parser';
import {v4 as uuidv4} from 'uuid';
import {Readable} from 'stream';
import {IRepository, IHandleCSVService} from '../interfaces';

/**
 * Service for handling CSV file processing.
 */
@injectable()
export class HandleCSVService implements IHandleCSVService {
  constructor(@inject(IRepository) private repository: IRepository) {}

  /**
   * Writes an item to the DynamoDB table.
   *
   * @param item The item data to be written.
   * @returns A Promise that resolves when the write operation is complete.
   */
  private async putItemInDynamo(item: object) {
    return await this.repository.writeItem(item);
  }

  /**
   * Converts a Readable stream to a string.
   *
   * @param stream The Readable stream to convert.
   * @returns A Promise that resolves to the string content of the stream.
   */
  async streamToString(stream: Readable): Promise<string> {
    return new Promise((resolve, reject) => {
      const chunks: Uint8Array[] = [];
      stream.on('data', (chunk) => chunks.push(chunk));
      stream.on('error', reject);
      stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    });
  }


  /**
   * Parses a date string into ISO format (YYYY-MM-DD).
   *
   * @param dateStr The date string to parse.
   * @param fallback A fallback date string in case parsing fails.
   * @returns The date in ISO format or the fallback date.
   */
  private parseDateToISO(dateStr: string, fallback: string = '1970-01-01'): string {
  const date = new Date(dateStr);
  return !isNaN(date.getTime()) ? date.toISOString().slice(0, 10) : fallback;
}


  /**
   * Prepares a list of objects suitable for DynamoDB batch write operation.
   *
   * @param rows An array of objects representing the CSV rows.
   * @returns An array of objects formatted for DynamoDB batch write.
   */
  private prepareBatchItems(rows: Record<string, string>[]): object[] {
    const keys = Object.keys(rows[0]);
    return rows.map((row) => {
      const debit = parseFloat(row[keys[5]] || '0');
      const credit = parseFloat(row[keys[6]] || '0');
      // Calculate amount as debit - credit
      const amount = debit - credit;
      const transactionDateISO = this.parseDateToISO(row[keys[0]] || '');
      const postedDateISO = this.parseDateToISO(row[keys[1]] || '');
      let rawCardNo = row[keys[2]] || '0';
      rawCardNo = rawCardNo.padStart(4, '0');
      
      return {
        transaction_id: {S: uuidv4()},
        transaction_date: {S: transactionDateISO || '0'},
        posted_date: {S: postedDateISO || '0'},
        card_no: {S: rawCardNo},        
        description: {S: row[keys[3]] || '0'},
        category: {S: row[keys[4]] || '0'},
        debit: {N: debit.toString()},
        credit: {N: credit.toString()},
        amount: {N: amount.toString()}, // Calculated amount field
        isReceiptUploaded: {N: '0'},
        isFormSubmitted: {N: '0'},
        isReviewed: {N: '0'},
      };
    });
  }

  /**
   * Processes a batch of items using DynamoDB batch write operation.
   *
   * @param batch An array of objects representing the batch of items to write.
   */
  private async processBatchChunk(batch: object[]): Promise<void> {
    await this.repository.batchWrite(batch);
  }

  /**
   * Processes a batch of rows from a CSV file using DynamoDB batch write.
   *
   * @param rows An array of objects representing the parsed CSV rows.
   */
  private async processBatch(rows: Record<string, string>[]): Promise<void> {
    const items = this.prepareBatchItems(rows.slice(4)); // Skip headers and prepare batch items
    const batchSize = 25;
    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);
      console.info(`Processing batch: ${i + 1} to ${Math.min(i + batchSize, items.length)}`);
      await this.processBatchChunk(batch);
    }
    console.info('Batch rows processed successfully!');
  }

  /**
   * Parses a CSV string into an array of objects.
   *
   * @param fileContent The CSV content as a string.
   * @returns A Promise that resolves to an array of objects representing the parsed CSV data.
   */
  async parseCSV(fileContent: string): Promise<Record<string, string>[]> {
    return new Promise((resolve, reject) => {
      const rows: Record<string, string>[] = [];
      const csvParser = csv();
      const csvStream = Readable.from(fileContent);
      csvStream
        .pipe(csvParser)
        .on('data', (data) => {
          rows.push(data);
        })
        .on('end', () => {
          resolve(rows);
        })
        .on('error', (error) => {
          reject(error);
        });
    });
  }

  /**
   * Processes an S3 event containing a CSV file.
   *
   * @param key The S3 object key of the CSV file.
   */
  async processS3Event(key: string): Promise<void> {
    console.info(`object retrieval initiated`);
    const s3Object = await this.repository.getObject(key);
    console.info(`converting object stream to string`);
    const fileContent = await this.streamToString(s3Object.Body as Readable);
    console.info(`parsing rows from csv`);
    const rows = await this.parseCSV(fileContent);
    console.info(`Parsed ${rows.length} rows from CSV`);
    console.info(`Batch processing initiated`);
    await this.processBatch(rows);
    console.info('All rows processed successfully!');
  }
}
