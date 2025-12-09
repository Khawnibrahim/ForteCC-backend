import {inject, injectable} from 'tsyringe';
import {IRepository} from '../interfaces';
import {
  cardMappingByEmailParams,
  cardMappingParams,
  TransacationsByCardNoParams,
  DynamoQueryWithIndexParamsString,
} from '../repository/params';
import {AttributeValue} from '@aws-sdk/client-dynamodb';
import {ValidationError} from '../errors';
import {unmarshall} from '@aws-sdk/util-dynamodb';

/**
 * Service for handling file uploads to S3.
 */
@injectable()
export class CardMappingService {
  constructor(@inject(IRepository) private repository: IRepository) {}

  async fetchMappingByAttr(indexName: string, attr: string, attrValue: string): Promise<any> {
    const queryParams = DynamoQueryWithIndexParamsString(
      indexName,
      attr,
      attrValue,
      'Credit_Card_Mappings',
    );
    const mappings = await this.repository.queryItemsWithIndex(queryParams);
    if (!mappings) {
      throw new Error(`No mapping found for ${attr} ${attrValue}`);
    }
    return mappings;
  }

  async fetchTransactionsByCreditCardNo(cardNo: string): Promise<any> {
    const {index, column, value, table} = TransacationsByCardNoParams(cardNo);
    const queryParams = DynamoQueryWithIndexParamsString(index, column, value, table);
    return await this.repository.queryItemsWithIndex(queryParams);
  }

  async addAttributeToTransactions(
    userName: string,
    email: string,
    cardNo: string,
    company: string,
  ): Promise<void> {
    const transactions = await this.fetchTransactionsByCreditCardNo(cardNo);
    console.log('transactions', transactions);
    const updatePromises = [];
    for (const transaction of transactions.Items) {
      const transactionId = transaction.transaction_id.S;
      // common updateDate record for user_name and email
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
    }
    await Promise.all(updatePromises);
    console.log('✅ Successfully updated transactions with user_name.');
  }

  async checkAttrChange(oldImage: any, newImage: any): Promise<string[]> {
    if (!newImage || !oldImage) return [];
    return Object.keys(oldImage)
      .filter((key) => JSON.stringify(newImage[key]) !== JSON.stringify(oldImage[key]))
      .map((key) => key);
  }

  /**
   *
   * @param oldImage
   * @param newImage
   * @param eventName
   * changes are in Card_Mappings table {add new records, deleted item}, so we need to update the transactions table
   * @returns
   */
  async manageDynamodbStream(oldImage?: any, newImage?: any, eventName?: string): Promise<void> {
    const newUserName = newImage?.user_name?.S ?? '';
    const newEmail = newImage?.email?.S ?? '';
    const newCardNo = newImage?.card_no?.S ?? null;
    const newCompany = newImage?.company?.S ?? '';
    const oldCardNo = oldImage?.card_no?.S ?? null;
    switch (eventName) {
      // if the event is an INSERT, add the user_name to the transactions
      case 'INSERT':
        await this.addAttributeToTransactions(newUserName, newEmail, newCardNo, newCompany);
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
          newCompany,
        );
        break;
      // if the event is a REMOVE, remove user_name, email, and company from all transactions with this card_no
      case 'REMOVE':
        console.log('Detected REMOVE event, removing user attributes from transactions.');
        if (oldCardNo) {
          await this.removeUserAttributesFromCard(oldCardNo);
        } else {
          console.log('⚠️ No card_no found in oldImage, skipping REMOVE processing.');
        }
        break;
      default:
        console.log(`Unhandled event type: ${eventName}`);
    }
  }

  async updateTransactionsWithUserNameEmail(
    cardNo: string,
    userName: string,
    email: string,
    company: string,
  ): Promise<void> {
    if (!cardNo || !userName || !email || !company) return;
    console.log(
      `🚀 Updating transactions for card_no: ${cardNo} with user_name: ${userName} and email : ${email} and company: ${company}`,
    );

    const transactions = await this.fetchTransactionsByCreditCardNo(cardNo);
    const updatePromises = transactions.Items.map((transaction) => {
      // if the transactions isReviewed is true, we don't update the user_name and email
      if (transaction.isReviewed.N === '1') {
        console.log(
          `Skipping transaction ${transaction.transaction_id.S} as it is already reviewed.`,
        );
        return Promise.resolve();
      }

      const transactionId = transaction.transaction_id.S;
      const updateData: Record<string, {S: string}> = {};
      // Prepare the update data based on the provided userName and email
      if (userName) {
        updateData['user_name'] = {S: userName};
      }
      if (email) {
        updateData['email'] = {S: email};
      }
      if (company) {
        updateData['company'] = {S: company};
      }
      console.log('updateData', updateData);
      return this.repository.patchItem('Transactions', 'transaction_id', transactionId, updateData);
    });

    await Promise.all(updatePromises);
    console.log('✅ Successfully updated transactions with new user_name.');
  }

  async removeUserAttributesFromCard(cardNo: string): Promise<void> {
    if (!cardNo) return;
    console.log(`🗑️ Removing user attributes from transactions for card_no: ${cardNo}`);
    const transactions = await this.fetchTransactionsByCreditCardNo(cardNo);
    const removePromises = transactions.Items.map((transaction) =>
      // if the transactions isReviewed is true, we don't remove the user_name and email
      transaction.isReviewed.N === '1'
        ? Promise.resolve()
        : this.repository.removeAttr(
            'Transactions',
            'transaction_id',
            transaction.transaction_id.S,
            ['user_name', 'email', 'company'],
          ),
    );
    await Promise.all(removePromises);
    console.log(`✅ Successfully removed user attributes from transactions`);
  }

  // Keep the old method name for backward compatibility
  async removeUserNameFromCard(cardNo: string): Promise<void> {
    return this.removeUserAttributesFromCard(cardNo);
  }

  async processCardMappingUpdate(
    newUserName: string,
    newEmail: string,
    newCardNo: string,
    oldCardNo: string,
    changedAttributes: string[],
    newCompany: string,
  ): Promise<void> {
    // if card_no is updated that means we need to remove the username from the old card_no and add it to the new card_no
    // if both card_no and username are updated then also we have to remove the username from the old card_no and add the new username to the new card_no
    // if only username is updated then we only need to update the username with the same cardNo
    if (changedAttributes.includes('card_no')) {
      await this.removeUserNameFromCard(oldCardNo);
      await this.updateTransactionsWithUserNameEmail(newCardNo, newUserName, newEmail, newCompany);
    } else if (changedAttributes.includes('user_name')) {
      // if only user_name is updated, we update the transactions with the new user_name with email if its given email
      await this.updateTransactionsWithUserNameEmail(oldCardNo, newUserName, newEmail, newCompany);
    } else if (changedAttributes.includes('email')) {
      // if only email is updated, we update the transactions with the new email with user_name if its given user_name
      await this.updateTransactionsWithUserNameEmail(oldCardNo, newUserName, newEmail, newCompany);
    } else if (changedAttributes.includes('company')) {
      // if only company is updated, we update the transactions with the new company with user_name and email if its given
      await this.updateTransactionsWithUserNameEmail(oldCardNo, newUserName, newEmail, newCompany);
    } else {
      console.log('⚠️ No relevant changes detected. Skipping update.');
    }
  }

  async checkUniqueAttr(params: {
    email?: string;
    card_no?: string;
    user_name?: string;
    approver?: string;
    company?: string;
  }): Promise<void> {
    const indexMapping: Record<string, string> = {
      email: 'UserEmailIndex',
      card_no: 'CardNoIndex',
      user_name: 'UserNameIndex',
    };
    console.log('checking');
    await Promise.all(
      Object.entries(params)
        .filter(([, paramValue]) => paramValue) // Filter out undefined/null values
        .map(async ([paramType, paramValue]) => {
          const indexName = indexMapping[paramType];
          if (!indexName) return; // Skip if paramType isn't in indexMapping

          console.log(`${paramType}: Checking uniqueness for value ${paramValue}`);

          const existingMapping = await this.fetchMappingByAttr(indexName, paramType, paramValue);
          const existingItem = existingMapping.Items[0];

          if (existingItem?.[paramType]?.S === paramValue) {
            throw new ValidationError(
              `${paramType.replace('_', ' ')} ${paramValue} is already in use.`,
            );
          }
        }),
    );
  }

  /**
   * Populates Card Mapping Table.
   *
   * @param item The item to be uploaded.
   * @returns A Promise that resolves to the PutObjectCommandOutput.
   */
  async populateCardMappingTable(item: any): Promise<any> {
    if (!item.email || !item.user_name || !item.card_no) {
      throw new Error('Email, username, and card_no are required fields.');
    }
    let params: {
      email: string;
      card_no: string;
      user_name: string;
      approver?: string;
      company?: string;
    } = {
      email: item.email,
      card_no: item.card_no,
      user_name: item.user_name,
    };
    console.log('params in populateCardMappingTable:', params);
    if (item.approver) {
      params.approver = item.approver;
    }
    if (item.company) {
      params.company = item.company;
    }
    console.log('Checking uniqueness for params:', params);
    await this.checkUniqueAttr(params);
    // Insert only if email, username, and card_no are all unique
    console.info(`Inserting new item...`, item);
    return await this.repository.writeItem(item);
  }

  /**
   * Patches a record in the mapping table.
   *
   * @param ID The ID of a record in the mapping table.
   * @param item The updated record for the mapping table.
   * @returns A Promise that resolves to the PutObjectCommandOutput.
   */
  async patchCardMappingTable(mappingId: any, item: any): Promise<any> {
    const indexMapping: Record<string, string> = {
      user_name: 'UserNameIndex',
      email: 'UserEmailIndex',
      card_no: 'CardNoIndex',
    };
    const updates: Record<string, AttributeValue> = {};
    // Run all uniqueness checks concurrently
    await Promise.all(
      Object.entries(indexMapping)
        .filter(([key]) => item[key]) // Filter out missing fields
        .map(async ([key, indexName]) => {
          await this.checkUniqueAttr({[key]: item[key]}); // Use `key` directly
          updates[key] = {S: item[key]}; // Use `key` directly
        }),
    );
    // Non-unique fields we still allow patching
    ['company', 'approver'].forEach((key) => {
      if (item[key]) {
        updates[key] = {S: item[key]};
      }
    });
    return await this.repository.patchItem(
      'Credit_Card_Mappings',
      'mapping_id',
      mappingId,
      updates,
    );
  }

  // async getRecordsByJoinValues(cardNumbers: string[]): Promise<any[]> {
  //   try {
  //     const batchSize = 100; // DynamoDB batch get limit
  //     const results = [];

  //     // Process card numbers in batches
  //     for (let i = 0; i < cardNumbers.length; i += batchSize) {
  //       const batch = cardNumbers.slice(i, i + batchSize);
  //       const params = {
  //         RequestItems: {
  //           [process.env.CREDIT_CARD_MAPPINGS_TABLE]: {
  //             Keys: batch.map(cardNo => ({
  //               card_no: { S: cardNo }
  //             }))
  //           }
  //         }
  //       };

  //       const response = await this.repository.batchGetItems(params);
  //       if (response.Responses[process.env.CREDIT_CARD_MAPPINGS_TABLE]) {
  //         results.push(...response.Responses[process.env.CREDIT_CARD_MAPPINGS_TABLE]);
  //       }
  //     }

  //     return results.map(item => unmarshall(item));
  //   } catch (error) {
  //     console.error('Error getting card mappings:', error);
  //     throw error;
  //   }
  // }

  async deleteCardMappingTable(mappingId: string): Promise<any> {
    if (!mappingId) {
      throw new Error('Mapping ID is required to delete a record.');
    }
    console.info(`Deleting mapping with ID: ${mappingId}`);
    return await this.repository.removeItem('Credit_Card_Mappings', 'mapping_id', mappingId);
  }
}
