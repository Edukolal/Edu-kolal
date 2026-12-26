
import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import StudentManagement from './StudentManagement';
import ExaminationPapers from './ExaminationPapers';
import './style.css';
import { supabase } from './supabase';

function App() {
  const [role, setRole] = useState('Student');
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

  // Administrator subject management
  const [subjects, setSubjects] = useState([]);
  const [subjectsLoading, setSubjectsLoading] = useState(false);
  const [selectedClass, setSelectedClass] = useState('Grade 10');
  const [selectedPathway, setSelectedPathway] = useState('All');
  const [showSubjectForm, setShowSubjectForm] = useState(false);
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [subjectPathway, setSubjectPathway] = useState('Core');
  const [subjectSaving, setSubjectSaving] = useState(false);

  // Student subject selection
  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [studentPathway, setStudentPathway] = useState('');
  const [studentSelectedIds, setStudentSelectedIds] = useState([]);
  const [studentSubjectsLoading, setStudentSubjectsLoading] = useState(false);
  const [submissionLoading, setSubmissionLoading] = useState(false);
  const [existingSubmission, setExistingSubmission] = useState(null);
  const [selectionError, setSelectionError] = useState('');

  // Dashboard navigation
  const [activePage, setActivePage] = useState('Overview');

  const className = (level) => {
    if (Number(level) === 4) return 'Form 4';
    if (Number(level) === 10) return 'Grade 10';
    if (Number(level) === 11) return 'Grade 11';
    return '';
  };

  const requiredSubjects =
    Number(userProfile?.class_level) === 4 ? 8 : 7;

  const isAdmin = ['admin', 'super_admin'].includes(
    userProfile?.role
  );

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
    if (userProfile && isAdmin) {
      loadSubjects();
    }
  }, [userProfile]);

  useEffect(() => {
    if (selectedClass === 'Form 4') {
      setSubjectPathway('KCSE');
    } else {
      setSubjectPathway('Core');
    }

    setSelectedPathway('All');
  }, [selectedClass]);

  // Load a student's previous subject submission
  async function loadStudentSubmission() {
    if (!userProfile) return;

    setStudentSubjectsLoading(true);
    setSelectionError('');

    try {
      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) {
        throw new Error('Please sign in again.');
      }

      const { data: submission, error } = await supabase
        .from('student_subject_submissions')
        .select('id, class_level, pathway, submitted_at')
        .eq('user_id', authData.user.id)
        .maybeSingle();

      if (error) throw error;

      if (submission) {
        const { data: savedSubjects, error: savedError } =
          await supabase
            .from('student_selected_subjects')
            .select('subject_id')
            .eq('submission_id', submission.id);

        if (savedError) throw savedError;

        const ids = (savedSubjects || []).map(
          item => item.subject_id
        );

        const { data: subjectDetails, error: detailsError } =
          await supabase
            .from('subjects')
            .select('id, name, code')
            .in('id', ids);

        if (detailsError) throw detailsError;

        setExistingSubmission({
          ...submission,
          subjects: subjectDetails || []
        });

        setStudentPathway(submission.pathway);
        setStudentSelectedIds(ids);
      } else {
        setExistingSubmission(null);
        setStudentSelectedIds([]);
        setStudentPathway(
          Number(userProfile.class_level) === 4 ? 'KCSE' : ''
        );
      }
    } catch (error) {
      setSelectionError(error.message);
    } finally {
      setStudentSubjectsLoading(false);
    }
  }

  // Load available subjects for the student's class
  async function loadStudentAvailableSubjects(pathway) {
    if (!userProfile || userProfile.role !== 'student') return;
    if (existingSubmission) return;

    if (Number(userProfile.class_level) !== 4 && !pathway) {
      setAvailableSubjects([]);
      return;
    }

    setStudentSubjectsLoading(true);
    setSelectionError('');

    const currentClass = className(userProfile.class_level);

    try {
      let query = supabase
        .from('subjects')
        .select('id, name, code, pathway')
        .eq('is_active', true)
        .eq('class_level', currentClass);

      if (Number(userProfile.class_level) === 4) {
        query = query.eq('pathway', 'KCSE');
      } else {
        query = query.in('pathway', ['Core', pathway]);
      }

      const { data, error } = await query.order('name');

      if (error) throw error;

      setAvailableSubjects(data || []);
    } catch (error) {
      setSelectionError(error.message);
    } finally {
      setStudentSubjectsLoading(false);
    }
  }

  useEffect(() => {
    if (userProfile?.role === 'student') {
      loadStudentSubmission();
    }
  }, [userProfile]);

  useEffect(() => {
    if (
      userProfile?.role === 'student' &&
      !existingSubmission &&
      (Number(userProfile.class_level) === 4 || studentPathway)
    ) {
      loadStudentAvailableSubjects(studentPathway);
    }
  }, [studentPathway, userProfile, existingSubmission]);
  function toggleStudentSubject(subjectId) {
    if (existingSubmission) return;

    setStudentSelectedIds(previous => {
      if (previous.includes(subjectId)) {
        return previous.filter(id => id !== subjectId);
      }

      if (previous.length >= requiredSubjects) {
        alert(`You can select only ${requiredSubjects} subjects.`);
        return previous;
      }

      return [...previous, subjectId];
    });
  }

  async function handleSubmitSubjects() {
    if (studentSelectedIds.length !== requiredSubjects) {
      alert(`Please select exactly ${requiredSubjects} subjects.`);
      return;
    }

    if (!window.confirm(
      'After submission, your choices cannot be changed by you. Continue?'
    )) return;

    setSubmissionLoading(true);
    setSelectionError('');

    try {
      const { data, error } = await supabase.rpc(
        'submit_student_subjects',
        {
          p_pathway: studentPathway,
          p_subject_ids: studentSelectedIds
        }
      );

      if (error) throw error;
      if (!data) throw new Error('Submission was not confirmed.');

      alert('Your subject selection was submitted successfully!');
      await loadStudentSubmission();
    } catch (error) {
      setSelectionError(error.message);
      alert('Submission failed: ' + error.message);
    } finally {
      setSubmissionLoading(false);
    }
  }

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
        throw new Error('You do not have permission for this account type.');
      }

      setUserProfile(profile);
      setActivePage('Overview');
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
          throw new Error('Account created, but profile could not be loaded.');
        }

        setUserProfile(profile);
      } else {
        alert('Registration successful! Check your email to confirm your account before signing in.');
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
      window.history.replaceState(null, '', window.location.pathname);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setUserProfile(null);
    setPassword('');
    setSubjects([]);
    setAvailableSubjects([]);
    setExistingSubmission(null);
    setStudentSelectedIds([]);
    setStudentPathway('');
    setSelectionError('');
    setActivePage('Overview');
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
        pathway: subjectPathway,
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

  const filteredSubjects = subjects.filter(subject => {
    const matchesClass = subject.class_level === selectedClass;
    const matchesPathway =
      selectedPathway === 'All' ||
      subject.pathway === selectedPathway;

    return matchesClass && matchesPathway;
  });
  if (recoveryMode) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h1>Edu.kolal</h1>
          <h2>Create New Password</h2>
          <p>Enter your new password below.</p>

          <input
            type="password"
            placeholder="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />

          <button onClick={handleUpdatePassword} disabled={loading}>
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="brand-mark">E</div>
          <h1>Edu.kolal</h1>
          <p className="auth-subtitle">
            Learn. Practise. Excel.
          </p>

          <h2>{registerMode ? 'Create Account' : 'Welcome Back'}</h2>
{!registerMode && (
  <select
    value={role}
    onChange={(e) => setRole(e.target.value)}
  >
    <option value="Student">Student</option>
    <option value="Teacher">Teacher</option>
    <option value="Administrator">Administrator</option>
  </select>
)}
          {registerMode && (
            <>
              <input
                type="text"
                placeholder="Full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />

              <input
                type="tel"
                placeholder="Phone number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />

              <select
                value={studentClass}
                onChange={(e) => setStudentClass(e.target.value)}
              >
                <option value="10">Grade 10</option>
                <option value="11">Grade 11</option>
                <option value="Form 4">Form 4</option>
              </select>
            </>
          )}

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

          {registerMode && (
            <input
              type="password"
              placeholder="Confirm password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          )}

          <button
            className="primary-btn"
            onClick={registerMode ? handleRegister : handleLogin}
            disabled={loading}
          >
            {loading
              ? 'Please wait...'
              : registerMode
                ? 'Create Account'
                : 'Login'}
          </button>

          {!registerMode && (
            <button
              className="text-btn"
              onClick={handlePasswordReset}
            >
              Forgot password?
            </button>
          )}

          <p className="auth-switch">
            {registerMode
              ? 'Already have an account?'
              : "Don't have an account?"}
            <button
              className="text-btn"
              onClick={() => setRegisterMode(!registerMode)}
            >
              {registerMode ? 'Login' : 'Register'}
            </button>
          </p>
        </div>
      </div>
    );
  }

  const isStudent = userProfile.role === 'student';
  const isTeacher = userProfile.role === 'teacher';

  const dashboardTitle = isStudent
    ? 'Student Learning Space'
    : isTeacher
      ? 'Teacher Workspace'
      : 'Administration Centre';

  const navigationItems = isStudent
    ? ['Overview', 'My Subjects', 'My Results', 'Learning Centre']
    : isTeacher
      ? ['Overview', 'My Classes', 'Question Bank', 'Marking']
      : ['Overview', 'Subjects', 'Students', 'Teachers', 'Examination Papers', 'Payments', 'Results'];

  return (
    <div className={`app-shell ${isStudent ? 'student-theme' : isTeacher ? 'teacher-theme' : 'admin-theme'}`}>
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">E</div>
          <div>
            <h2>Edu.kolal</h2>
            <span>Learning Platform</span>
          </div>
        </div>

        <div className="sidebar-section-title">WORKSPACE</div>

        <nav className="sidebar-nav">
          {navigationItems.map((item) => (
            <button
              key={item}
              className={activePage === item ? 'nav-item active' : 'nav-item'}
              onClick={() => setActivePage(item)}
            >
              <span className="nav-dot"></span>
              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">
              {(userProfile.display_name || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="user-details">
              <strong>{userProfile.display_name || 'User'}</strong>
              <span>{userProfile.role}</span>
            </div>
          </div>

          <button className="logout-btn" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="topbar-label">EDU.KOLAL PLATFORM</span>
            <h1>{activePage}</h1>
          </div>

          <div className="topbar-right">
            <span className="role-chip">
              {userProfile.role}
            </span>
            <div className="topbar-avatar">
              {(userProfile.display_name || 'U').charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="dashboard-content">
          {activePage === 'Overview' && !isStudent && !isTeacher && (
            <>
              <section className="welcome-banner admin-banner">
                <div>
                  <span className="banner-tag">ADMINISTRATOR PORTAL</span>
                  <h2>Welcome to Edu.kolal</h2>
                  <p>Manage learning, subjects and examinations from one place.</p>
                </div>
                <div className="banner-symbol">✦</div>
              </section>

              <section className="stats-grid">
                <div className="stat-card blue-stat">
                  <span>Total Subjects</span>
                  <strong>{subjects.length}</strong>
                  <small>All registered subjects</small>
                </div>

                <div className="stat-card green-stat">
                  <span>Active Subjects</span>
                  <strong>{subjects.filter((s) => s.is_active).length}</strong>
                  <small>Available for selection</small>
                </div>

                <div className="stat-card gold-stat">
                  <span>Inactive Subjects</span>
                  <strong>{subjects.filter((s) => !s.is_active).length}</strong>
                  <small>Currently disabled</small>
                </div>

                <div className="stat-card navy-stat">
                  <span>Learning Levels</span>
                  <strong>3</strong>
                  <small>Grade 10, Grade 11 and Form 4</small>
                </div>
              </section>

              <section className="content-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Management Centre</h2>
                    <p>Choose an area to manage.</p>
                  </div>
                </div>

                <div className="management-grid">
                  {[
                    ['Subjects', 'Manage learning areas and pathways', '📚'],
                    ['Students', 'Student accounts and enrolment', '🎓'],
                    ['Teachers', 'Teacher accounts and access', '👩‍🏫'],
                    ['Examination Papers', 'Manage examination resources', '📝'],
                    ['Payments', 'Monitor platform transactions', '💳'],
                    ['Results', 'Review examination performance', '📊']
                  ].map(([name, description, symbol]) => (
                    <button
                      className="management-card"
                      key={name}
                      onClick={() => setActivePage(name)}
                    >
                      <span className="management-icon">{symbol}</span>
                      <strong>{name}</strong>
                      <small>{description}</small>
                      <span className="card-arrow">→</span>
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}
                    {activePage === 'Subjects' && !isStudent && !isTeacher && (
            <section className="content-panel">
              <div className="panel-heading">
                <div>
                  <h2>Subject Management</h2>
                  <p>Add, organise and control subjects across learning levels.</p>
                </div>
                <button
                  className="primary-btn"
                  onClick={() => setShowSubjectForm(!showSubjectForm)}
                >
                  {showSubjectForm ? 'Close Form' : '+ Add Subject'}
                </button>
              </div>

              {showSubjectForm && (
                <div className="subject-form">
                  <h3>Register New Subject</h3>

                  <input
                    type="text"
                    placeholder="Subject name"
                    value={subjectName}
                    onChange={(e) => setSubjectName(e.target.value)}
                  />

                  <input
                    type="text"
                    placeholder="Subject code"
                    value={subjectCode}
                    onChange={(e) => setSubjectCode(e.target.value)}
                  />

                  <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                  >
                    <option value="Grade 10">Grade 10</option>
                    <option value="Grade 11">Grade 11</option>
                    <option value="Form 4 KCSE">Form 4</option>
                  </select>

                  <select
                    value={subjectPathway}
                    onChange={(e) => setSubjectPathway(e.target.value)}
                  >
                    <option value="Core">Core</option>
                    <option value="STEM">STEM</option>
                    <option value="Social Sciences">Social Sciences</option>
                    <option value="Arts & Sports Science">Arts & Sports Science</option>
                  </select>

                  <button
                    className="primary-btn"
                    onClick={handleAddSubject}
                    disabled={subjectSaving}
                  >
                    {subjectSaving ? 'Saving...' : 'Save Subject'}
                  </button>
                </div>
              )}

              <div className="filter-row">
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                >
                  <option value="Grade 10">Grade 10</option>
                  <option value="Grade 11">Grade 11</option>
                  <option value="Form 4 KCSE">Form 4</option>
                </select>

                <select
                  value={selectedPathway}
                  onChange={(e) => setSelectedPathway(e.target.value)}
                >
                  <option value="All">All Pathways</option>
                  <option value="Core">Core</option>
                  <option value="STEM">STEM</option>
                  <option value="Social Sciences">Social Sciences</option>
                  <option value="Arts & Sports Science">Arts & Sports Science</option>
                </select>
              </div>

              {subjectsLoading ? (
                <p>Loading subjects...</p>
              ) : (
                <div className="subject-list">
                  {filteredSubjects.map((subject) => (
                    <div className="subject-row" key={subject.id}>
                      <div>
                        <strong>{subject.name}</strong>
                        <small>
                          {subject.code || 'No code'} · {subject.class_level} · {subject.pathway}
                        </small>
                      </div>

                      <div className="subject-actions">
                        <span className={subject.is_active ? 'status-active' : 'status-inactive'}>
                          {subject.is_active ? 'Active' : 'Inactive'}
                        </span>
                        <button
                          className="small-action-btn"
                          onClick={() => handleToggleSubject(subject)}
                        >
                          {subject.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </div>
                  ))}

                  {filteredSubjects.length === 0 && (
                    <p>No subjects found for these filters.</p>
                  )}
                </div>
              )}
            </section>
          )}

        {activePage === 'Students' &&
  !isStudent &&
  !isTeacher && (
    <StudentManagement />
  )}
{activePage === 'Examination Papers' &&
  !isStudent &&
  !isTeacher && (
    <ExaminationPapers />
)}
{activePage !== 'Overview' &&
  activePage !== 'Subjects' &&
  activePage !== 'Students' &&
  !isStudent &&
  !isTeacher && (
    <section className="content-panel">
      <h2>{activePage}</h2>
      <p>
        This management workspace is ready for the next development stage.
      </p>
      <div className="coming-soon">
        <span>✦</span>
        <h3>{activePage} Workspace</h3>
        <p>More management tools will be added here.</p>
      </div>
    </section>
  )}

          {isStudent && activePage === 'Overview' && (
            <>
              <section className="welcome-banner student-banner">
                <div>
                  <span className="banner-tag">YOUR LEARNING JOURNEY</span>
                  <h2>Welcome, {userProfile.display_name || 'Student'}!</h2>
                  <p>Learn at your pace. Practise every day. Excel in your exams.</p>
                </div>
                <div className="banner-symbol">✦</div>
              </section>

              <section className="stats-grid">
                <div className="stat-card blue-stat">
                  <span>My Class</span>
                  <strong>{userProfile.class_level || 'Not set'}</strong>
                  <small>Your registered learning level</small>
                </div>

                <div className="stat-card green-stat">
                  <span>Selected Subjects</span>
                  <strong>{existingSubmission ? studentSelectedIds.length : 0}</strong>
                  <small>Your subject selection</small>
                </div>

                <div className="stat-card gold-stat">
                  <span>Learning Platform</span>
                  <strong>Ready</strong>
                  <small>Access your learning space</small>
                </div>
              </section>

              <section className="content-panel">
                <h2>My Learning Space</h2>
                <p>Choose where you would like to continue.</p>

                <div className="management-grid">
                  {[
                    ['My Subjects', 'View and manage your subjects', '📚'],
                    ['My Results', 'Review your examination performance', '📊'],
                    ['Learning Centre', 'Access your learning resources', '🎯']
                  ].map(([name, description, symbol]) => (
                    <button
                      className="management-card"
                      key={name}
                      onClick={() => setActivePage(name)}
                    >
                      <span className="management-icon">{symbol}</span>
                      <strong>{name}</strong>
                      <small>{description}</small>
                      <span className="card-arrow">→</span>
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}

          {isStudent && activePage === 'My Subjects' && (
            <section className="content-panel">
              <div className="panel-heading">
                <div>
                  <h2>My Subjects</h2>
                  <p>Select your pathway and learning areas.</p>
                </div>
              </div>

              {existingSubmission ? (
                <>
                  <div className="success-panel">
                    <strong>Your subject selection has been submitted.</strong>
                    <p>Your selection is locked. Contact your administrator if you need assistance.</p>
                  </div>

                  <div className="subject-list">
                    {availableSubjects
                      .filter((subject) => studentSelectedIds.includes(subject.id))
                      .map((subject) => (
                        <div className="subject-row" key={subject.id}>
                          <strong>{subject.name}</strong>
                          <span className="status-active">Selected</span>
                        </div>
                      ))}
                  </div>
                </>
              ) : (
                <>
                  <label className="field-label">Choose your pathway</label>
                  <select
                    value={studentPathway}
                    onChange={(e) => setStudentPathway(e.target.value)}
                  >
                    <option value="">Select pathway</option>
                    <option value="STEM">STEM</option>
                    <option value="Social Sciences">Social Sciences</option>
                    <option value="Arts & Sports Science">Arts & Sports Science</option>
                  </select>

                  {studentSubjectsLoading ? (
                    <p>Loading available subjects...</p>
                  ) : (
                    <>
                      <div className="selection-heading">
                        <h3>Available Learning Areas</h3>
                        <span>{studentSelectedIds.length} selected</span>
                      </div>

                      <div className="subject-list">
                        {availableSubjects.map((subject) => (
                          <label className="subject-select-row" key={subject.id}>
                            <input
                              type="checkbox"
                              checked={studentSelectedIds.includes(subject.id)}
                              onChange={() => toggleStudentSubject(subject.id)}
                            />
                            <span>
                              <strong>{subject.name}</strong>
                              <small>{subject.code || subject.pathway}</small>
                            </span>
                          </label>
                        ))}
                      </div>

                      {selectionError && (
                        <p className="error-message">{selectionError}</p>
                      )}

                      <button
                        className="primary-btn submit-selection-btn"
                        onClick={handleSubmitSubjects}
                        disabled={submissionLoading}
                      >
                        {submissionLoading ? 'Submitting...' : 'Submit My Subjects'}
                      </button>
                    </>
                  )}
                </>
              )}
            </section>
          )}

          {isStudent && activePage !== 'Overview' && activePage !== 'My Subjects' && (
            <section className="content-panel">
              <h2>{activePage}</h2>
              <p>Your {activePage.toLowerCase()} workspace.</p>
              <div className="coming-soon">
                <span>✦</span>
                <h3>Keep Learning</h3>
                <p>This section will be developed with more learning resources and tools.</p>
              </div>
            </section>
          )}

          {isTeacher && (
            <>
              <section className="welcome-banner teacher-banner">
                <div>
                  <span className="banner-tag">TEACHER WORKSPACE</span>
                  <h2>Welcome, {userProfile.display_name || 'Teacher'}!</h2>
                  <p>Support learning, prepare assessments and guide student progress.</p>
                </div>
                <div className="banner-symbol">✦</div>
              </section>

              <section className="management-grid">
                {[
                  ['My Classes', 'Manage your learning groups', '🎓'],
                  ['Question Bank', 'Prepare and organise questions', '📝'],
                  ['Marking', 'Assess submitted student work', '✍️']
                ].map(([name, description, symbol]) => (
                  <button
                    className="management-card"
                    key={name}
                    onClick={() => setActivePage(name)}
                  >
                    <span className="management-icon">{symbol}</span>
                    <strong>{name}</strong>
                    <small>{description}</small>
                    <span className="card-arrow">→</span>
                  </button>
                ))}
              </section>

              {activePage !== 'Overview' && (
                <section className="content-panel">
                  <h2>{activePage}</h2>
                  <p>This teacher workspace will be developed in the next stage.</p>
                </section>
              )}
            </>
          )}
        </div>

        <footer className="dashboard-footer">
          <span>Edu.kolal © 2026</span>
          <span>Learn. Practise. Excel.</span>
        </footer>
      </main>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
