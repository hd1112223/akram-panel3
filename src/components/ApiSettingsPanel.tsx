import React, { useState, useEffect } from 'react';
import { Key, ShieldAlert, CheckCircle2, RotateCw, Play, Info } from 'lucide-react';

export default function ApiSettingsPanel() {
  const [maskedKey, setMaskedKey] = useState('***');
  const [isCustomKey, setIsCustomKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'failed'>('idle');
  const [testResult, setTestResult] = useState<string | null>(null);

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/config');
      const data = await res.json();
      if (data.status === 'ok') {
        setMaskedKey(data.apiKeyMasked);
        setIsCustomKey(data.isCustomKey);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleTestConnection = async () => {
    setTestStatus('testing');
    setTestResult(null);
    try {
      const res = await fetch('/api/liveaccess');
      const data = await res.json();
      if (data.meta && data.meta.code === 200) {
        setTestStatus('success');
        setTestResult('Successfully connected to VoltxSMS Public API! Credentials verified.');
      } else {
        setTestStatus('failed');
        setTestResult(data.message || `API error code: ${data.meta?.code}`);
      }
    } catch (err: any) {
      setTestStatus('failed');
      setTestResult(err.message || 'Connection failed.');
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-slate-950 text-slate-100">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-emerald-400 font-mono text-xs uppercase tracking-widest block mb-1">
            System Secrets
          </span>
          <h2 className="text-3xl font-sans font-bold tracking-tight text-slate-100 flex items-center gap-2">
            <Key className="w-8 h-8 text-emerald-400" />
            API Settings
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Securely configure your VoltxSMS M29 Public API integration.
          </p>
        </div>
      </div>

      <div className="max-w-3xl space-y-6">
        {/* Connection status box */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-6">
          <h3 className="text-sm font-semibold text-slate-200">
            Active Connection Profile
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-950/40 p-4 rounded-xl border border-slate-800/60 text-xs">
            <div className="space-y-1">
              <span className="text-slate-500 font-mono uppercase block">API Key (Masked)</span>
              <span className="font-mono text-sm font-bold text-slate-200 select-all">{maskedKey}</span>
            </div>
            <div className="space-y-1">
              <span className="text-slate-500 font-mono uppercase block">Profile Mode</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400 text-sm">
                {isCustomKey ? 'Custom User Key' : 'System Shared Key (MBO571YAFW2)'}
              </span>
            </div>
          </div>

          <div className="pt-2 flex items-center gap-4">
            <button
              onClick={handleTestConnection}
              disabled={testStatus === 'testing'}
              className="bg-slate-800 hover:bg-slate-700 disabled:bg-slate-800/40 text-slate-200 px-5 py-2.5 rounded-lg text-xs font-semibold tracking-wider uppercase transition flex items-center gap-2"
            >
              {testStatus === 'testing' ? (
                <>
                  <RotateCw className="w-4 h-4 animate-spin text-emerald-400" />
                  Testing...
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-emerald-400" />
                  Test Credentials
                </>
              )}
            </button>
            
            {testStatus === 'success' && (
              <span className="text-emerald-400 text-xs font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {testResult}
              </span>
            )}

            {testStatus === 'failed' && (
              <span className="text-red-400 text-xs font-semibold flex items-center gap-1">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                Error: {testResult}
              </span>
            )}
          </div>
        </div>

        {/* Info notice about custom key */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-4">
          <div className="flex gap-3 items-start">
            <Info className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
            <div className="space-y-2">
              <h4 className="font-semibold text-slate-200 text-sm">How to configure your own API Key?</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                By default, this panel uses the provided premium API Key <code className="bg-slate-950 px-1 py-0.5 rounded font-mono text-slate-300">MBO571YAFW2</code>.
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                If you wish to configure a custom personal key, you can do so safely without exposing your key in the browser source code!
                Simply go to the <strong className="text-slate-300">Settings</strong> panel in the AI Studio UI, declare a secret named <code className="bg-slate-950 px-1 py-0.5 rounded font-mono text-emerald-400">VOLTX_API_KEY</code>, and input your custom key value there.
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Our backend Express server is pre-programmed to automatically prioritize this environment variable, keeping your credential safe and hidden from standard network sniffers.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
