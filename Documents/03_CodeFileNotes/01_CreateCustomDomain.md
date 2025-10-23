Here’s a clean and clear `README.md` file draft for your Route 53 and custom domain setup:

---

# 🛰️ Route 53 + Custom Domain Setup for `apidev.fortecc.com`

This guide outlines how to configure Route 53, GoDaddy, Amplify, and API Gateway to manage subdomains and secure them using custom domains and certificates.

---

## 1️⃣ Create a New Hosted Zone in Route 53

* Create a **hosted zone** for the domain:

  ```
  apidev.fortecc.com
  ```

* This allows you to manage all subdomains like:

  ```
  *.apidev.fortecc.com (e.g., api.receipt.apidev.fortecc.com, receipt.apidev.fortecc.com)
  ```

* After creating the hosted zone, you’ll get a set of **Name Servers (NS)**.

* Go to **GoDaddy DNS settings** for the parent domain `fortecc.com` and update its **Nameserver entries** with the NS values from Route 53.

---

## 2️⃣ Amplify Setup (`receipt.appdev.fortecc.com`)

* In the **AWS Amplify Console**, add a **custom domain**:

  ```
  receipt.appdev.fortecc.com
  ```

* Amplify will **automatically**:

  * Create the necessary A/CNAME records in Route 53.
  * Handle the ACM certificate issuance and validation.

---

## 3️⃣ Backend API Gateway Setup (`api.receipt.apidev.fortecc.com`)

### ✅ Step A: Create ACM Certificate

* Go to **AWS ACM (us-east-1)** and request a public certificate for:

  ```
  api.receipt.apidev.fortecc.com
  ```

* ACM will provide:

  * A CNAME **name** and **value** for DNS validation.

* Go to Route 53 → Hosted Zone `apidev.fortecc.com` and **add a CNAME record** with those details.
* add the subdomain name as the Cname  and value : cname value.

* Wait \~5 minutes for ACM to validate and issue the certificate.

---

### ✅ Step B: Configure `serverless.yml`

Add the following to your `serverless.dev.yaml` under `custom`:

```yaml
custom:
  customDomain:
    domainName: api.receipt.apidev.fortecc.com
    basePath: ''
    stage: ${opt:stage, 'dev'}
    createRoute53Record: true
    certificateName: 'api.receipt.apidev.fortecc.com'
    endpointType: 'regional'

plugins:
  - serverless-offline
  - serverless-domain-manager
```

---

### ✅ Step C: Deploy with Serverless

1. **Create the domain** in API Gateway:

   ```bash
   sls create_domain --config serverless.dev.yaml --stage dev --aws-profile 846365041524_AdministratorAccess
   ```

2. **Deploy the API**:

   ```bash
   sls deploy --config serverless.dev.yaml --stage dev --aws-profile 846365041524_AdministratorAccess
   ```

---

## ✅ Summary

| Component | Subdomain                        | Handled by | Notes                           |
| --------- | -------------------------------- | ---------- | ------------------------------- |
| Amplify   | `receipt.apidev.fortecc.com`     | Amplify    | Automatically updates Route 53  |
| API GW    | `api.receipt.apidev.fortecc.com` | Serverless | Needs ACM + manual domain setup |
