"use client";

import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CreateTaskDialog } from '@/components/create-task-dialog';
import { TaskCard } from '@/components/task-card';
import { Loading } from '@/components/loading';
import { NetworkIndicator } from '@/components/network-indicator';
import { useBountyProgram } from '@/hooks/use-bounty-program';
import { Trophy, Target, Users, TrendingUp } from 'lucide-react';
import { NetworkMismatchWarning } from '@/components/network-mismatch-warning';
import { RentDebug } from '@/components/rent-debug';

export default function HomePage() {
  const { connected } = useWallet();
  const { tasks, platform, loading, formatSOL, getTaskStatus, userAddress } = useBountyProgram();

  const openTasks = tasks.filter(task => getTaskStatus(task.status) === 'open');
  const inProgressTasks = tasks.filter(task => getTaskStatus(task.status) === 'inProgress');
  const completedTasks = tasks.filter(task => getTaskStatus(task.status) === 'completed');
  
  const myTasks = tasks.filter(task => userAddress?.equals(task.creator));
  const myAssignedTasks = tasks.filter(task => task.solver && userAddress?.equals(task.solver));

  const totalBounties = tasks.reduce((sum, task) => sum + task.bountyAmount.toNumber(), 0);

  if (!connected) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <Card className="max-w-md w-full mx-4">
          <CardContent className="p-8 text-center space-y-6">
            <div className="space-y-2">
              <Trophy className="h-16 w-16 text-primary mx-auto" />
              <h1 className="text-3xl font-bold">BountyHunter</h1>
              <p className="text-muted-foreground">
                Decentralized task marketplace on Solana
              </p>
            </div>
            
            <div className="space-y-4">
              <p>Connect your wallet to start earning SOL by completing tasks or posting bounties.</p>
              <WalletMultiButton className="!w-full !bg-primary hover:!bg-primary/90" />
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 text-sm">
              <div className="text-center">
                <div className="font-semibold">🎯 Post Tasks</div>
                <div className="text-muted-foreground">Get work done</div>
              </div>
              <div className="text-center">
                <div className="font-semibold">💰 Earn SOL</div>
                <div className="text-muted-foreground">Complete bounties</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
       <NetworkMismatchWarning />
      <header className="border-b border-border/40 bg-card/20 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <Trophy className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">BountyHunter</h1>
                <p className="text-sm text-muted-foreground">Decentralized Task Marketplace</p>
              </div>
            </div>
            
            {/* ✅ ADD NETWORK INDICATOR HERE */}
            <div className="flex items-center gap-4">
              <NetworkIndicator />
              <RentDebug />
              <CreateTaskDialog />
              <WalletMultiButton />
            </div>
          </div>
        </div>
      </header>

      {/* Stats */}
      <div className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-card/50 backdrop-blur-sm">
            <CardContent className="p-4 text-center">
              <Target className="h-8 w-8 text-primary mx-auto mb-2" />
              <div className="text-2xl font-bold">{tasks.length}</div>
              <div className="text-sm text-muted-foreground">Total Tasks</div>
            </CardContent>
          </Card>
          
          <Card className="bg-card/50 backdrop-blur-sm">
            <CardContent className="p-4 text-center">
              <Users className="h-8 w-8 text-green-400 mx-auto mb-2" />
              <div className="text-2xl font-bold">{openTasks.length}</div>
              <div className="text-sm text-muted-foreground">Open Tasks</div>
            </CardContent>
          </Card>
          
          <Card className="bg-card/50 backdrop-blur-sm">
            <CardContent className="p-4 text-center">
              <TrendingUp className="h-8 w-8 text-yellow-400 mx-auto mb-2" />
              <div className="text-2xl font-bold">{completedTasks.length}</div>
              <div className="text-sm text-muted-foreground">Completed</div>
            </CardContent>
          </Card>
          
          <Card className="bg-card/0 ">
            <CardContent className="p-4 text-center">
              <Trophy className="h-8 w-8 text-purple-400 mx-auto mb-2" />
              <div className="text-2xl font-bold">{formatSOL({ toNumber: () => totalBounties })} SOL</div>
              <div className="text-sm text-muted-foreground">Total Bounties</div>
            </CardContent>
          </Card>
        </div>

        {/* Tasks */}
        <Tabs defaultValue="all" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 bg-card/50">
            <TabsTrigger value="all">
              All Tasks
              <Badge variant="secondary" className="ml-2">{tasks.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="open">
              Open
              <Badge variant="secondary" className="ml-2">{openTasks.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="progress">
              In Progress
              <Badge variant="secondary" className="ml-2">{inProgressTasks.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="my-tasks">
              My Tasks
              <Badge variant="secondary" className="ml-2">{myTasks.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="assigned">
              Assigned to Me
              <Badge variant="secondary" className="ml-2">{myAssignedTasks.length}</Badge>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-4">
            <TaskList tasks={tasks} loading={loading} />
          </TabsContent>

          <TabsContent value="open" className="space-y-4">
            <TaskList tasks={openTasks} loading={loading} />
          </TabsContent>

          <TabsContent value="progress" className="space-y-4">
            <TaskList tasks={inProgressTasks} loading={loading} />
          </TabsContent>

          <TabsContent value="my-tasks" className="space-y-4">
            <TaskList tasks={myTasks} loading={loading} />
          </TabsContent>

          <TabsContent value="assigned" className="space-y-4">
            <TaskList tasks={myAssignedTasks} loading={loading} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function TaskList({ tasks, loading }: { tasks: any[], loading: boolean }) {
  if (loading) {
    return <Loading className="py-12" />;
  }

  if (tasks.length === 0) {
    return (
      <Card className="bg-card/50">
        <CardContent className="p-12 text-center">
          <Target className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-xl font-semibold mb-2">No tasks found</h3>
          <p className="text-muted-foreground">
            Be the first to create a task and start earning SOL!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
      {tasks.map((task) => (
        <TaskCard key={task.publicKey.toString()} task={task} />
      ))}
    </div>
  );
}
