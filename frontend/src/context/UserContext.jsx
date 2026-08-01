import { createContext, useContext, useState, useEffect } from 'react';

const UserContext = createContext(null);

export const UserProvider = ({ children }) => {
  const [userId, setUserId]   = useState(() => localStorage.getItem('fitness_user_id') || null);
  const [profile, setProfile] = useState(() => {
    const saved = localStorage.getItem('fitness_profile');
    return saved ? JSON.parse(saved) : null;
  });

  const saveUser = (id, profileData) => {
    setUserId(id);
    setProfile(profileData);
    localStorage.setItem('fitness_user_id', id);
    localStorage.setItem('fitness_profile', JSON.stringify(profileData));
  };

  const clearUser = () => {
    setUserId(null);
    setProfile(null);
    localStorage.removeItem('fitness_user_id');
    localStorage.removeItem('fitness_profile');
  };

  return (
    <UserContext.Provider value={{ userId, profile, saveUser, clearUser, setProfile }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error('useUser must be used within UserProvider');
  return ctx;
};
