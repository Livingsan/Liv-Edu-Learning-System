import { useState, useEffect } from 'react';
import { useUser } from '../context/UserContext';
import { generateDiet, getDietHistory } from '../services/api';
import { GiFruitBowl } from 'react-icons/gi';
import { FiZap, FiClock, FiCalendar, FiRefreshCw } from 'react-icons/fi';
import toast from 'react-hot-toast';

export default function DietPage() {
  const { userId, profile } = useUser();
  const [plan, setPlan]       = useState('');
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab]         = useState('generate');

  const fetchHistory = async () => {
    try {
      const r = await getDietHistory(userId);
      setHistory(r.data);
    } catch {}
  };

  useEffect(() => { if (userId) fetchHistory(); }, [userId]);

  const handleGenerate = async () => {
    setLoading(true);
    setPlan('');
    try {
      const r = await generateDiet(userId);
      setPlan(r.data.diet_plan);
      fetchHistory();
      toast.success('Diet plan ready! 🥗');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to generate plan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="glass-card p-6 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center">
            <GiFruitBowl className="text-cyan-400" size={24} />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl text-white">Diet Planner</h1>
            <p className="text-xs text-white/40">Personalized nutrition for {profile?.goal}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {['generate', 'history'].map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all duration-200
                ${tab === t ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40' : 'text-white/50 hover:text-white hover:bg-white/5'}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'generate' && (
        <>
          {/* Calorie info cards */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Goal',    value: profile?.goal,         hint: 'Your fitness target' },
              { label: 'Weight',  value: `${profile?.weight}kg`, hint: 'Current body weight' },
              { label: 'Activity',value: profile?.activity_level, hint: 'Daily movement level' },
            ].map(item => (
              <div key={item.label} className="glass-card p-4 text-center">
                <div className="font-semibold text-white text-sm">{item.value}</div>
                <div className="text-xs text-white/40 mt-0.5">{item.label}</div>
                <div className="text-xs text-white/20 mt-1 italic">{item.hint}</div>
              </div>
            ))}
          </div>

          {/* Meal tip banner */}
          <div className="glass-card border-l-4 border-cyan-500 p-4 flex items-center gap-3">
            <GiFruitBowl className="text-cyan-400 flex-shrink-0" size={22} />
            <p className="text-sm text-white/70">
              Your diet plan will be tailored to your <span className="text-cyan-400 font-semibold">{profile?.goal}</span> goal,
              with balanced macros and realistic meals based on your profile.
            </p>
          </div>

          {/* Generate button */}
          <div className="text-center py-4">
            <button className="btn-primary px-10 py-4 text-base" onClick={handleGenerate} disabled={loading}
              style={{ background: loading ? undefined : 'linear-gradient(135deg,#0891b2,#0e7490)' }}>
              {loading
                ? <><span className="spinner" /> Creating your nutrition plan...</>
                : <><FiZap size={18} /> Generate Diet Plan</>}
            </button>
            {loading && (
              <p className="text-xs text-white/30 mt-3 animate-pulse">
                AI is building your personalized meal plan... 🥗
              </p>
            )}
          </div>

          {plan && (
            <div className="animate-slide-up">
              <div className="flex items-center justify-between mb-3">
                <h2 className="section-title">Your Diet Plan</h2>
                <button className="btn-ghost text-xs" onClick={handleGenerate} disabled={loading}>
                  <FiRefreshCw size={13} /> Regenerate
                </button>
              </div>
              <div className="ai-output">{plan}</div>
            </div>
          )}
        </>
      )}

      {tab === 'history' && (
        <div className="space-y-4">
          <h2 className="section-title">Past Diet Plans</h2>
          {history.length === 0 ? (
            <div className="glass-card p-10 text-center text-white/30">
              <GiFruitBowl size={36} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm">No plans yet. Generate your first diet plan!</p>
            </div>
          ) : (
            history.map((entry, i) => (
              <details key={entry._id} className="glass-card-hover p-5 cursor-pointer group">
                <summary className="flex items-center justify-between list-none">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold text-sm">
                      {i + 1}
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-white">Diet Plan #{history.length - i}</div>
                      <div className="text-xs text-white/40 flex items-center gap-1 mt-0.5">
                        <FiCalendar size={11} /> {new Date(entry.created_at).toLocaleDateString()}
                        <FiClock size={11} className="ml-2" /> {new Date(entry.created_at).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                  <span className="text-white/30 group-open:rotate-180 transition-transform duration-200">▼</span>
                </summary>
                <div className="mt-4 ai-output text-xs">{entry.plan}</div>
              </details>
            ))
          )}
        </div>
      )}
    </div>
  );
}
