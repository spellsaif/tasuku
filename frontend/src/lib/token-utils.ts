import { Connection, PublicKey, Transaction } from '@solana/web3.js';
import { 
  getAssociatedTokenAddress, 
  createAssociatedTokenAccountInstruction,
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
  NATIVE_MINT
} from '@solana/spl-token';

export async function ensureTokenAccount(
  connection: Connection,
  mint: PublicKey,
  owner: PublicKey,
  payer: PublicKey
): Promise<{ address: PublicKey; instruction?: any }> {
  const ata = await getAssociatedTokenAddress(mint, owner);
  
  // Check if the account already exists
  const accountInfo = await connection.getAccountInfo(ata);
  
  if (!accountInfo) {
    // Account doesn't exist, create instruction to create it
    const createInstruction = createAssociatedTokenAccountInstruction(
      payer, // payer
      ata,   // ata
      owner, // owner
      mint,  // mint
      TOKEN_PROGRAM_ID,
      ASSOCIATED_TOKEN_PROGRAM_ID
    );
    
    return {
      address: ata,
      instruction: createInstruction
    };
  }
  
  return {
    address: ata,
    instruction: undefined // Account already exists
  };
}

export const WSOL_MINT = NATIVE_MINT;
