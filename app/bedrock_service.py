import json
from typing import Optional, Dict, Any
from app.models import Decision
from app.config import settings

class BedrockExplanationService:
    """
    AWS Bedrock service for generating human-readable narrative explanations
    of ALREADY COMPUTED deterministic decisions.

    CRITICAL ARCHITECTURE PRINCIPLE:
    Bedrock and AI NEVER determine ELIGIBLE or NOT_ELIGIBLE.
    The RuleFlow RuleEngine is the sole deterministic source of truth.
    Bedrock only converts structured evidence into natural language prose if enabled.
    """

    def __init__(self):
        self.enabled = settings.bedrock.enabled
        self.region = settings.bedrock.region
        self.model_id = settings.bedrock.model_id
        self._client = None

    def _get_client(self):
        if not self._client:
            import boto3
            session_kwargs = {"region_name": self.region}
            if settings.aws.access_key_id and settings.aws.secret_access_key:
                session_kwargs["aws_access_key_id"] = settings.aws.access_key_id
                session_kwargs["aws_secret_access_key"] = settings.aws.secret_access_key
                if settings.aws.session_token:
                    session_kwargs["aws_session_token"] = settings.aws.session_token
            session = boto3.Session(**session_kwargs)
            self._client = session.client("bedrock-runtime")
        return self._client

    def generate_explanation(self, decision: Decision) -> Optional[str]:
        if not self.enabled:
            return None

        prompt = (
            f"You are an AI assistant for RuleFlow, an explainable decision engine. "
            f"Summarize the following deterministic decision into 2 clear sentences.\n\n"
            f"Policy: {decision.policyId}\n"
            f"Case ID: {decision.caseId}\n"
            f"Decision Outcome: {decision.decision}\n"
            f"Passed Rules Count: {decision.passedRules}\n"
            f"Failed Rules Count: {decision.failedRules}\n"
            f"Evidence Items:\n"
        )

        for ev in decision.evidence:
            status_str = "PASSED" if ev.passed else "FAILED"
            prompt += f"- Rule '{ev.ruleName}' ({ev.ruleId}): {status_str} -> Reason: {ev.reason}\n"

        try:
            client = self._get_client()
            body = json.dumps({
                "anthropic_version": "bedrock-2023-05-31",
                "max_tokens": 300,
                "messages": [
                    {"role": "user", "content": prompt}
                ]
            })

            response = client.invoke_model(
                modelId=self.model_id,
                contentType="application/json",
                accept="application/json",
                body=body
            )

            result = json.loads(response["body"].read())
            if "content" in result and len(result["content"]) > 0:
                return result["content"][0].get("text")
            return str(result)
        except Exception as e:
            return f"Failed to generate Bedrock AI summary: {str(e)}"
