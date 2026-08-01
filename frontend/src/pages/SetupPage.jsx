import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createProfile } from '../services/api';
import { useUser } from '../context/UserContext';
import { FiUser, FiTarget, FiActivity, FiArrowRight, FiZap } from 'react-icons/fi';
import toast from 'react-hot-toast';

const GOALS = ['Fat Loss', 'Muscle Gain', 'Maintenance', 'General Fitness', 'Endurance'];
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const GENDERS = ['Male', 'Female', 'Other'];

export default function SetupPage() {
  const navigate = useNavigate();
  const { saveUser } = useUser();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: '', age: '', gender: 'Male', weight: '', height: '',
    goal: 'Fat Loss', experience: 'Beginner',
    activity_level: 'Moderate', health_notes: ''
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    const required = ['name', 'age', 'weight', 'height'];
    for (const f of required) {
      if (!form[f]) { toast.error(`Please fill in: ${f}`); return; }
    }
    setLoading(true);
    try {
      const payload = {
        ...form,
        age: Number(form.age),
        weight: Number(form.weight),
        height: Number(form.height),
      };
      const res = await createProfile(payload);
      const { user } = res.data;
      saveUser(user._id, user);
      toast.success('Profile created! Welcome aboard 🎉');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      {/* Background orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-32 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-cyan-500/8 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-lg relative z-10">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-brand-500/20 border border-brand-500/30 mb-4 animate-float">
            <FiZap className="text-brand-400" size={36} />
          </div>
          <h1 className="font-display font-black text-4xl text-white">AI Fitness Coach</h1>
          <p className="text-white/40 mt-2 text-sm">Your personalized AI-powered fitness companion</p>
        </div>

        {/* Step indicators */}
        <div className="flex items-center justify-center gap-3 mb-8">
          {[1, 2].map(s => (
            <div key={s} className={`flex items-center gap-2`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300
                ${step >= s ? 'bg-brand-500 text-white' : 'bg-white/10 text-white/40'}`}>
                {s}
              </div>
              {s < 2 && <div className={`w-16 h-0.5 transition-all duration-300 ${step > s ? 'bg-brand-500' : 'bg-white/10'}`} />}
            </div>
          ))}
        </div>

        <div className="glass-card p-8 animate-slide-up">
          {step === 1 && (
            <div className="space-y-5">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-brand-500/20 flex items-center justify-center">
                  <FiUser className="text-brand-400" size={18} />
                </div>
                <div>
                  <h2 className="font-display font-bold text-xl text-white">Personal Info</h2>
                  <p className="text-xs text-white/40">Tell us about yourself</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-white/50 mb-1.5">Full Name *</label>
                <input className="input-field" placeholder="e.g. John Doe"
                  value={form.name} onChange={e => set('name', e.target.value)} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-white/50 mb-1.5">Age *</label>
                  <input className="input-field" type="number" placeholder="25" min="10" max="100"
                    value={form.age} onChange={e => set('age', e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/50 mb-1.5">Gender</label>
                  <select className="input-field" value={form.gender} onChange={e => set('gender', e.target.value)}>
                    {GENDERS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-white/50 mb-1.5">Weight (kg) *</label>
                  <input className="input-field" type="number" placeholder="70" min="30" max="250"
                    value={form.weight} onChange={e => set('weight', e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/50 mb-1.5">Height (cm) *</label>
                  <input className="input-field" type="number" placeholder="175" min="100" max="250"
                    value={form.height} onChange={e => set('height', e.target.value)} />
                </div>
              </div>

              <button className="btn-primary w-full mt-2" onClick={() => {
                if (!form.name || !form.age || !form.weight || !form.height) {
                  toast.error('Please fill all required fields'); return;
                }
                setStep(2);
              }}>
                Next Step <FiArrowRight />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-brand-500/20 flex items-center justify-center">
                  <FiTarget className="text-brand-400" size={18} />
                </div>
                <div>
                  <h2 className="font-display font-bold text-xl text-white">Fitness Goals</h2>
                  <p className="text-xs text-white/40">Let's tailor your experience</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-white/50 mb-2">Your Goal</label>
                <div className="grid grid-cols-2 gap-2">
                  {GOALS.map(g => (
                    <button key={g} onClick={() => set('goal', g)}
                      className={`px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 text-left
                        ${form.goal === g
                          ? 'bg-brand-500/20 border border-brand-500/60 text-brand-400'
                          : 'bg-white/5 border border-white/10 text-white/60 hover:border-white/20 hover:text-white'}`}>
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-white/50 mb-2">Experience Level</label>
                <div className="flex gap-2">
                  {LEVELS.map(l => (
                    <button key={l} onClick={() => set('experience', l)}
                      className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
                        ${form.experience === l
                          ? 'bg-brand-500/20 border border-brand-500/60 text-brand-400'
                          : 'bg-white/5 border border-white/10 text-white/60 hover:border-white/20 hover:text-white'}`}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-white/50 mb-1.5">Activity Level</label>
                <select className="input-field" value={form.activity_level} onChange={e => set('activity_level', e.target.value)}>
                  {['Sedentary', 'Light', 'Moderate', 'Active', 'Very Active'].map(a =>
                    <option key={a} value={a}>{a}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-white/50 mb-1.5">Health Notes (optional)</label>
                <textarea className="input-field resize-none" rows={2}
                  placeholder="Any injuries, conditions, or preferences..."
                  value={form.health_notes} onChange={e => set('health_notes', e.target.value)} />
              </div>

              <div className="flex gap-3 mt-2">
                <button className="btn-secondary flex-1" onClick={() => setStep(1)}>← Back</button>
                <button className="btn-primary flex-1" onClick={handleSubmit} disabled={loading}>
                  {loading ? <><span className="spinner" /> Creating...</> : <>Let's Go! <FiZap /></>}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
