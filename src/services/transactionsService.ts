import {inject, injectable} from 'tsyringe';
import {IRepository} from '../interfaces';
import {AttributeValue} from '@aws-sdk/client-dynamodb';
import {
  DynamoQueryWithIndexParams,
  DynamoScanWithRangeParams,
  indexMap,
  // TransacationsByTransactionIdParams,
  DynamoQueryWithIndexParamsString,
  cardMappingByCardNoParams,
} from '../repository/params';
import {QueryCommandInput} from '@aws-sdk/client-dynamodb';
import {IFilterTransactionsParams} from '../interfaces';
import {unmarshall} from '@aws-sdk/util-dynamodb';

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
      isReviewed: {N: item.isReviewed},
    };
    const failedIds: string[] = [];
    for (const transactionId of transactionIds) {
      try {
        await this.repository.patchItem('Transactions', 'transaction_id', transactionId, updates);
      } catch (error) {
        failedIds.push(transactionId);
      }
    }
    if (failedIds.length === 0) {
      return {success: true, message: 'All transactions updated successfully.'};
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
    site,
    isFormSubmitted,
    user_name,
    card_no,
    email,
    job_no,
    cost_code,
    gl_account,
  }: {
    filterKey?: string;
    isReviewed?: number;
    isReceiptUploaded?: number;
    site?: string;
    isFormSubmitted?: number;
    user_name?: string;
    card_no?: string;
    email?: string;
    job_no?: string;
    cost_code?: string;
    gl_account?: string;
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
    if (filterKey !== 'isFormSubmitted' && isFormSubmitted !== undefined) {
      filterExpressions.push('isFormSubmitted = :isFormSubmitted');
      expressionAttributeValues[':isFormSubmitted'] = {N: isFormSubmitted.toString()};
    }
    if (filterKey !== 'user_name' && user_name !== undefined) {
      filterExpressions.push('user_name = :user_name');
      expressionAttributeValues[':user_name'] = {S: user_name.toString()};
    }
    if (filterKey !== 'card_no' && card_no !== undefined) {
      filterExpressions.push('card_no = :card_no');
      expressionAttributeValues[':card_no'] = {S: card_no.toString()};
    }
    if (filterKey !== 'email' && email !== undefined) {
      filterExpressions.push('email = :email');
      expressionAttributeValues[':email'] = {S: email.toString()};
    }
    if (filterKey !== 'job_no' && job_no !== undefined) {
      filterExpressions.push('job_no = :job_no');
      expressionAttributeValues[':job_no'] = {S: job_no.toString()};
    }
    if (filterKey !== 'cost_code' && cost_code !== undefined) {
      filterExpressions.push('cost_code = :cost_code');
      expressionAttributeValues[':cost_code'] = {S: cost_code.toString()};
    }
    if (filterKey !== 'gl_account' && gl_account !== undefined) {
      filterExpressions.push('gl_account = :gl_account');
      expressionAttributeValues[':gl_account'] = {S: gl_account.toString()};
    }
   
    return {
      filterExpression: filterExpressions.length ? filterExpressions.join(' AND ') : undefined,
      expressionAttributeValues,
    };
  }

  /**
   * @desc Update queryParams if additional filters exist.
   * @param queryParams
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
    const {isReviewed, isReceiptUploaded, site, isFormSubmitted, card_no, user_name, email, job_no, cost_code, gl_account, isSplitted} = filters;
    // convert isReviewd and isReceiptUploaded to numbers if they are defined
    filters.isReviewed = isReviewed ? Number(isReviewed) : undefined;
    filters.isReceiptUploaded = isReceiptUploaded ? Number(isReceiptUploaded) : undefined;
    filters.site = site ? String(site) : undefined;
    filters.isFormSubmitted = filters.isFormSubmitted ? Number(filters.isFormSubmitted) : undefined;
    filters.isSplitted = filters.isSplitted ? Number(filters.isSplitted) : undefined;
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
      site,
      isFormSubmitted,
      card_no,
      user_name,
      email,
      job_no,
      cost_code,
      gl_account,
    });

    console.log('filterExpression', filterExpression);
    console.log('expressionAttributeValues', expressionAttributeValues);

    // console.log('filterKey', filterKey);
    // console.log('keyValue', keyValue);
    // console.log('indexName', indexName);
    // console.log('filterExpression', filterExpression);
    // console.log('expressionAttributeValues', expressionAttributeValues);
    let queryParams: any;
    let response: any;
    // if we are given posted_date, we need to use scan with range
    if (filterKey === 'posted_date') {
      queryParams = DynamoScanWithRangeParams(
        'Transactions',
        filterKey,
        filters[filterKey][0],
        filters[filterKey][1],
      );
      this.applyAdditionalFilters(queryParams, filterExpression, expressionAttributeValues);
      console.log('queryParams', queryParams);
      response = await this.repository.scanItemsWithRange(queryParams);
    } else {
      // if we are given any other filter, we need to use query with index
      queryParams = DynamoQueryWithIndexParams(indexName, filterKey, keyValue, 'Transactions');
      this.applyAdditionalFilters(queryParams, filterExpression, expressionAttributeValues);
      response = await this.repository.queryItemsWithIndex(queryParams);
    }
    response.Items = response.Items?.map((item: any) => unmarshall(item));
    console.log('response:', response);
    return response.Items || [];
  }

  // async fetchTransactionsByTransactionId(transaction_id: string): Promise<any> {
  //   const {index, column, value, table} = TransacationsByTransactionIdParams(transaction_id);
  //   const queryParams = DynamoQueryWithIndexParamsString(index, column, value, table);
  //   return await this.repository.queryItemsWithIndex(queryParams);
  // }
  /**
   * 
   * @param oldImage 
   * @param newImage 
   * @param eventName 
   * changes are in Transaction table(add new records), so we need to update the transactions table with cardmapping table
   */
  async manageDynamodbStream(oldImage?: any, newImage?: any, eventName?: string): Promise<void> {
    const transactionId = newImage?.transaction_id?.S;
    const cardno = newImage?.card_no?.S;
    console.log('cardno in manageDy:', cardno);
    switch (eventName) {
      // if the event is an INSERT, add the user_name to the transactions
      case 'INSERT':
        await this.addAttributeToTransactions(transactionId, cardno);
        break;
      default:
        console.log(`Unhandled event type: ${eventName}`);
    }
  }

  async addAttributeToTransactions(transactionId: string, cardno: string): Promise<void> {
    const updatePromises = [];
    const cardMapping = await this.fetchCardMappingByCardNo(cardno);
    if (!cardMapping.Items || cardMapping.Items.length === 0) {
      console.warn(`⚠️ No card mapping found for card number: ${cardno}`);
      return; // Exit early
    }
    console.log('cardMapping in addAttributeToTransactions: ', cardMapping);
    const userName = cardMapping.Items[0].user_name?.S;
    const email = cardMapping.Items[0].email?.S;
    const company = cardMapping.Items[0].company?.S;
    const updatesData: Record<string, AttributeValue> = {};

    if (userName) {
      updatesData.user_name = {S: userName};
    }
    if (email) {
      updatesData.email = {S: email};
    }
    if (company) {
      updatesData.company = {S: company};
    }

    console.log('updatesData', updatesData);
    updatePromises.push(
      this.repository.patchItem('Transactions', 'transaction_id', transactionId, updatesData),
    );
    await Promise.all(updatePromises);
    console.log('✅ Successfully updated transactions with user_name.');
  }

  async fetchCardMappingByCardNo(card_no: string) {
    const {index, column, value, table} = cardMappingByCardNoParams(card_no);
    const queryParams = DynamoQueryWithIndexParamsString(index, column, value, table);
    return await this.repository.queryItemsWithIndex(queryParams);
  }
}
