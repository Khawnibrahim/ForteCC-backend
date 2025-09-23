
1. pending file is added in the s3 at dir pending/: 
   - file name needs to be there.
   - email_fileName.
   - once the file is uplaoaded will add the meta data to the table pending.
   - with the email username and the path / objectpath
   - the code base is in different repository. ACCP-receipt-upload.
# pending file meta data is added to s3.
    - add the meta data in the table Pending_Receipts.
    - processPendingReceipts : lambda path.