use anchor_lang::prelude::*;
use crate::state::Platform;
use crate::events::PlatformInitialized;

#[derive(Accounts)]
pub struct InitializePlatform<'info> {
    #[account(
        init,
        payer = admin,
        space = 8 + Platform::INIT_SPACE,
        seeds = [b"platform"],
        bump
    )]
    pub platform: Account<'info, Platform>,
    
    #[account(mut)]
    pub admin: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

impl<'info> InitializePlatform<'info> {
    pub fn handler(ctx: Context<InitializePlatform>) -> Result<()> {
        let platform = &mut ctx.accounts.platform;
        
        platform.admin = ctx.accounts.admin.key();
        platform.task_count = 0;
        platform.fee_percentage = 250; // 2.5%
        platform.total_volume = 0;
        platform.bump = ctx.bumps.platform;

        emit!(PlatformInitialized {
            admin: platform.admin,
            fee_percentage: platform.fee_percentage,
        });

        msg!("Platform initialized with admin: {}", platform.admin);
        Ok(())
    }
}
