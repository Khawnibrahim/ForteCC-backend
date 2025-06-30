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

async patchBulkIsReviewed(item: any) {
  if (!item.isReviewed) {
    throw new Error('Item is not present');
  }
  const transactionIds: string[] = item.transactionId;
  const updates: Record<string, AttributeValue> = {
    isReviewed: { N: item.isReviewed }
  };
  const failedIds: string[] = [];
  for (const transactionId of transactionIds) {
    try {
      await this.repository.patchItem(
        'Transactions',
        'transaction_id',
        transactionId,
        updates,
      );
    } catch (error) {
      failedIds.push(transactionId);
    }
  }
  if (failedIds.length === 0) {
    return { success: true, message: 'All transactions updated successfully.' };
  } else {
    return {
      success: false,
      message: 'Some transactions failed to update.',
      failedTransactionIds: failedIds,
    };
  }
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
}
