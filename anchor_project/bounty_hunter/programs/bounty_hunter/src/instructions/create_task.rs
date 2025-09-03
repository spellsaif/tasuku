use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer, Mint};
use crate::state::{Platform, Task, TaskStatus};
use crate::errors::TaskBountyError;
use crate::events::TaskCreated;

#[derive(Accounts)]
pub struct CreateTask<'info> {
    #[account(
        init,
        payer = creator,
        space = 8 + Task::INIT_SPACE,
        seeds = [b"task", platform.task_count.to_le_bytes().as_ref()],
        bump
    )]
    pub task: Account<'info, Task>,
    
    #[account(
        mut,
        seeds = [b"platform"],
        bump = platform.bump
    )]
    pub platform: Account<'info, Platform>,
    
    #[account(
        init,
        payer = creator,
        token::mint = mint,
        token::authority = escrow_account,
        seeds = [b"escrow", platform.task_count.to_le_bytes().as_ref()],
        bump
    )]
    pub escrow_account: Account<'info, TokenAccount>,
    
    #[account(
        mut,
        token::mint = mint,
        token::authority = creator
    )]
    pub creator_token_account: Account<'info, TokenAccount>,
    
    pub mint: Account<'info, Mint>,
    
    #[account(mut)]
    pub creator: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

impl<'info> CreateTask<'info> {
    pub fn handler(
        ctx: Context<CreateTask>,
        title: String,
        description: String,
        bounty_amount: u64,
        deadline: i64,
    ) -> Result<()> {
        let task = &mut ctx.accounts.task;
        let platform = &mut ctx.accounts.platform;
        let current_time = Clock::get()?.unix_timestamp;
        
        // Validations
        require!(title.len() <= 100, TaskBountyError::TitleTooLong);
        require!(description.len() <= 500, TaskBountyError::DescriptionTooLong);
        require!(bounty_amount > 0, TaskBountyError::InvalidBounty);
        require!(deadline > current_time, TaskBountyError::DeadlinePassed);

        // Initialize task
        task.id = platform.task_count;
        task.creator = ctx.accounts.creator.key();
        task.title = title.clone();
        task.description = description;
        task.bounty_amount = bounty_amount;
        task.deadline = deadline;
        task.status = TaskStatus::Open;
        task.created_at = current_time;
        task.solver = None;
        task.completed_at = None;
        task.submission_url = None;
        task.bump = ctx.bumps.task;

        // Update platform
        platform.task_count += 1;

        // Transfer bounty to escrow
        let cpi_accounts = Transfer {
            from: ctx.accounts.creator_token_account.to_account_info(),
            to: ctx.accounts.escrow_account.to_account_info(),
            authority: ctx.accounts.creator.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
        
        token::transfer(cpi_ctx, bounty_amount)?;

        emit!(TaskCreated {
            task_id: task.id,
            creator: task.creator,
            bounty_amount,
            title: title,
            deadline,
        });

        msg!("Task created with ID: {}", task.id);
        Ok(())
    }
}
