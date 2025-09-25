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
   * Lists all S3 objects under the specified email prefix with additional metadata.
   *
   * @param email - The email address to use as prefix for listing objects.
   * @returns A Promise that resolves to a formatted list of S3 objects with metadata.
   */
  async listObjectsByEmailWithMetadata(email: string): Promise<any> {
    try {
      console.log(`🔍 Listing S3 objects with metadata for email: ${email}`);
      
      const result = await this.listObjectsByEmail(email);

      console.log(`✅ Retrieved ${JSON.stringify(result)} objects with metadata for email: ${email}`);
      // Format the response with additional metadata
      const formattedObjects = result.Contents?.map((object) => ({
        key: object.Key,
        lastModified: object.LastModified,
        size: object.Size,
        storageClass: object.StorageClass,
        etag: object.ETag,
        // Extract filename from the key
        filename: object.Key?.split('/').pop() || '',
        // Extract the email from the key (should be the first part)
        email: object.Key?.split('/')[0] || '',
        // Determine file type from extension
        fileType: this.getFileType(object.Key || ''),
        // Calculate human-readable size
        humanReadableSize: this.formatFileSize(object.Size || 0),
      })) || [];

      return {
        email,
        totalObjects: formattedObjects.length,
        totalSize: result.Contents?.reduce((sum, obj) => sum + (obj.Size || 0), 0) || 0,
        objects: formattedObjects,
        // Group by file type
        objectsByType: this.groupObjectsByType(formattedObjects),
      };
    } catch (error) {
      console.error(`❌ Error listing S3 objects with metadata for email ${email}:`, error);
      throw error;
    }
  }

  /**
   * Determines the file type based on the file extension.
   *
   * @param filename - The filename to analyze.
   * @returns The file type category.
   */
  private getFileType(filename: string): string {
    const extension = filename.split('.').pop()?.toLowerCase() || '';
    
    const typeMap: {[key: string]: string} = {
      // Images
      'jpg': 'image',
      'jpeg': 'image',
      'png': 'image',
      'gif': 'image',
      'bmp': 'image',
      'webp': 'image',
      'svg': 'image',
      
      // Documents
      'pdf': 'document',
      'doc': 'document',
      'docx': 'document',
      'xls': 'document',
      'xlsx': 'document',
      'ppt': 'document',
      'pptx': 'document',
      'txt': 'document',
      
      // Archives
      'zip': 'archive',
      'rar': 'archive',
      '7z': 'archive',
      'tar': 'archive',
      'gz': 'archive',
      
      // CSV files (specific to your use case)
      'csv': 'data',
      
      // Default
      'unknown': 'unknown',
    };
    
    return typeMap[extension] || 'unknown';
  }

  /**
   * Formats file size in bytes to human-readable format.
   *
   * @param bytes - The file size in bytes.
   * @returns Human-readable file size.
   */
  private formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Groups objects by their file type.
   *
   * @param objects - Array of formatted objects.
   * @returns Objects grouped by file type.
   */
  private groupObjectsByType(objects: any[]): {[key: string]: any[]} {
    return objects.reduce((groups, obj) => {
      const type = obj.fileType;
      if (!groups[type]) {
        groups[type] = [];
      }
      groups[type].push(obj);
      return groups;
    }, {});
  }
}
