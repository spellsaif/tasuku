use anchor_lang::prelude::*;
use crate::state::{Task, Application, TaskStatus, ApplicationStatus};
use crate::errors::TaskBountyError;
use crate::events::SolverSelected;

#[derive(Accounts)]
pub struct SelectSolver<'info> {
    #[account(
        mut,
        seeds = [b"task", task.id.to_le_bytes().as_ref()],
        bump = task.bump
    )]
    pub task: Account<'info, Task>,
    
    #[account(
        mut,
        seeds = [b"application", task.id.to_le_bytes().as_ref(), solver.key().as_ref()],
        bump = application.bump
    )]
    pub application: Account<'info, Application>,
    
    pub creator: Signer<'info>,
    
    /// CHECK: This account is verified through the application PDA seeds
    pub solver: AccountInfo<'info>,
}

impl<'info> SelectSolver<'info> {
    pub fn handler(ctx: Context<SelectSolver>) -> Result<()> {
        let task = &mut ctx.accounts.task;
        let application = &mut ctx.accounts.application;
        let current_time = Clock::get()?.unix_timestamp;
        
        // Validations
        require!(task.creator == ctx.accounts.creator.key(), TaskBountyError::NotTaskCreator);
        require!(task.status == TaskStatus::Open, TaskBountyError::TaskNotOpen);
        require!(application.task_id == task.id, TaskBountyError::ApplicationNotFound);
        require!(application.applicant == ctx.accounts.solver.key(), TaskBountyError::ApplicationNotFound);

        // Update task
        task.solver = Some(ctx.accounts.solver.key());
        task.status = TaskStatus::InProgress;

        // Update application
        application.status = ApplicationStatus::Accepted;

        emit!(SolverSelected {
            task_id: task.id,
            solver: ctx.accounts.solver.key(),
            selected_at: current_time,
        });

        msg!("Solver selected for task: {}", task.id);
        Ok(())
    }
}
