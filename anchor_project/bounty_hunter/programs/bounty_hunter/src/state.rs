use anchor_lang::prelude::*;

#[account]
#[derive(InitSpace)]
pub struct Platform {
    pub admin: Pubkey,           
    pub task_count: u64,         
    pub fee_percentage: u16,     
    pub total_volume: u64,       
    pub bump: u8,                
}

#[account]
#[derive(InitSpace)]
pub struct Task {
    pub id: u64,                          
    pub creator: Pubkey,                  
    #[max_len(100)]
    pub title: String,                    
    #[max_len(500)]
    pub description: String,              
    pub bounty_amount: u64,               
    pub deadline: i64,                    
    pub status: TaskStatus,               
    pub created_at: i64,                  
    pub solver: Option<Pubkey>,           
    pub completed_at: Option<i64>,        
    #[max_len(200)]
    pub submission_url: Option<String>,   
    pub bump: u8,                         
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq, InitSpace)]
pub enum TaskStatus {
    Open,
    InProgress,
    Completed,
    Disputed,
    Cancelled,
}

#[account]
#[derive(InitSpace)]
pub struct Application {
    pub task_id: u64,           
    pub applicant: Pubkey,      
    #[max_len(300)]
    pub proposal: String,       
    pub applied_at: i64,        
    pub status: ApplicationStatus, 
    pub bump: u8,               
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq, InitSpace)]
pub enum ApplicationStatus {
    Pending,
    Accepted,
    Rejected,
}
