from fastapi import APIRouter
from pydantic import BaseModel
import uuid

router = APIRouter()

class DAOProposal(BaseModel):
    title: str
    amount: float
    ward: str
    description: str

@router.post("/propose")
async def create_dao_proposal(proposal: DAOProposal):
    # This simulates pushing to Supabase / Smart Contract queue
    return {
        "id": str(uuid.uuid4()),
        "status": "pending_vote",
        "title": proposal.title,
        "ward": proposal.ward,
        "amount_requested": proposal.amount
    }

@router.post("/vote")
async def vote_dao_proposal(proposal_id: str, address: str, vote_type: str):
    # vote_type: "for" | "against"
    # Gas-free Snapshot simulation
    return {
        "status": "voted",
        "proposal_id": proposal_id,
        "voter": address,
        "vote": vote_type,
        "ipfs_receipt": f"ipfs://QmMock{uuid.uuid4().hex[:10]}"
    }

@router.post("/disburse")
async def execute_disbursement(proposal_id: str):
    # Simulate Polygon transaction
    return {
        "tx_hash": f"0xMockTx{uuid.uuid4().hex}",
        "status": "mined",
        "amount_disbursed": 42000,
        "ledger_entry": "Success"
    }

@router.post("/mint_sbt")
async def mint_volunteer_sbt(address: str, role: str):
    # Simulate ERC-5484 SBT minting
    return {
        "tx_hash": f"0xMockSBT{uuid.uuid4().hex}",
        "token_id": 1,
        "soulbound": True,
        "role": role
    }
