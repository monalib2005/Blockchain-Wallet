// src/components/WalletDashboard.tsx
import React, { useEffect, useState } from "react";
import { useWallet } from "../Context/WalletContext";
import { ethers } from "ethers";
import {
  Container, Paper, Typography, Box, Button, CircularProgress, Chip,
  Card, CardContent, Alert, IconButton, useTheme, useMediaQuery,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, List, ListItem, ListItemText, Divider, Snackbar
} from "@mui/material";
import {
  ContentCopy, Refresh, AccountBalanceWallet, AccountBalance,
  QrCode
} from "@mui/icons-material";
import { QRCodeSVG } from "qrcode.react";

const RPC_URL = "http://127.0.0.1:8545"; // Ganache RPC

type TxItem = {
  hash: string;
  type: "eth";
  to: string;
  value: string; // ETH string
  status?: "pending" | "confirmed" | "failed";
};

export default function WalletDashboard() {
  const { wallet } = useWallet();
  const [balance, setBalance] = useState<string>("0");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [provider] = useState(() => new ethers.JsonRpcProvider(RPC_URL));
  const [signer, setSigner] = useState<ethers.JsonRpcSigner | null>(null);

  const [openQR, setOpenQR] = useState(false);
  const [openSendEth, setOpenSendEth] = useState(false);
  const [txHistory, setTxHistory] = useState<TxItem[]>([]);
  const [snack, setSnack] = useState<{ open: boolean; msg: string }>({ open: false, msg: "" });

  // Connect signer
  useEffect(() => {
    if (!wallet) return;
    const s = wallet.connect(provider);
    setSigner(s as any);
  }, [wallet, provider]);

  // Fetch all transactions involving this wallet
const fetchTxHistory = async (address: string) => {
  const latestBlock = await provider.getBlockNumber();
  const history: TxItem[] = [];

  for (let i = 0; i <= latestBlock; i++) {
    const block = await provider.getBlock(i, true); // includes tx hashes only
    if (!block || !block.transactions) continue;

    for (const txHash of block.transactions) {
      const tx = await provider.getTransaction(txHash); // fetch full tx

      if (!tx) continue;

      if (tx.from === address || tx.to === address) {
        history.push({
          hash: tx.hash,
          type: "eth",
          to: tx.to ?? "",
          value: ethers.formatEther(tx.value),
          status: "confirmed",
        });
      }
    }
  }

  return history;
};



useEffect(() => {
  if (!wallet) return;
  fetchTxHistory(wallet.address).then(setTxHistory);
}, [wallet]);


  // Save tx history to localStorage
  useEffect(() => {
  if (!wallet) return;
  const allTxs = JSON.parse(window.localStorage.getItem("txHistory") || "{}");
  allTxs[wallet.address] = txHistory; // save only current wallet's txs
  window.localStorage.setItem("txHistory", JSON.stringify(allTxs));
}, [txHistory, wallet]);


  // Fetch balance when wallet changes
  useEffect(() => {
    fetchBalance();
  }, [wallet]);

  // Fetch ETH balance
  const fetchBalance = async () => {
    if (!wallet) return;
    try {
      setLoading(true);
      setError("");
      const bal = await provider.getBalance(wallet.address);
      setBalance(parseFloat(ethers.formatEther(bal)).toFixed(6));
    } catch (err) {
      console.error("Failed to fetch balance:", err);
      setError("Failed to fetch balance. Make sure Ganache is running.");
    } finally {
      setLoading(false);
    }
  };

  // Send ETH
  const handleSendEth = async (to: string, amount: string) => {
    if (!signer) { setSnack({ open: true, msg: "No signer connected" }); return; }
    try {
      setSnack({ open: true, msg: "Sending transaction..." });

      // Compose & send transaction
      const tx = await signer.sendTransaction({
        to,
        value: ethers.parseEther(amount),
      });

      // Add to tx history as pending
      setTxHistory(prev => [{ hash: tx.hash, type: "eth", to, value: amount, status: "pending" }, ...prev]);

      // Wait for transaction to be mined
      await tx.wait();

      // Update status to confirmed
      setTxHistory(prev => prev.map(t => t.hash === tx.hash ? { ...t, status: "confirmed" } : t));

      // Refresh balance
      fetchBalance();

      setSnack({ open: true, msg: `ETH sent successfully! Tx: ${tx.hash}` });
    } catch (e: any) {
      console.error(e);
      setSnack({ open: true, msg: `Send failed: ${e?.message || e}` });
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setSnack({ open: true, msg: "Copied to clipboard" });
  };

  const formatAddress = (address: string) => `${address.slice(0, 6)}...${address.slice(-4)}`;

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      {!wallet ? (
        <Paper elevation={3} sx={{ p: 4, borderRadius: 3, textAlign: "center" }}>
          <AccountBalanceWallet sx={{ fontSize: 64, color: "primary.main", mb: 2 }} />
          <Typography variant="h5" color="text.secondary" gutterBottom>
            Wallet Not Connected
          </Typography>
          <Typography variant="body1" color="text.secondary">Please unlock your wallet to view the dashboard.</Typography>
        </Paper>
      ) : (
        <>
          <Box sx={{ textAlign: "center", mb: 4 }}>
            <AccountBalanceWallet sx={{ fontSize: 48, color: "primary.main", mb: 1 }} />
            <Typography variant="h3" fontWeight="bold" color="primary" gutterBottom>Wallet Dashboard</Typography>
            <Typography variant="subtitle1" color="text.secondary">Manage your Ethereum wallet on Ganache</Typography>
          </Box>

          {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 3 }}>
            <Box sx={{ width: { xs: "100%", md: "calc(50% - 12px)" } }}>
              <Card elevation={3}><CardContent sx={{ p: 3 }}>
                <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                  <AccountBalance sx={{ mr: 1, color: "primary.main" }} />
                  <Typography variant="h6" fontWeight="bold">Balance</Typography>
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                  <Typography variant="h4" fontWeight="bold" color="primary">
                    {loading ? <CircularProgress size={32} /> : `${balance} ETH`}
                  </Typography>
                  <IconButton onClick={fetchBalance} disabled={loading} sx={{ color: "primary.main" }}>
                    <Refresh />
                  </IconButton>
                </Box>
                <Typography variant="body2" color="text.secondary">Current ETH balance on local Ganache network</Typography>
              </CardContent></Card>
            </Box>

            <Box sx={{ width: { xs: "100%", md: "calc(50% - 12px)" } }}>
              <Card elevation={3}><CardContent sx={{ p: 3 }}>
                <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                  <QrCode sx={{ mr: 1, color: "primary.main" }} />
                  <Typography variant="h6" fontWeight="bold">Wallet Address</Typography>
                </Box>

                <Box sx={{ mb: 2 }}>
                  <Chip label={formatAddress(wallet.address)} variant="outlined" sx={{ fontFamily: "monospace", fontSize: "0.9rem", px: 1 }} />
                </Box>

                <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                  <Button size="small" variant="outlined" startIcon={<ContentCopy />} onClick={() => copyToClipboard(wallet.address)}>Copy Address</Button>
                  <Button size="small" variant="outlined" startIcon={<QrCode />} onClick={() => setOpenQR(true)}>Show QR</Button>
                </Box>
              </CardContent></Card>
            </Box>
          </Box>

          <Paper elevation={2} sx={{ p: 3, borderRadius: 3, mt: 3 }}>
            <Typography variant="h6" gutterBottom>Quick Actions</Typography>
            <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", mb: 2 }}>
              <Button variant="contained" onClick={fetchBalance}>Refresh Balance</Button>
              <Button variant="outlined" onClick={() => setOpenSendEth(true)}>Send ETH</Button>
              <Button variant="outlined" onClick={() => setOpenQR(true)}>Receive (QR)</Button>
            </Box>

            <Divider sx={{ my: 2 }} />

            <Typography variant="subtitle1">Recent Transactions</Typography>
            {txHistory.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>No outgoing transactions yet.</Typography>
            ) : (
              <List>
                {txHistory.map(tx => (
                  <ListItem key={tx.hash}>
                    <ListItemText
                      primary={`ETH → ${formatAddress(tx.to)} (${tx.value} ETH)`}
                      secondary={<span style={{ fontFamily: "monospace" }}>{tx.hash} — {tx.status}</span>}
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </Paper>
        </>
      )}

      {/* Send ETH Dialog */}
      <SendEthDialog open={openSendEth} onClose={() => setOpenSendEth(false)} onSend={handleSendEth} />

      {/* Receive QR Dialog */}
      <Dialog open={openQR} onClose={() => setOpenQR(false)}>
        <DialogTitle>Receive Address (QR)</DialogTitle>
        <DialogContent sx={{ textAlign: "center", p: 4 }}>
          <QRCodeSVG value={wallet ? wallet.address : ""} size={isMobile ? 160 : 240} />
          <Typography sx={{ mt: 2, fontFamily: "monospace" }}>{wallet?.address}</Typography>
        </DialogContent>
        <DialogActions><Button onClick={() => setOpenQR(false)}>Close</Button></DialogActions>
      </Dialog>

      <Snackbar open={snack.open} autoHideDuration={3000} onClose={() => setSnack({ open: false, msg: "" })} message={snack.msg} />
    </Container>
  );
}

// Send ETH Dialog Component
function SendEthDialog({ open, onClose, onSend }: { open: boolean; onClose: () => void; onSend: (to: string, amount: string) => void }) {
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");

  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>Send ETH</DialogTitle>
      <DialogContent>
        <TextField fullWidth label="Recipient address" value={to} onChange={e => setTo(e.target.value)} sx={{ mb: 2 }} />
        <TextField fullWidth label="Amount (ETH)" value={amount} onChange={e => setAmount(e.target.value)} />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={() => { onSend(to, amount); onClose(); }} variant="contained">Send</Button>
      </DialogActions>
    </Dialog>
  );
}
