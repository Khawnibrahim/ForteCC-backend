import {inject, injectable} from 'tsyringe';
import {IRepository} from '../interfaces';
import {ListObjectsV2CommandOutput} from '@aws-sdk/client-s3';

/**
 * Service for listing S3 objects by email prefix.
 */
@injectable()
export class S3ListService {
  constructor(@inject(IRepository) private repository: IRepository) {}

  /**
   * Lists all S3 objects under the specified email prefix.
   *
   * @param email - The email address to use as prefix for listing objects.
   * @returns A Promise that resolves to the list of S3 objects.
   */
  async listObjectsByEmail(email: string): Promise<ListObjectsV2CommandOutput> {
    try {
      console.log(`🔍 Listing S3 objects for email prefix: ${email}`);

      // Validate email input
      if (!email || typeof email !== 'string') {
        throw new Error('Email parameter is required and must be a string');
      }

      // Clean the email to ensure it's safe for S3 prefix
      const cleanEmail = email.trim().toLowerCase();

      // Use the email as the prefix for S3 objects
      const prefix = `${cleanEmail}/`;

      console.log(`📁 Searching for objects with prefix: ${prefix}`);

      const result = await this.repository.listS3Objects(prefix);

      console.log(`✅ Found ${result.Contents?.length || 0} objects for email: ${email}`);

      return result;
    } catch (error) {
      console.error(`❌ Error listing S3 objects for email ${email}:`, error);
      throw error;
    }
  }

  /**
   * copy an object to a different prefix (folder) within the same bucket.
   *
   * @param sourceKey - The current key of the object to copy.
   * @param destinationKey - The new key for the object.
   * @returns A Promise that resolves when the copy is complete.
   */
  async copyObject(sourceKey: string, destinationKey: string): Promise<void> {
    try {
      console.log(`🚚 Copying object from ${sourceKey} to ${destinationKey}`);
      await this.repository.copyObject(sourceKey, destinationKey);
      console.log(`✅ Successfully copied object from ${sourceKey} to ${destinationKey}`);
    } catch (error) {
      console.error(`❌ Error copying object from ${sourceKey} to ${destinationKey}:`, error);
      throw error;
    }
  }

  async deleteObject(key: string): Promise<void> {
    try {
      console.log(`🗑️ Deleting object at ${key}`);
      await this.repository.deleteObject(key);
    } catch (error) {
      console.error(`❌ Error deleting object at ${key}:`, error);
      throw error;
    }
  }

}
