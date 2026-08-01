import { useState, useEffect } from 'react';
import { useUser } from '../context/UserContext';
import { generateWorkout, getWorkoutHistory } from '../services/api';
import { GiMuscleUp } from 'react-icons/gi';
import { FiZap, FiClock, FiCalendar, FiRefreshCw } from 'react-icons/fi';
import toast from 'react-hot-toast';

export default function WorkoutPage() {
  const { userId, profile } = useUser();
  const [plan, setPlan]       = useState('');
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab]         = useState('generate');

  const fetchHistory = async () => {
    try {
      const r = await getWorkoutHistory(userId);
      setHistory(r.data);
    } catch {}
  };

  useEffect(() => { if (userId) fetchHistory(); }, [userId]);

  const handleGenerate = async () => {
    setLoading(true);
    setPlan('');
    try {
      const r = await generateWorkout(userId);
      setPlan(r.data.workout_plan);
      fetchHistory();
      toast.success('Workout plan generated! 💪');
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
          <div className="w-12 h-12 rounded-2xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center">
            <GiMuscleUp className="text-brand-400" size={24} />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl text-white">Workout Planner</h1>
            <p className="text-xs text-white/40">AI-generated weekly plan for {profile?.goal}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {['generate', 'history'].map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all duration-200
                ${tab === t ? 'bg-brand-500/20 text-brand-400 border border-brand-500/40' : 'text-white/50 hover:text-white hover:bg-white/5'}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'generate' && (
        <>
          {/* Profile summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Goal',       value: profile?.goal },
              { label: 'Level',      value: profile?.experience },
              { label: 'Weight',     value: `${profile?.weight}kg` },
              { label: 'Activity',   value: profile?.activity_level },
            ].map(item => (
              <div key={item.label} className="glass-card p-4 text-center">
                <div className="font-semibold text-white text-sm">{item.value}</div>
                <div className="text-xs text-white/40 mt-0.5">{item.label}</div>
              </div>
            ))}
          </div>

          {/* Generate button */}
          <div className="text-center py-4">
            <button className="btn-primary px-10 py-4 text-base" onClick={handleGenerate} disabled={loading}>
              {loading
                ? <><span className="spinner" /> Generating your plan (may take 30-60s)...</>
                : <><FiZap size={18} /> Generate Weekly Workout Plan</>}
            </button>
            {loading && (
              <p className="text-xs text-white/30 mt-3 animate-pulse">
                AI is crafting your personalized plan... ⏳
              </p>
            )}
          </div>

          {/* Result */}
          {plan && (
            <div className="animate-slide-up">
              <div className="flex items-center justify-between mb-3">
                <h2 className="section-title">Your Workout Plan</h2>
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
          <h2 className="section-title">Past Workout Plans</h2>
          {history.length === 0 ? (
            <div className="glass-card p-10 text-center text-white/30">
              <GiMuscleUp size={36} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm">No plans yet. Generate your first workout!</p>
            </div>
          ) : (
            history.map((entry, i) => (
              <details key={entry._id} className="glass-card-hover p-5 cursor-pointer group">
                <summary className="flex items-center justify-between list-none">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-brand-500/20 flex items-center justify-center text-brand-400 font-bold text-sm">
                      {i + 1}
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-white">Workout Plan #{history.length - i}</div>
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
