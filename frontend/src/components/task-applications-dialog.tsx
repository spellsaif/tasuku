"use client";

import { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Loader2, User, Check } from 'lucide-react';
import { Task, Application } from '@/types';
import { useBountyProgram } from '@/hooks/use-bounty-program';
import { getApplicationPDA } from '@/lib/anchor';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

interface TaskApplicationsDialogProps {
  task: Task;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TaskApplicationsDialog({ task, open, onOpenChange }: TaskApplicationsDialogProps) {
  const { publicKey } = useWallet();
  const { program, fetchApplications, formatAddress, getApplicationStatus, fetchTasks } = useBountyProgram();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectingLoader, setSelectingLoader] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (open && task) {
      loadApplications();
    }
  }, [open, task]);

  const loadApplications = async () => {
    setLoading(true);
    try {
      const apps = await fetchApplications(task.id.toNumber());
      setApplications(apps);
    } catch (error) {
      console.error('Error loading applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSolver = async (application: Application) => {
    if (!program || !publicKey) return;

    try {
      setSelectingLoader(application.publicKey.toString());

      const [applicationPda] = getApplicationPDA(
        application.taskId.toNumber(),
        application.applicant
      );

      const tx = await program.methods
        .selectSolver()
        .accountsPartial({
          task: task.publicKey,
          application: applicationPda,
          creator: publicKey,
          solver: application.applicant,
        })
        .rpc();

      toast({
        title: "Solver selected!",
        description: `${formatAddress(application.applicant)} has been selected as the solver.`,
      });

      onOpenChange(false);
      fetchTasks();

    } catch (error) {
      console.error('Error selecting solver:', error);
      toast({
        title: "Error selecting solver",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive",
      });
    } finally {
      setSelectingLoader(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-500/20 text-yellow-400';
      case 'accepted': return 'bg-green-500/20 text-green-400';
      case 'rejected': return 'bg-red-500/20 text-red-400';
      default: return 'bg-gray-500/20 text-gray-400';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Pending';
      case 'accepted': return 'Accepted';
      case 'rejected': return 'Rejected';
      default: return status;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Task Applications</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Task Info */}
          <div className="bg-muted/30 rounded-lg p-4">
            <h4 className="font-semibold mb-2">{task.title}</h4>
            <p className="text-sm text-muted-foreground line-clamp-2">
              {task.description}
            </p>
          </div>

          {/* Applications */}
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : applications.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <User className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>No applications yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {applications.map((application) => {
                const status = getApplicationStatus(application.status);
                const isSelecting = selectingLoader === application.publicKey.toString();
                
                return (
                  <Card key={application.publicKey.toString()} className="bg-card/50">
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4" />
                            <span className="font-medium">
                              {formatAddress(application.applicant, 6)}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Applied {format(new Date(application.appliedAt.toNumber() * 1000), 'MMM d, yyyy HH:mm')}
                          </p>
                        </div>
                        <Badge className={getStatusColor(status)}>
                          {getStatusText(status)}
                        </Badge>
                      </div>
                    </CardHeader>
                    
                    <CardContent className="space-y-3">
                      <div>
                        <h5 className="font-medium mb-2">Proposal:</h5>
                        <p className="text-sm text-muted-foreground">
                          {application.proposal}
                        </p>
                      </div>

                      {status === 'pending' && (
                        <Button
                          onClick={() => handleSelectSolver(application)}
                          disabled={isSelecting}
                          className="w-full gap-2"
                        >
                          {isSelecting ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Check className="h-4 w-4" />
                          )}
                          Select as Solver
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
