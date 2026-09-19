# RuleFlow AWS Deployment Reference & Manual Checklist

> [!NOTE]
> **Status**: NOT DEPLOYED — MANUAL STEP REQUIRED.
> The RuleFlow repository is completely configuration-flexible and ready for manual deployment to your AWS account.

---

## 1. Lambda Entrypoint & Environment Specifications

- **Handler Path**: `app.main.handler` (Uses Mangum ASGI adapter for FastAPI)
- **Expected Python Runtime**: `Python 3.10` or `Python 3.11`
- **Package Zip Structure**:
  Include `app/` directory and installed dependencies from `requirements.txt`:
  ```
  fastapi
  uvicorn
  pydantic
  pydantic-settings
  boto3
  mangum
  ```

---

## 2. API Gateway Endpoint Mapping

| HTTP Method | API Gateway Route Path | FastAPI Function Target |
| :--- | :--- | :--- |
| `GET` | `/health` | Health Check Telemetry |
| `GET` | `/api/config` | Safe Engine Settings (Masked Credentials) |
| `POST` | `/api/policies` | Create Policy |
| `GET` | `/api/policies` | List Policies |
| `GET` | `/api/policies/{policyId}` | Get Policy Details |
| `POST` | `/api/policies/{policyId}/rules` | Create Rule in Policy |
| `PUT` | `/api/rules/{ruleId}` | Update Rule |
| `DELETE` | `/api/rules/{ruleId}` | Delete Rule |
| `POST` | `/api/policies/{policyId}/evaluate` | Evaluate Case against Policy |
| `GET` | `/api/decisions/{decisionId}` | Get Decision Details |
| `GET` | `/api/decisions/{decisionId}/explanation` | Get Decision Explanation |
| `GET` | `/api/policies/{policyId}/graph` | Get Policy Dependency Graph |
| `POST` | `/api/policies/{policyId}/simulate` | Run Policy Simulation |
| `GET` | `/api/audit` | Get Decision/Audit History |

---

## 3. Concise Manual Deployment Sequence

### STEP 1: Create DynamoDB Tables
Create 5 DynamoDB tables in your AWS Region (billing mode: On-Demand / Pay-Per-Request):
1. `ruleflow-policies` (Partition Key: `id` String)
2. `ruleflow-decisions` (Partition Key: `id` String)
3. `ruleflow-audit` (Partition Key: `id` String)
4. `ruleflow-rules` (Partition Key: `id` String)
5. `ruleflow-cases` (Partition Key: `id` String)

*(Status: NOT DEPLOYED — MANUAL STEP REQUIRED)*

### STEP 2: Create IAM Role for Lambda
Create an IAM Role for AWS Lambda with the custom policy provided in `aws/iam_policy_template.json`.

*(Status: NOT DEPLOYED — MANUAL STEP REQUIRED)*

### STEP 3: Configure Lambda Environment Variables
In the AWS Lambda console, set the following environment variables:
```env
APP_ENV=aws
STORAGE_MODE=dynamodb
AWS_REGION=<YOUR_AWS_REGION>
DYNAMODB_POLICIES_TABLE=ruleflow-policies
DYNAMODB_RULES_TABLE=ruleflow-rules
DYNAMODB_CASES_TABLE=ruleflow-cases
DYNAMODB_DECISIONS_TABLE=ruleflow-decisions
DYNAMODB_AUDIT_TABLE=ruleflow-audit
FRONTEND_URL=<YOUR_FRONTEND_URL>
AI_EXPLANATION_ENABLED=false
```

*(Status: NOT DEPLOYED — MANUAL STEP REQUIRED)*

### STEP 4: Package & Deploy FastAPI + Mangum
Zip `app/` and dependencies (`pip install -t . -r requirements.txt`), upload to Lambda, and set handler to `app.main.handler`.

*(Status: NOT DEPLOYED — MANUAL STEP REQUIRED)*

### STEP 5: Create & Configure API Gateway
Create an HTTP API Gateway with a `{proxy+}` greedy route pointing to your Lambda function.

*(Status: NOT DEPLOYED — MANUAL STEP REQUIRED)*

### STEP 6: Copy Deployed API Gateway URL
Retrieve your deployed API Gateway endpoint URL (e.g., `https://abcdef123.execute-api.us-east-1.amazonaws.com`).

*(Status: NOT DEPLOYED — MANUAL STEP REQUIRED)*

### STEP 7: Configure Frontend Environment Variable
In `frontend/.env.production` or environment settings, set:
```env
VITE_API_BASE_URL=<API_GATEWAY_URL>
```

*(Status: NOT DEPLOYED — MANUAL STEP REQUIRED)*

### STEP 8: Build & Deploy Frontend
Build the frontend SPA:
```bash
cd frontend
npm run build
```
Deploy the static output directory (`frontend/dist/`) to AWS S3 + CloudFront, Vercel, or Netlify.

*(Status: NOT DEPLOYED — MANUAL STEP REQUIRED)*

### STEP 9: Open Deployed Application
Open your frontend URL in the browser and verify `/health` connection.

*(Status: NOT DEPLOYED — MANUAL STEP REQUIRED)*

### STEP 10: Run End-to-End Decision Verification
1. Create Policy
2. Add Rules (`annualIncome <= 250000`, `cgpa >= 7.5`, `attendance >= 75`, `backlogs == 0`)
3. Evaluate Case (`STU-1001`)
4. View Decision (`ELIGIBLE` / `NOT_ELIGIBLE`)
5. View Structured Evidence Explanation
6. View Policy Dependency Graph
7. Run Policy Simulation
8. Inspect System Audit Trail

*(Status: NOT DEPLOYED — MANUAL STEP REQUIRED)*
