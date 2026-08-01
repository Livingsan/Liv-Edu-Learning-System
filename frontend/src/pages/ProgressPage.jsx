import { useState, useEffect } from 'react';
import { useUser } from '../context/UserContext';
import {
  logProgress, analyzeProgress, getProgressHistory
} from '../services/api';
import {
  FiTrendingUp, FiPlusCircle, FiZap, FiCalendar,
  FiActivity, FiHeart, FiStar
} from 'react-icons/fi';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Area, AreaChart
} from 'recharts';
import toast from 'react-hot-toast';

const MOODS = [
  { label: '💪 Strong',    value: 'strong' },
  { label: '😊 Good',      value: 'good' },
  { label: '😐 Okay',      value: 'okay' },
  { label: '😴 Tired',     value: 'tired' },
  { label: '😫 Exhausted', value: 'exhausted' },
];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass-card p-3 text-xs border border-brand-500/30">
        <p className="text-white/60 mb-1">{label}</p>
        <p className="text-brand-400 font-bold">{payload[0].value} kg</p>
      </div>
    );
  }
  return null;
};

export default function ProgressPage() {
  const { userId, profile } = useUser();
  const [tab, setTab]         = useState('log');
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState('');
  const [history, setHistory] = useState([]);

  const [form, setForm] = useState({
    weight: '', workouts_done: '', feeling: 'good', notes: ''
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const fetchHistory = async () => {
    try {
      const r = await getProgressHistory(userId);
      setHistory(r.data.reverse()); // Oldest first for chart
    } catch {}
  };

  useEffect(() => { if (userId) fetchHistory(); }, [userId]);

  const handleLog = async () => {
    if (!form.weight) { toast.error('Weight is required'); return; }
    setLoading(true);
    try {
      await logProgress(userId, {
        weight: Number(form.weight),
        workouts_done: Number(form.workouts_done) || 0,
        feeling: form.feeling,
        notes: form.notes,
      });
      toast.success('Progress logged! 📊');
      setForm({ weight: '', workouts_done: '', feeling: 'good', notes: '' });
      fetchHistory();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to log progress');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async () => {
    setLoading(true);
    setAnalysis('');
    try {
      const r = await analyzeProgress(userId);
      setAnalysis(r.data.analysis);
      toast.success('Analysis complete! 🔍');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Log some progress first');
    } finally {
      setLoading(false);
    }
  };

  // Chart data
  const chartData = history.map(e => ({
    date: new Date(e.logged_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
    weight: e.weight,
  }));

  const latestWeight = history.length > 0 ? history[history.length - 1].weight : profile?.weight;
  const startWeight  = history.length > 0 ? history[0].weight : profile?.weight;
  const weightChange = history.length > 1 ? (latestWeight - startWeight).toFixed(1) : null;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="glass-card p-6 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center">
            <FiTrendingUp className="text-orange-400" size={22} />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl text-white">Progress Tracker</h1>
            <p className="text-xs text-white/40">Log workouts · Track weight · Get AI analysis</p>
          </div>
        </div>
        <div className="flex gap-2">
          {['log', 'chart', 'analyze'].map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all duration-200
                ${tab === t ? 'bg-orange-500/20 text-orange-400 border border-orange-500/40'
                            : 'text-white/50 hover:text-white hover:bg-white/5'}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="glass-card p-4 text-center">
          <div className="font-bold text-xl text-white">{latestWeight ?? '—'}<span className="text-sm text-white/40 ml-1">kg</span></div>
          <div className="text-xs text-white/40 mt-0.5">Current Weight</div>
        </div>
        <div className="glass-card p-4 text-center">
          <div className={`font-bold text-xl ${weightChange === null ? 'text-white' : weightChange < 0 ? 'text-brand-400' : 'text-red-400'}`}>
            {weightChange !== null ? `${weightChange > 0 ? '+' : ''}${weightChange}` : '—'}
            <span className="text-sm text-white/40 ml-1">kg</span>
          </div>
          <div className="text-xs text-white/40 mt-0.5">Total Change</div>
        </div>
        <div className="glass-card p-4 text-center">
          <div className="font-bold text-xl text-white">{history.length}</div>
          <div className="text-xs text-white/40 mt-0.5">Logs Recorded</div>
        </div>
      </div>

      {/* LOG TAB */}
      {tab === 'log' && (
        <div className="glass-card p-6 space-y-5">
          <div className="flex items-center gap-3 mb-2">
            <FiPlusCircle className="text-orange-400" size={20} />
            <h2 className="font-display font-bold text-lg text-white">Log Today's Progress</h2>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-white/50 mb-1.5">Current Weight (kg) *</label>
              <input className="input-field" type="number" placeholder={profile?.weight || '70'}
                value={form.weight} onChange={e => set('weight', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-white/50 mb-1.5">Workouts This Week</label>
              <input className="input-field" type="number" placeholder="3" min="0" max="7"
                value={form.workouts_done} onChange={e => set('workouts_done', e.target.value)} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-white/50 mb-2">How are you feeling?</label>
            <div className="flex flex-wrap gap-2">
              {MOODS.map(m => (
                <button key={m.value} onClick={() => set('feeling', m.value)}
                  className={`px-3 py-2 rounded-xl text-sm transition-all duration-200
                    ${form.feeling === m.value
                      ? 'bg-orange-500/20 border border-orange-500/50 text-orange-300'
                      : 'bg-white/5 border border-white/10 text-white/60 hover:border-white/20 hover:text-white'}`}>
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-white/50 mb-1.5">Notes (optional)</label>
            <textarea className="input-field resize-none" rows={2}
              placeholder="e.g. Felt great today, PR on bench press..."
              value={form.notes} onChange={e => set('notes', e.target.value)} />
          </div>

          <button className="btn-primary w-full" onClick={handleLog} disabled={loading}
            style={{ background: 'linear-gradient(135deg,#ea580c,#c2410c)' }}>
            {loading ? <><span className="spinner" /> Saving...</> : <><FiPlusCircle /> Log Progress</>}
          </button>
        </div>
      )}

      {/* CHART TAB */}
      {tab === 'chart' && (
        <div className="space-y-4">
          <h2 className="section-title">Weight Over Time</h2>
          {chartData.length < 2 ? (
            <div className="glass-card p-10 text-center text-white/30">
              <FiTrendingUp size={36} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm">Log at least 2 entries to see your chart</p>
            </div>
          ) : (
            <div className="glass-card p-6">
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#22c55e" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="date" tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 11 }} axisLine={false} tickLine={false}
                    domain={['auto', 'auto']} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="weight" stroke="#22c55e" strokeWidth={2}
                    fill="url(#weightGrad)" dot={{ fill: '#22c55e', r: 4, strokeWidth: 0 }}
                    activeDot={{ r: 6, fill: '#4ade80' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Progress entries list */}
          <h2 className="section-title mt-4">Progress History</h2>
          <div className="space-y-3">
            {[...history].reverse().map((entry, i) => (
              <div key={entry._id} className="glass-card-hover p-4 flex items-center gap-4">
                <div className="w-8 h-8 rounded-lg bg-orange-500/20 flex items-center justify-center text-orange-400 font-bold text-xs flex-shrink-0">
                  #{history.length - i}
                </div>
                <div className="flex-1 grid grid-cols-3 gap-3">
                  <div>
                    <div className="font-semibold text-white text-sm">{entry.weight} kg</div>
                    <div className="text-xs text-white/40">Weight</div>
                  </div>
                  <div>
                    <div className="font-semibold text-white text-sm">{entry.workouts_done ?? 0}</div>
                    <div className="text-xs text-white/40">Workouts</div>
                  </div>
                  <div>
                    <div className="font-semibold text-white text-sm capitalize">{entry.feeling}</div>
                    <div className="text-xs text-white/40">Feeling</div>
                  </div>
                </div>
                <div className="text-xs text-white/30 text-right">
                  {new Date(entry.logged_at).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ANALYZE TAB */}
      {tab === 'analyze' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <FiZap className="text-brand-400" size={20} />
            <h2 className="section-title">AI Progress Analysis</h2>
          </div>

          <div className="glass-card border-l-4 border-orange-500 p-4 flex items-start gap-3">
            <FiActivity className="text-orange-400 flex-shrink-0 mt-0.5" size={18} />
            <div>
              <p className="text-sm text-white/70">
                AI will analyze your last <strong className="text-white">7 progress entries</strong> and
                provide personalized feedback, pattern detection, and actionable suggestions.
              </p>
            </div>
          </div>

          <div className="text-center py-4">
            <button className="btn-primary px-10 py-4 text-base" onClick={handleAnalyze} disabled={loading}
              style={{ background: 'linear-gradient(135deg,#f97316,#ea580c)' }}>
              {loading
                ? <><span className="spinner" /> Analyzing your progress...</>
                : <><FiZap size={18} /> Analyze My Progress</>}
            </button>
          </div>

          {analysis && (
            <div className="animate-slide-up">
              <div className="ai-output">{analysis}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
