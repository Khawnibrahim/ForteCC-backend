import {inject, injectable} from 'tsyringe';
import {IRepository} from '../interfaces';
import {AttributeValue} from '@aws-sdk/client-dynamodb';
import {DynamoQueryWithIndexParams} from '../repository/params';
import {QueryCommandInput} from '@aws-sdk/client-dynamodb';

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

  async filterTransactions({
    card_no,
    user_name,
    isReviewed,
  }: {
    card_no?: string;
    user_name?: string;
    isReviewed?: number;
  }) {
    let queryParams: QueryCommandInput;
    let indexName: string | undefined;
    let key: string | undefined;
    let value: string | number | undefined;
    let filterExpression: string | undefined;
    let expressionAttributeValues: Record<string, any> = {};

    // Convert isReviewed to number if provided
    const isReviewedValue = isReviewed !== undefined ? Number(isReviewed) : undefined;

    // Determine which index to use
    if (card_no && isReviewed !== undefined) {
      indexName = 'CardNoIndex';
      key = 'card_no';
      value = card_no;
      filterExpression = 'isReviewed = :isReviewed';
      expressionAttributeValues[':isReviewed'] = {N: isReviewedValue.toString()};
    } else if (user_name && isReviewed !== undefined) {
      indexName = 'UserNameIndex';
      key = 'user_name';
      value = user_name;
      filterExpression = 'isReviewed = :isReviewed';
      expressionAttributeValues[':isReviewed'] = {N: isReviewedValue.toString()};
    } else if (card_no) {
      indexName = 'CardNoIndex';
      key = 'card_no';
      value = card_no;
    } else if (user_name) {
      indexName = 'UserNameIndex';
      key = 'user_name';
      value = user_name;
    } else if (isReviewed !== undefined) {
      indexName = 'ReviewStatusIndex';
      key = 'isReviewed';
      value = isReviewedValue;
    }

    if (!indexName || !key || value == undefined) {
      throw new Error('Invalid filter combination');
    }

    // Build the QueryCommand input using the helper function
    queryParams = DynamoQueryWithIndexParams(indexName, key, value, 'Transactions');

    // Add FilterExpression if necessary
    if (filterExpression) {
      queryParams.FilterExpression = filterExpression;
      queryParams.ExpressionAttributeValues = {
        ...queryParams.ExpressionAttributeValues,
        ...expressionAttributeValues,
      };
    }

    // Execute the query
    const response = await this.repository.queryItemsWithIndex(queryParams);
    return response.Items || [];
  }
}
