
import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import './style.css';
import { supabase } from './supabase';

function App() {
  const [role, setRole] = useState('Administrator');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [newPassword, setNewPassword] = useState('');
const [userProfile, setUserProfile] = useState(null);
  useEffect(() => {
    if (window.location.hash.includes('type=recovery')) {
      setRecoveryMode(true);
    }
  }, []);

  async function handleLogin() {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      alert(error.message);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role, is_active, display_name')
      .eq('user_id', data.user.id)
      .single();

    if (profileError || !profile || !profile.is_active) {
      await supabase.auth.signOut();
      alert('Account not found or inactive.');
      return;
    }

    const allowedRoles = {
      Administrator: ['admin', 'super_admin'],
      Teacher: ['teacher'],
      Student: ['student']
    };

    if (!allowedRoles[role]?.includes(profile.role)) {
      await supabase.auth.signOut();
      alert('You do not have permission for this account type.');
      return;
    }

    alert('Welcome to Edu.kolal, ' + profile.display_name);
  }

  async function handlePasswordReset() {
    if (!email) {
      alert('Enter your email address first.');
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin
    });

    if (error) {
      alert(error.message);
    } else {
      alert('Password recovery email sent. Check your inbox.');
    }
  }

  async function handleUpdatePassword() {
    if (newPassword.length < 6) {
      alert('Password must be at least 6 characters.');
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword
    });

    if (error) {
      alert(error.message);
    } else {
      alert('Password updated successfully. Please sign in.');
      setRecoveryMode(false);
      setPassword('');
      setNewPassword('');
    }
  }

  return (
    <div style={{maxWidth:'600px', margin:'auto', padding:'20px'}}>
      {recoveryMode ? (
        <div>
          <h2>Reset Your Password</h2>
          <input
            type="password"
            placeholder="Enter new password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            style={{width:'100%',padding:'12px',margin:'10px 0'}}
          />
          <button onClick={handleUpdatePassword}>
            Update Password
          </button>
        </div>
      ) : (
        <>
          <header>
            <h1>Edu.kolal</h1>
            <p>Learn. Examine. Excel.</p>
          </header>

          <div className="card">
            <h2>Welcome Back</h2>
            <p>Sign in to your Edu.kolal account.</p>

            <label>Select account type</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              style={{display:'block',width:'100%',padding:'12px',margin:'12px 0'}}
            >
              <option>Administrator</option>
              <option>Teacher</option>
              <option>Student</option>
            </select>

            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{width:'100%',padding:'12px',margin:'10px 0'}}
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{width:'100%',padding:'12px',margin:'10px 0'}}
            />

            <button
              type="button"
              onClick={handlePasswordReset}
              style={{marginTop:'10px',background:'transparent',color:'#174477',border:'none'}}
            >
              Forgot Password?
            </button>

            <button
              onClick={handleLogin}
              style={{width:'100%',marginTop:'15px'}}
            >
              Sign In as {role}
            </button>

            <p style={{textAlign:'center',marginTop:'20px'}}>
              Edu.kolal Examination Platform © 2026
            </p>
          </div>
        </>
      )}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
  
