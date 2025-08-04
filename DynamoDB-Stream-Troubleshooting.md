# DynamoDB Stream Delete Event Troubleshooting

## Issue
The `handleMappingsDynamoDBStream` function was not properly processing DELETE events from the DynamoDB stream.

## Root Cause
The original code in the `manageDynamodbStream` method was incorrectly handling the `REMOVE` event by calling `processCardMappingUpdate` with empty values instead of properly removing user attributes from transactions.

## Fixes Applied

### 1. Fixed REMOVE Event Handling
**File:** `src/services/cardMappingService.ts`

**Before:**
```typescript
case 'REMOVE':
  console.log('Detected REMOVE event, no action needed.');
  const changedAttributesToRemove = await this.checkAttrChange(oldImage, newImage);
  console.log('changedAttributesToRemove', changedAttributesToRemove);
  await this.processCardMappingUpdate(
    newUserName,  // This was empty/null for DELETE events
    newEmail,     // This was empty/null for DELETE events
    newCardNo,    // This was empty/null for DELETE events
    oldCardNo,
    changedAttributesToRemove,
    newCompany    // This was empty/null for DELETE events
  );
  break;
```

**After:**
```typescript
case 'REMOVE':
  console.log('Detected REMOVE event, removing user attributes from transactions.');
  if (oldCardNo) {
    await this.removeUserAttributesFromCard(oldCardNo);
  } else {
    console.log('⚠️ No card_no found in oldImage, skipping REMOVE processing.');
  }
  break;
```

### 2. Enhanced removeUserAttributesFromCard Method
**File:** `src/services/cardMappingService.ts`

**Before:**
```typescript
async removeUserNameFromCard(cardNo: string): Promise<void> {
  if (!cardNo) return;
  const transactions = await this.fetchTransactionsByCreditCardNo(cardNo);
  const removePromises = transactions.Items.map((transaction) =>
    this.repository.removeAttr('Transactions', 'transaction_id', transaction.transaction_id.S, [
      'user_name',  // Only removed user_name
    ]),
  );
  await Promise.all(removePromises);
}
```

**After:**
```typescript
async removeUserAttributesFromCard(cardNo: string): Promise<void> {
  if (!cardNo) return;
  console.log(`🗑️ Removing user attributes from transactions for card_no: ${cardNo}`);
  const transactions = await this.fetchTransactionsByCreditCardNo(cardNo);
  const removePromises = transactions.Items.map((transaction) =>
    this.repository.removeAttr('Transactions', 'transaction_id', transaction.transaction_id.S, [
      'user_name',
      'email',      // Now also removes email
      'company',    // Now also removes company
    ]),
  );
  await Promise.all(removePromises);
  console.log(`✅ Successfully removed user attributes from ${transactions.Items.length} transactions`);
}
```

### 3. Enhanced Logging
**File:** `src/handler.ts`

Added comprehensive logging to track the entire event processing flow:
- Event details logging
- Record processing information
- Success/failure indicators
- Error stack traces

### 4. Increased Lambda Timeout
**File:** `serverless.dev.yaml`

Added 30-second timeout to both stream processing Lambda functions to ensure they have enough time to complete processing.

## Testing the Fix

### 1. Deploy the Changes
```bash
npm run build
serverless deploy --stage dev
```

### 2. Run the Test Script
```bash
# Set your AWS credentials and region
export AWS_REGION=us-east-1
export CREDIT_CARD_MAPPINGS_TABLE=your-table-name

# Run the test
node test-delete-event.js
```

### 3. Check CloudWatch Logs
1. Go to AWS CloudWatch Console
2. Navigate to Log Groups
3. Find the log group for your `processCardMappings` Lambda function
4. Look for logs with the following indicators:
   - 🚀 handleMappingsDynamoDBStream triggered
   - 📝 Processing record: (should show eventName: "REMOVE")
   - 🗑️ Removing user attributes from transactions for card_no: [card_number]
   - ✅ Successfully removed user attributes from [X] transactions
   - ✅ handleMappingsDynamoDBStream completed successfully

## Verification Steps

1. **Check DynamoDB Stream Configuration:**
   - Ensure `StreamViewType: NEW_AND_OLD_IMAGES` is set
   - Verify the stream ARN is correctly referenced in the Lambda event source

2. **Verify Lambda Function:**
   - Check that the function has proper IAM permissions
   - Ensure the timeout is sufficient (30 seconds)
   - Verify environment variables are set correctly

3. **Monitor CloudWatch Metrics:**
   - Check for Lambda invocation errors
   - Monitor DynamoDB stream metrics
   - Look for throttling or timeout issues

## Common Issues and Solutions

### Issue: No logs appearing
**Solution:** Check if the Lambda function is being invoked by looking at CloudWatch metrics and ensuring the stream event source is properly configured.

### Issue: Function timing out
**Solution:** Increase the Lambda timeout or optimize the processing logic.

### Issue: Permission errors
**Solution:** Ensure the Lambda execution role has permissions to:
- Read from the DynamoDB stream
- Write to the Transactions table
- Create CloudWatch log groups

### Issue: Stream not capturing events
**Solution:** Verify that:
- The table has streams enabled
- The stream ARN is correct
- The event source mapping is enabled

## Additional Debugging

If you're still not seeing DELETE events, you can:

1. **Check the DynamoDB Stream directly:**
   ```bash
   aws dynamodbstreams describe-stream --stream-arn your-stream-arn
   ```

2. **Test with AWS CLI:**
   ```bash
   # Create an item
   aws dynamodb put-item --table-name your-table --item '{"mapping_id":{"S":"test"}}'
   
   # Delete the item
   aws dynamodb delete-item --table-name your-table --key '{"mapping_id":{"S":"test"}}'
   ```

3. **Monitor stream records:**
   ```bash
   aws dynamodbstreams get-shard-iterator --stream-arn your-stream-arn --shard-id shard-id --shard-iterator-type LATEST
   ``` 