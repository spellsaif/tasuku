"use client";

import React, { FC, ReactNode, useMemo } from 'react';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import {
    PhantomWalletAdapter,
    SolflareWalletAdapter,
    TorusWalletAdapter,
    LedgerWalletAdapter,
} from '@solana/wallet-adapter-wallets';
import { clusterApiUrl } from '@solana/web3.js';

require('@solana/wallet-adapter-react-ui/styles.css');

interface WalletContextProviderProps {
    children: ReactNode;
}

export const WalletContextProvider: FC<WalletContextProviderProps> = ({ children }) => {
    //  FORCE DEVNET - This was likely your issue
    const network = WalletAdapterNetwork.Devnet;
    
    //  EXPLICIT DEVNET ENDPOINT
    const endpoint = useMemo(() => {
        return process.env.NEXT_PUBLIC_RPC_URL ?? 'https://api.devnet.solana.com'; // Explicit devnet URL
    }, []);

     console.log('🌐 Wallet Provider using endpoint:', endpoint);
    const wallets = useMemo(
        () => [
            new PhantomWalletAdapter(),
            new SolflareWalletAdapter(),
            new TorusWalletAdapter(),
            new LedgerWalletAdapter(),
        ],
        [network]
    );

    return (
        <ConnectionProvider endpoint={endpoint}>
            <WalletProvider wallets={wallets} autoConnect>
                <div className='z-100'>
                <WalletModalProvider>
                    {children}
                </WalletModalProvider>
                </div>
            </WalletProvider>
        </ConnectionProvider>
    );
};
