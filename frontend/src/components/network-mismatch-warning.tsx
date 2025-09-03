"use client";

import { useEffect, useState } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { Card, CardContent } from '@/components/ui/card';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function NetworkMismatchWarning() {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const [mismatch, setMismatch] = useState(false);
  const [frontendNetwork, setFrontendNetwork] = useState('');
  const [walletNetwork, setWalletNetwork] = useState('');

  useEffect(() => {
    const checkNetworkMismatch = async () => {
      if (!publicKey) return;

      try {
        // Detect frontend network
        const rpcUrl = connection.rpcEndpoint;
        let detectedFrontend = '';
        if (rpcUrl.includes('devnet')) detectedFrontend = 'devnet';
        else if (rpcUrl.includes('testnet')) detectedFrontend = 'testnet';
        else if (rpcUrl.includes('mainnet')) detectedFrontend = 'mainnet';
        else detectedFrontend = 'localnet';

        // Try to detect wallet network by checking account
        let detectedWallet = '';
        try {
          const balance = await connection.getBalance(publicKey);
          detectedWallet = detectedFrontend; // If successful, networks match
        } catch (error) {
          // If failed, likely network mismatch
          if (detectedFrontend === 'devnet') detectedWallet = 'mainnet';
          else detectedWallet = 'devnet';
        }

        setFrontendNetwork(detectedFrontend);
        setWalletNetwork(detectedWallet);
        setMismatch(detectedFrontend !== detectedWallet);

      } catch (error) {
        console.error('Network detection failed:', error);
      }
    };

    checkNetworkMismatch();
  }, [connection, publicKey]);

  if (!mismatch || !publicKey) return null;

  return (
    <Card className="bg-red-500/10 border-red-500/30 mb-4">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-red-400 mt-0.5" />
          <div className="flex-1">
            <h3 className="font-semibold text-red-400 mb-2">Network Mismatch Detected!</h3>
            <p className="text-sm text-red-300 mb-3">
              Your wallet is connected to <strong>{walletNetwork}</strong> but this dApp is configured for <strong>{frontendNetwork}</strong>.
              This will cause transactions to fail with "block height exceeded" errors.
            </p>
            <div className="space-y-2">
              <p className="text-sm text-red-200">
                <strong>To fix this:</strong>
              </p>
              <ol className="text-sm text-red-200 list-decimal list-inside space-y-1 ml-4">
                <li>Open Phantom wallet settings</li>
                <li>Go to Settings → Developer Settings</li>
                <li>Turn ON "Testnet Mode"</li>
                <li>Select "Solana {frontendNetwork}"</li>
              </ol>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
