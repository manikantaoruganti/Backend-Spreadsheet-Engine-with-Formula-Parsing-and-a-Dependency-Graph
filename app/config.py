import os
from typing import Optional, Dict, Any
from pydantic import BaseModel, Field

class AWSConfig(BaseModel):
    region: Optional[str] = None
    access_key_id: Optional[str] = None
    secret_access_key: Optional[str] = None
    session_token: Optional[str] = None

class DynamoDBConfig(BaseModel):
    policies_table: Optional[str] = None
    rules_table: Optional[str] = None
    cases_table: Optional[str] = None
    decisions_table: Optional[str] = None
    audit_table: Optional[str] = None

class BedrockConfig(BaseModel):
    enabled: bool = False
    region: Optional[str] = None
    model_id: Optional[str] = None

class APIConfig(BaseModel):
    base_url: str = "http://localhost:8000"
    frontend_url: str = "http://localhost:3000"

class Settings(BaseModel):
    app_env: str = "local"  # 'local' or 'aws'
    storage_mode: str = "memory"  # 'memory' or 'dynamodb'
    aws: AWSConfig = Field(default_factory=AWSConfig)
    dynamodb: DynamoDBConfig = Field(default_factory=DynamoDBConfig)
    bedrock: BedrockConfig = Field(default_factory=BedrockConfig)
    api: APIConfig = Field(default_factory=APIConfig)

    @classmethod
    def load_from_env(cls) -> "Settings":
        app_env = os.getenv("APP_ENV", "local").lower()
        storage_mode = os.getenv("STORAGE_MODE", "dynamodb" if app_env == "aws" else "memory").lower()

        aws_cfg = AWSConfig(
            region=os.getenv("AWS_REGION") or os.getenv("AWS_DEFAULT_REGION"),
            access_key_id=os.getenv("AWS_ACCESS_KEY_ID"),
            secret_access_key=os.getenv("AWS_SECRET_ACCESS_KEY"),
            session_token=os.getenv("AWS_SESSION_TOKEN"),
        )

        dynamo_cfg = DynamoDBConfig(
            policies_table=os.getenv("DYNAMODB_POLICIES_TABLE", "ruleflow-policies"),
            rules_table=os.getenv("DYNAMODB_RULES_TABLE", "ruleflow-rules"),
            cases_table=os.getenv("DYNAMODB_CASES_TABLE", "ruleflow-cases"),
            decisions_table=os.getenv("DYNAMODB_DECISIONS_TABLE", "ruleflow-decisions"),
            audit_table=os.getenv("DYNAMODB_AUDIT_TABLE", "ruleflow-audit"),
        )

        ai_enabled = os.getenv("AI_EXPLANATION_ENABLED", "false").lower() in ("true", "1", "yes")
        bedrock_cfg = BedrockConfig(
            enabled=ai_enabled,
            region=os.getenv("BEDROCK_REGION") or aws_cfg.region or "us-east-1",
            model_id=os.getenv("BEDROCK_MODEL_ID", "anthropic.claude-3-haiku-20240307-v1:0"),
        )

        api_cfg = APIConfig(
            base_url=os.getenv("API_BASE_URL", "http://localhost:8000"),
            frontend_url=os.getenv("FRONTEND_API_URL", os.getenv("VITE_API_BASE_URL", "http://localhost:3000")),
        )

        settings = cls(
            app_env=app_env,
            storage_mode=storage_mode,
            aws=aws_cfg,
            dynamodb=dynamo_cfg,
            bedrock=bedrock_cfg,
            api=api_cfg,
        )

        settings.validate_config()
        return settings

    def validate_config(self):
        """
        Validates environment configuration and raises clear errors if required parameters are missing.
        """
        if self.app_env == "aws" or self.storage_mode == "dynamodb":
            if not self.aws.region:
                raise ValueError("Missing required configuration: AWS_REGION")
            if not self.dynamodb.policies_table:
                raise ValueError("Missing required configuration: DYNAMODB_POLICIES_TABLE")
            if not self.dynamodb.decisions_table:
                raise ValueError("Missing required configuration: DYNAMODB_DECISIONS_TABLE")
            if not self.dynamodb.audit_table:
                raise ValueError("Missing required configuration: DYNAMODB_AUDIT_TABLE")

        if self.bedrock.enabled:
            if not self.bedrock.region:
                raise ValueError("Missing required configuration: BEDROCK_REGION")
            if not self.bedrock.model_id:
                raise ValueError("Missing required configuration: BEDROCK_MODEL_ID")

    def get_sanitized(self) -> Dict[str, Any]:
        """
        Returns a safe dictionary representation masking all sensitive AWS keys.
        """
        data = self.model_dump()
        if data.get("aws"):
            if data["aws"].get("access_key_id"):
                data["aws"]["access_key_id"] = "***MASKED***"
            if data["aws"].get("secret_access_key"):
                data["aws"]["secret_access_key"] = "***MASKED***"
            if data["aws"].get("session_token"):
                data["aws"]["session_token"] = "***MASKED***"
        return data

# Singleton global settings instance
settings = Settings.load_from_env()
