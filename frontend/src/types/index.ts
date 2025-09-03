import { PublicKey } from '@solana/web3.js';
import BN from 'bn.js';

export type TaskStatus = 'open' | 'inProgress' | 'completed' | 'disputed' | 'cancelled';
export type ApplicationStatus = 'pending' | 'accepted' | 'rejected';

// These interfaces should match your Anchor account structures
export interface Task {
  id: BN;
  creator: PublicKey;
  title: string;
  description: string;
  bountyAmount: BN;
  deadline: BN;
  status: any; // Enum from Anchor
  createdAt: BN;
  solver?: PublicKey;
  completedAt?: BN;
  submissionUrl?: string;
  bump: number;
  publicKey: PublicKey;
}

export interface Application {
  taskId: BN;
  applicant: PublicKey;
  proposal: string;
  appliedAt: BN;
  status: any; // Enum from Anchor
  bump: number;
  publicKey: PublicKey;
}

export interface Platform {
  admin: PublicKey;
  taskCount: BN;
  feePercentage: number;
  totalVolume: BN;
  bump: number;
}
