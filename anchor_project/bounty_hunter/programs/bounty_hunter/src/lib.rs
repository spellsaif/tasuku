use anchor_lang::prelude::*;

pub mod instructions;
pub mod state;
pub mod errors;
pub mod events;

use instructions::*;

declare_id!("EcgNvHsBnoLN4nMF3MrYx36s8rUxMZwicuSe5o9x5ZXU");

#[program]
pub mod bounty_hunter {
    use super::*;

    pub fn initialize_platform(ctx: Context<InitializePlatform>) -> Result<()> {
        InitializePlatform::handler(ctx)
    }

    pub fn create_task(
        ctx: Context<CreateTask>,
        title: String,
        description: String,
        bounty_amount: u64,
        deadline: i64,
    ) -> Result<()> {
        CreateTask::handler(ctx, title, description, bounty_amount, deadline)
    }

    pub fn apply_for_task(ctx: Context<ApplyForTask>, task_id: u64, proposal: String) -> Result<()> {
        ApplyForTask::handler(ctx, task_id, proposal)
    }

    pub fn select_solver(ctx: Context<SelectSolver>) -> Result<()> {
        SelectSolver::handler(ctx)
    }

    pub fn complete_task(ctx: Context<CompleteTask>, submission_url: String) -> Result<()> {
        CompleteTask::handler(ctx, submission_url)
    }
}