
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

  const className = (level) => {
    if (level === 4) return 'Form 4';
    if (level === 10) return 'Grade 10';
    if (level === 11) return 'Grade 11';
    return '';
  };

  const requiredSubjects = userProfile?.class_level === 4 ? 8 : 7;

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
    if (selectedClass === 'Form 4') {
      setSubjectPathway('KCSE');
    } else {
      setSubjectPathway('Core');
    }

    setSelectedPathway('All');
  }, [selectedClass]);

  // Load a student's previous submission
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
          userProfile.class_level === 4 ? 'KCSE' : ''
        );
      }
    } catch (error) {
      setSelectionError(error.message);
    } finally {
      setStudentSubjectsLoading(false);
    }
  }

  // Load subjects for the student's class and pathway
  async function loadStudentAvailableSubjects(pathway) {
    if (!userProfile || userProfile.role !== 'student') return;
    if (existingSubmission) return;

    if (userProfile.class_level !== 4 && !pathway) {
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

      if (userProfile.class_level === 4) {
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
      (userProfile.class_level === 4 || studentPathway)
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
        alert(
          `You can select only ${requiredSubjects} subjects.`
        );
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

    const confirmed = window.confirm(
      `You have selected ${requiredSubjects} subjects. ` +
      'After submission, your choices cannot be changed by you. Continue?'
    );

    if (!confirmed) return;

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

      if (!data) {
        throw new Error('Submission was not confirmed.');
      }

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
            'Account created, but profile could not be loaded.'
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
    setAvailableSubjects([]);
    setExistingSubmission(null);
    setStudentSelectedIds([]);
    setStudentPathway('');
    setSelectionError('');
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
          onChange={e => setNewPassword(e.target.value)}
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
    <header className="edu-header">
  <div>
    <h1>Edu.kolal</h1>
    <p>Learn • Practise • Improve • Excel</p>
  </div>
  <div className="edu-header-tag">
    YOUR LEARNING JOURNEY
  </div>
</header>

        <div className="card">
          <div className="welcome-panel">
  <div>
    <h2>Welcome back, {userProfile.display_name}!</h2>
    <p>Your journey to excellence continues here.</p>
  </div>
  <span className="account-label">
    {isAdmin ? 'ADMINISTRATOR' : 'STUDENT'}
  </span>
</div>

          {isAdmin ? (
            <>
              <h3>Administrator Dashboard</h3>
              <h3>Subject Management</h3>
              <p>Manage your examination subjects.</p>

              <label>Select class</label>
              <select
                value={selectedClass}
                onChange={e => setSelectedClass(e.target.value)}
              >
                <option value="Grade 10">Grade 10</option>
                <option value="Grade 11">Grade 11</option>
                <option value="Form 4">Form 4 - KCSE</option>
              </select>

              {selectedClass !== 'Form 4' && (
                <>
                  <label>Select pathway</label>
                  <select
                    value={selectedPathway}
                    onChange={e => setSelectedPathway(e.target.value)}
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

              <p>Subjects displayed: {filteredSubjects.length}</p>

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
                    value={subjectName}
                    onChange={e => setSubjectName(e.target.value)}
                    placeholder="Enter subject name"
                  />

                  <label>Subject code</label>
                  <input
                    value={subjectCode}
                    onChange={e => setSubjectCode(e.target.value)}
                    placeholder="Enter subject code"
                  />

                  {selectedClass !== 'Form 4' && (
                    <>
                      <label>Pathway</label>
                      <select
                        value={subjectPathway}
                        onChange={e => setSubjectPathway(e.target.value)}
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
                <p>No subjects found.</p>
              ) : (
                filteredSubjects.map(subject => (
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
                      {subject.is_active ? 'Deactivate' : 'Activate'}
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
              <p>Class: {className(userProfile.class_level)}</p>

              <hr />

              <h3>My Subject Selection</h3>

              {studentSubjectsLoading ? (
                <p>Loading your subjects...</p>
              ) : selectionError ? (
                <p style={{ color: 'red' }}>{selectionError}</p>
              ) : existingSubmission ? (
                <>
                  <p>
                    <strong>Selection submitted successfully.</strong>
                  </p>
                  <p>Pathway: {existingSubmission.pathway}</p>
                  <p>
                    Submitted: {
                      new Date(
                        existingSubmission.submitted_at
                      ).toLocaleString()
                    }
                  </p>

                  <h4>Your selected subjects</h4>

                  {existingSubmission.subjects.map(subject => (
                    <div key={subject.id} className="card">
                      <strong>{subject.name}</strong>
                      <p>Code: {subject.code}</p>
                    </div>
                  ))}

                  <p>
                    Your selection is locked. Contact an administrator
                    if a correction is required.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    Select exactly {requiredSubjects} subjects.
                    Core subjects are available in every pathway.
                  </p>

                  {userProfile.class_level !== 4 && (
                    <>
                      <label>Choose your pathway</label>
                      <select
                        value={studentPathway}
                        onChange={e => {
                          setStudentPathway(e.target.value);
                          setStudentSelectedIds([]);
                        }}
                      >
                        <option value="">Choose a pathway</option>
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

                  {userProfile.class_level === 4 && (
                    <p>Pathway: KCSE</p>
                  )}

                  {studentPathway && (
                    <>
                      <p>
                        Selected: {studentSelectedIds.length} / {requiredSubjects}
                      </p>

                      {availableSubjects.length === 0 ? (
                        <p>No active subjects found for this pathway.</p>
                      ) : (
                        availableSubjects.map(subject => (
                          <label
                            key={subject.id}
                            className="card"
                            style={{
                              display: 'block',
                              marginBottom: '10px'
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={studentSelectedIds.includes(subject.id)}
                              onChange={() => toggleStudentSubject(subject.id)}
                              disabled={submissionLoading}
                            />
                            {' '}
                            <strong>{subject.name}</strong>
                            <p>Code: {subject.code}</p>
                            <small>Category: {subject.pathway}</small>
                          </label>
                        ))
                      )}

                      <button
                        onClick={handleSubmitSubjects}
                        disabled={
                          submissionLoading ||
                          studentSelectedIds.length !== requiredSubjects
                        }
                      >
                        {submissionLoading
                          ? 'Submitting...'
                          : 'Submit Subjects'}
                      </button>
                    </>
                  )}
                </>
              )}
            </>
          )}

          <hr />
          <button onClick={handleLogout}>Logout</button>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <h1>Edu.kolal</h1>
      <p>Learn. Examine. Excel.</p>

      <h2>{registerMode ? 'Student Registration' : 'Login'}</h2>

      <label>Account type</label>
      <select
        value={role}
        onChange={e => setRole(e.target.value)}
        disabled={registerMode}
      >
         <option value="Administrator">Administrator</option>
        <option value="Teacher">Teacher</option>
        <option value="Student">Student</option>
      </select>

      {registerMode && (
        <>
          <label>Full name</label>
          <input
            value={fullName}
            onChange={e => setFullName(e.target.value)}
            placeholder="Full name"
          />

          <label>Phone number</label>
          <input
            value={phone}
            onChange={e => setPhone(e.target.value)}
            placeholder="Phone number"
          />

          <label>Class</label>
          <select
            value={studentClass}
            onChange={e => setStudentClass(e.target.value)}
          >
            <option value="10">Grade 10</option>
            <option value="11">Grade 11</option>
            <option value="4">Form 4</option>
          </select>
        </>
      )}

      <label>Email</label>
      <input
        type="email"
        value={email}
        onChange={e => setEmail(e.target.value)}
        placeholder="Email address"
      />

      <label>Password</label>
      <input
        type="password"
        value={password}
        onChange={e => setPassword(e.target.value)}
        placeholder="Password"
      />

      {registerMode && (
        <>
          <label>Confirm password</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            placeholder="Confirm password"
          />
        </>
      )}
         <button
        onClick={registerMode ? handleRegister : handleLogin}
        disabled={loading}
      >
        {loading
          ? 'Please wait...'
          : registerMode
          ? 'Create Student Account'
          : 'Login'}
      </button>

      {!registerMode && (
        <>
          <button onClick={handlePasswordReset}>
            Forgot Password?
          </button>
        </>
      )}

      {role === 'Student' && (
        <button onClick={() => setRegisterMode(!registerMode)}>
          {registerMode ? 'Back to Login' : 'Register as Student'}
        </button>
      )}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
