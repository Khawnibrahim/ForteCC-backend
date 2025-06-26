import {inject, injectable} from 'tsyringe';
import {IRepository} from '../interfaces';
import {AttributeValue} from '@aws-sdk/client-dynamodb';
import {DynamoQueryWithIndexParams, DynamoScanWithRangeParams, indexMap} from '../repository/params';
import {QueryCommandInput} from '@aws-sdk/client-dynamodb';
import {IFilterTransactionsParams} from '../interfaces';
import { unmarshall } from '@aws-sdk/util-dynamodb';  

/**
 * Service for handling file uploads to S3.
 */
@injectable()
export class TransactionsService {
  constructor(@inject(IRepository) private repository: IRepository) {}

  async scanTable(tableName: string) {
    return await this.repository.scanTable(tableName);
  }

  async patchIsReviewed(transactionId: string, item: any) {
    if (!item.isReviewed) {
      throw new Error('Item is not present');
    }
    const updates: Record<string, AttributeValue> = {isReviewed: {N: item.isReviewed}};
    return await this.repository.patchItem(
      'Transactions',
      'transaction_id',
      transactionId,
      updates,
    );
  }

  private buildFilterExpressions({
    filterKey,
    isReviewed,
    isReceiptUploaded,
    site
  }: {
    filterKey?: string;
    isReviewed?: number;
    isReceiptUploaded?: number;
    site?: string;
  }) {
    const filterExpressions: string[] = [];
    const expressionAttributeValues: Record<string, any> = {};

    if (filterKey !== 'isReviewed' && isReviewed !== undefined) {
      filterExpressions.push('isReviewed = :isReviewed');
      expressionAttributeValues[':isReviewed'] = {N: isReviewed.toString()};
    }

    if (filterKey !== 'isReceiptUploaded' && isReceiptUploaded !== undefined) {
      filterExpressions.push('isReceiptUploaded = :isReceiptUploaded');
      expressionAttributeValues[':isReceiptUploaded'] = {N: isReceiptUploaded.toString()};
    }

    if (filterKey !== 'site' && site !== undefined) {
      filterExpressions.push('site = :site');
      expressionAttributeValues[':site'] = {S: site.toString()};
    }


    return {
      filterExpression: filterExpressions.length ? filterExpressions.join(' AND ') : undefined,
      expressionAttributeValues,
    };
  }

  /**
   * @desc Update queryParams if additional filters exist.
   * @param queryParams 
   * @param filterExpression 
   * @param expressionAttributeValues 
   * @returns 
   */

  private applyAdditionalFilters(
    queryParams: any,
    filterExpression?: string,
    expressionAttributeValues?: Record<string, any>,
  ): void {
    if (!filterExpression) return;

    queryParams.FilterExpression = queryParams.FilterExpression
      ? `${queryParams.FilterExpression} AND ${filterExpression}`
      : filterExpression;

    queryParams.ExpressionAttributeValues = {
      ...queryParams.ExpressionAttributeValues,
      ...expressionAttributeValues,
    };
  }

  async filterTransactions(filters: IFilterTransactionsParams) {
    const {isReviewed, isReceiptUploaded, site} = filters;
    // convert isReviewd and isReceiptUploaded to numbers if they are defined
    filters.isReviewed = isReviewed ? Number(isReviewed) : undefined;
    filters.isReceiptUploaded = isReceiptUploaded ? Number(isReceiptUploaded) : undefined;
    filters.site = site ? String(site) : undefined;
    // Determine the primary filter (first non-undefined key from the prioritized list)
    const filterKey = Object.keys(indexMap).find(
      (key) => filters[key as keyof typeof filters] !== undefined,
    );

    const indexName = indexMap[filterKey];
    const keyValue = filters[filterKey];
    const {filterExpression, expressionAttributeValues} = this.buildFilterExpressions({
      filterKey,
      isReviewed,
      isReceiptUploaded,
      site
    });
    let queryParams: any;
    let response: any;
    // if we are given posted_date, we need to use scan with range
    if (filterKey === 'posted_date') {
      queryParams = DynamoScanWithRangeParams('Transactions', filterKey, filters[filterKey][0], filters[filterKey][1]);
      this.applyAdditionalFilters(queryParams, filterExpression, expressionAttributeValues);
      response = await this.repository.scanItemsWithRange(queryParams);
    } else {
      // if we are given any other filter, we need to use query with index
      queryParams = DynamoQueryWithIndexParams(indexName, filterKey, keyValue, 'Transactions');
      this.applyAdditionalFilters(queryParams, filterExpression, expressionAttributeValues);
      response = await this.repository.queryItemsWithIndex(queryParams);
    }
    response.Items = response.Items?.map((item: any) => unmarshall(item));
    return response.Items || [];
  }

  async addAttributeToTransactions(userName: string, email: string, cardNo: string): Promise<void> {
    const transactions = await this.fetchTransactionsByCreditCardNo(cardNo);
    console.log('transactions', transactions);
    const updatePromises = [];
    
    for (const transaction of transactions.Items) {
      const transactionId = transaction.transaction_id.S;
      const updatesData: Record<string, AttributeValue> = {};
      
      if (userName) {
        updatesData.user_name = {S: userName};
      }
      if (email) {
        updatesData.email = {S: email};
      }
      
      console.log('updatesData', updatesData);
      updatePromises.push(
        this.repository.patchItem('Transactions', 'transaction_id', transactionId, updatesData),
      );
    }
    
    await Promise.all(updatePromises);
    console.log('✅ Successfully updated transactions with user_name.');
  }

   async manageDynamodbStream(oldImage?: any, newImage?: any, eventName?: string): Promise<void> {
    const newUserName = newImage.user_name?.S;
    const newEmail = newImage.email?.S;
    const newCardNo = newImage?.card_no?.S;
    const oldCardNo = oldImage?.card_no?.S;
    switch (eventName) {
      // if the event is an INSERT, add the user_name to the transactions
      case 'INSERT':
        await this.addAttributeToTransactions(newUserName, newEmail, newCardNo);
        break;
      // if the event is a MODIFY, process the updated item
      case 'MODIFY':
        // if no changes detected, skip processing
        const changedAttributes = await this.checkAttrChange(oldImage, newImage);
        if (changedAttributes.length === 0) {
          console.log('No changes detected in the item, skipping processing.');
          return;
        }
        // else, process the updated item
        console.log('Detected MODIFY event, processing updated item.');
        await this.processCardMappingUpdate(
          newUserName,
          newEmail,
          newCardNo,
          oldCardNo,
          changedAttributes,
        );
        break;
      // if the event is a REMOVE, no action is needed
      case 'REMOVE':
        console.log('Detected REMOVE event, no action needed.');
        break;
      default:
        console.log(`Unhandled event type: ${eventName}`);
    }
  }
}
