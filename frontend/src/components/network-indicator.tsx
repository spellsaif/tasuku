"use client";

import { useConnection } from '@solana/wallet-adapter-react';
import { Badge } from '@/components/ui/badge';
import { Wifi } from 'lucide-react';

export function NetworkIndicator() {
  const { connection } = useConnection();
  
  const getNetworkName = (endpoint: string) => {
    if (endpoint.includes('devnet')) return 'Devnet';
    if (endpoint.includes('testnet')) return 'Testnet';
    if (endpoint.includes('mainnet')) return 'Mainnet';
    if (endpoint.includes('localhost') || endpoint.includes('127.0.0.1')) return 'Localnet';
    return 'Unknown';
  };

  const networkName = getNetworkName(connection.rpcEndpoint);
  
  const getNetworkColor = (network: string) => {
    switch (network) {
      case 'Devnet': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'Mainnet': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'Testnet': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'Localnet': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  return (
    <Badge className={`${getNetworkColor(networkName)} border gap-1`}>
      <Wifi className="h-3 w-3" />
      {networkName}
    </Badge>
  );
}
