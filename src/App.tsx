import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import GetNumberPanel from './components/GetNumberPanel';
import ConsolePanel from './components/ConsolePanel';
import ForwardingPanel from './components/ForwardingPanel';
import SummaryPanel from './components/SummaryPanel';
import ApiSettingsPanel from './components/ApiSettingsPanel';
import { ServiceAccess, OtpLog, ConsoleHit } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState('get-number');
  
  // App Config and credentials info
  const [apiKeyMasked, setApiKeyMasked] = useState('***');
  const [balance, setBalance] = useState(100.00); // starts at $100 for tracking demo/spent credits

  // API State
  const [services, setServices] = useState<ServiceAccess[]>([]);
  const [loadingServices, setLoadingServices] = useState(false);
  const [successOtps, setSuccessOtps] = useState<OtpLog[]>([]);
  const [consoleHits, setConsoleHits] = useState<ConsoleHit[]>([]);
  const [loadingHits, setLoadingHits] = useState(false);

  // Fetch Masked API Config Info
  const fetchConfigInfo = async () => {
    try {
      const res = await fetch('/api/config');
      const data = await res.json();
      if (data.status === 'ok') {
        setApiKeyMasked(data.apiKeyMasked);
      }
    } catch (e) {
      console.error('Error fetching API key config:', e);
    }
  };

  // Fetch Live Access Ranges & Services
  const fetchLiveAccess = async () => {
    setLoadingServices(true);
    try {
      const res = await fetch('/api/liveaccess');
      const data = await res.json();
      if (data.meta && data.meta.code === 200 && data.data) {
        setServices(data.data.services || []);
      }
    } catch (e) {
      console.error('Error fetching liveaccess services:', e);
    } finally {
      setLoadingServices(false);
    }
  };

  // Fetch Success OTPs
  const fetchSuccessOtps = async () => {
    try {
      const res = await fetch('/api/success-otp');
      const data = await res.json();
      if (data.meta && data.meta.code === 200 && data.data) {
        setSuccessOtps(data.data.otps || []);
      }
    } catch (e) {
      console.error('Error fetching success OTPs:', e);
    }
  };

  // Fetch Global Ticker (Console)
  const fetchConsoleHits = async () => {
    setLoadingHits(true);
    try {
      const res = await fetch('/api/console');
      const data = await res.json();
      if (data.meta && data.meta.code === 200 && data.data) {
        setConsoleHits(data.data.hits || []);
      }
    } catch (e) {
      console.error('Error fetching console hits:', e);
    } finally {
      setLoadingHits(false);
    }
  };

  // Run on mount
  useEffect(() => {
    fetchConfigInfo();
    fetchLiveAccess();
    fetchSuccessOtps();
    fetchConsoleHits();

    // Set up separate polling frequencies
    const fastPoll = setInterval(() => {
      fetchSuccessOtps();
    }, 4000);

    const slowPoll = setInterval(() => {
      fetchLiveAccess();
      fetchConsoleHits();
    }, 12000);

    return () => {
      clearInterval(fastPoll);
      clearInterval(slowPoll);
    };
  }, []);

  // Sync balance with number of allocated numbers (e.g. deduct $0.15 per allocation)
  useEffect(() => {
    const fetchAllocatedCount = async () => {
      try {
        const res = await fetch('/api/local-numbers');
        const data = await res.json();
        if (data.status === 'success' && Array.isArray(data.data)) {
          // Calculate estimated balance (start at $100, subtract $0.15 for every allocated number)
          const spent = data.data.length * 0.15;
          setBalance(Math.max(10.0, 100.0 - spent));
        }
      } catch (e) {
        console.error(e);
      }
    };
    fetchAllocatedCount();
  }, [successOtps]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 font-sans text-slate-100">
      {/* Side Navigation Bar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        balance={balance}
        apiKeyMasked={apiKeyMasked}
      />

      {/* Main Content Dashboard Panel Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {activeTab === 'get-number' && (
          <GetNumberPanel
            services={services}
            loadingServices={loadingServices}
            onRefreshServices={fetchLiveAccess}
            successOtps={successOtps}
            refreshOtps={fetchSuccessOtps}
          />
        )}

        {activeTab === 'console' && (
          <ConsolePanel
            consoleHits={consoleHits}
            loadingHits={loadingHits}
            onRefreshHits={fetchConsoleHits}
          />
        )}

        {activeTab === 'forwarding' && (
          <ForwardingPanel />
        )}

        {activeTab === 'summary' && (
          <SummaryPanel services={services} />
        )}

        {activeTab === 'api-settings' && (
          <ApiSettingsPanel />
        )}
      </main>
    </div>
  );
}
