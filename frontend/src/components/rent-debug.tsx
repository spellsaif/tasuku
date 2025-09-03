"use client";

import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function RentDebug() {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const [ataRent, setAtaRent] = useState<number | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [sufficient, setSufficient] = useState<boolean>(false);

  useEffect(() => {
    async function checkRent() {
      try {
        // 165 = Length of Associated Token Account (ATA)
        const rentLamports = await connection.getMinimumBalanceForRentExemption(165);
        setAtaRent(rentLamports);
        
        if (publicKey) {
          const currentBalance = await connection.getBalance(publicKey);
          setBalance(currentBalance);
          // Need rent + transaction fees (~0.005 SOL buffer)
          setSufficient(currentBalance > (rentLamports + 0.005 * 1e9));
        }
      } catch (error) {
        console.error('Rent calculation error:', error);
      }
    }
    checkRent();
  }, [connection, publicKey]);

  return (
    <Card className="bg-card/50 backdrop-blur-sm mb-4">
      <CardHeader>
        <CardTitle className="text-sm">💰 Rent Requirements</CardTitle>
      </CardHeader>
      <CardContent className="text-sm space-y-2">
        <div><strong>ATA Creation Rent:</strong> {ataRent !== null ? (ataRent/1e9).toFixed(6) + ' SOL' : 'Checking...'}</div>
        <div><strong>Your Balance:</strong> {balance !== null ? (balance/1e9).toFixed(6) + ' SOL' : 'Checking...'}</div>
        <div><strong>Status:</strong> {
          sufficient ? 
            <span className="text-green-400">✅ Sufficient for ATA creation</span> : 
            <span className="text-red-400">❌ Need more SOL for rent</span>
        }</div>
        {!sufficient && balance !== null && ataRent !== null && (
          <div className="text-yellow-400 text-xs mt-2">
            💡 Need ~{((ataRent + 0.005 * 1e9 - balance) / 1e9).toFixed(4)} more SOL
          </div>
        )}
      </CardContent>
    </Card>
  );
}
