"use client";

import { AnchorProvider, Program } from '@coral-xyz/anchor';
import { useAnchorWallet, useConnection } from '@solana/wallet-adapter-react';
import { useMemo } from 'react';
import { PublicKey } from '@solana/web3.js';
import BN from 'bn.js';

// Import the generated types
import { BountyHunter } from './bounty_hunter';
import BountyHunterIDL from './bounty_hunter.json';

// Replace with your actual deployed program ID
export const PROGRAM_ID = new PublicKey("EcgNvHsBnoLN4nMF3MrYx36s8rUxMZwicuSe5o9x5ZXU");

export function useAnchorProgram() {
  const { connection } = useConnection();
  const wallet = useAnchorWallet();

  const program = useMemo(() => {
    if (!wallet) return null;

    const provider = new AnchorProvider(
      connection,
      wallet,
      { commitment: 'confirmed' }
    );

    // ✅ FIXED: Properly type the program with your specific IDL type
    return new Program(BountyHunterIDL as BountyHunter, provider);
  }, [connection, wallet]);

  return program;
}

// Helper functions for PDAs
export const getPlatformPDA = () => {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("platform")],
    PROGRAM_ID
  );
};

export const getTaskPDA = (taskId: number | BN) => {
  const taskIdBN = taskId instanceof BN ? taskId : new BN(taskId);
  const taskIdBuffer = taskIdBN.toArrayLike(Buffer, 'le', 8);
  return PublicKey.findProgramAddressSync(
    [Buffer.from("task"), taskIdBuffer],
    PROGRAM_ID
  );
};

export const getEscrowPDA = (taskId: number | BN) => {
  const taskIdBN = taskId instanceof BN ? taskId : new BN(taskId);
  const taskIdBuffer = taskIdBN.toArrayLike(Buffer, 'le', 8);
  return PublicKey.findProgramAddressSync(
    [Buffer.from("escrow"), taskIdBuffer],
    PROGRAM_ID
  );
};

export const getApplicationPDA = (taskId: number | BN, applicant: PublicKey) => {
  const taskIdBN = taskId instanceof BN ? taskId : new BN(taskId);
  const taskIdBuffer = taskIdBN.toArrayLike(Buffer, 'le', 8);
  return PublicKey.findProgramAddressSync(
    [
      Buffer.from("application"),
      taskIdBuffer,
      applicant.toBuffer()
    ],
    PROGRAM_ID
  );
};
