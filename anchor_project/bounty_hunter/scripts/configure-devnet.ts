import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { BountyHunter } from "../target/types/bounty_hunter";
import { 
  PublicKey, 
  Keypair, 
  SystemProgram, 
  Connection,
  clusterApiUrl 
} from "@solana/web3.js";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

// Replace with your deployed program ID
const PROGRAM_ID = new PublicKey("EcgNvHsBnoLN4nMF3MrYx36s8rUxMZwicuSe5o9x5ZXU");

async function configureBountyHunter() {
  console.log("🚀 Configuring BountyHunter on Devnet...\n");

  // Setup connection
  const connection = new Connection(clusterApiUrl("devnet"), "confirmed");
  
  // ✅ FIXED: Load wallet manually instead of using anchor.Wallet.local()
  const walletPath = process.env.ANCHOR_WALLET || path.join(os.homedir(), '.config', 'solana', 'id.json');
  
  if (!fs.existsSync(walletPath)) {
    throw new Error(`Wallet not found at ${walletPath}. Create one with: solana-keygen new`);
  }

  const walletKeypair = Keypair.fromSecretKey(
    new Uint8Array(JSON.parse(fs.readFileSync(walletPath, 'utf8')))
  );

  console.log("Admin wallet:", walletKeypair.publicKey.toString());
  
  // Create wallet object compatible with Anchor
  const wallet = {
    publicKey: walletKeypair.publicKey,
    signTransaction: async (tx: any) => {
      tx.partialSign(walletKeypair);
      return tx;
    },
    signAllTransactions: async (txs: any[]) => {
      txs.forEach(tx => tx.partialSign(walletKeypair));
      return txs;
    }
  };

  const provider = new anchor.AnchorProvider(
    connection,
    wallet as any,
    { commitment: "confirmed" }
  );
  
  anchor.setProvider(provider);
  const program = anchor.workspace.BountyHunter as Program<BountyHunter>;

  try {
    // Check wallet balance
    const balance = await connection.getBalance(walletKeypair.publicKey);
    console.log("Wallet balance:", balance / anchor.web3.LAMPORTS_PER_SOL, "SOL");
    
    if (balance < 0.1 * anchor.web3.LAMPORTS_PER_SOL) {
      console.log("⚠️  Low balance! Request more SOL with: solana airdrop 2");
    }

    // Find Platform PDA
    const [platformPda, platformBump] = PublicKey.findProgramAddressSync(
      [Buffer.from("platform")],
      program.programId
    );
    
    console.log("Platform PDA:", platformPda.toString());
    console.log("Program ID:", program.programId.toString());

    // Check if platform is already initialized
    try {
      const platformAccount = await program.account.platform.fetch(platformPda);
      console.log("✅ Platform already initialized!");
      console.log("Admin:", platformAccount.admin.toString());
      console.log("Task count:", platformAccount.taskCount.toString());
      console.log("Fee percentage:", platformAccount.feePercentage);
      console.log("Total volume:", platformAccount.totalVolume.toString());
      console.log("Bump:", platformAccount.bump);
      return;
    } catch (error) {
      // Platform not initialized, continue
      console.log("📝 Platform not initialized. Initializing...");
    }

    // Initialize platform
    const tx = await program.methods
      .initializePlatform()
      .accountsPartial({
        platform: platformPda,
        admin: walletKeypair.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([walletKeypair])
      .rpc();

    console.log("✅ Platform initialized!");
    console.log("Transaction signature:", tx);
    console.log("Explorer:", `https://explorer.solana.com/tx/${tx}?cluster=devnet`);

    // Verify initialization
    const platformAccount = await program.account.platform.fetch(platformPda);
    console.log("\n📊 Platform Details:");
    console.log("Admin:", platformAccount.admin.toString());
    console.log("Task count:", platformAccount.taskCount.toString());
    console.log("Fee percentage:", platformAccount.feePercentage);
    console.log("Total volume:", platformAccount.totalVolume.toString());
    console.log("Bump:", platformAccount.bump);

    console.log("\n🎉 BountyHunter configured successfully on Devnet!");
    console.log("Program ID:", program.programId.toString());
    console.log("Platform PDA:", platformPda.toString());

  } catch (error) {
    console.error("❌ Error configuring BountyHunter:", error);
    
    if (error.message?.includes("insufficient")) {
      console.log("💡 Try: solana airdrop 2");
    }
    
    process.exit(1);
  }
}

configureBountyHunter()
  .then(() => {
    console.log("\n✨ Configuration complete!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("💥 Configuration failed:", error);
    process.exit(1);
  });
