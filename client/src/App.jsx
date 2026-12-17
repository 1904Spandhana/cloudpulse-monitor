import { useEffect, useState } from 'react';
import api from './api';
import {
  Activity,
  Plus,
  RefreshCw,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Globe,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export default function App() {
  const [monitors, setMonitors] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pingingId, setPingingId] = useState(null);

  // Add Monitor Modal state
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', url: '', latencyThreshold: 1000 });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchAll = async () => {
    try {
      const [mRes, iRes] = await Promise.all([
        api.get('/monitors'),
        api.get('/incidents'),
      ]);
      setMonitors(mRes.data);
      setIncidents(iRes.data);
      if (!selectedId && mRes.data.length > 0) {
        setSelectedId(mRes.data[0]._id);
      }
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDetails = async (id) => {
    if (!id) return;
    try {
      const res = await api.get(`/monitors/${id}`);
      setDetails(res.data);
    } catch (err) {
      console.error('Details error:', err);
    }
  };

  useEffect(() => {
    fetchAll();
    const timer = setInterval(fetchAll, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (selectedId) fetchDetails(selectedId);
  }, [selectedId, monitors]);

  const handleAddMonitor = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/monitors', {
        name: form.name.trim(),
        url: form.url.trim(),
        latencyThreshold: Number(form.latencyThreshold) || 1000,
      });
      setForm({ name: '', url: '', latencyThreshold: 1000 });
      setShowModal(false);
      await fetchAll();
      setSelectedId(res.data._id);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create monitor');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePing = async (id, e) => {
    e.stopPropagation();
    setPingingId(id);
    try {
      await api.post(`/monitors/${id}/ping`);
      await fetchAll();
      if (selectedId === id) await fetchDetails(id);
    } catch (err) {
      console.error('Ping failed:', err);
    } finally {
      setPingingId(null);
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!confirm('Delete this monitor and all its logs?')) return;
    try {
      await api.delete(`/monitors/${id}`);
      if (selectedId === id) {
        setSelectedId(null);
        setDetails(null);
      }
      await fetchAll();
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const statusBadge = (status) => {
    if (status === 'UP')
      return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    if (status === 'DEGRADED')
      return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    if (status === 'DOWN')
      return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
    return 'bg-slate-500/15 text-slate-400 border-slate-500/30';
  };

  const upCount = monitors.filter((m) => m.currentStatus === 'UP').length;
  const downCount = monitors.filter((m) => m.currentStatus === 'DOWN').length;
  const openIncidents = incidents.filter((i) => i.status === 'OPEN').length;

  const chartData =
    details?.logs?.map((l) => ({
      time: new Date(l.checkedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      latency: l.responseTimeMs,
      status: l.state,
    })) || [];

  const latestLog =
    details?.logs?.length > 0 ? details.logs[details.logs.length - 1] : null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Navbar */}
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-400">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">CloudPulse</h1>
              <p className="text-xs text-slate-400">Real-Time Uptime & Latency Monitor</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchAll}
              className="px-3 py-2 text-sm rounded-lg border border-slate-700 hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
            <button
              onClick={() => setShowModal(true)}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-500 flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Monitor
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-6 space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
            <p className="text-xs text-slate-400 uppercase">Total Monitors</p>
            <p className="text-2xl font-bold mt-1">{monitors.length}</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
            <p className="text-xs text-slate-400 uppercase flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Operational
            </p>
            <p className="text-2xl font-bold text-emerald-400 mt-1">{upCount}</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
            <p className="text-xs text-slate-400 uppercase flex items-center gap-1">
              <XCircle className="w-3.5 h-3.5 text-rose-400" /> Down
            </p>
            <p className="text-2xl font-bold text-rose-400 mt-1">{downCount}</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
            <p className="text-xs text-slate-400 uppercase flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> Open Incidents
            </p>
            <p className="text-2xl font-bold text-amber-400 mt-1">{openIncidents}</p>
          </div>
        </div>

        {/* Main Grid: Monitors List + Selected Details */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Monitors List */}
          <div className="lg:col-span-1 space-y-3">
            <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
              Monitored Endpoints
            </h2>

            {loading ? (
              <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 text-sm">
                Loading monitors...
              </div>
            ) : monitors.length === 0 ? (
              <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 text-center space-y-2">
                <Globe className="w-8 h-8 text-slate-500 mx-auto" />
                <p className="text-sm text-slate-400">No monitors yet.</p>
                <button
                  onClick={() => setShowModal(true)}
                  className="text-xs text-indigo-400 hover:underline cursor-pointer"
                >
                  + Add your first endpoint
                </button>
              </div>
            ) : (
              monitors.map((m) => (
                <div
                  key={m._id}
                  onClick={() => setSelectedId(m._id)}
                  className={`p-4 rounded-xl border transition cursor-pointer ${
                    selectedId === m._id
                      ? 'bg-slate-800/80 border-indigo-500'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold truncate">{m.name}</h3>
                      <p className="text-xs text-slate-400 truncate mt-0.5">{m.url}</p>
                    </div>
                    <span
                      className={`px-2 py-0.5 text-xs font-medium rounded-full border ${statusBadge(
                        m.currentStatus
                      )}`}
                    >
                      {m.currentStatus}
                    </span>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {m.lastCheckedAt
                        ? new Date(m.lastCheckedAt).toLocaleTimeString()
                        : 'Pending'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => handlePing(m._id, e)}
                        disabled={pingingId === m._id}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${
                            pingingId === m._id ? 'animate-spin' : ''
                          }`}
                        />
                        Ping
                      </button>
                      <button
                        onClick={(e) => handleDelete(m._id, e)}
                        className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Right: Latency Chart, Diagnosis & Incidents */}
          <div className="lg:col-span-2 space-y-6">
            {details ? (
              <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold">{details.monitor.name}</h2>
                    <p className="text-xs text-slate-400">{details.monitor.url}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xs text-slate-400">Uptime (Last 50)</p>
                      <p className="text-lg font-bold text-emerald-400">
                        {details.uptimePercent}%
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400">Threshold</p>
                      <p className="text-sm font-semibold text-slate-200">
                        {details.monitor.latencyThreshold} ms
                      </p>
                    </div>
                  </div>
                </div>

                {/* Recharts Latency Graph */}
                <div className="h-64 w-full">
                  {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <defs>
                          <linearGradient id="latencyGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="time" stroke="#64748b" fontSize={11} />
                        <YAxis stroke="#64748b" fontSize={11} unit="ms" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            border: '1px solid #334155',
                            borderRadius: '8px',
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="latency"
                          stroke="#818cf8"
                          strokeWidth={2}
                          fill="url(#latencyGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-sm text-slate-500">
                      No ping logs yet. Click "Ping" to record latency.
                    </div>
                  )}
                </div>

                {/* Last Check Diagnosis & Timing Breakdown */}
                {latestLog && (
                  <div className="pt-4 border-t border-slate-800 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                        Last Check Diagnosis
                      </p>
                      <span className="text-xs text-slate-400">
                        Total: {latestLog.responseTimeMs} ms
                      </span>
                    </div>

                    <p className="text-sm text-slate-200 bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
                      {latestLog.diagnosis || 'No diagnosis recorded yet.'}
                    </p>

                    {latestLog.timings && latestLog.responseTimeMs > 0 && (
                      <div className="space-y-2">
                        <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-800">
                          {[
                            { label: 'DNS', val: latestLog.timings.dns, color: 'bg-sky-400' },
                            { label: 'TCP', val: latestLog.timings.tcp, color: 'bg-amber-400' },
                            { label: 'SSL', val: latestLog.timings.tls, color: 'bg-purple-400' },
                            { label: 'Server', val: latestLog.timings.ttfb, color: 'bg-indigo-400' },
                            { label: 'Download', val: latestLog.timings.download, color: 'bg-emerald-400' },
                          ].map((seg) =>
                            seg.val > 0 ? (
                              <div
                                key={seg.label}
                                style={{
                                  width: `${Math.max(
                                    (seg.val / latestLog.responseTimeMs) * 100,
                                    3
                                  )}%`,
                                }}
                                className={seg.color}
                                title={`${seg.label}: ${seg.val}ms`}
                              />
                            ) : null
                          )}
                        </div>

                        <div className="flex flex-wrap gap-3 text-xs text-slate-400">
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-sky-400" />
                            DNS: {latestLog.timings.dns}ms
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-amber-400" />
                            TCP: {latestLog.timings.tcp}ms
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-purple-400" />
                            SSL: {latestLog.timings.tls}ms
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-indigo-400" />
                            Server: {latestLog.timings.ttfb}ms
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-400" />
                            Download: {latestLog.timings.download}ms
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-10 rounded-xl bg-slate-900 border border-slate-800 text-center text-slate-400 text-sm">
                Select a monitor on the left to inspect its latency chart and uptime metrics.
              </div>
            )}

            {/* Global Incident Log */}
            <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
              <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
                Recent Incidents
              </h2>
              {incidents.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No incidents recorded. All systems running smoothly.
                </p>
              ) : (
                <div className="divide-y divide-slate-800">
                  {incidents.map((inc) => (
                    <div
                      key={inc._id}
                      className="py-3 flex items-center justify-between gap-4 text-sm"
                    >
                      <div>
                        <p className="font-medium">
                          {inc.monitorId?.name || 'Deleted Monitor'}{' '}
                          <span className="text-xs text-slate-400">
                            ({inc.errorMessage || 'Downtime'})
                          </span>
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Started: {new Date(inc.startedAt).toLocaleString()}
                          {inc.resolvedAt &&
                            ` • Resolved: ${new Date(inc.resolvedAt).toLocaleString()}`}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 text-xs font-medium rounded-full border ${
                          inc.status === 'OPEN'
                            ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                            : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        }`}
                      >
                        {inc.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Add Monitor Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-lg font-bold">Add New Monitor</h2>
            {error && (
              <p className="text-xs text-rose-400 bg-rose-500/10 p-2 rounded">
                {error}
              </p>
            )}
            <form onSubmit={handleAddMonitor} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Service Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., GitHub API"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Endpoint URL</label>
                <input
                  type="url"
                  required
                  placeholder="https://api.github.com"
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Latency Threshold (ms)
                </label>
                <input
                  type="number"
                  min={100}
                  value={form.latencyThreshold}
                  onChange={(e) =>
                    setForm({ ...form, latencyThreshold: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm rounded-lg border border-slate-700 hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-500 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Adding...' : 'Create Monitor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}