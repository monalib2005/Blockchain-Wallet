import React from 'react';
import './App.css';
import WalletPage from './component/WalletPage';
import {WalletProvider} from './Context/WalletContext';


function App() {
  return (
    <div className="App">
      <WalletProvider>
        <WalletPage/>
       </WalletProvider>
    </div>
  );
}

export default App;
