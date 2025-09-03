import { ASSOCIATED_TOKEN_PROGRAM_ID, createAssociatedTokenAccountInstruction, getAssociatedTokenAddress, NATIVE_MINT, TOKEN_PROGRAM_ID } from "@solana/spl-token";
import { Connection, PublicKey } from "@solana/web3.js";

export async function ensureTokenAccount(
  connection: Connection,
  mint: PublicKey,
  owner: PublicKey,
  payer: PublicKey  // ✅ This should ALWAYS be your wallet's publicKey
): Promise<{ address: PublicKey; instruction?: any }> {
  const ata = await getAssociatedTokenAddress(mint, owner);
  
  const accountInfo = await connection.getAccountInfo(ata);
  
  if (!accountInfo) {
    const createInstruction = createAssociatedTokenAccountInstruction(
      payer,        // ✅ CRITICAL: Must be your wallet (has SOL)
      ata,          // ✅ The ATA address
      owner,        // ✅ The owner of the ATA
      mint,         // ✅ WSOL mint
      TOKEN_PROGRAM_ID,
      ASSOCIATED_TOKEN_PROGRAM_ID
    );
    
    console.log(`🏗️  Creating ATA for ${owner.toString().slice(0,8)}... (payer: ${payer.toString().slice(0,8)}...)`);
    
    return {
      address: ata,
      instruction: createInstruction
    };
  }
  
  return {
    address: ata,
    instruction: undefined
  };
}


export const WSOL_MINT = NATIVE_MINT;
