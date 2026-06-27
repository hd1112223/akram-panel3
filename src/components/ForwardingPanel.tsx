import React, { useState, useEffect } from 'react';
import { Send, Power, ShieldAlert, CheckCircle2, XCircle, RotateCw, RefreshCw, Mail, MessageSquare, Globe } from 'lucide-react';
import { ForwardingConfig, ForwardingLog } from '../types';

export default function ForwardingPanel() {
  const [config, setConfig] = useState<ForwardingConfig>({
    enabled: false,
    telegramBotToken: '',
    telegramChatId: '',
    forwardEmail: '',
    webhookUrl: '',
  });

  const [logs, setLogs] = useState<ForwardingLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/forwarding/config');
      const data = await res.json();
      if (data.status === 'success') {
        setConfig(data.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/forwarding/logs');
      const data = await res.json();
      if (data.status === 'success') {
        setLogs(data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
    fetchLogs();
    const interval = setInterval(fetchLogs, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaveSuccess(false);

    try {
      const res = await fetch('/api/forwarding/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (data.status === 'success') {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      } else {
        setError(data.message || 'Failed to save configuration');
      }
    } catch (err: any) {
      setError(err.message || 'Network error saving configuration');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-slate-950 text-slate-100">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-emerald-400 font-mono text-xs uppercase tracking-widest block mb-1">
            System Extensions
          </span>
          <h2 className="text-3xl font-sans font-bold tracking-tight text-slate-100 flex items-center gap-2">
            <Send className="w-8 h-8 text-emerald-400" />
            SMS Forwarding Gateways
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Seamlessly route incoming OTP messages to Telegram groups, Slack webhooks, email endpoints, or custom servers.
          </p>
        </div>
        <button
          onClick={fetchLogs}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-lg text-sm font-medium transition"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh Log
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form: Config Setup */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSave} className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <Power className={`w-5 h-5 ${config.enabled ? 'text-emerald-400' : 'text-slate-500'}`} />
                <div>
                  <h3 className="font-semibold text-slate-200">Gateway Status</h3>
                  <p className="text-xs text-slate-500">Enable or disable all SMS forwarding integrations globally</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.enabled}
                  onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-300 after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500 peer-checked:after:bg-slate-950"></div>
              </label>
            </div>

            {/* Telegram Gateway Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-slate-300 font-medium">
                <MessageSquare className="w-4 h-4 text-sky-400" />
                <span>Telegram Bot Gateway</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Bot Token</label>
                  <input
                    type="password"
                    value={config.telegramBotToken}
                    onChange={(e) => setConfig({ ...config, telegramBotToken: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:border-emerald-500 outline-none transition"
                    placeholder="e.g. 523145412:AAFn8x..."
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Chat ID or Channel ID</label>
                  <input
                    type="text"
                    value={config.telegramChatId}
                    onChange={(e) => setConfig({ ...config, telegramChatId: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:border-emerald-500 outline-none transition"
                    placeholder="e.g. -1004124124"
                  />
                </div>
              </div>
            </div>

            {/* Webhook Gateway Section */}
            <div className="space-y-4 pt-4 border-t border-slate-800/60">
              <div className="flex items-center gap-2 text-slate-300 font-medium">
                <Globe className="w-4 h-4 text-emerald-400" />
                <span>Custom JSON Webhook Endpoint</span>
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Destination POST URL</label>
                <input
                  type="text"
                  value={config.webhookUrl}
                  onChange={(e) => setConfig({ ...config, webhookUrl: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:border-emerald-500 outline-none transition"
                  placeholder="https://yourserver.com/api/voltx-receiver"
                />
                <span className="text-[10px] text-slate-500 font-mono mt-1 block leading-relaxed">
                  Triggers an HTTP POST JSON payload with format: <code className="bg-slate-950 px-1 py-0.5 rounded text-slate-400">{"{ event, number, message, timestamp }"}</code>
                </span>
              </div>
            </div>

            {/* Email Gateway Section */}
            <div className="space-y-4 pt-4 border-t border-slate-800/60">
              <div className="flex items-center gap-2 text-slate-300 font-medium">
                <Mail className="w-4 h-4 text-indigo-400" />
                <span>Indicated Email Forwarding</span>
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Target Email Address</label>
                <input
                  type="email"
                  value={config.forwardEmail}
                  onChange={(e) => setConfig({ ...config, forwardEmail: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:border-emerald-500 outline-none transition"
                  placeholder="you@domain.com"
                />
              </div>
            </div>

            {/* Status Messages & Submit */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-800">
              <div className="text-xs">
                {saveSuccess && (
                  <span className="text-emerald-400 font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Configuration Saved Successfully!
                  </span>
                )}
                {error && (
                  <span className="text-red-400 font-medium flex items-center gap-1">
                    <ShieldAlert className="w-4 h-4" /> {error}
                  </span>
                )}
              </div>
              <button
                type="submit"
                disabled={saving}
                className="bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-500/30 text-slate-950 font-bold px-6 py-2 rounded-lg text-sm transition flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <RotateCw className="w-4 h-4 animate-spin" /> Saving...
                  </>
                ) : (
                  'Apply Settings'
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Live Forwarding Logs */}
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col h-[520px]">
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-4 block">
              Recent Forwarding Operations
            </h3>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {loading && logs.length === 0 ? (
                <div className="text-center py-20 text-slate-600">
                  <RotateCw className="w-6 h-6 animate-spin mx-auto mb-2 text-emerald-500/50" />
                  <span className="text-xs">Loading logs...</span>
                </div>
              ) : logs.length === 0 ? (
                <div className="text-center py-20 text-xs text-slate-600 space-y-2">
                  <p>No forwarding events logged yet.</p>
                  <p className="text-slate-700 max-w-xs mx-auto leading-relaxed">
                    When you allocate a number and an SMS (OTP) is received, the gateway routes it through the active configurations.
                  </p>
                </div>
              ) : (
                logs.map((log, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-slate-950 border border-slate-800/80 rounded-lg text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-300 font-mono">
                        {log.number}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {new Date(log.time).toLocaleTimeString()}
                      </span>
                    </div>
                    
                    <p className="text-slate-400 font-mono leading-normal bg-slate-900/50 p-1.5 rounded border border-slate-800/40">
                      {log.message}
                    </p>

                    <div className="flex items-center justify-between pt-1 border-t border-slate-800/40 text-[10px]">
                      <span className="flex items-center gap-1 text-slate-500 uppercase font-mono">
                        {log.type === 'telegram' && <MessageSquare className="w-3 h-3 text-sky-400" />}
                        {log.type === 'webhook' && <Globe className="w-3 h-3 text-emerald-400" />}
                        {log.type === 'email' && <Mail className="w-3 h-3 text-indigo-400" />}
                        {log.type}
                      </span>
                      {log.status === 'success' ? (
                        <span className="text-emerald-400 font-semibold flex items-center gap-0.5 font-mono">
                          <CheckCircle2 className="w-3 h-3" /> OK
                        </span>
                      ) : (
                        <span
                          className="text-red-400 font-semibold flex items-center gap-0.5 font-mono"
                          title={log.error}
                        >
                          <XCircle className="w-3 h-3" /> FAIL
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
