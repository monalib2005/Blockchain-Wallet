// src/pages/WalletPage.tsx
import React, { useState } from "react";
import { Container, Typography, Tabs, Tab, Box, Paper } from "@mui/material";
import CreateWallet from "../component/createWallet";
import ImportWallet from "../component/importWallet";
import UnlockWallet from "../component/UnlockWallet";
import WalletDashboard from "../component/WalletDashboard";
import { useWallet } from "../Context/WalletContext";

type TabOption = "create" | "import" | "unlock";

export default function WalletPage() {
  const { wallet } = useWallet();
  const [tab, setTab] = useState<TabOption>("unlock");

  const handleTabChange = (event: React.SyntheticEvent, newValue: TabOption) => {
    setTab(newValue);
  };

  // If wallet is unlocked, show dashboard
  if (wallet) return <WalletDashboard />;

  return (
    <Container maxWidth="md" sx={{ mt: 6, mb: 6 }}>
      <Paper elevation={3} sx={{ p: 4, borderRadius: 3 }}>
        <Typography variant="h4" gutterBottom color="primary">
          My Wallet
        </Typography>
        <Typography variant="body1" color="textSecondary" gutterBottom>
          Manage your wallet — create a new one, import an existing one, or unlock your saved wallet.
        </Typography>

        <Box sx={{ borderBottom: 1, borderColor: "divider", mt: 3 }}>
          <Tabs
            value={tab}
            onChange={handleTabChange}
            textColor="primary"
            indicatorColor="primary"
            variant="fullWidth"
          >
            <Tab label="Create Wallet" value="create" />
            <Tab label="Import Wallet" value="import" />
            <Tab label="Unlock Wallet" value="unlock" />
          </Tabs>
        </Box>

        <Box sx={{ mt: 4 }}>
          {tab === "create" && <CreateWallet />}
          {tab === "import" && <ImportWallet />}
          {tab === "unlock" && <UnlockWallet />}
        </Box>
      </Paper>
    </Container>
  );
}
