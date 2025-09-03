use anchor_lang::prelude::*;
use crate::state::{Task, Application, TaskStatus, ApplicationStatus};
use crate::errors::TaskBountyError;
use crate::events::TaskApplication;

#[derive(Accounts)]
#[instruction(task_id: u64)]
pub struct ApplyForTask<'info> {
    #[account(
        seeds = [b"task", task_id.to_le_bytes().as_ref()],
        bump = task.bump
    )]
    pub task: Account<'info, Task>,
    
    #[account(
        init,
        payer = applicant,
        space = 8 + Application::INIT_SPACE,
        seeds = [b"application", task_id.to_le_bytes().as_ref(), applicant.key().as_ref()],
        bump
    )]
    pub application: Account<'info, Application>,
    
    #[account(mut)]
    pub applicant: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

impl<'info> ApplyForTask<'info> {
    pub fn handler(ctx: Context<ApplyForTask>, task_id: u64, proposal: String) -> Result<()> {
        let task = &ctx.accounts.task;
        let application = &mut ctx.accounts.application;
        let current_time = Clock::get()?.unix_timestamp;
        
        // Validations
        require!(task.status == TaskStatus::Open, TaskBountyError::TaskNotOpen);
        require!(task.creator != ctx.accounts.applicant.key(), TaskBountyError::CannotApplyOwnTask);
        require!(proposal.len() <= 300, TaskBountyError::ProposalTooLong);
        require!(current_time < task.deadline, TaskBountyError::DeadlinePassed);

        // Initialize application
        application.task_id = task_id;
        application.applicant = ctx.accounts.applicant.key();
        application.proposal = proposal;
        application.applied_at = current_time;
        application.status = ApplicationStatus::Pending;
        application.bump = ctx.bumps.application;

        emit!(TaskApplication {
            task_id: task.id,
            applicant: application.applicant,
            applied_at: current_time,
        });

        msg!("Application submitted for task: {}", task.id);
        Ok(())
    }
}
