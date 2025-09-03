import { PublicKey } from '@solana/web3.js';
import BN from 'bn.js';

export type TaskStatus = 'open' | 'inProgress' | 'completed' | 'disputed' | 'cancelled';
export type ApplicationStatus = 'pending' | 'accepted' | 'rejected';

// ✅ Updated interfaces to match Anchor program exactly
export interface Task {
  id: BN;
  creator: PublicKey;
  title: string;
  description: string;
  bountyAmount: BN;
  deadline: BN;
  status: any; // Anchor enum
  createdAt: BN;
  solver?: PublicKey;
  completedAt?: BN;
  submissionUrl?: string;
  bump: number;
  publicKey: PublicKey; // Added for frontend use
}

export interface Application {
  taskId: BN;
  applicant: PublicKey;
  proposal: string;
  appliedAt: BN;
  status: any; // Anchor enum
  bump: number;
  publicKey: PublicKey; // Added for frontend use
}

export interface Platform {
  admin: PublicKey;
  taskCount: BN;
  feePercentage: number;
  totalVolume: BN;
  bump: number;
}
