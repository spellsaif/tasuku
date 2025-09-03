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
import { TOKEN_PROGRAM_ID } from '@solana/spl-token';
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

      // Get PDAs
      const [platformPda] = getPlatformPDA();
      const platformAccount = await program.account.platform.fetch(platformPda);
      const taskId = platformAccount.taskCount.toNumber();
      const [taskPda] = getTaskPDA(taskId);
      const [escrowPda] = getEscrowPDA(taskId);

      // Ensure creator's WSOL token account exists
      const { address: creatorTokenAccount, instruction: createAtaIx } = await ensureTokenAccount(
        connection,
        WSOL_MINT,
        publicKey,
        publicKey
      );
      setAtaCreationPlanned(!!createAtaIx);

      // Compose transaction
      const transaction = new Transaction();
      if (createAtaIx) {
        transaction.add(createAtaIx);
        toast({
          title: "Setting up token account",
          description: "Creating your WSOL token account first...",
        });
      }

      // Add create task instruction
      const createTaskIx = await program.methods
        .createTask(
          formData.title,
          formData.description,
          bountyAmount,
          deadline
        )
        .accountsPartial({
          task: taskPda,
          platform: platformPda,
          escrowAccount: escrowPda,
          creatorTokenAccount,
          mint: WSOL_MINT,
          creator: publicKey,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
          rent: SYSVAR_RENT_PUBKEY,
        })
        .instruction();
      transaction.add(createTaskIx);

      // GET LATEST BLOCKHASH BEFORE SENDING
      console.log("Getting latest blockhash...");
      const latestBlockhash = await connection.getLatestBlockhash('confirmed');

      // SEND TRANSACTION
      console.log("Sending transaction...");
      const signature = await sendTransaction(transaction, connection);

      // CONFIRM TRANSACTION USING BLOCKHASH (FIXED METHOD)
      console.log("Confirming transaction with blockhash...");
      await connection.confirmTransaction({
        signature,
        blockhash: latestBlockhash.blockhash,
        lastValidBlockHeight: latestBlockhash.lastValidBlockHeight,
      }, 'confirmed');

      console.log("Transaction confirmed successfully!");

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
      console.error('Error creating task:', error);
      toast({
        title: "Error creating task",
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
