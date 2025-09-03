"use client";

import { useCallback, useEffect, useState } from 'react';
import { useAnchorProgram, getPlatformPDA } from '@/lib/anchor';
import { Task, Application, Platform, ApplicationStatus, TaskStatus } from '@/types';
import { PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { useWallet } from '@solana/wallet-adapter-react';
import BN from 'bn.js';
import bs58 from 'bs58';

export const useBountyProgram = () => {
  const program = useAnchorProgram();
  const { publicKey } = useWallet();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [loading, setLoading] = useState(false);

  // Fetch all tasks
  const fetchTasks = useCallback(async () => {
    if (!program) return;
    
    try {
      setLoading(true);
      // ✅ Now properly typed - program.account.task will exist
      const taskAccounts = await program.account.task.all();
      
      const formattedTasks: Task[] = taskAccounts.map((account) => ({
        ...account.account,
        publicKey: account.publicKey,
      }));

      setTasks(formattedTasks.sort((a, b) => b.createdAt.toNumber() - a.createdAt.toNumber()));
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setLoading(false);
    }
  }, [program]);

  // Fetch platform info
  const fetchPlatform = useCallback(async () => {
    if (!program) return;
    
    try {
      const [platformPda] = getPlatformPDA();
      // ✅ Now properly typed - program.account.platform will exist
      const platformAccount = await program.account.platform.fetch(platformPda);
      setPlatform(platformAccount);
    } catch (error) {
      console.error('Error fetching platform:', error);
    }
  }, [program]);

  // Fetch applications for a task
  const fetchApplications = useCallback(async (taskId: number): Promise<Application[]> => {
    if (!program) return [];
    
    try {
      // ✅ Now properly typed - program.account.application will exist
      const applications = await program.account.application.all([
        {
          memcmp: {
            offset: 8, // Skip discriminator
            bytes: bs58.encode(new BN(taskId).toArrayLike(Buffer, 'le', 8)),
          }
        }
      ]);

      return applications.map((account) => ({
        ...account.account,
        publicKey: account.publicKey,
      }));
    } catch (error) {
      console.error('Error fetching applications:', error);
      return [];
    }
  }, [program]);

  // Helper functions
  const formatSOL = (lamports: BN | { toNumber: () => number }) => {
    const amount = lamports instanceof BN ? lamports.toNumber() : lamports.toNumber();
    return (amount / LAMPORTS_PER_SOL).toFixed(4);
  };

  const formatAddress = (address: PublicKey, length = 4) => {
    const str = address.toString();
    return `${str.slice(0, length)}...${str.slice(-length)}`;
  };

  const getTaskStatus = (status: any): TaskStatus => {
    if (status.open) return 'open';
    if (status.inProgress) return 'inProgress';
    if (status.completed) return 'completed';
    if (status.disputed) return 'disputed';
    if (status.cancelled) return 'cancelled';
    return 'open';
  };

  const getApplicationStatus = (status: any): ApplicationStatus => {
    if (status.pending) return 'pending';
    if (status.accepted) return 'accepted';
    if (status.rejected) return 'rejected';
    return 'pending';
  };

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
