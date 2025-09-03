use anchor_lang::prelude::*;

declare_id!("EcgNvHsBnoLN4nMF3MrYx36s8rUxMZwicuSe5o9x5ZXU");

#[program]
pub mod bounty_hunter {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        msg!("Greetings from: {:?}", ctx.program_id);
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
