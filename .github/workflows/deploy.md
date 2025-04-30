```yaml
# 📦 GitHub Action to Deploy a Serverless Application to AWS Lambda

name: Deploy to AWS Lambda

# 🛎️ Trigger the workflow when there is a push to the 'main' branch
on:
  push:
    branches: [main]

# 🔒 Permissions required by this workflow
permissions:
  id-token: write  # Allow GitHub to generate a token to assume AWS role (OIDC authentication)
  contents: read   # Read access to repository contents

jobs:
  deploy:
    runs-on: ubuntu-latest  # 🖥️ Use latest Ubuntu VM for running the job
    steps:
      # Step 1️⃣ - Checkout the source code from the repository
      - uses: actions/checkout@v3

      # Step 2️⃣ - Configure AWS credentials using OIDC (no need for long-lived AWS keys)
      - name: Configure AWS Credentials
        uses: aws-actions/configure-aws-credentials@v1
        with:
          role-to-assume: arn:aws:iam::846365041524:role/github-actions-role  # IAM Role for GitHub Actions
          role-session-name: samplerolesession  # Session name for assuming the role
          aws-region: us-east-1  # AWS region where Lambda functions are deployed

      # Step 3️⃣ - Set up Node.js environment
      - name: Set up Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'  # Use Node.js version 18

      # Step 4️⃣ - Install the Serverless Framework globally
      - name: Install Serverless
        run: npm install -g serverless

      # Step 5️⃣ - Install project dependencies (from package.json)
      - name: Install Dependencies
        run: npm install

      # Step 6️⃣ - Build the project (example: if using TypeScript)
      - name: Build the TypeScript project
        run: npm run build

      # Step 7️⃣ - Deploy the project to AWS using the Serverless Framework
      - name: Deploy to AWS
        uses: serverless/github-action@v3.2
        with:
          args: deploy  # This is equivalent to running 'serverless deploy'

```