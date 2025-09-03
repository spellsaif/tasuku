import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { BountyHunter } from "../target/types/bounty_hunter";
import { 
  PublicKey, 
  Connection,
  clusterApiUrl 
} from "@solana/web3.js";

// Replace with your deployed program ID
const PROGRAM_ID = new PublicKey("EcgNvHsBnoLN4nMF3MrYx36s8rUxMZwicuSe5o9x5ZXU");

async function verifyDeployment() {
  console.log("🔍 Verifying BountyHunter deployment on Devnet...\n");

  const connection = new Connection(clusterApiUrl("devnet"), "confirmed");
  const wallet = anchor.Wallet.local();
  
  const provider = new anchor.AnchorProvider(
    connection,
    wallet,
    { commitment: "confirmed" }
  );
  
  anchor.setProvider(provider);
  const program = anchor.workspace.BountyHunter as Program<BountyHunter>;

  try {
    // Verify program exists
    const programAccount = await connection.getAccountInfo(program.programId);
    if (!programAccount) {
      throw new Error("Program not found on devnet");
    }
    
    console.log("✅ Program deployed successfully");
    console.log("Program ID:", program.programId.toString());
    console.log("Program data length:", programAccount.data.length);
    console.log("Program owner:", programAccount.owner.toString());

    // Verify platform PDA
    const [platformPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("platform")],
      program.programId
    );

    try {
      const platformAccount = await program.account.platform.fetch(platformPda);
      console.log("\n✅ Platform PDA initialized");
      console.log("Platform PDA:", platformPda.toString());
      console.log("Admin:", platformAccount.admin.toString());
      console.log("Task count:", platformAccount.taskCount.toString());
      console.log("Fee percentage:", platformAccount.feePercentage);
    } catch (error) {
      console.log("\n❌ Platform PDA not initialized");
      console.log("Run: npm run configure-devnet");
    }

    // Check for existing tasks
    try {
      const tasks = await program.account.task.all();
      console.log("\n📋 Tasks on devnet:", tasks.length);
      
      if (tasks.length > 0) {
        console.log("Latest tasks:");
        tasks.slice(0, 3).forEach((task, index) => {
          console.log(`${index + 1}. "${task.account.title}" - ${task.account.bountyAmount.toString()} lamports`);
        });
      }
    } catch (error) {
      console.log("\n📋 No tasks found (this is normal for fresh deployment)");
    }

    console.log("\n🎉 Verification complete! Your program is ready.");
    
  } catch (error) {
    console.error("❌ Verification failed:", error);
    process.exit(1);
  }
}

verifyDeployment()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("💥 Verification error:", error);
    process.exit(1);
  });
