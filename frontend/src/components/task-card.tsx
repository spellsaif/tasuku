"use client";

import { useState } from 'react';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, User, Clock, ExternalLink } from 'lucide-react';
import { Task } from '@/types';
import { useBountyProgram } from '@/hooks/use-bounty-program';
import { ApplyTaskDialog } from './apply-task-dialog';
import { TaskApplicationsDialog } from './task-applications-dialog';
import { CompleteTaskDialog } from './complete-task-dialog';
import { format } from 'date-fns';

interface TaskCardProps {
  task: Task;
}

export function TaskCard({ task }: TaskCardProps) {
  const { formatSOL, formatAddress, getTaskStatus, userAddress } = useBountyProgram();
  const [showApplications, setShowApplications] = useState(false);
  
  const status = getTaskStatus(task.status);
  const isCreator = userAddress?.equals(task.creator);
  const isSolver = task.solver && userAddress?.equals(task.solver);
  const isDeadlinePassed = new Date() > new Date(task.deadline.toNumber() * 1000);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'inProgress': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'completed': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'disputed': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'cancelled': return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'open': return 'Open';
      case 'inProgress': return 'In Progress';
      case 'completed': return 'Completed';
      case 'disputed': return 'Disputed';
      case 'cancelled': return 'Cancelled';
      default: return status;
    }
  };

  return (
    <>
      <Card className="bg-card/50 border-border/50 backdrop-blur-sm hover:bg-card/70 transition-colors">
        <CardHeader className="pb-3">
          <div className="flex justify-between items-start gap-3">
            <Badge className={`${getStatusColor(status)} border`}>
              {getStatusText(status)}
            </Badge>
            <div className="text-right">
              <div className="text-2xl font-bold text-primary">
                {formatSOL(task.bountyAmount)} SOL
              </div>
              <div className="text-sm text-muted-foreground">Bounty</div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          <h3 className="text-xl font-semibold line-clamp-2">
            {task.title}
          </h3>
          
          <p className="text-muted-foreground line-clamp-3 min-h-[3.75rem]">
            {task.description}
          </p>

          <div className="space-y-2 pt-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>Deadline: {format(new Date(task.deadline.toNumber() * 1000), 'MMM d, yyyy HH:mm')}</span>
              {isDeadlinePassed && (
                <Badge variant="destructive" className="ml-2">Expired</Badge>
              )}
            </div>
            
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <User className="h-4 w-4" />
              <span>Creator: {formatAddress(task.creator)}</span>
              {isCreator && (
                <Badge variant="secondary">You</Badge>
              )}
            </div>

            {task.solver && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <User className="h-4 w-4" />
                <span>Solver: {formatAddress(task.solver)}</span>
                {isSolver && (
                  <Badge variant="secondary">You</Badge>
                )}
              </div>
            )}

            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>Created: {format(new Date(task.createdAt.toNumber() * 1000), 'MMM d, yyyy')}</span>
            </div>

            {task.submissionUrl && status === 'completed' && (
              <div className="pt-2">
                <a
                  href={task.submissionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm text-primary hover:text-primary/80"
                >
                  <ExternalLink className="h-4 w-4" />
                  View Submission
                </a>
              </div>
            )}
          </div>
        </CardContent>

        <CardFooter className="flex gap-2 pt-4">
          {/* Apply for task */}
          {status === 'open' && !isCreator && !isDeadlinePassed && (
            <ApplyTaskDialog task={task} />
          )}

          {/* View applications (creator only) */}
          {isCreator && status === 'open' && (
            <Button
              variant="outline"
              onClick={() => setShowApplications(true)}
              className="flex-1"
            >
              View Applications
            </Button>
          )}

          {/* Complete task (solver only) */}
          {status === 'inProgress' && isSolver && (
            <CompleteTaskDialog task={task} />
          )}

          {/* Task completed */}
          {status === 'completed' && (
            <div className="flex-1 text-center py-2">
              <Badge className="bg-green-500/20 text-green-400">
                ✓ Task Completed
              </Badge>
            </div>
          )}
        </CardFooter>
      </Card>

      {/* Applications Dialog */}
      {showApplications && (
        <TaskApplicationsDialog
          task={task}
          open={showApplications}
          onOpenChange={setShowApplications}
        />
      )}
    </>
  );
}
