"use client";

import { useCallback, useEffect, useState } from 'react';
import { useAnchorProgram, getPlatformPDA } from '@/lib/anchor';
import { PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { useWallet } from '@solana/wallet-adapter-react';
import { Program } from '@coral-xyz/anchor';
import BN from 'bn.js';
import bs58 from 'bs58';

// ✅ Import your generated Anchor types (if available)
// import type { BountyHunter } from '@/types/bounty_hunter';

// ✅ Define interfaces that match your Anchor program accounts
interface Task {
  id: BN;
  creator: PublicKey;
  title: string;
  description: string;
  bountyAmount: BN;
  deadline: BN;
  status: any;
  createdAt: BN;
  solver?: PublicKey;
  completedAt?: BN;
  submissionUrl?: string;
  bump: number;
  publicKey: PublicKey;
}

interface Application {
  taskId: BN;
  applicant: PublicKey;
  proposal: string;
  appliedAt: BN;
  status: any;
  bump: number;
  publicKey: PublicKey;
}

interface Platform {
  admin: PublicKey;
  taskCount: BN;
  feePercentage: number;
  totalVolume: BN;
  bump: number;
}

type TaskStatus = 'open' | 'inProgress' | 'completed' | 'disputed' | 'cancelled';
type ApplicationStatus = 'pending' | 'accepted' | 'rejected';

export const useBountyProgram = () => {
  // ✅ Cast program to any to avoid TypeScript issues temporarily
  const program = useAnchorProgram() as any;
  const { publicKey } = useWallet();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [loading, setLoading] = useState(false);

  // Fetch all tasks
  const fetchTasks = useCallback(async () => {
    if (!program) return;
    
    try {
      setLoading(true);
      // ✅ Fixed: Use program.account.task.all() with proper error handling
      const taskAccounts = await program.account.task.all();
      
      const formattedTasks: Task[] = taskAccounts.map((account: any) => ({
        ...account.account,
        publicKey: account.publicKey,
      }));

      setTasks(formattedTasks.sort((a, b) => b.createdAt.toNumber() - a.createdAt.toNumber()));
    } catch (error) {
      console.error('Error fetching tasks:', error);
      setTasks([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  }, [program]);

  // Fetch platform info
  const fetchPlatform = useCallback(async () => {
    if (!program) return;
    
    try {
      const [platformPda] = getPlatformPDA();
      // ✅ Fixed: Use program.account.platform.fetch()
      const platformAccount = await program.account.platform.fetch(platformPda);
      setPlatform(platformAccount);
    } catch (error) {
      console.error('Error fetching platform:', error);
      setPlatform(null); // Set null on error
    }
  }, [program]);

  // Fetch applications for a task
  const fetchApplications = useCallback(async (taskId: number): Promise<Application[]> => {
    if (!program) return [];
    
    try {
      // ✅ Fixed: Use program.account.application.all() with proper filtering
      const applications = await program.account.application.all([
        {
          memcmp: {
            offset: 8, // Skip discriminator
            bytes: bs58.encode(new BN(taskId).toArrayLike(Buffer, 'le', 8)),
          }
        }
      ]);

      return applications.map((account: any) => ({
        ...account.account,
        publicKey: account.publicKey,
      }));
    } catch (error) {
      console.error('Error fetching applications:', error);
      return [];
    }
  }, [program]);

  // ✅ Helper functions with proper typing
  const formatSOL = useCallback((lamports: BN | { toNumber: () => number }) => {
    const amount = lamports instanceof BN ? lamports.toNumber() : lamports.toNumber();
    return (amount / LAMPORTS_PER_SOL).toFixed(4);
  }, []);

  const formatAddress = useCallback((address: PublicKey, length = 4) => {
    const str = address.toString();
    return `${str.slice(0, length)}...${str.slice(-length)}`;
  }, []);

  const getTaskStatus = useCallback((status: any): TaskStatus => {
    if (!status) return 'open';
    if (status.open) return 'open';
    if (status.inProgress) return 'inProgress';
    if (status.completed) return 'completed';
    if (status.disputed) return 'disputed';
    if (status.cancelled) return 'cancelled';
    return 'open';
  }, []);

  const getApplicationStatus = useCallback((status: any): ApplicationStatus => {
    if (!status) return 'pending';
    if (status.pending) return 'pending';
    if (status.accepted) return 'accepted';
    if (status.rejected) return 'rejected';
    return 'pending';
  }, []);

  // ✅ Effect to fetch data when program changes
  useEffect(() => {
    if (program) {
      fetchTasks();
      fetchPlatform();
    }
  }, [program, fetchTasks, fetchPlatform]);

  return {
    program,
    tasks,
    platform,
    loading,
    fetchTasks,
    fetchPlatform,
    fetchApplications,
    formatSOL,
    formatAddress,
    getTaskStatus,
    getApplicationStatus,
    isConnected: !!publicKey,
    userAddress: publicKey,
  };
};
