# Testing

1. Open an api testing tool like postman. In the following example I have used postman.

   a. Input the url in the address bar as shown in this picture
   b. Select the api call method as `POST` as shown

![ImageOne](assets/Forte-SS-One.png)

2. Click on the body as shown in the picture and then choose form-data as shown

![ImageTwo](assets/Forte-SS-Two.png)

3. In the form-data enter the key name as `fileData` and select `File` as shown in the picture. Once you choose file you will be prompted to upload a file from your system. Select the file.

![ImageThree](assets/Forte-SS-Three.png)

4. Now click the send button and the file should be uploaded. After the Api call is successfull and returns some data like this
   `{ "$metadata": { "httpStatusCode": 200, "requestId": "B13PD2SMEG8423T1", "extendedRequestId": "JhRahEWr5M6l5t0ePooznQwcjrd22eQI7r6WJtcLCvQ70NX8yO/WTwRTuZLN4CtsvAEbAgFeiP0=", "attempts": 1, "totalRetryDelay": 0 }, "ETag": "\"715af245c8383792f92aef89eff2f5ca\"", "ServerSideEncryption": "AES256" }`
   You can check the dynamodb in the Aws console. The records should be inserted with unique transaction_ids.
