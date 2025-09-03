use anchor_lang::prelude::*;

#[error_code]
pub enum TaskBountyError {
    #[msg("Title is too long (max 100 characters)")]
    TitleTooLong,
    #[msg("Description is too long (max 500 characters)")]
    DescriptionTooLong,
    #[msg("Invalid bounty amount")]
    InvalidBounty,
    #[msg("Task is not open")]
    TaskNotOpen,
    #[msg("Cannot apply for your own task")]
    CannotApplyOwnTask,
    #[msg("Not the task creator")]
    NotTaskCreator,
    #[msg("Task is not in progress")]
    TaskNotInProgress,
    #[msg("Not the assigned solver")]
    NotAssignedSolver,
    #[msg("Proposal is too long (max 300 characters)")]
    ProposalTooLong,
    #[msg("Submission URL is too long (max 200 characters)")]
    UrlTooLong,
    #[msg("Task deadline has passed")]
    DeadlinePassed,
    #[msg("Insufficient funds")]
    InsufficientFunds,
    #[msg("Task already has a solver assigned")]
    TaskAlreadyAssigned,
    #[msg("Application not found")]
    ApplicationNotFound,
    #[msg("Unauthorized access")]
    Unauthorized,
}
