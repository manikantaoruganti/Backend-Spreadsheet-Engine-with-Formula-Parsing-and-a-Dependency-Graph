import json
from abc import ABC, abstractmethod
from typing import Dict, List, Optional, Any
from app.models import Policy, Decision, AuditRecord
from app.config import settings

class BasePolicyRepository(ABC):
    @abstractmethod
    def save_policy(self, policy: Policy) -> Policy:
        pass

    @abstractmethod
    def get_policy(self, policy_id: str) -> Optional[Policy]:
        pass

    @abstractmethod
    def list_policies(self) -> List[Policy]:
        pass

    @abstractmethod
    def save_decision(self, decision: Decision) -> Decision:
        pass

    @abstractmethod
    def get_decision(self, decision_id: str) -> Optional[Decision]:
        pass

    @abstractmethod
    def save_audit(self, record: AuditRecord) -> AuditRecord:
        pass

    @abstractmethod
    def get_audit_history(self, policy_id: Optional[str] = None) -> List[AuditRecord]:
        pass


class MemoryPolicyRepository(BasePolicyRepository):
    def __init__(self):
        self.policies: Dict[str, Policy] = {}
        self.decisions: Dict[str, Decision] = {}
        self.audit_records: List[AuditRecord] = []

    def save_policy(self, policy: Policy) -> Policy:
        self.policies[policy.id] = policy
        return policy

    def get_policy(self, policy_id: str) -> Optional[Policy]:
        return self.policies.get(policy_id)

    def list_policies(self) -> List[Policy]:
        return list(self.policies.values())

    def save_decision(self, decision: Decision) -> Decision:
        self.decisions[decision.id] = decision
        return decision

    def get_decision(self, decision_id: str) -> Optional[Decision]:
        return self.decisions.get(decision_id)

    def save_audit(self, record: AuditRecord) -> AuditRecord:
        self.audit_records.append(record)
        return record

    def get_audit_history(self, policy_id: Optional[str] = None) -> List[AuditRecord]:
        if policy_id:
            return [r for r in self.audit_records if r.policyId == policy_id]
        return list(self.audit_records)


class DynamoDBPolicyRepository(BasePolicyRepository):
    """
    AWS DynamoDB implementation of RuleFlow persistence layer using Boto3.
    Table names and regions are dynamically retrieved from settings.
    """
    def __init__(self):
        import boto3

        session_kwargs = {}
        if settings.aws.region:
            session_kwargs["region_name"] = settings.aws.region
        if settings.aws.access_key_id and settings.aws.secret_access_key:
            session_kwargs["aws_access_key_id"] = settings.aws.access_key_id
            session_kwargs["aws_secret_access_key"] = settings.aws.secret_access_key
            if settings.aws.session_token:
                session_kwargs["aws_session_token"] = settings.aws.session_token

        session = boto3.Session(**session_kwargs)
        self.dynamodb = session.resource("dynamodb")

        self.policies_table = self.dynamodb.Table(settings.dynamodb.policies_table)
        self.decisions_table = self.dynamodb.Table(settings.dynamodb.decisions_table)
        self.audit_table = self.dynamodb.Table(settings.dynamodb.audit_table)

    def save_policy(self, policy: Policy) -> Policy:
        item = json.loads(policy.model_dump_json())
        item["id"] = policy.id
        self.policies_table.put_item(Item=item)
        return policy

    def get_policy(self, policy_id: str) -> Optional[Policy]:
        res = self.policies_table.get_item(Key={"id": policy_id})
        item = res.get("Item")
        if not item:
            return None
        return Policy.model_validate(item)

    def list_policies(self) -> List[Policy]:
        res = self.policies_table.scan()
        items = res.get("Items", [])
        return [Policy.model_validate(item) for item in items]

    def save_decision(self, decision: Decision) -> Decision:
        item = json.loads(decision.model_dump_json())
        item["id"] = decision.id
        self.decisions_table.put_item(Item=item)
        return decision

    def get_decision(self, decision_id: str) -> Optional[Decision]:
        res = self.decisions_table.get_item(Key={"id": decision_id})
        item = res.get("Item")
        if not item:
            return None
        return Decision.model_validate(item)

    def save_audit(self, record: AuditRecord) -> AuditRecord:
        item = json.loads(record.model_dump_json())
        item["id"] = record.id
        self.audit_table.put_item(Item=item)
        return record

    def get_audit_history(self, policy_id: Optional[str] = None) -> List[AuditRecord]:
        if policy_id:
            res = self.audit_table.scan(
                FilterExpression="policyId = :p",
                ExpressionAttributeValues={":p": policy_id}
            )
        else:
            res = self.audit_table.scan()
        items = res.get("Items", [])
        return [AuditRecord.model_validate(item) for item in items]


def get_repository() -> BasePolicyRepository:
    """
    Factory function returning the appropriate repository instance based on settings.storage_mode.
    """
    if settings.storage_mode == "dynamodb" or settings.app_env == "aws":
        try:
            return DynamoDBPolicyRepository()
        except Exception as e:
            # Fallback to Memory repository if DynamoDB is unavailable in local env
            if settings.app_env == "local":
                return MemoryPolicyRepository()
            raise e
    return MemoryPolicyRepository()
