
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
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes('type=recovery')) {
      setRecoveryMode(true);
    }
  }, []);

  async function handleLogin() {
    if (!email || !password) {
      alert('Enter your email and password.');
      return;
    }

    setLoading(true);

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email,
          password
        });

      if (error) throw error;

      const { data: profile, error: profileError } =
        await supabase
          .from('profiles')
          .select('role, is_active, display_name')
          .eq('user_id', data.user.id)
          .single();

      if (profileError || !profile || !profile.is_active) {
        await supabase.auth.signOut();
        throw new Error('Account not found or inactive.');
      }

      const allowedRoles = {
        Administrator: ['admin', 'super_admin'],
        Teacher: ['teacher'],
        Student: ['student']
      };

      if (!allowedRoles[role]?.includes(profile.role)) {
        await supabase.auth.signOut();
        throw new Error(
          'You do not have permission for this account type.'
        );
      }

      setUserProfile(profile);

    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordReset() {
    if (!email) {
      alert('Enter your email address first.');
      return;
    }

    const { error } =
      await supabase.auth.resetPasswordForEmail(email, {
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
      window.history.replaceState(
        null,
        '',
        window.location.pathname
      );
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setUserProfile(null);
    setPassword('');
  }

  if (recoveryMode) {
    return (
      <div className="card">
        <h2>Reset Your Password</h2>
        <input
          type="password"
          placeholder="Enter new password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
        <button onClick={handleUpdatePassword}>
          Update Password
        </button>
      </div>
    );
  }

  if (userProfile) {
    return (
      <div className="dashboard">
        <header>
          <h1>Edu.kolal</h1>
          <p>Learn. Examine. Excel.</p>
        </header>

        <div className="card">
          <h2>Welcome, {userProfile.display_name}</h2>
          <p>Account: {userProfile.role}</p>

          {userProfile.role === 'super_admin' ||
          userProfile.role === 'admin' ? (
            <>
              <h3>Administrator Dashboard</h3>
              <p>Manage Students</p>
              <p>Manage Teachers</p>
              <p>Manage Subjects</p>
              <p>Manage Examination Papers</p>
              <p>Manage Payments</p>
              <p>Examination Results</p>
            </>
          ) : userProfile.role === 'teacher' ? (
            <>
              <h3>Teacher Dashboard</h3>
              <p>View Assigned Subjects</p>
              <p>Manage Examination Questions</p>
              <p>Mark Student Answers</p>
              <p>View Student Results</p>
            </>
          ) : (
            <>
              <h3>Student Dashboard</h3>
              <p>Browse Examination Papers</p>
              <p>My Purchased Papers</p>
              <p>Take Examination</p>
              <p>View My Results</p>
            </>
          )}

          <button onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="login-container">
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
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          type="button"
          onClick={handlePasswordReset}
        >
          Forgot Password?
        </button>

        <button
          onClick={handleLogin}
          disabled={loading}
        >
          {loading ? 'Signing in...' : `Sign In as ${role}`}
        </button>

        <p>
          Edu.kolal Examination Platform © 2026
        </p>
      </div>
    </div>
  );
}

ReactDOM.createRoot(
  document.getElementById('root')
).render(<App />);
                  
