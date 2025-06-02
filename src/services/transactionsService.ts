import {inject, injectable} from 'tsyringe';
import {IRepository} from '../interfaces';
import {AttributeValue} from '@aws-sdk/client-dynamodb';
import {DynamoQueryWithIndexParams} from '../repository/params';
import {FilterExpressionReviewReceiptParams} from '../repository/params';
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
    email,
    isReceiptUploaded
  }: {
    card_no?: string;
    user_name?: string;
    isReviewed?: number;
    email?: string;
    isReceiptUploaded?: number;
  }) {
    // Convert isReviewed to number if provided
    const isReviewedValue = isReviewed !== undefined ? Number(isReviewed) : undefined;
    console.log('isReviewedValue:', isReviewedValue);
    const isReceiptUploadedValue = isReceiptUploaded !== undefined ? Number(isReceiptUploaded) : undefined;
    console.log('isReceiptUploadedValue:', isReceiptUploadedValue);
    const ReviewReceiptFilterQuery = FilterExpressionReviewReceiptParams(
      isReviewedValue,
      isReceiptUploadedValue,
    );
    console.log('ReviewReceiptFilterQuery:', ReviewReceiptFilterQuery);
    // Case: user_name + card_no (with optional isReviewed) and isReceiptUploadedValue optional
    if (user_name && card_no) {
      const mappingParams: QueryCommandInput = {
        TableName: 'Credit_Card_Mappings',
        IndexName: 'UserNameIndex',
        KeyConditionExpression: 'user_name = :uname', // defining the index to query by user_name
        ExpressionAttributeValues: { // define condition values
          ':uname': {S: user_name},
        },
      };

      const mappingResponse = await this.repository.queryItemsWithIndex(mappingParams);
      const userCardNos = (mappingResponse.Items || [])
        .map((item) => item.card_no?.S)
        .filter(Boolean);

      if (!userCardNos.includes(card_no)) {
        return []; // The card_no does not belong to the user_name
      }

      const queryParams: QueryCommandInput = {
        TableName: 'Transactions',
        IndexName: 'CardNoIndex',
        KeyConditionExpression: 'card_no = :card',
        ExpressionAttributeValues: {
          ':card': {S: card_no},
          ...(isReviewedValue !== undefined && {
            ':isReviewed': {N: isReviewedValue.toString()},
          }),
          ...(isReceiptUploadedValue !== undefined && {
            ':isReceiptUploaded': {N: isReceiptUploadedValue.toString()},
          }),
        },
        ...((isReviewedValue !== undefined || isReceiptUploaded!== undefined) && {
          FilterExpression: ReviewReceiptFilterQuery, // define filter expression if isReviewed is provided
        }),
      };

      const response = await this.repository.queryItemsWithIndex(queryParams);
      return response.Items || [];
    }

    // Case: email + card_no (with optional isReviewed)
    if (email && card_no) {
      const mappingParams: QueryCommandInput = {
        TableName: 'Credit_Card_Mappings',
        IndexName: 'UserEmailIndex',
        KeyConditionExpression: 'email = :uemailname', // defining the index to query by user_name
        ExpressionAttributeValues: { // define condition values
          ':uemailname': {S: email},
        },
      };

      const mappingResponse = await this.repository.queryItemsWithIndex(mappingParams);
      const userCardNos = (mappingResponse.Items || [])
        .map((item) => item.card_no?.S)
        .filter(Boolean);

      if (!userCardNos.includes(card_no)) {
        return []; // The card_no does not belong to the user_name
      }

      const queryParams: QueryCommandInput = {
        TableName: 'Transactions',
        IndexName: 'CardNoIndex',
        KeyConditionExpression: 'card_no = :card',
        ExpressionAttributeValues: {
          ':card': {S: card_no},
          ...(isReviewedValue !== undefined && {
            ':isReviewed': {N: isReviewedValue.toString()},
          }),
        },
        ...(isReviewedValue !== undefined && {
          FilterExpression: 'isReviewed = :isReviewed', // define filter expression if isReviewed is provided
        }),
      };

      const response = await this.repository.queryItemsWithIndex(queryParams);
      return response.Items || [];
    }

    // Case 1: Filter by user_name (requires joining tables via card_no)
    if (user_name) {
      // Step 1: Get card numbers for the given user_name
      const mappingParams: QueryCommandInput = {
        TableName: 'Credit_Card_Mappings',
        IndexName: 'UserNameIndex',
        KeyConditionExpression: 'user_name = :uname',
        ExpressionAttributeValues: {
          ':uname': {S: user_name},
        },
      };

      const mappingResponse = await this.repository.queryItemsWithIndex(mappingParams);
      const cardNos = (mappingResponse.Items || []).map((item) => item.card_no?.S).filter(Boolean);

      if (cardNos.length === 0) return [];

      // Step 2: Query transactions for each card number (in parallel)
      const transactionQueries = cardNos.map((card) => {
        const queryParams: QueryCommandInput = {
          TableName: 'Transactions',
          IndexName: 'CardNoIndex',
          KeyConditionExpression: 'card_no = :card',
          ExpressionAttributeValues: {
            ':card': {S: card},
            ...(isReviewedValue !== undefined && {
              ':isReviewed': {N: isReviewedValue.toString()},
            }),
            ...(isReceiptUploadedValue !== undefined && {
            ':isReceiptUploaded': {N: isReceiptUploadedValue.toString()},
          }),
          },
          ...((isReviewedValue !== undefined || isReceiptUploaded!== undefined) && {
            FilterExpression: ReviewReceiptFilterQuery,
          }),
        };


        return this.repository.queryItemsWithIndex(queryParams);
      });

      const results = await Promise.all(transactionQueries);
      return results.flatMap((res) => res.Items || []);
    }

    // Case 1: Filter by user_name (requires joining tables via card_no)
    if (email) {
      // Step 1: Get card numbers for the given user_name
      const mappingParams: QueryCommandInput = {
        TableName: 'Credit_Card_Mappings',
        IndexName: 'UserEmailIndex',
        KeyConditionExpression: 'email = :uemail',
        ExpressionAttributeValues: {
          ':uemail': {S: email},
        },
      };

      const mappingResponse = await this.repository.queryItemsWithIndex(mappingParams);
      const cardNos = (mappingResponse.Items || []).map((item) => item.card_no?.S).filter(Boolean);

      if (cardNos.length === 0) return [];

      // Step 2: Query transactions for each card number (in parallel)
      const transactionQueries = cardNos.map((card) => {
        const queryParams: QueryCommandInput = {
          TableName: 'Transactions',
          IndexName: 'CardNoIndex',
          KeyConditionExpression: 'card_no = :card',
          ExpressionAttributeValues: {
            ':card': {S: card},
            ...(isReviewedValue !== undefined && {
              ':isReviewed': {N: isReviewedValue.toString()},
            }),
            ...(isReceiptUploadedValue !== undefined && {
            ':isReceiptUploaded': {N: isReceiptUploadedValue.toString()},
          }),
          },
          ...((isReviewedValue !== undefined || isReceiptUploaded!== undefined) && {
            FilterExpression: ReviewReceiptFilterQuery,
          }),
        };


        return this.repository.queryItemsWithIndex(queryParams);
      });

      const results = await Promise.all(transactionQueries);
      return results.flatMap((res) => res.Items || []);
    }



    // Case 2: Filter by card_no directly
    if (card_no) {
      const queryParams: QueryCommandInput = {
        TableName: 'Transactions',
        IndexName: 'CardNoIndex',
        KeyConditionExpression: 'card_no = :card',
        ExpressionAttributeValues: {
          ':card': {S: card_no},
          ...(isReviewedValue !== undefined && {
            ':isReviewed': {N: isReviewedValue.toString()},
          }),
          ...(isReceiptUploadedValue !== undefined && {
            ':isReceiptUploaded': {N: isReceiptUploadedValue.toString()},
          }),
        },
        ...((isReviewedValue !== undefined || isReceiptUploaded!== undefined) && {
          FilterExpression: ReviewReceiptFilterQuery,
        }),
      };

      const response = await this.repository.queryItemsWithIndex(queryParams);
      return response.Items || [];
    }

    // Case 3: Filter only by isReviewed (ReviewStatusIndex assumed to exist)
    if (isReviewedValue !== undefined) {
      const queryParams: QueryCommandInput = {
        TableName: 'Transactions',
        IndexName: 'ReviewStatusIndex',
        KeyConditionExpression: 'isReviewed = :isReviewed',
        ExpressionAttributeValues: {
          ':isReviewed': {N: isReviewedValue.toString()},
        ...(isReceiptUploadedValue !== undefined && {
            ':isReceiptUploaded': {N: isReceiptUploadedValue.toString()},
          }),
        },
      };

      const response = await this.repository.queryItemsWithIndex(queryParams);
      return response.Items || [];
    }

    // No valid filters provided
    throw new Error(
      'Invalid filter combination. Provide at least one of: card_no, user_name, isReviewed',
    );
  }
}
