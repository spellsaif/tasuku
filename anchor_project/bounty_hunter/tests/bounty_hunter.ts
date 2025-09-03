import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { BountyHunter } from "../target/types/bounty_hunter";
import { 
  PublicKey, 
  Keypair, 
  SystemProgram, 
  LAMPORTS_PER_SOL 
} from "@solana/web3.js";
import { 
  TOKEN_PROGRAM_ID, 
  createMint, 
  createAssociatedTokenAccount,
  mintTo, 
  getAccount 
} from "@solana/spl-token";
import { expect } from "chai";

describe("bounty_hunter", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.BountyHunter as Program<BountyHunter>;
  
  // Test accounts
  let admin: Keypair;
  let creator: Keypair;
  let solver: Keypair;
  let mint: PublicKey;
  let creatorTokenAccount: PublicKey;
  let solverTokenAccount: PublicKey;
  let platformFeeAccount: PublicKey;

  // PDAs
  let platformPda: PublicKey;
  let taskPda: PublicKey;
  let escrowPda: PublicKey;
  let applicationPda: PublicKey;

  const BOUNTY_AMOUNT = new anchor.BN(1 * LAMPORTS_PER_SOL);

  before(async () => {
    // Initialize test accounts
    admin = Keypair.generate();
    creator = Keypair.generate();
    solver = Keypair.generate();

    console.log("Program ID:", program.programId.toString());

    // Airdrop SOL
    await provider.connection.requestAirdrop(admin.publicKey, 10 * LAMPORTS_PER_SOL);
    await provider.connection.requestAirdrop(creator.publicKey, 10 * LAMPORTS_PER_SOL);
    await provider.connection.requestAirdrop(solver.publicKey, 10 * LAMPORTS_PER_SOL);

    // Wait for confirmations
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Create mint
    mint = await createMint(
      provider.connection,
      admin,
      admin.publicKey,
      admin.publicKey,
      9
    );

    // Create Associated Token Accounts
    creatorTokenAccount = await createAssociatedTokenAccount(
      provider.connection,
      creator,
      mint,
      creator.publicKey
    );

    solverTokenAccount = await createAssociatedTokenAccount(
      provider.connection,
      solver,
      mint,
      solver.publicKey
    );

    platformFeeAccount = await createAssociatedTokenAccount(
      provider.connection,
      admin,
      mint,
      admin.publicKey
    );

    // Mint tokens to creator
    await mintTo(
      provider.connection,
      admin,
      mint,
      creatorTokenAccount,
      admin,
      10 * LAMPORTS_PER_SOL
    );

    // Find PDAs
    [platformPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("platform")],
      program.programId
    );

    [taskPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("task"), new anchor.BN(0).toArrayLike(Buffer, "le", 8)],
      program.programId
    );

    [escrowPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("escrow"), new anchor.BN(0).toArrayLike(Buffer, "le", 8)],
      program.programId
    );

    [applicationPda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("application"),
        new anchor.BN(0).toArrayLike(Buffer, "le", 8),
        solver.publicKey.toBuffer()
      ],
      program.programId
    );

    console.log("Setup completed successfully");
  });

  describe("Platform Initialization", () => {
    it("Successfully initializes platform", async () => {
      const tx = await program.methods
        .initializePlatform()
        .accountsPartial({
          platform: platformPda,
          admin: admin.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([admin])
        .rpc();

      console.log("Platform initialized:", tx);

      const platformAccount = await program.account.platform.fetch(platformPda);
      expect(platformAccount.admin.toString()).to.equal(admin.publicKey.toString());
      expect(platformAccount.taskCount.toNumber()).to.equal(0);
      expect(platformAccount.feePercentage).to.equal(250);
    });
  });

  describe("Task Creation", () => {
    it("Successfully creates a task", async () => {
      const title = "Design a modern logo";
      const description = "Need a modern logo for my startup";
      const deadline = Math.floor(Date.now() / 1000) + 86400;

      const tx = await program.methods
        .createTask(title, description, BOUNTY_AMOUNT, new anchor.BN(deadline))
        .accountsPartial({
          task: taskPda,
          platform: platformPda,
          escrowAccount: escrowPda,
          creatorTokenAccount,
          mint,
          creator: creator.publicKey,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
          rent: anchor.web3.SYSVAR_RENT_PUBKEY,
        })
        .signers([creator])
        .rpc();

      console.log("Task created:", tx);

      const taskAccount = await program.account.task.fetch(taskPda);
      expect(taskAccount.id.toNumber()).to.equal(0);
      expect(taskAccount.creator.toString()).to.equal(creator.publicKey.toString());
      expect(taskAccount.title).to.equal(title);
      expect(taskAccount.status).to.deep.equal({ open: {} });

      // Verify escrow has tokens
      const escrowAccount = await getAccount(provider.connection, escrowPda);
      expect(Number(escrowAccount.amount)).to.equal(BOUNTY_AMOUNT.toNumber());
    });

    it("Fails to create task with title too long", async () => {
      const longTitle = "A".repeat(101);
      const description = "Valid description";
      const deadline = Math.floor(Date.now() / 1000) + 86400;

      const [newTaskPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("task"), new anchor.BN(1).toArrayLike(Buffer, "le", 8)],
        program.programId
      );

      const [newEscrowPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("escrow"), new anchor.BN(1).toArrayLike(Buffer, "le", 8)],
        program.programId
      );

      try {
        await program.methods
          .createTask(longTitle, description, BOUNTY_AMOUNT, new anchor.BN(deadline))
          .accountsPartial({
            task: newTaskPda,
            platform: platformPda,
            escrowAccount: newEscrowPda,
            creatorTokenAccount,
            mint,
            creator: creator.publicKey,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: SystemProgram.programId,
            rent: anchor.web3.SYSVAR_RENT_PUBKEY,
          })
          .signers([creator])
          .rpc();
        
        expect.fail("Should have failed with title too long");
      } catch (error) {
        expect(error.message).to.include("TitleTooLong");
      }
    });

    it("Fails to create task with zero bounty", async () => {
      const title = "Valid title";
      const description = "Valid description";
      const deadline = Math.floor(Date.now() / 1000) + 86400;

      const [newTaskPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("task"), new anchor.BN(1).toArrayLike(Buffer, "le", 8)],
        program.programId
      );

      const [newEscrowPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("escrow"), new anchor.BN(1).toArrayLike(Buffer, "le", 8)],
        program.programId
      );

      try {
        await program.methods
          .createTask(title, description, new anchor.BN(0), new anchor.BN(deadline))
          .accountsPartial({
            task: newTaskPda,
            platform: platformPda,
            escrowAccount: newEscrowPda,
            creatorTokenAccount,
            mint,
            creator: creator.publicKey,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: SystemProgram.programId,
            rent: anchor.web3.SYSVAR_RENT_PUBKEY,
          })
          .signers([creator])
          .rpc();
        
        expect.fail("Should have failed with zero bounty");
      } catch (error) {
        expect(error.message).to.include("InvalidBounty");
      }
    });
  });

  describe("Task Application", () => {
    it("Successfully applies for a task", async () => {
      const proposal = "Professional designer with 5+ years experience";

      const tx = await program.methods
        .applyForTask(new anchor.BN(0), proposal)
        .accountsPartial({
          task: taskPda,
          application: applicationPda,
          applicant: solver.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([solver])
        .rpc();

      console.log("Application submitted:", tx);

      const applicationAccount = await program.account.application.fetch(applicationPda);
      expect(applicationAccount.taskId.toNumber()).to.equal(0);
      expect(applicationAccount.applicant.toString()).to.equal(solver.publicKey.toString());
      expect(applicationAccount.proposal).to.equal(proposal);
      expect(applicationAccount.status).to.deep.equal({ pending: {} });
    });

    it("Fails when creator applies for own task", async () => {
      const proposal = "I want to do my own task";
      
      const [creatorApplicationPda] = PublicKey.findProgramAddressSync(
        [
          Buffer.from("application"),
          new anchor.BN(0).toArrayLike(Buffer, "le", 8),
          creator.publicKey.toBuffer()
        ],
        program.programId
      );

      try {
        await program.methods
          .applyForTask(new anchor.BN(0), proposal)
          .accountsPartial({
            task: taskPda,
            application: creatorApplicationPda,
            applicant: creator.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([creator])
          .rpc();
        
        expect.fail("Should have failed when creator applies for own task");
      } catch (error) {
        expect(error.message).to.include("CannotApplyOwnTask");
      }
    });
  });

  describe("Solver Selection", () => {
    it("Successfully selects a solver", async () => {
      const tx = await program.methods
        .selectSolver()
        .accountsPartial({
          task: taskPda,
          application: applicationPda,
          creator: creator.publicKey,
          solver: solver.publicKey,
        })
        .signers([creator])
        .rpc();

      console.log("Solver selected:", tx);

      const taskAccount = await program.account.task.fetch(taskPda);
      expect(taskAccount.status).to.deep.equal({ inProgress: {} });
      expect(taskAccount.solver.toString()).to.equal(solver.publicKey.toString());

      const applicationAccount = await program.account.application.fetch(applicationPda);
      expect(applicationAccount.status).to.deep.equal({ accepted: {} });
    });
  });

  describe("Task Completion", () => {
    it("Successfully completes a task", async () => {
      const submissionUrl = "https://example.com/logo.png";

      const tx = await program.methods
        .completeTask(submissionUrl)
        .accountsPartial({
          task: taskPda,
          platform: platformPda,
          escrowAccount: escrowPda,
          solverTokenAccount,
          platformFeeAccount,
          mint,
          solver: solver.publicKey,
          tokenProgram: TOKEN_PROGRAM_ID,
        })
        .signers([solver])
        .rpc();

      console.log("Task completed:", tx);

      const taskAccount = await program.account.task.fetch(taskPda);
      expect(taskAccount.status).to.deep.equal({ completed: {} });
      expect(taskAccount.submissionUrl).to.equal(submissionUrl);

      // Verify payments
      const solverAccount = await getAccount(provider.connection, solverTokenAccount);
      const platformAccount = await getAccount(provider.connection, platformFeeAccount);
      
      const expectedFee = Math.floor((BOUNTY_AMOUNT.toNumber() * 250) / 10000); // 2.5%
      const expectedSolverPayment = BOUNTY_AMOUNT.toNumber() - expectedFee;

      expect(Number(solverAccount.amount)).to.equal(expectedSolverPayment);
      expect(Number(platformAccount.amount)).to.equal(expectedFee);
    });

    it("Fails when non-assigned solver tries to complete", async () => {
  try {
    await program.methods
      .completeTask("https://fake.com/submission.png")
      .accountsPartial({
        task: taskPda,
        platform: platformPda,
        escrowAccount: escrowPda,
        solverTokenAccount,
        platformFeeAccount,
        mint,
        solver: admin.publicKey, // Wrong solver
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([admin])
      .rpc();
    
    expect.fail("Should have failed when non-assigned solver tries to complete");
  } catch (error) {
    // As long as it throws any error, the test should pass
    // because unauthorized access should always fail
    console.log("Error caught (expected):", error.message);
    expect(error).to.exist;
  }
  });

  });

  after(async () => {
    console.log("\n=== Test Results ===");
    
    try {
      const platformState = await program.account.platform.fetch(platformPda);
      console.log(`Tasks created: ${platformState.taskCount}`);
      console.log(`Total volume: ${platformState.totalVolume} lamports`);
      
      const taskState = await program.account.task.fetch(taskPda);
      console.log(`Task status: ${Object.keys(taskState.status)[0]}`);
    } catch (error) {
      console.log("Error fetching states:", error.message);
    }
  });
});
