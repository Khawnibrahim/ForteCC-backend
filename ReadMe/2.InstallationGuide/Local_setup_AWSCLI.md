Here’s a **complete, OS-specific guide** to install AWS CLI, create a profile, and configure it with temporary session token credentials (Option 2 from AWS Console):

---

## 🖥️ **For macOS**

### ✅ Step 1: Install AWS CLI

```bash
curl "https://awscli.amazonaws.com/AWSCLIV2.pkg" -o "AWSCLIV2.pkg"
sudo installer -pkg AWSCLIV2.pkg -target /
```

Confirm:

```bash
aws --version
```

---

### ✅ Step 2: Get Temporary Credentials

Go to AWS Console:

1. Navigate to **Access Console**
2. Scroll to **"CLI credentials (Option 2)"**
3. Click **"Generate CLI credentials"** (if not already generated)
4. Copy:

   * `aws_access_key_id`
   * `aws_secret_access_key`
   * `aws_session_token`
   * Region

---

### ✅ Step 3: Configure the Profile

Run:

```bash
aws configure --profile 846365041524_AdministratorAccess
```

When prompted, enter the `access_key_id`, `secret_access_key`, region, and output format (e.g. `json`).

Now **edit `~/.aws/credentials`**:

```ini
[846365041524_AdministratorAccess]
aws_access_key_id = YOUR_ACCESS_KEY
aws_secret_access_key = YOUR_SECRET_KEY
aws_session_token = YOUR_SESSION_TOKEN
```

And edit `~/.aws/config`:

```ini
[profile 846365041524_AdministratorAccess]
region = us-east-1
output = json
```

---

## 🖥️ **For Windows**

### ✅ Step 1: Install AWS CLI

1. Download: [https://awscli.amazonaws.com/AWSCLIV2.msi](https://awscli.amazonaws.com/AWSCLIV2.msi)
2. Run the installer.
3. Confirm in Command Prompt:

```cmd
aws --version
```

---

### ✅ Step 2: Get Temporary Credentials

Same as macOS:

* Go to **IAM > Users > Security credentials**
* Generate Option 2 CLI credentials
* Copy:

  * Access key
  * Secret key
  * Session token

---

### ✅ Step 3: Configure the Profile

In Command Prompt:

```cmd
aws configure --profile 846365041524_AdministratorAccess
```

Then open the following files:

* `C:\Users\<YourUsername>\.aws\credentials`
* `C:\Users\<YourUsername>\.aws\config`

**credentials**

```ini
[846365041524_AdministratorAccess]
aws_access_key_id = YOUR_ACCESS_KEY
aws_secret_access_key = YOUR_SECRET_KEY
aws_session_token = YOUR_SESSION_TOKEN
```

**config**

```ini
[profile 846365041524_AdministratorAccess]
region = us-east-1
output = json
```

---

## 🖥️ **For Linux**

### ✅ Step 1: Install AWS CLI

```bash
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install
```

Confirm:

```bash
aws --version
```

---

### ✅ Step 2: Get Temporary Credentials

Same steps:

* AWS Console > IAM > Users > Security credentials
* Generate CLI credentials (Option 2)
* Copy access key, secret key, session token, and region

---

### ✅ Step 3: Configure the Profile

```bash
aws configure --profile 846365041524_AdministratorAccess
```

Then manually edit:

**`~/.aws/credentials`**

```ini
[846365041524_AdministratorAccess]
aws_access_key_id = YOUR_ACCESS_KEY
aws_secret_access_key = YOUR_SECRET_KEY
aws_session_token = YOUR_SESSION_TOKEN
```

**`~/.aws/config`**

```ini
[profile 846365041524_AdministratorAccess]
region = us-east-1
output = json
```

---

### ✅ Step 4: Test

Run:

```bash
aws sts get-caller-identity --profile 846365041524_AdministratorAccess
```

If the session expires, regenerate from the AWS Console and update the values.

---

Would you like a script to auto-generate the files from a JSON block copied from Option 2?
