import {inject, injectable} from 'tsyringe';
import {IRepository} from '../interfaces';

/**
 * Service for handling file uploads to S3.
 */
@injectable()
export class CardMappingService {
  constructor(@inject(IRepository) private repository: IRepository) {}

  /**
   * Populates Card Mapping Table.
   *
   * @param item The item to be uploaded.
   * @returns A Promise that resolves to the PutObjectCommandOutput.
   */
  async populateCardMappingTable(item: any): Promise<any> {
    console.log('item', item);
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
    return await this.repository.patchItem(mappingId, item);
  }
}
