import React from 'react';
import ReactDOM from 'react-dom/client';
import './style.css';
function App() {
  return (
    <div style={{
      fontFamily: 'Arial',
      background: '#f0f5ff',
      minHeight: '100vh',
      padding: '20px'
    }}>
      <header style={{
        background: '#123b75',
        color: 'white',
        padding: '25px',
        borderRadius: '12px'
      }}>
        <h1>Edu.kolal</h1>
        <p>Learn. Examine. Excel.</p>
      </header>

      <h2>Welcome to Edu.kolal</h2>
      <p>Your online examination and learning platform.</p>

      <div style={{
        background: 'white',
        padding: '20px',
        borderRadius: '12px',
        marginTop: '20px'
      }}>
        <h3>Administrator Dashboard</h3>
        <p>Manage examinations, teachers, students and results.</p>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
