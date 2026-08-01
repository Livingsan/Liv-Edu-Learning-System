import { useState, useEffect } from 'react';
import { useUser } from '../context/UserContext';
import { getDashboardStats, getRecommendations } from '../services/api';
import {
  FiZap, FiTarget, FiTrendingUp, FiMessageCircle,
  FiActivity, FiAward, FiCalendar, FiClock
} from 'react-icons/fi';
import { GiMuscleUp, GiFruitBowl } from 'react-icons/gi';
import toast from 'react-hot-toast';

const StatCard = ({ icon: Icon, label, value, color = 'brand', sub }) => {
  const colors = {
    brand: 'text-brand-400 bg-brand-500/10 border-brand-500/20',
    cyan:  'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
    purple:'text-purple-400 bg-purple-500/10 border-purple-500/20',
    orange:'text-orange-400 bg-orange-500/10 border-orange-500/20',
  };
  return (
    <div className="stat-card glass-card-hover">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${colors[color]}`}>
        <Icon size={18} className={colors[color].split(' ')[0]} />
      </div>
      <div className="font-display font-bold text-3xl text-white mt-1">{value ?? '—'}</div>
      <div className="text-xs text-white/50">{label}</div>
      {sub && <div className="text-xs text-white/30 mt-1">{sub}</div>}
    </div>
  );
};

export default function Dashboard() {
  const { profile, userId } = useUser();
  const [stats, setStats] = useState(null);
  const [recs, setRecs] = useState('');
  const [loadingRecs, setLoadingRecs] = useState(false);

  useEffect(() => {
    if (!userId) return;
    getDashboardStats(userId)
      .then(r => setStats(r.data))
      .catch(() => {});
  }, [userId]);

  const fetchRecs = async () => {
    setLoadingRecs(true);
    try {
      const r = await getRecommendations(userId);
      setRecs(r.data.recommendations);
    } catch {
      toast.error('Could not fetch recommendations');
    } finally {
      setLoadingRecs(false);
    }
  };

  const bmi = profile
    ? (profile.weight / ((profile.height / 100) ** 2)).toFixed(1)
    : null;
  const bmiCategory = bmi
    ? bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese'
    : null;

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Hero greeting */}
      <div className="glass-card p-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-green-glow opacity-50 pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <p className="text-brand-400 text-sm font-semibold uppercase tracking-widest mb-1">
                {greeting()} 👋
              </p>
              <h1 className="font-display font-black text-4xl text-white">
                {profile?.name || 'Athlete'}
              </h1>
              <p className="text-white/50 mt-2 text-sm max-w-md">
                You're on the path to{' '}
                <span className="text-brand-400 font-semibold">{profile?.goal || 'your goal'}</span>.
                Let's crush it today!
              </p>
            </div>
            <div className="flex gap-3 flex-wrap">
              <div className="badge-green"><FiTarget size={11} /> {profile?.goal}</div>
              <div className="badge-blue"><FiActivity size={11} /> {profile?.experience}</div>
              {bmi && (
                <div className="badge-green"><FiAward size={11} /> BMI {bmi} · {bmiCategory}</div>
              )}
            </div>
          </div>

          {/* Profile quick stats */}
          <div className="flex gap-6 mt-6 flex-wrap">
            {[
              { label: 'Weight', value: `${profile?.weight} kg` },
              { label: 'Height', value: `${profile?.height} cm` },
              { label: 'Age', value: `${profile?.age} yrs` },
              { label: 'Activity', value: profile?.activity_level },
            ].map(item => (
              <div key={item.label} className="text-center">
                <div className="font-bold text-white">{item.value}</div>
                <div className="text-xs text-white/40">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div>
        <h2 className="section-title mb-4">Your Activity</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={GiMuscleUp}    label="Workouts Generated" value={stats?.workouts_generated}  color="brand" />
          <StatCard icon={GiFruitBowl}   label="Diet Plans Made"    value={stats?.diet_plans_generated} color="cyan" />
          <StatCard icon={FiMessageCircle} label="AI Chat Sessions" value={stats?.chat_messages}        color="purple" />
          <StatCard icon={FiTrendingUp}  label="Progress Logs"      value={stats?.progress_entries}     color="orange"
            sub={stats?.current_weight ? `Current: ${stats.current_weight}kg` : null} />
        </div>
      </div>

      {/* Smart Recommendations */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="section-title">Smart Recommendations</h2>
            <p className="section-subtitle">AI-powered insights based on your data</p>
          </div>
          <button className="btn-secondary text-xs px-4 py-2" onClick={fetchRecs} disabled={loadingRecs}>
            {loadingRecs ? <><span className="spinner" /> Analyzing...</> : <><FiZap /> Get Insights</>}
          </button>
        </div>

        {recs ? (
          <div className="ai-output animate-slide-up">
            {recs}
          </div>
        ) : (
          <div className="glass-card p-8 text-center text-white/30">
            <FiZap size={32} className="mx-auto mb-3 text-white/20" />
            <p className="text-sm">Click "Get Insights" to receive personalized AI recommendations</p>
          </div>
        )}
      </div>

      {/* Quick Action Cards */}
      <div>
        <h2 className="section-title mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            { icon: GiMuscleUp,        label: 'Generate Workout',   sub: 'Weekly plan',       path: '/workout',   color: 'brand' },
            { icon: GiFruitBowl,       label: 'Get Diet Plan',      sub: 'Nutrition guide',   path: '/diet',      color: 'cyan' },
            { icon: FiMessageCircle,   label: 'AI Chat',            sub: 'Ask anything',      path: '/chat',      color: 'purple' },
            { icon: FiTrendingUp,      label: 'Log Progress',       sub: 'Track weight',      path: '/progress',  color: 'orange' },
            { icon: FiCalendar,        label: 'View History',       sub: 'Past plans',        path: '/workout',   color: 'brand' },
            { icon: FiClock,           label: 'Safety Check',       sub: 'Injury guidance',   path: '/chat',      color: 'purple' },
          ].map(card => (
            <a key={card.label} href={card.path}
              className="glass-card-hover p-5 cursor-pointer block">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3
                ${card.color === 'brand'  ? 'bg-brand-500/15 text-brand-400' :
                  card.color === 'cyan'   ? 'bg-cyan-500/15 text-cyan-400' :
                  card.color === 'purple' ? 'bg-purple-500/15 text-purple-400' :
                                            'bg-orange-500/15 text-orange-400'}`}>
                <card.icon size={20} />
              </div>
              <div className="font-semibold text-sm text-white">{card.label}</div>
              <div className="text-xs text-white/40 mt-0.5">{card.sub}</div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
