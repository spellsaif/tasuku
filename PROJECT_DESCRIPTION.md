# Project Description
**Deployed Frontend URL:** [https://frontend-ten-murex-48.vercel.app/]
**Solana Program ID:** EcgNvHsBnoLN4nMF3MrYx36s8rUxMZwicuSe5o9x5ZXU

## Project Overview

### Description
A decentralized task marketplace built on Solana where users can create bounty tasks and freelancers can apply to complete them. Task creators escrow WSOL tokens as payment, which are automatically released to solvers upon task completion. The platform uses Program Derived Addresses (PDAs) to manage tasks, applications, and escrow accounts, ensuring secure and trustless transactions between parties.

### Key Features
- **Create Tasks**: Post tasks with descriptions, deadlines, and WSOL bounty amounts
- **Apply for Tasks**: Submit proposals to work on available tasks
- **Select Solvers**: Task creators can choose from applicants
- **Complete Tasks**: Solvers submit work and claim escrowed bounties
- **Automatic Escrow**: WSOL tokens are held securely until task completion
- **Platform Fees**: 2.5% fee taken on successful task completion

### How to Use the dApp
1. **Connect Wallet** - Connect your Solana wallet (Phantom, Solflare, etc.)
2. **Create Task** - Click "Create Task", fill details, set bounty amount and deadline
3. **Fund Escrow** - WSOL is automatically escrowed when creating tasks
4. **Review Applications** - Browse proposals from interested solvers
5. **Select Solver** - Choose the best applicant for your task
6. **Complete & Claim** - Solver submits work, bounty is released automatically

## Program Architecture

The BountyHunter dApp uses a multi-account architecture with separate account types for platforms, tasks, applications, and token escrows. The program leverages PDAs extensively to create deterministic accounts and ensure proper access control between different user roles.

### PDA Usage
The program uses Program Derived Addresses to create secure, deterministic accounts for all major entities.

**PDAs Used:**
- **Platform PDA**: Derived from seeds `["platform"]` - stores global platform configuration and task counter
- **Task PDA**: Derived from seeds `["task", task_id_bytes]` - unique task accounts with creator, bounty, and status
- **Escrow PDA**: Derived from seeds `["escrow", task_id_bytes]` - WSOL token accounts holding escrowed bounties
- **Application PDA**: Derived from seeds `["application", task_id_bytes, applicant_pubkey]` - solver applications and proposals

### Program Instructions
**Instructions Implemented:**
- **Initialize Platform**: Sets up the global platform configuration (admin only)
- **Create Task**: Creates new task with escrow, transfers WSOL bounty to escrow account
- **Apply Task**: Allows users to submit applications with proposals for tasks
- **Select Solver**: Task creator chooses an applicant, updates task status to InProgress
- **Complete Task**: Solver submits work URL, releases escrowed WSOL minus platform fee

### Account Structure

```rs
#[account]
pub struct Platform {
pub admin: Pubkey, // Platform administrator
pub task_count: u64, // Total tasks created (used for PDA derivation)
pub fee_percentage: u16, // Platform fee percentage (250 = 2.5%)
pub total_volume: u64, // Total WSOL volume processed
pub bump: u8, // PDA bump seed
}

#[account]
pub struct Task {
pub id: u64, // Unique task identifier
pub creator: Pubkey, // Task creator's wallet
pub title: String, // Task title (max 100 chars)
pub description: String, // Task description (max 500 chars)
pub bounty_amount: u64, // Bounty in WSOL lamports
pub deadline: i64, // Unix timestamp deadline
pub status: TaskStatus, // Current task status enum
pub created_at: i64, // Creation timestamp
pub solver: Option<Pubkey>, // Selected solver (if any)
pub completed_at: Option<i64>, // Completion timestamp
pub submission_url: Option<String>, // Solver's submission URL
pub bump: u8, // PDA bump seed
}

#[account]
pub struct Application {
pub task_id: u64, // Reference to task
pub applicant: Pubkey, // Applicant's wallet
pub proposal: String, // Application proposal text
pub applied_at: i64, // Application timestamp
pub status: ApplicationStatus, // Application status enum
pub bump: u8, // PDA bump seed
}
```


## Testing

### Test Coverage
Comprehensive test suite covering all instructions with both successful operations and error conditions to ensure program security and proper token handling.

**Happy Path Tests:**
- **Initialize Platform**: Successfully creates platform configuration with correct admin
- **Create Task**: Creates task account, escrow account, and transfers WSOL bounty
- **Apply Task**: Successfully submits application with proposal text
- **Select Solver**: Task creator chooses applicant, updates task status
- **Complete Task**: Releases WSOL to solver minus platform fee

**Unhappy Path Tests:**
- **Unauthorized Platform Init**: Fails when non-admin tries to initialize platform
- **Invalid Task Creation**: Fails with invalid deadline, empty title, or insufficient WSOL
- **Duplicate Applications**: Fails when user applies twice to same task
- **Unauthorized Solver Selection**: Fails when non-creator tries to select solver
- **Invalid Task Completion**: Fails when non-solver tries to complete task
- **Insufficient Escrow**: Fails when escrow account has insufficient WSOL balance

### Running Tests
```bash
yarn install    # install dependencies
anchor test     # run tests
```


### Additional Notes for Evaluators
Give me some more days, I will make this project in Pinocchio!