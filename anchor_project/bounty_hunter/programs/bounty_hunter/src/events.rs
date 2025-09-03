use anchor_lang::prelude::*;

#[event]
pub struct PlatformInitialized {
    pub admin: Pubkey,
    pub fee_percentage: u16,
}

#[event]
pub struct TaskCreated {
    pub task_id: u64,
    pub creator: Pubkey,
    pub bounty_amount: u64,
    pub title: String,
    pub deadline: i64,
}

#[event]
pub struct TaskApplication {
    pub task_id: u64,
    pub applicant: Pubkey,
    pub applied_at: i64,
}

#[event]
pub struct SolverSelected {
    pub task_id: u64,
    pub solver: Pubkey,
    pub selected_at: i64,
}

#[event]
pub struct TaskCompleted {
    pub task_id: u64,
    pub solver: Pubkey,
    pub amount_paid: u64,
    pub platform_fee: u64,
    pub completed_at: i64,
}
