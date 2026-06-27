import React from 'react';
import { LayoutDashboard, Radio, MessageSquare, ShieldAlert, Key, Settings, Power, Mail, Send } from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  balance: number;
  apiKeyMasked: string;
}

export default function Sidebar({ activeTab, setActiveTab, balance, apiKeyMasked }: SidebarProps) {
  const menuItems = [
    { id: 'get-number', label: 'Get Number', icon: Radio },
    { id: 'console', label: 'Console Feed', icon: MessageSquare },
    { id: 'forwarding', label: 'SMS Forwarding', icon: Send },
    { id: 'summary', label: 'Service Summary', icon: LayoutDashboard },
    { id: 'api-settings', label: 'API Settings', icon: Key },
  ];

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col h-screen text-slate-300 select-none">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-800 flex items-center gap-3">
        <div className="w-9 h-9 bg-emerald-500 rounded-lg flex items-center justify-center font-bold text-slate-950 shadow-lg shadow-emerald-500/20">
          VX
        </div>
        <div>
          <h1 className="font-sans font-bold text-slate-100 tracking-tight text-lg leading-none">
            VOLTXSMS
          </h1>
          <span className="text-[10px] text-slate-500 font-mono tracking-wider uppercase">
            M29 Premium Portal
          </span>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        <span className="px-3 text-[10px] font-mono tracking-widest text-slate-500 uppercase block mb-3">
          Dialer Panel
        </span>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group ${
                isActive
                  ? 'bg-emerald-500 text-slate-950 font-semibold shadow-lg shadow-emerald-500/10'
                  : 'hover:bg-slate-800/60 hover:text-slate-100'
              }`}
            >
              <Icon className={`w-4.5 h-4.5 transition-colors ${
                isActive ? 'text-slate-950' : 'text-slate-400 group-hover:text-slate-200'
              }`} />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Account Info Box */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/40 m-4 rounded-xl space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500 font-medium">Wallet Balance</span>
          <span className="text-[10px] bg-slate-800 text-slate-300 font-mono px-1.5 py-0.5 rounded font-bold">
            USD
          </span>
        </div>
        <div className="text-2xl font-mono font-bold text-emerald-400">
          ${balance.toFixed(2)}
        </div>
        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 font-mono">
          <span>API:</span>
          <span className="text-slate-300 select-all">{apiKeyMasked}</span>
        </div>
      </div>
    </aside>
  );
}
