import { useState } from 'react';
import { useUser } from '../context/UserContext';
import { updateProfile } from '../services/api';
import { FiUser, FiEdit3, FiSave, FiLogOut, FiShield, FiActivity } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const GOALS = ['Fat Loss', 'Muscle Gain', 'Maintenance', 'General Fitness', 'Endurance'];
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const ACTIVITIES = ['Sedentary', 'Light', 'Moderate', 'Active', 'Very Active'];

export default function ProfilePage() {
  const { userId, profile, saveUser, clearUser } = useUser();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ ...profile });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const bmi = form.weight && form.height
    ? (form.weight / ((form.height / 100) ** 2)).toFixed(1)
    : null;
  const bmiCategory = bmi
    ? bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy Weight' : bmi < 30 ? 'Overweight' : 'Obese'
    : null;
  const bmiColor = bmi
    ? bmi < 18.5 ? 'text-blue-400' : bmi < 25 ? 'text-brand-400' : bmi < 30 ? 'text-yellow-400' : 'text-red-400'
    : '';

  const handleSave = async () => {
    setLoading(true);
    try {
      const payload = {
        ...form,
        age: Number(form.age),
        weight: Number(form.weight),
        height: Number(form.height),
      };
      const r = await updateProfile(userId, payload);
      saveUser(userId, r.data.user);
      toast.success('Profile updated!');
      setEditing(false);
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    clearUser();
    navigate('/');
    toast.success('Switched profile. See you next time! 👋');
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
      {/* Avatar header */}
      <div className="glass-card p-8 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-green-glow opacity-30 pointer-events-none" />
        <div className="relative z-10">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center mx-auto mb-4 text-4xl font-display font-black text-white shadow-lg shadow-brand-500/30">
            {profile?.name?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <h1 className="font-display font-black text-3xl text-white">{profile?.name}</h1>
          <p className="text-white/40 text-sm mt-1">{profile?.goal} · {profile?.experience}</p>

          {bmi && (
            <div className="inline-flex items-center gap-2 mt-3 px-4 py-2 rounded-full bg-white/5 border border-white/10">
              <span className="text-xs text-white/50">BMI</span>
              <span className={`font-bold text-lg ${bmiColor}`}>{bmi}</span>
              <span className={`text-xs ${bmiColor}`}>{bmiCategory}</span>
            </div>
          )}
        </div>
      </div>

      {/* Edit / View */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <FiUser className="text-brand-400" size={20} />
            <h2 className="font-display font-bold text-lg text-white">Profile Information</h2>
          </div>
          {!editing ? (
            <button className="btn-secondary text-xs px-4 py-2" onClick={() => setEditing(true)}>
              <FiEdit3 size={13} /> Edit Profile
            </button>
          ) : (
            <div className="flex gap-2">
              <button className="btn-ghost text-xs px-3" onClick={() => { setEditing(false); setForm({...profile}); }}>
                Cancel
              </button>
              <button className="btn-primary text-xs px-4 py-2" onClick={handleSave} disabled={loading}>
                {loading ? <><span className="spinner" /> Saving...</> : <><FiSave size={13} /> Save</>}
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Name */}
          <div className="col-span-2">
            <label className="block text-xs font-medium text-white/50 mb-1.5">Full Name</label>
            {editing
              ? <input className="input-field" value={form.name} onChange={e => set('name', e.target.value)} />
              : <div className="px-4 py-3 rounded-xl bg-white/5 text-sm text-white">{profile?.name}</div>}
          </div>

          {/* Age */}
          <div>
            <label className="block text-xs font-medium text-white/50 mb-1.5">Age</label>
            {editing
              ? <input className="input-field" type="number" value={form.age} onChange={e => set('age', e.target.value)} />
              : <div className="px-4 py-3 rounded-xl bg-white/5 text-sm text-white">{profile?.age} years</div>}
          </div>

          {/* Gender */}
          <div>
            <label className="block text-xs font-medium text-white/50 mb-1.5">Gender</label>
            {editing
              ? <select className="input-field" value={form.gender} onChange={e => set('gender', e.target.value)}>
                  {['Male','Female','Other'].map(g => <option key={g}>{g}</option>)}
                </select>
              : <div className="px-4 py-3 rounded-xl bg-white/5 text-sm text-white">{profile?.gender}</div>}
          </div>

          {/* Weight */}
          <div>
            <label className="block text-xs font-medium text-white/50 mb-1.5">Weight (kg)</label>
            {editing
              ? <input className="input-field" type="number" value={form.weight} onChange={e => set('weight', e.target.value)} />
              : <div className="px-4 py-3 rounded-xl bg-white/5 text-sm text-white">{profile?.weight} kg</div>}
          </div>

          {/* Height */}
          <div>
            <label className="block text-xs font-medium text-white/50 mb-1.5">Height (cm)</label>
            {editing
              ? <input className="input-field" type="number" value={form.height} onChange={e => set('height', e.target.value)} />
              : <div className="px-4 py-3 rounded-xl bg-white/5 text-sm text-white">{profile?.height} cm</div>}
          </div>

          {/* Goal */}
          <div className="col-span-2">
            <label className="block text-xs font-medium text-white/50 mb-1.5">Fitness Goal</label>
            {editing
              ? <div className="grid grid-cols-3 gap-2">
                  {GOALS.map(g => (
                    <button key={g} onClick={() => set('goal', g)}
                      className={`py-2 rounded-xl text-xs font-medium transition-all duration-200
                        ${form.goal === g ? 'bg-brand-500/20 border border-brand-500/60 text-brand-400'
                                         : 'bg-white/5 border border-white/10 text-white/60 hover:border-white/20'}`}>
                      {g}
                    </button>
                  ))}
                </div>
              : <div className="px-4 py-3 rounded-xl bg-white/5 text-sm text-white">{profile?.goal}</div>}
          </div>

          {/* Experience */}
          <div>
            <label className="block text-xs font-medium text-white/50 mb-1.5">Experience Level</label>
            {editing
              ? <div className="flex gap-2">
                  {LEVELS.map(l => (
                    <button key={l} onClick={() => set('experience', l)}
                      className={`flex-1 py-2 rounded-xl text-xs font-medium transition-all duration-200
                        ${form.experience === l ? 'bg-brand-500/20 border border-brand-500/60 text-brand-400'
                                               : 'bg-white/5 border border-white/10 text-white/60'}`}>
                      {l}
                    </button>
                  ))}
                </div>
              : <div className="px-4 py-3 rounded-xl bg-white/5 text-sm text-white">{profile?.experience}</div>}
          </div>

          {/* Activity */}
          <div>
            <label className="block text-xs font-medium text-white/50 mb-1.5">Activity Level</label>
            {editing
              ? <select className="input-field" value={form.activity_level} onChange={e => set('activity_level', e.target.value)}>
                  {ACTIVITIES.map(a => <option key={a}>{a}</option>)}
                </select>
              : <div className="px-4 py-3 rounded-xl bg-white/5 text-sm text-white">{profile?.activity_level}</div>}
          </div>

          {/* Health Notes */}
          <div className="col-span-2">
            <label className="block text-xs font-medium text-white/50 mb-1.5">Health Notes</label>
            {editing
              ? <textarea className="input-field resize-none" rows={2} value={form.health_notes}
                  onChange={e => set('health_notes', e.target.value)}
                  placeholder="Any injuries, conditions, or preferences..." />
              : <div className="px-4 py-3 rounded-xl bg-white/5 text-sm text-white min-h-[60px]">
                  {profile?.health_notes || <span className="text-white/30 italic">None provided</span>}
                </div>}
          </div>
        </div>
      </div>

      {/* Safety info */}
      <div className="glass-card border-l-4 border-yellow-500/60 p-4 flex items-start gap-3">
        <FiShield className="text-yellow-400 flex-shrink-0 mt-0.5" size={18} />
        <div>
          <p className="text-sm font-semibold text-white mb-1">Safety First</p>
          <p className="text-xs text-white/50">
            Your AI Coach always avoids dangerous advice and filters injury-related queries
            through a specialized safety prompt. Consult a professional for medical concerns.
          </p>
        </div>
      </div>

      {/* Switch Profile */}
      <div className="glass-card p-5 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-white">Switch Profile</p>
          <p className="text-xs text-white/40 mt-0.5">Create a new profile or switch user</p>
        </div>
        <button className="btn-secondary text-xs px-4 py-2 text-red-400 border-red-500/30 hover:bg-red-500/10"
          onClick={handleLogout}>
          <FiLogOut size={13} /> Switch
        </button>
      </div>
    </div>
  );
}
