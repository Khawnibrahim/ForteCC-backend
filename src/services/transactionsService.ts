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

  // build filterExpression based on isReviewed and isReceiptUploaded
  async buildReviewReceiptFilterExpression({
    isReviewed,
    isReceiptUploaded,
  }: {
    isReviewed?: number;
    isReceiptUploaded?: number;
  }) {
    let filterExpression = '';
    const expressionAttributeValues: Record<string, AttributeValue> = {};

    if (isReviewed !== undefined) {
      filterExpression += 'isReviewed = :isReviewed';
      expressionAttributeValues[':isReviewed'] = {N: isReviewed.toString()};
    }

    if (isReceiptUploaded !== undefined) {
      if (filterExpression) {
        filterExpression += ' AND ';
      }
      filterExpression += 'isReceiptUploaded = :isReceiptUploaded';
      expressionAttributeValues[':isReceiptUploaded'] = {N: isReceiptUploaded.toString()};
    }

    return {
      filterExpression,
      expressionAttributeValues,
    };
  }

  async filterTransactions({
      card_no,
      user_name,
      email,
      job_no,
      cost_code,
      gl_account,
      isReviewed,
      isReceiptUploaded
  }: {
    card_no?: string;
    user_name?: string;
    email?: string;
    job_no?: string;
    cost_code?: string;
    gl_account?: string;
    isReviewed?: number;
    isReceiptUploaded?: number;
  }) {
    let queryParams: QueryCommandInput;
    let indexName: string | undefined;
    let key: string | undefined;
    let value: string | number | undefined;
    let filterExpression: string | undefined;
    let expressionAttributeValues: Record<string, any> = {};
    let response = null
    
    // Convert isReviewed to number if provided
    const isReviewedValue = isReviewed !== undefined ? Number(isReviewed) : undefined;
    const isReceiptUploadedValue = isReceiptUploaded !== undefined ? Number(isReceiptUploaded) : undefined;
    
    // Build the filter expression based on isReviewed and isReceiptUploaded for other filters (email, card_no, etc.)
    const FiltersReceiptReview = await this.buildReviewReceiptFilterExpression({
      isReviewed: isReviewedValue,
      isReceiptUploaded: isReceiptUploadedValue,
    });
    

    // all filters with isReviewed and isReceiptUploaded
    if (card_no || user_name || email || job_no || cost_code || gl_account) {
      // Determine which index to use
      if (card_no) {
        indexName = 'CardNoIndex';
        key = 'card_no';
        value = card_no;
      } else if (user_name) {
        indexName = 'UserNameIndex';
        key = 'user_name';
        value = user_name;
      } else if (email) {
        indexName = 'UserEmailIndex';
        key = 'email';
        value = email;
      } else if (job_no) {
        indexName = 'JobNoIndex';
        key = 'job_no';
        value = job_no;
      } else if (cost_code) {
        indexName = 'CostCodeIndex';
        key = 'cost_code';
        value = cost_code;
      } else if (gl_account) {
        indexName = 'GLAccountIndex';
        key = 'gl_account';
        value = gl_account;
      }
      if (!indexName || !key || !value) {
        throw new Error('Invalid filter combination');
      }
      // Build the QueryCommand input using the helper function
      queryParams = DynamoQueryWithIndexParams(indexName, key, value, 'Transactions');

      // Add FilterExpression if necessary
      if (FiltersReceiptReview.filterExpression) {
        queryParams.FilterExpression = FiltersReceiptReview.filterExpression;
        queryParams.ExpressionAttributeValues = {
          ...queryParams.ExpressionAttributeValues,
          ...FiltersReceiptReview.expressionAttributeValues,
        };
      }

      response = await this.repository.queryItemsWithIndex(queryParams);
      console.log("Response", response);
    }
    
    // if IsReviewed is Proveided with or without isReceiptUploaded and no other filters need different FilterExpression here unlike other
    else if (isReviewed !== undefined) {
        indexName = 'ReviewStatusIndex';
        key = 'isReviewed';
        value = isReviewedValue;
        queryParams = DynamoQueryWithIndexParams(indexName, key, value, 'Transactions');
        
        // see if isReceiptUploaded is provided
        if (isReceiptUploaded !== undefined) {
            queryParams.FilterExpression = 'isReceiptUploaded = :isReceiptUploaded';
            queryParams.ExpressionAttributeValues = {
              ...queryParams.ExpressionAttributeValues,
              ':isReceiptUploaded': {N: isReceiptUploadedValue.toString()},
            };
        }
        response = await this.repository.queryItemsWithIndex(queryParams);
      }

    // if only isReceiptUploaded is provided
    else if (isReceiptUploaded !== undefined) {
        indexName = 'ReceiptStatusIndex';
        key = 'isReceiptUploaded';
        value = isReceiptUploadedValue;
        queryParams = DynamoQueryWithIndexParams(indexName, key, value, 'Transactions');
        // see if isReviewed is provided
        response = await this.repository.queryItemsWithIndex(queryParams);
      }
        // Execute the query
    return response.Items || [];
  }
}
