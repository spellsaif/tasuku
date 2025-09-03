"use client";

import { useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Loader2, Send } from 'lucide-react';
import { Task } from '@/types';
import { useBountyProgram } from '@/hooks/use-bounty-program';
import { getApplicationPDA } from '@/lib/anchor';
import { SystemProgram } from '@solana/web3.js';
import BN from 'bn.js';
import { useToast } from '@/hooks/use-toast';

interface ApplyTaskDialogProps {
  task: Task;
}

export function ApplyTaskDialog({ task }: ApplyTaskDialogProps) {
  const { publicKey } = useWallet();
  const { program, fetchTasks, formatSOL } = useBountyProgram();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [proposal, setProposal] = useState('');
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!program || !publicKey) {
      toast({
        title: "Wallet not connected",
        description: "Please connect your wallet to apply for this task.",
        variant: "destructive",
      });
      return;
    }

    if (!proposal.trim()) {
      toast({
        title: "Missing proposal",
        description: "Please write a proposal for your application.",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      const taskId = task.id.toNumber();
      const [applicationPda] = getApplicationPDA(taskId, publicKey);

      const tx = await program.methods
        .applyForTask(new BN(taskId), proposal)
        .accountsPartial({
          task: task.publicKey,
          application: applicationPda,
          applicant: publicKey,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      toast({
        title: "Application submitted!",
        description: `Your application has been submitted successfully.`,
      });

      setProposal('');
      setOpen(false);
      fetchTasks();

    } catch (error) {
      console.error('Error applying for task:', error);
      toast({
        title: "Error submitting application",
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
          <Send className="h-4 w-4" />
          Apply
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Apply for Task</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Task Info */}
          <div className="bg-muted/30 rounded-lg p-4 space-y-2">
            <h4 className="font-semibold">{task.title}</h4>
            <div className="text-2xl font-bold text-primary">
              {formatSOL(task.bountyAmount)} SOL
            </div>
            <p className="text-sm text-muted-foreground line-clamp-2">
              {task.description}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="proposal">Your Proposal</Label>
              <Textarea
                id="proposal"
                value={proposal}
                onChange={(e) => setProposal(e.target.value)}
                placeholder="Describe your approach, experience, timeline, and why you're the best fit for this task..."
                className="min-h-[120px]"
                maxLength={300}
                required
              />
              <p className="text-sm text-muted-foreground">
                {proposal.length}/300 characters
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
                disabled={loading || !proposal.trim()}
                className="flex-1 gap-2"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Submit Application
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
