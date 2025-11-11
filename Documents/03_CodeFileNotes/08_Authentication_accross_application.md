# Authentication Across Applications

**Application Name on Azure:** Forte Application Authentication  
**AppId:** `cd6a5fe9-8c51-4cb8-8bbe-f9c24fb1c4d1`

---

## How a User/Group is Added to a Role

1. Go to: **Azure AD → MS Entra ID → Enterprise Applications → [Your App Name]/Accounting Application**
2. In the left panel, click **Users and groups**.
3. Click **+ Add user/group**.
4. Under **Users**, choose the user or group.
5. Under **Select Role**, pick the role (e.g., Admin or User).
6. Click **Assign**.

---

## User Roles

### Receipt App
- **AdminAccountingApp**: Admin role for the Receipt Capture App; users who will review employee receipts.  
- **EmployeeAccountingApp**: Users that will upload receipts for their transactions.

### Forms App
- **GlobalAdminFormsApp**: IT department users who have access to all forms.  
- **UserFormsApp**: Users who will submit forms on a daily basis. Access permissions (read/write) are stored in the DynamoDB table with job IDs.  
- **AdminFeedbackFormsApp**: Local admin for managing the Feedback form.  
- **AdminQualityFormsApp**: Local admin for managing the Quality form.  
- **AdminSurveyFormsApp**: Local admin for managing Survey forms.

### Customer Registration
- **AdminCustomerRegistrationApp**: Admins who review data submitted by third-party vendors for bids, etc.
