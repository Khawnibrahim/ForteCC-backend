### 1. **Uploading the CSV File**
   - **Function**: This part is typically handled by an API Gateway endpoint that triggers the `fileUploadToS3Handler` function.
   - **Purpose**: Handles the HTTP request to upload the CSV file to an S3 bucket.

---


**Lambda_Trigger**

processCsvFile - This will be triggered on create object type of s3 events.

### 2. **Processing the S3 Object**
   - **Function**: `processS3Event`
   - **Purpose**: Handles the S3 event, retrieves the CSV file, converts it to a string, parses it into rows, and initiates batch processing.

---

### 3. **Converting the S3 Object Stream to a String**
   - **Function**: `streamToString`
   - **Relevant Code**:
   - **Purpose**: Converts the S3 object stream into a string for further processing.

---

### 4. **Parsing the CSV Content**
   - **Function**: `parseCSV`
   - **Relevant Code**:
     ```typescript
     async parseCSV(fileContent: string): Promise<Record<string, string>[]> {
       return new Promise((resolve, reject) => {
         const rows: Record<string, string>[] = [];
         const csvParser = csv();
         const csvStream = Readable.from(fileContent);
         csvStream
           .pipe(csvParser)
           .on('data', (data) => {
             rows.push(data);
           })
           .on('end', () => {
             resolve(rows);
           })
           .on('error', (error) => {
             reject(error);
           });
       });
     }
     ```
   - **Purpose**: Parses the CSV content into an array of objects, where each object represents a row in the CSV file.

---

### 5. **Processing the Parsed Rows in Batches**
   - **Function**: `processBatch`
   - **Relevant Code**:
     ```typescript
     private async processBatch(rows: Record<string, string>[]): Promise<void> {
       const items = this.prepareBatchItems(rows.slice(4)); // Skip headers and prepare batch items
       const batchSize = 25;
       for (let i = 0; i < items.length; i += batchSize) {
         const batch = items.slice(i, i + batchSize);
         console.info(`Processing batch: ${i + 1} to ${Math.min(i + batchSize, items.length)}`);
         await this.processBatchChunk(batch); // Processes each batch
       }
       console.info('Batch rows processed successfully!');
     }
     ```
   - **Purpose**: Processes the parsed rows in batches of 25 and sends them to DynamoDB.

---

### 6. **Preparing Batch Items for DynamoDB**
   - **Function**: `prepareBatchItems`
   - **Relevant Code**:
     ```typescript
     private prepareBatchItems(rows: Record<string, string>[]): object[] {
       const keys = Object.keys(rows[0]);
       return rows.map((row) => {
         const debit = parseFloat(row[keys[5]] || '0');
         const credit = parseFloat(row[keys[6]] || '0');
         const amount = Math.round(debit - credit); // Ensure amount is an integer
         
         return {
           transaction_id: {S: uuidv4()},
           transaction_date: {S: row[keys[0]] || '0'},
           posted_date: {S: row[keys[1]] || '0'},
           card_no: {S: row[keys[2]] || '0'},
           description: {S: row[keys[3]] || '0'},
           category: {S: row[keys[4]] || '0'},
           debit: {N: debit.toString()},
           credit: {N: credit.toString()},
           amount: {N: amount.toString()}, // Calculated amount field
           isReceiptUploaded: {N: '0'},
           isReviewed: {N: '0'},
         };
       });
     }
     ```
   - **Purpose**: Converts each row into a DynamoDB-compatible format.

---

### 7. **Writing Batch Items to DynamoDB**
   - **Function**: `processBatchChunk`
   - **Relevant Code**:
     ```typescript
     private async processBatchChunk(batch: object[]): Promise<void> {
       await this.repository.batchWrite(batch); // Writes the batch to DynamoDB
     }
     ```
   - **Purpose**: Sends a batch of items to DynamoDB using the `batchWrite` method.

---

### Summary of Functions:
1. **Upload CSV**: `fileUploadToS3Handler`
2. **Process S3 Object**: `processS3Event`
3. **Convert Stream to String**: `streamToString`
4. **Parse CSV**: `parseCSV`
5. **Process Rows in Batches**: `processBatch`
6. **Prepare Batch Items**: `prepareBatchItems`
7. **Write to DynamoDB**: `processBatchChunk`

These functions work together to handle the entire flow of uploading a CSV file, processing it, and storing the data in DynamoDB.

Similar code found with 2 license types