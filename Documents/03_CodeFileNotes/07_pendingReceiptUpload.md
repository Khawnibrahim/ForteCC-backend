
1. pending file is added in the s3 at dir pending/:  - for this use the stack stored in another repository (ACCP_Receipt_Upload_Service)
   - call post request on path: upload/pendingReceipts
   - Body : { data: "binary file itself", email: "user_email of uploader" , objectKey: "pending/user_email/fileName"}
   - file name needs to be there.
   - emailid/file_name.
   - once the file is uplaoaded will add the meta data to the table pending.
   - with the email username and the path / objectpath
   - the code base is in different repository. ACCP-receipt-upload. (the one where we upload the file in the s3).
   - Remember : How the Name of the file is stored on s3: receiptId_fileName
   - This ReceiptId is randomly generated on the frontend while uploading the file. (keep this stored as its important in next call and adding it to database.)

2. Send a POST request on path : "/associate-pending-receipts"
   - Send all the metadata associated with the receipt like { receiptObjectKey, cost_code, job_no, category, etc}
   - We will just attach this file to the transaction.
   - FUTURE SCOPE: create a api endpoint for adding meta data like cost_code etc to the pending_table and when associateing the transaction with the file in storage just put the data from pending table to transaction table.

3. Get the list of all the pending files for a user: (call this when a user select upload from storage option on upload receipt.)
    - just send a post request with  BODY: {path : "pending/user_email"}.
    - This will send all the files that are present for that user_email on the s3.

4. download a file form s3:
    -   send a POST request at path: "https://api.receipt.appdev.fortecc.com/previewReceipt/signedUrl".
    -   BODY: { objectKey : "pending/mjalan/Test.pdf"}
    -   This will send the file itself that is stored in the s3.
  

  ![alt text](image.png)
  