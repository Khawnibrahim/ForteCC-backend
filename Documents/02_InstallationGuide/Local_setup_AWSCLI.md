Here’s the integrated guide with the additional sections for running locally and deploying to AWS:

---

# **AWS CLI Setup & Application Deployment Guide**

---

## 🖥️ **OS-Specific AWS CLI Installation & Configuration**

_(Choose your OS below)_

### 🍎 **macOS**
**Step 1: Install AWS CLI & Serverless**  
```bash
# Install AWS CLI
curl "https://awscli.amazonaws.com/AWSCLIV2.pkg" -o "AWSCLIV2.pkg"
sudo installer -pkg AWSCLIV2.pkg -target /
aws --version  # Verify installation

# Install Serverless globally
npm install -g serverless
```

**Step 2: Get Temporary Credentials**  
1. Go to AWS Console > IAM > Users > **Security credentials**.  
2. Under **CLI credentials (Option 2)**, generate credentials.  
3. Copy:  
   - `aws_access_key_id`  
   - `aws_secret_access_key`  
   - `aws_session_token`  
   - Region (e.g., `us-east-1`)

**Step 3: Configure Profile**  
```bash
aws configure --profile XYZ_AdministratorAccess
```
- Manually edit **`~/.aws/credentials`**:
  ```ini
  [XYZ_AdministratorAccess]
  aws_access_key_id = YOUR_ACCESS_KEY
  aws_secret_access_key = YOUR_SECRET_KEY
  aws_session_token = YOUR_SESSION_TOKEN
  ```
- Edit **`~/.aws/config`**:
  ```ini
  [profile XYZ_AdministratorAccess]
  region = us-east-1
  output = json
  ```

---

### 🪟 **Windows**
**Step 1: Install AWS CLI**  
1. Download [AWSCLIV2.msi](https://awscli.amazonaws.com/AWSCLIV2.msi) and run the installer.  
2. Verify in Command Prompt:  
   ```cmd
   aws --version
   ```

**Step 2: Get Temporary Credentials**  
Same as macOS: Use AWS Console to generate **Option 2 CLI credentials**.

**Step 3: Configure Profile**  
```cmd
aws configure --profile XYZ_AdministratorAccess
```
- Edit **`C:\Users\<YourUsername>\.aws\credentials`** and **`config`** as shown in the macOS section.

---

### 🐧 **Linux**
**Step 1: Install AWS CLI**  
```bash
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install
aws --version
```

**Step 2 & 3**  
Same as macOS for credentials and profile setup.

---

## 🚀 **Running the Application Locally**
1. Install dependencies:  
   ```bash
   npm install
   npm install -g serverless  # If not already installed
   ```
2. Start the local emulator:  
   ```bash
   sls offline start
   ```
   - This simulates AWS Lambda/API Gateway locally.

---

## ☁️ **Deploying to AWS**
1. **Ensure AWS CLI is configured**  
   Use the profile created earlier (e.g., `XYZ_AdministratorAccess`).

2. **Install dependencies** (if not already done):  
   ```bash
   npm install
   npm install -g serverless
   ```

3. **Deploy to an environment**  
**Pre-req** - create a bucket in aws for the serverless to upload file to. the name should be same as the bucketname mentioned in the serverless file :"deploymentBucket".


   - **Production**:  
     ```bash
     sls deploy --config serverless.prod.yaml --stage prod --aws-profile XYZ_AdministratorAccess
     ```
   - **Development**:  
     ```bash
     sls deploy --config serverless.dev.yaml --stage dev --aws-profile XYZ_AdministratorAccess
     ```

   ⚠️ **Note**: Replace the profile name (`XYZ_AdministratorAccess`) with your configured profile.  

---

## 🔍 **Verification**
- Test credentials:  
  ```bash
  aws sts get-caller-identity --profile XYZ_AdministratorAccess
  ```
- If credentials expire, regenerate them in the AWS Console and update `~/.aws/credentials`.

---

## 💡 **Key Tips**
- Use `--aws-profile` in `sls deploy` to specify the AWS CLI profile.  
- Keep `serverless.prod.yaml` and `serverless.dev.yaml` for environment-specific configurations.  
- Temporary credentials typically expire after **1 hour** – refresh as needed.