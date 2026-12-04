import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import './style.css';
import { supabase } from './supabase';
function App() {
  const [role, setRole] = useState('Administrator');
  const [email, setEmail] = useState('');
const [password, setPassword] = useState('');
  return (
    <div style={{maxWidth:'600px', margin:'auto', padding:'20px'}}>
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

        <button style={{width:'100%',marginTop:'15px'}}>
          Sign In as {role}
        </button>

        <p style={{textAlign:'center',marginTop:'20px'}}>
          Edu.kolal Examination Platform © 2026
        </p>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
