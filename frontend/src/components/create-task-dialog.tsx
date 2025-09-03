"use client";

import { useState } from 'react';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Plus, Loader2 } from 'lucide-react';
import { useBountyProgram } from '@/hooks/use-bounty-program';
import { getPlatformPDA, getTaskPDA, getEscrowPDA } from '@/lib/anchor';
import { PublicKey, SystemProgram, SYSVAR_RENT_PUBKEY, LAMPORTS_PER_SOL, Transaction } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID, getAssociatedTokenAddress, getAccount } from '@solana/spl-token';
import BN from 'bn.js';
import { useToast } from '@/hooks/use-toast';
import { ensureTokenAccount, WSOL_MINT } from '@/lib/token-utils';

export function CreateTaskDialog() {
  const { publicKey, sendTransaction } = useWallet();
  const { connection } = useConnection();
  const { program, fetchTasks } = useBountyProgram();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ataCreationPlanned, setAtaCreationPlanned] = useState(false);
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    bountyAmount: '',
    deadline: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!program || !publicKey || !sendTransaction) {
      toast({
        title: "Wallet not connected",
        description: "Please connect your wallet to create a task.",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      // Validate form
      if (!formData.title || !formData.description || !formData.bountyAmount || !formData.deadline) {
        toast({
          title: "Missing fields",
          description: "Please fill in all fields.",
          variant: "destructive",
        });
        return;
      }

      const bountyAmount = new BN(parseFloat(formData.bountyAmount) * LAMPORTS_PER_SOL);
      const deadline = new BN(Math.floor(new Date(formData.deadline).getTime() / 1000));

      // 1. Fetch platform FIRST
      const [platformPda] = getPlatformPDA();
      const platformAccount = await program.account.platform.fetch(platformPda);
      // 2. Get current taskId
      const taskId = platformAccount.taskCount.toNumber();
      // 3. Derive PDAs using *current* taskId
      const [taskPda] = getTaskPDA(taskId);
      const [escrowPda] = getEscrowPDA(taskId);

      // 4. Ensure creator's WSOL token account exists
      const { address: creatorTokenAccount, instruction: createAtaIx } = await ensureTokenAccount(
        connection,
        WSOL_MINT,
        publicKey,
        publicKey
      );
      setAtaCreationPlanned(!!createAtaIx);

      // ✅ 5. CHECK WSOL BALANCE IN CREATOR TOKEN ACCOUNT
      let creatorWsolBalance = 0;
      try {
        const ataInfo = await getAccount(connection, creatorTokenAccount);
        creatorWsolBalance = parseInt(ataInfo.amount.toString());
      } catch (error) {
        console.error('Failed to get WSOL balance:', error);
      }
      
      if (creatorWsolBalance < bountyAmount.toNumber()) {
        // ✅ Automatically wrap SOL into WSOL
        const wrapAmount = bountyAmount.toNumber() + (0.01 * LAMPORTS_PER_SOL); // Add buffer for fees
        const wrapTx = new Transaction();
        wrapTx.feePayer = publicKey;
        wrapTx.add(
          SystemProgram.transfer({
            fromPubkey: publicKey,
            toPubkey: creatorTokenAccount,
            lamports: wrapAmount,
          })
        );
        
        const wrapSignature = await sendTransaction(wrapTx, connection);
        await connection.confirmTransaction({
          signature: wrapSignature,
          blockhash: (await connection.getLatestBlockhash()).blockhash,
          lastValidBlockHeight: (await connection.getLatestBlockhash()).lastValidBlockHeight,
        }, 'confirmed');
        
        toast({
          title: "WSOL Wrapped",
          description: `Wrapped ${(wrapAmount / LAMPORTS_PER_SOL).toFixed(4)} SOL to WSOL for bounty.`,
        });
      }

      // 6. Print all accounts & debug taskId
      console.group('🔍 CREATE TASK ACCOUNTS');
      console.log('task:', taskPda.toBase58());
      console.log('platform:', platformPda.toBase58());
      console.log('escrowAccount:', escrowPda.toBase58());
      console.log('creatorTokenAccount:', creatorTokenAccount.toBase58());
      console.log('mint:', WSOL_MINT.toBase58());
      console.log('creator:', publicKey.toBase58());
      console.log('tokenProgram:', TOKEN_PROGRAM_ID.toBase58());
      console.log('systemProgram:', SystemProgram.programId.toBase58());
      console.log('rent:', SYSVAR_RENT_PUBKEY.toBase58());
      console.log('Using taskId:', taskId);
      console.groupEnd();

      // 7. Build instruction with exact mapping
      const createTaskIx = await program.methods
        .createTask(
          formData.title,
          formData.description,
          bountyAmount,
          deadline
        )
        .accounts({
          task: taskPda,
          platform: platformPda,
          escrowAccount: escrowPda,
          creatorTokenAccount,
          mint: WSOL_MINT,
          creator: publicKey,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
          rent: SYSVAR_RENT_PUBKEY
        })
        .instruction();

      // 8. Bundle transaction
      const transaction = new Transaction();
      transaction.feePayer = publicKey;
      if (createAtaIx) {
        transaction.add(createAtaIx);
        toast({
          title: "Setting up token account",
          description: "Creating your WSOL token account first...",
        });
      }
      transaction.add(createTaskIx);

      // 9. Simulate transaction and show logs/errors
      console.log("🔄 Simulating transaction...");
      const simulation = await connection.simulateTransaction(transaction);
      if (simulation.value.err) {
        console.error('❌ SIMULATION FAILED:', simulation.value.err);
        console.error('📋 Logs:', simulation.value.logs);
        toast({
          title: "Transaction Simulation Failed",
          description: simulation.value.logs?.slice(-10).join('\n') || JSON.stringify(simulation.value.err),
          variant: "destructive",
        });
        return;
      }
      console.log('✅ Simulation successful!');
      console.log('📋 Logs:', simulation.value.logs);

      // 10. Send transaction
      const latestBlockhash = await connection.getLatestBlockhash('confirmed');
      const signature = await sendTransaction(transaction, connection);
      await connection.confirmTransaction({
        signature,
        blockhash: latestBlockhash.blockhash,
        lastValidBlockHeight: latestBlockhash.lastValidBlockHeight,
      }, 'confirmed');
      toast({
        title: "Task created successfully!",
        description: `Transaction: ${signature.slice(0, 8)}...`,
      });
      // Reset form, ATA state, and dialog
      setFormData({ title: '', description: '', bountyAmount: '', deadline: '' });
      setAtaCreationPlanned(false);
      setOpen(false);
      fetchTasks();

    } catch (error) {
      console.error('Transaction failed:', error);
      toast({
        title: "Transaction failed",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDialogClose = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      setAtaCreationPlanned(false);
      setFormData({ title: '', description: '', bountyAmount: '', deadline: '' });
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogClose}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          Create Task
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Create New Task</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Task Title</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="e.g., Design a modern logo"
              maxLength={100}
              required
            />
            <p className="text-sm text-muted-foreground">
              {formData.title.length}/100 characters
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Detailed description of what you need..."
              className="min-h-[100px]"
              maxLength={500}
              required
            />
            <p className="text-sm text-muted-foreground">
              {formData.description.length}/500 characters
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="bountyAmount">Bounty Amount (SOL)</Label>
            <Input
              id="bountyAmount"
              type="number"
              value={formData.bountyAmount}
              onChange={(e) => setFormData(prev => ({ ...prev, bountyAmount: e.target.value }))}
              placeholder="0.1"
              step="0.001"
              min="0.001"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="deadline">Deadline</Label>
            <Input
              id="deadline"
              type="datetime-local"
              value={formData.deadline}
              onChange={(e) => setFormData(prev => ({ ...prev, deadline: e.target.value }))}
              min={new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 16)}
              required
            />
          </div>

          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
            <p className="text-sm text-yellow-300">
              <strong>Note:</strong> The bounty amount will be escrowed when you create the task. 
              It will be released to the solver upon completion, minus a 2.5% platform fee.
              {ataCreationPlanned && (
                <><br/><br/><strong>First time:</strong> We'll create your WSOL token account automatically.</>
              )}
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleDialogClose(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="flex-1 gap-2"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Task
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
