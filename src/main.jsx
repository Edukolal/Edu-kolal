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

  const [registerMode, setRegisterMode] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [studentClass, setStudentClass] = useState('10');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Subject management
  const [subjects, setSubjects] = useState([]);
  const [subjectsLoading, setSubjectsLoading] = useState(false);
  const [selectedClass, setSelectedClass] = useState('G10');
  const [selectedPathway, setSelectedPathway] = useState('All');
  const [showSubjectForm, setShowSubjectForm] = useState(false);
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [subjectPathway, setSubjectPathway] = useState('Core');
  const [subjectSaving, setSubjectSaving] = useState(false);

  async function loadSubjects() {
    setSubjectsLoading(true);

    const { data, error } = await supabase
      .from('subjects')
      .select('id, name, code, is_active, class_level, pathway')
      .order('name');

    if (error) {
      alert('Could not load subjects: ' + error.message);
    } else {
      setSubjects(data || []);
    }

    setSubjectsLoading(false);
  }

  useEffect(() => {
    if (
      userProfile &&
      ['admin', 'super_admin'].includes(userProfile.role)
    ) {
      loadSubjects();
    }
  }, [userProfile]);

  useEffect(() => {
    if (selectedClass === 'F4') {
      setSubjectPathway('KCSE');
    } else {
      setSubjectPathway('Core');
    }

    setSelectedPathway('All');
  }, [selectedClass]);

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
          .select('role, is_active, display_name, class_level')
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

  async function handleRegister() {
    if (!fullName || !email || !phone || !password) {
      alert('Please complete all registration fields.');
      return;
    }

    if (password.length < 6) {
      alert('Password must have at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      alert('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            display_name: fullName,
            phone_number: phone,
            class_level: studentClass
          }
        }
      });

      if (error) throw error;

      if (data.session) {
        const { data: profile, error: profileError } =
          await supabase
            .from('profiles')
            .select('role, is_active, display_name, class_level')
            .eq('user_id', data.user.id)
            .single();

        if (profileError || !profile) {
          throw new Error(
            'Account created, but profile could not be loaded. Contact administrator.'
          );
        }

        setUserProfile(profile);
      } else {
        alert(
          'Registration successful! Check your email to confirm your account before signing in.'
        );
        setRegisterMode(false);
        setPassword('');
        setConfirmPassword('');
      }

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
      alert('Password must have at least 6 characters.');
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
    setSubjects([]);
  }

  async function handleAddSubject() {
    if (!subjectName.trim() || !subjectCode.trim()) {
      alert('Enter the subject name and code.');
      return;
    }

    setSubjectSaving(true);

    const { error } = await supabase
      .from('subjects')
      .insert({
        name: subjectName.trim(),
        code: subjectCode.trim().toUpperCase(),
        class_level: selectedClass,
        pathway: selectedClass === 'F4'
          ? 'KCSE'
          : subjectPathway,
        is_active: true
      });

    if (error) {
      alert('Could not add subject: ' + error.message);
    } else {
      alert('Subject added successfully!');
      setSubjectName('');
      setSubjectCode('');
      setShowSubjectForm(false);
      await loadSubjects();
    }

    setSubjectSaving(false);
  }

  async function handleToggleSubject(subject) {
    const { error } = await supabase
      .from('subjects')
      .update({ is_active: !subject.is_active })
      .eq('id', subject.id);

    if (error) {
      alert('Could not update subject: ' + error.message);
    } else {
      await loadSubjects();
    }
  }

  const filteredSubjects = subjects.filter((subject) => {
    const matchesClass =
      subject.class_level === selectedClass;

    const matchesPathway =
      selectedPathway === 'All' ||
      subject.pathway === selectedPathway;

    return matchesClass && matchesPathway;
  });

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
    const isAdmin = ['admin', 'super_admin'].includes(
      userProfile.role
    );

    return (
      <div className="dashboard">
        <header>
          <h1>Edu.kolal</h1>
          <p>Learn. Examine. Excel.</p>
        </header>

        <div className="card">
          <h2>Welcome, {userProfile.display_name}</h2>
          <p>Account: {userProfile.role}</p>

          {isAdmin ? (
            <>
              <h3>Administrator Dashboard</h3>

              <h3>Subject Management</h3>
              <p>Manage your examination subjects.</p>

              <label>Select class</label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
              >
                <option value="G10">Grade 10</option>
                <option value="11">Grade 11</option>
                <option value="F4">Form 4 - KCSE</option>
              </select>

              {selectedClass !== 'F4' && (
                <>
                  <label>Select pathway</label>
                  <select
                    value={selectedPathway}
                    onChange={(e) =>
                      setSelectedPathway(e.target.value)
                    }
                  >
                    <option value="All">All pathways</option>
                    <option value="Core">Core</option>
                    <option value="STEM">STEM</option>
                    <option value="Social Sciences">
                      Social Sciences
                    </option>
                    <option value="Arts & Sports Science">
                      Arts & Sports Science
                    </option>
                  </select>
                </>
              )}

              <p>
                Subjects displayed: {filteredSubjects.length}
              </p>

              <button
                onClick={loadSubjects}
                disabled={subjectsLoading}
              >
                {subjectsLoading ? 'Loading...' : 'Refresh Subjects'}
              </button>

              <button
                onClick={() => setShowSubjectForm(!showSubjectForm)}
              >
                {showSubjectForm ? 'Cancel' : 'Add New Subject'}
              </button>

              {showSubjectForm && (
                <div className="card">
                  <h3>Add Subject</h3>

                  <label>Subject name</label>
                  <input
                    type="text"
                    placeholder="Enter subject name"
                    value={subjectName}
                    onChange={(e) =>
                      setSubjectName(e.target.value)
                    }
                  />

                  <label>Subject code</label>
                  <input
                    type="text"
                    placeholder="Enter subject code"
                    value={subjectCode}
                    onChange={(e) =>
                      setSubjectCode(e.target.value)
                    }
                  />

                  {selectedClass !== 'F4' && (
                    <>
                      <label>Pathway</label>
                      <select
                        value={subjectPathway}
                        onChange={(e) =>
                          setSubjectPathway(e.target.value)
                        }
                      >
                        <option value="Core">Core</option>
                        <option value="STEM">STEM</option>
                        <option value="Social Sciences">
                          Social Sciences
                        </option>
                        <option value="Arts & Sports Science">
                          Arts & Sports Science
                        </option>
                      </select>
                    </>
                  )}

                  <button
                    onClick={handleAddSubject}
                    disabled={subjectSaving}
                  >
                    {subjectSaving ? 'Saving...' : 'Save Subject'}
                  </button>
                </div>
              )}

              <h3>Subject List</h3>

              {subjectsLoading ? (
                <p>Loading subjects...</p>
              ) : filteredSubjects.length === 0 ? (
                <p>No subjects found for this selection.</p>
              ) : (
                filteredSubjects.map((subject) => (
                  <div
                    key={subject.id}
                    className="card"
                    style={{ marginBottom: '12px' }}
                  >
                    <strong>{subject.name}</strong>
                    <p>Code: {subject.code}</p>
                    <p>Pathway: {subject.pathway || 'Not set'}</p>
                    <p>
                      Status: {subject.is_active ? 'Active' : 'Inactive'}
                    </p>

                    <button
                      onClick={() => handleToggleSubject(subject)}
                    >
                      {subject.is_active
                        ? 'Deactivate'
                        : 'Activate'}
                    </button>
                  </div>
                ))
              )}

              <hr />

              <h3>Other Administration</h3>
              <p>Manage Students</p>
              <p>Manage Teachers</p>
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
              <p>
                Class: {
                  userProfile.class_level === 4
                    ? 'Form 4'
                    : `Grade ${userProfile.class_level}`
                }
              </p>
              <p>My Subjects</p>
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
        {registerMode ? (
          <>
            <h2>Student Registration</h2>
            <p>Create your Edu.kolal account.</p>

            <input
              type="text"
              placeholder="Full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />

            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <input
              type="tel"
              placeholder="Phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />

            <label>Select your class</label>
            <select
              value={studentClass}
              onChange={(e) => setStudentClass(e.target.value)}
            >
              <option value="10">Grade 10 - CBE</option>
              <option value="11">Grade 11 - CBE</option>
              <option value="4">Form 4 - KCSE</option>
            </select>

            <input
              type="password"
              placeholder="Create password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <input
              type="password"
              placeholder="Confirm password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />

            <button
              onClick={handleRegister}
              disabled={loading}
            >
              {loading ? 'Registering...' : 'Create Student Account'}
            </button>

            <p>
              Already registered?{' '}
              <button
                type="button"
                onClick={() => setRegisterMode(false)}
              >
                Sign In
              </button>
            </p>
          </>
        ) : (
          <>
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

            <hr />

            <p>New student?</p>
            <button
              type="button"
              onClick={() => {
                setRegisterMode(true);
                setRole('Student');
              }}
            >
              Register as Student
            </button>
          </>
        )}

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
