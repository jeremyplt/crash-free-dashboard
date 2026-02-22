'use client';

import { useState, useMemo } from 'react';

interface DayData { date: string; sessions: number; crashes: number; }
interface Release { version: string; days: DayData[]; }

function generateSampleData(version: string, baseCrashRate: number, days: number): DayData[] {
  const data: DayData[] = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const sessions = 5000 + Math.floor(Math.random() * 3000);
    const crashes = Math.floor(sessions * baseCrashRate * (0.7 + Math.random() * 0.6));
    data.push({ date: d.toISOString().split('T')[0], sessions, crashes });
  }
  return data;
}

function CrashFreeBar({ pct, label, isTarget }: { pct: number; label: string; isTarget?: boolean }) {
  const color = pct >= 99.5 ? '#22c55e' : pct >= 99 ? '#f59e0b' : '#ef4444';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
      <span style={{ fontSize: 11, color: '#888', width: 60, textAlign: 'right' }}>{label}</span>
      <div style={{ flex: 1, background: '#1a1a2e', borderRadius: 3, height: 16, position: 'relative', overflow: 'hidden' }}>
        <div style={{ background: color, height: '100%', width: `${Math.max(0, (pct - 95) * 20)}%`, borderRadius: 3, transition: 'width 0.3s' }} />
        {isTarget && <div style={{ position: 'absolute', left: `${(99.5 - 95) * 20}%`, top: 0, bottom: 0, width: 2, background: '#fff4', zIndex: 1 }} />}
      </div>
      <span style={{ fontSize: 13, fontWeight: 700, color, width: 60 }}>{pct.toFixed(2)}%</span>
    </div>
  );
}

export default function Home() {
  const [releases] = useState<Release[]>([
    { version: '1.2.9', days: generateSampleData('1.2.9', 0.002, 14) },
    { version: '1.2.8', days: generateSampleData('1.2.8', 0.005, 30) },
    { version: '1.2.7', days: generateSampleData('1.2.7', 0.008, 30) },
  ]);
  const [selectedRelease, setSelectedRelease] = useState(0);

  const release = releases[selectedRelease];
  const stats = useMemo(() => {
    const totalSessions = release.days.reduce((s, d) => s + d.sessions, 0);
    const totalCrashes = release.days.reduce((s, d) => s + d.crashes, 0);
    const crashFree = ((1 - totalCrashes / totalSessions) * 100);
    const last7 = release.days.slice(-7);
    const last7Sessions = last7.reduce((s, d) => s + d.sessions, 0);
    const last7Crashes = last7.reduce((s, d) => s + d.crashes, 0);
    const crashFree7 = ((1 - last7Crashes / last7Sessions) * 100);
    const last24Sessions = release.days[release.days.length - 1]?.sessions || 0;
    const last24Crashes = release.days[release.days.length - 1]?.crashes || 0;
    const crashFree24 = last24Sessions > 0 ? ((1 - last24Crashes / last24Sessions) * 100) : 100;
    return { totalSessions, totalCrashes, crashFree, crashFree7, crashFree24 };
  }, [release]);

  const fmt = (n: number) => n.toLocaleString();

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '40px 20px' }}>
      <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>💥 Crash-Free Dashboard</h1>
      <p style={{ color: '#888', marginBottom: 24 }}>Monitor crash-free rates across releases</p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {releases.map((r, i) => (
          <button key={r.version} onClick={() => setSelectedRelease(i)}
            style={{ padding: '8px 16px', borderRadius: 8, border: `1px solid ${i === selectedRelease ? '#3b82f6' : '#333'}`, background: i === selectedRelease ? '#3b82f620' : '#111', color: i === selectedRelease ? '#3b82f6' : '#888', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
            v{r.version}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
        {[
          { label: 'Crash-Free Rate', value: `${stats.crashFree.toFixed(2)}%`, color: stats.crashFree >= 99.5 ? '#22c55e' : stats.crashFree >= 99 ? '#f59e0b' : '#ef4444' },
          { label: 'Total Sessions', value: fmt(stats.totalSessions), color: '#3b82f6' },
          { label: 'Total Crashes', value: fmt(stats.totalCrashes), color: '#ef4444' },
          { label: 'Target', value: '99.50%', color: '#888' },
        ].map(({ label, value, color }) => (
          <div key={label} style={{ background: '#111', borderRadius: 12, padding: 16, border: '1px solid #222', textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 4 }}>{label}</div>
            <div style={{ fontSize: 24, fontWeight: 700, color }}>{value}</div>
          </div>
        ))}
      </div>

      <div style={{ background: '#111', borderRadius: 12, padding: 20, border: '1px solid #222', marginBottom: 24 }}>
        <h3 style={{ fontSize: 14, margin: '0 0 16px 0', color: '#888' }}>Crash-Free Rate Over Time</h3>
        <CrashFreeBar pct={stats.crashFree24} label="24h" isTarget />
        <CrashFreeBar pct={stats.crashFree7} label="7 days" isTarget />
        <CrashFreeBar pct={stats.crashFree} label="All time" isTarget />
        <div style={{ fontSize: 11, color: '#666', marginTop: 8 }}>Dashed line = 99.5% target · Scale: 95% to 100%</div>
      </div>

      <div style={{ background: '#111', borderRadius: 12, padding: 20, border: '1px solid #222' }}>
        <h3 style={{ fontSize: 14, margin: '0 0 12px 0', color: '#888' }}>Daily Breakdown (v{release.version})</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
          {release.days.slice(-14).map((day, i) => {
            const cfr = (1 - day.crashes / day.sessions) * 100;
            const color = cfr >= 99.5 ? '#22c55e' : cfr >= 99 ? '#f59e0b' : '#ef4444';
            return (
              <div key={i} style={{ background: `${color}15`, borderRadius: 6, padding: 8, textAlign: 'center', border: `1px solid ${color}30` }}>
                <div style={{ fontSize: 10, color: '#888' }}>{day.date.slice(5)}</div>
                <div style={{ fontSize: 14, fontWeight: 700, color }}>{cfr.toFixed(1)}%</div>
                <div style={{ fontSize: 9, color: '#666' }}>{day.crashes} crashes</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
