"use client";

import { useState } from 'react';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, CheckCircle } from 'lucide-react';
import { Task } from '@/types';
import { useBountyProgram } from '@/hooks/use-bounty-program';
import { getPlatformPDA, getEscrowPDA } from '@/lib/anchor';
import { TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { PublicKey, Transaction } from '@solana/web3.js';
import { useToast } from '@/hooks/use-toast';
import { ensureTokenAccount, WSOL_MINT } from '@/lib/token-utils';

interface CompleteTaskDialogProps {
  task: Task;
}

export function CompleteTaskDialog({ task }: CompleteTaskDialogProps) {
  const { publicKey, sendTransaction } = useWallet();
  const { connection } = useConnection();
  const { program, fetchTasks, formatSOL, platform } = useBountyProgram();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submissionUrl, setSubmissionUrl] = useState('');
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!program || !publicKey || !platform || !sendTransaction) {
      toast({
        title: "Wallet not connected",
        description: "Please connect your wallet to complete this task.",
        variant: "destructive",
      });
      return;
    }

    if (!submissionUrl.trim()) {
      toast({
        title: "Missing submission URL",
        description: "Please provide a URL to your completed work.",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      const taskId = task.id.toNumber();
      const [platformPda] = getPlatformPDA();
      const [escrowPda] = getEscrowPDA(taskId);

      const { address: solverTokenAccount, instruction: createAtaIx } = await ensureTokenAccount(
        connection,
        WSOL_MINT,
        publicKey,
        publicKey
      );

      // Platform fee account (admin receives fee)
      const platformFeeAccount = await ensureTokenAccount(
        connection,
        WSOL_MINT,
        platform.admin,
        publicKey // payer
      );

      // Compose transaction
      const transaction = new Transaction();
      if (createAtaIx) {
        transaction.add(createAtaIx);
        toast({
          title: "Setting up token account",
          description: "Creating your WSOL token account first...",
        });
      }

      // Add program instruction
      const completeTaskIx = await program.methods
        .completeTask(submissionUrl)
        .accountsPartial({
          task: task.publicKey,
          platform: platformPda,
          escrowAccount: escrowPda,
          solverTokenAccount,
          platformFeeAccount: platformFeeAccount.address,
          mint: WSOL_MINT,
          solver: publicKey,
          tokenProgram: TOKEN_PROGRAM_ID,
        })
        .instruction();
      transaction.add(completeTaskIx);

      // Send transaction
      const signature = await sendTransaction(transaction, connection);
      await connection.confirmTransaction(signature, 'confirmed');

      toast({
        title: "Task completed successfully!",
        description: `Payment of ${formatSOL(task.bountyAmount)} SOL has been released to your account.`,
      });

      setSubmissionUrl('');
      setOpen(false);
      fetchTasks();

    } catch (error) {
      console.error('Error completing task:', error);
      toast({
        title: "Error completing task",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="flex-1 gap-2">
          <CheckCircle className="h-4 w-4" />
          Complete Task
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Complete Task</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Task Info */}
          <div className="bg-muted/30 rounded-lg p-4 space-y-2">
            <h4 className="font-semibold">{task.title}</h4>
            <div className="text-2xl font-bold text-primary">
              {formatSOL(task.bountyAmount)} SOL
            </div>
            <p className="text-sm text-muted-foreground">
              You will receive this amount minus 2.5% platform fee
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="submissionUrl">Submission URL</Label>
              <Input
                id="submissionUrl"
                type="url"
                value={submissionUrl}
                onChange={(e) => setSubmissionUrl(e.target.value)}
                placeholder="https://example.com/your-completed-work"
                maxLength={200}
                required
              />
              <p className="text-sm text-muted-foreground">
                Provide a link to your completed work (Google Drive, GitHub, portfolio, etc.)
              </p>
            </div>

            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
              <p className="text-sm text-green-300">
                <strong>Ready to submit?</strong> Once you complete this task, the escrowed bounty 
                will be automatically released to your wallet.
              </p>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading || !submissionUrl.trim()}
                className="flex-1 gap-2"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Complete & Claim Bounty
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
