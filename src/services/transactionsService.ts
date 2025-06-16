import {inject, injectable} from 'tsyringe';
import {IRepository} from '../interfaces';
import {AttributeValue} from '@aws-sdk/client-dynamodb';
import {DynamoQueryWithIndexParams, DynamoScanWithRangeParams} from '../repository/params';
import {QueryCommandInput} from '@aws-sdk/client-dynamodb';
import {IFilterTransactionsParams} from '../interfaces';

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
  }: {
    filterKey?: string;
    isReviewed?: number;
    isReceiptUploaded?: number;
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

    return {
      filterExpression: filterExpressions.length ? filterExpressions.join(' AND ') : undefined,
      expressionAttributeValues,
    };
  }

  private updateQueryParams(
    queryParams: QueryCommandInput,
    filterExpression: string | undefined,
    expressionAttributeValues: Record<string, any>,
  ): QueryCommandInput {
    if (filterExpression) {
      queryParams.FilterExpression = queryParams.FilterExpression
        ? `${queryParams.FilterExpression} AND ${filterExpression}`
        : filterExpression;

      queryParams.ExpressionAttributeValues = {
        ...queryParams.ExpressionAttributeValues,
        ...expressionAttributeValues,
      };
    }
    return queryParams;
  }

  async filterTransactions(filters: IFilterTransactionsParams) {
    const {isReviewed, isReceiptUploaded} = filters;
    // convert isReviewd and isReceiptUploaded to numbers if they are defined
    filters.isReviewed = isReviewed ? Number(isReviewed) : undefined;
    filters.isReceiptUploaded = isReceiptUploaded ? Number(isReceiptUploaded) : undefined;

    const indexMap = {
      card_no: 'CardNoIndex',
      user_name: 'UserNameIndex',
      email: 'UserEmailIndex',
      job_no: 'JobNoIndex',
      cost_code: 'CostCodeIndex',
      gl_account: 'GLAccountIndex',
      posted_date: 'PostedDateIndex',
      isReviewed: 'ReviewStatusIndex',
      isReceiptUploaded: 'ReceiptStatusIndex',
    };

    // Determine the primary filter (first non-undefined key from the prioritized list)
    const filterKey = Object.keys(indexMap).find(
      (key) => filters[key as keyof typeof filters] !== undefined,
    );

    const indexName = indexMap[filterKey];
    const keyValue = filters[filterKey];
    console.info('Filter Key:', filterKey);
    const {filterExpression, expressionAttributeValues} = this.buildFilterExpressions({
      filterKey,
      isReviewed,
      isReceiptUploaded,
    });
    let response: any;
    // if we are given posted_date, we need to use scan with range
    if (filterKey === 'posted_date') {
      const queryParams = DynamoScanWithRangeParams(
        'Transactions',
        filterKey,
        filters.posted_date[0],
        filters.posted_date[1],
      );
      if (filterExpression) {
        queryParams.FilterExpression = `${queryParams.FilterExpression} AND ${filterExpression}`;
        queryParams.ExpressionAttributeValues = {
          ...queryParams.ExpressionAttributeValues,
          ...expressionAttributeValues,
        };
      }
      response = await this.repository.scanItemsWithRange(queryParams);
    } else { // if we are given any other filter, we need to use query with index
      const queryParams = DynamoQueryWithIndexParams(
        indexName,
        filterKey,
        keyValue,
        'Transactions',
      );
      if (filterExpression) {
        queryParams.FilterExpression = filterExpression;
        queryParams.ExpressionAttributeValues = {
          ...queryParams.ExpressionAttributeValues,
          ...expressionAttributeValues,
        };
      }
      response = await this.repository.queryItemsWithIndex(queryParams);
    }
    return response.Items || [];
  }
}
