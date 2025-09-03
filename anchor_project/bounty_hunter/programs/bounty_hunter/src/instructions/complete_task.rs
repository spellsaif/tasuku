use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer, Mint};
use crate::state::{Platform, Task, TaskStatus};
use crate::errors::TaskBountyError;
use crate::events::TaskCompleted;

#[derive(Accounts)]
pub struct CompleteTask<'info> {
    #[account(
        mut,
        seeds = [b"task", task.id.to_le_bytes().as_ref()],
        bump = task.bump
    )]
    pub task: Account<'info, Task>,
    
    #[account(
        mut,
        seeds = [b"platform"],
        bump = platform.bump
    )]
    pub platform: Account<'info, Platform>,
    
    #[account(
        mut,
        seeds = [b"escrow", task.id.to_le_bytes().as_ref()],
        bump
    )]
    pub escrow_account: Account<'info, TokenAccount>,
    
    #[account(
        mut,
        token::mint = mint,
        token::authority = solver
    )]
    pub solver_token_account: Account<'info, TokenAccount>,
    
    #[account(
        mut,
        token::mint = mint,
        token::authority = platform.admin
    )]
    pub platform_fee_account: Account<'info, TokenAccount>,
    
    pub mint: Account<'info, Mint>,
    
    pub solver: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
}

impl<'info> CompleteTask<'info> {
    pub fn handler(ctx: Context<CompleteTask>, submission_url: String) -> Result<()> {
        let task = &mut ctx.accounts.task;
        let platform = &mut ctx.accounts.platform;
        let current_time = Clock::get()?.unix_timestamp;
        
        // Validations
        require!(task.solver == Some(ctx.accounts.solver.key()), TaskBountyError::NotAssignedSolver);
        require!(task.status == TaskStatus::InProgress, TaskBountyError::TaskNotInProgress);
        require!(submission_url.len() <= 200, TaskBountyError::UrlTooLong);

        // Update task
        task.status = TaskStatus::Completed;
        task.completed_at = Some(current_time);
        task.submission_url = Some(submission_url);

        // Calculate payments
        let platform_fee = (task.bounty_amount * platform.fee_percentage as u64) / 10000;
        let solver_payment = task.bounty_amount - platform_fee;

        // Update platform volume
        platform.total_volume += task.bounty_amount;

        // Transfer to solver
        let task_id_bytes = task.id.to_le_bytes();
        let seeds = &[
            b"escrow".as_ref(),
            &task_id_bytes,
            &[ctx.bumps.escrow_account],
        ];
        let signer = &[&seeds[..]];

        let cpi_accounts = Transfer {
            from: ctx.accounts.escrow_account.to_account_info(),
            to: ctx.accounts.solver_token_account.to_account_info(),
            authority: ctx.accounts.escrow_account.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new_with_signer(cpi_program, cpi_accounts, signer);
        
        token::transfer(cpi_ctx, solver_payment)?;

        // Transfer fee to platform if fee > 0
        if platform_fee > 0 {
            let cpi_accounts = Transfer {
                from: ctx.accounts.escrow_account.to_account_info(),
                to: ctx.accounts.platform_fee_account.to_account_info(),
                authority: ctx.accounts.escrow_account.to_account_info(),
            };
            let cpi_program = ctx.accounts.token_program.to_account_info();
            let cpi_ctx = CpiContext::new_with_signer(cpi_program, cpi_accounts, signer);
            
            token::transfer(cpi_ctx, platform_fee)?;
        }

        emit!(TaskCompleted {
            task_id: task.id,
            solver: ctx.accounts.solver.key(),
            amount_paid: solver_payment,
            platform_fee,
            completed_at: current_time,
        });

        msg!("Task completed: {}, Payment: {} lamports", task.id, solver_payment);
        Ok(())
    }
}
