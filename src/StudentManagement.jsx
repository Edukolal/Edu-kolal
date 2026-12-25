
import React, { useEffect, useState } from 'react';
import { supabase } from './supabase';

function StudentManagement() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
const [selectedPathway, setSelectedPathway] = useState('');
const [selectedSubjects, setSelectedSubjects] = useState([]);
const [academicLoading, setAcademicLoading] = useState(false);
  async function loadStudents() {
    setLoading(true);
    setError('');

    const { data, error } = await supabase
      .from('profiles')
      .select('user_id, display_name, role, class_level, is_active, created_at')
      .eq('role', 'student')
      .order('created_at', { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setStudents(data || []);
    }

    setLoading(false);
  }
  async function toggleStudentStatus(student) {
    const newStatus = !student.is_active;

    const confirmed = window.confirm(
      `Are you sure you want to ${newStatus ? 'ACTIVATE' : 'DEACTIVATE'} this student?`
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from('profiles')
      .update({ is_active: newStatus })
      .eq('user_id', student.user_id);

    if (error) {
      setError(error.message);
      return;
    }

    setStudents((previous) =>
      previous.map((s) =>
        s.user_id === student.user_id
          ? { ...s, is_active: newStatus }
          : s
      )
    );

    setSelectedStudent((previous) =>
      previous
        ? { ...previous, is_active: newStatus }
        : null
    );
  }
  useEffect(() => {
    loadStudents();
  }, []);

  const filteredStudents = students.filter((student) => {
    const name = (student.display_name || '').toLowerCase();
    const matchesSearch = name.includes(search.toLowerCase());

    const level = String(student.class_level || '').toLowerCase();

    const matchesClass =
      classFilter === 'All' ||
      level.includes(classFilter.toLowerCase());

    return matchesSearch && matchesClass;
  });

  return (
    <div className="content-panel">
      <div className="panel-heading">
        <div>
          <h2>Student Management Centre</h2>
          <p>Manage and monitor registered Edu.kolal students.</p>
        </div>

        <button className="primary-btn" onClick={loadStudents}>
          Refresh Students
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card blue-stat">
          <span>Total Students</span>
          <strong>{students.length}</strong>
        </div>

        <div className="stat-card green-stat">
          <span>Active Students</span>
          <strong>
            {students.filter((s) => s.is_active).length}
          </strong>
        </div>

        <div className="stat-card gold-stat">
          <span>Inactive Students</span>
          <strong>
            {students.filter((s) => !s.is_active).length}
          </strong>
        </div>
      </div>

      <input
        type="text"
        placeholder="Search student by name..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ width: '100%', marginBottom: '15px' }}
      />

      <select
        value={classFilter}
        onChange={(e) => setClassFilter(e.target.value)}
        style={{ marginBottom: '20px' }}
      >
        <option value="All">All Classes</option>
        <option value="10">Grade 10</option>
        <option value="11">Grade 11</option>
        <option value="Form 4">Form 4</option>
      </select>

      {loading && <p>Loading students...</p>}

      {error && (
        <p className="error-message">{error}</p>
      )}

      {!loading && !error && (
        <div className="subject-list">
          {filteredStudents.map((student) => (
            <div className="subject-row" key={student.user_id}>
              <div>
                <strong>
                  {student.display_name || 'Unnamed Student'}
                </strong>

                <small>
                  {student.class_level || 'Class not set'}
                </small>
              </div>

              <div style={{
                display: 'flex',
                gap: '10px',
                alignItems: 'center',
                flexWrap: 'wrap'
              }}>
                <span className={
                  student.is_active
                    ? 'status-active'
                    : 'status-inactive'
                }>
                  {student.is_active ? 'Active' : 'Inactive'}
                </span>

                <button
                  className="primary-btn"
                  onClick={() => setSelectedStudent(student)}
                >
                  View Profile
                </button>
              </div>
            </div>
          ))}

          {filteredStudents.length === 0 && (
            <p>No students found.</p>
          )}
        </div>
      )}
      {selectedStudent && (
        <div className="content-panel" style={{ marginTop: '20px' }}>
          <div className="panel-heading">
            <div>
              <h2>Student Profile</h2>
              <p>Registered student information.</p>
            </div>

            <button
              className="primary-btn"
              onClick={() => setSelectedStudent(null)}
            >
              Close Profile
            </button>
          </div>

          <div className="subject-list">
            <div className="subject-row">
              <strong>Full Name</strong>
              <span>
                {selectedStudent.display_name || 'Not provided'}
              </span>
            </div>

            <div className="subject-row">
              <strong>Class</strong>
              <span>
                {selectedStudent.class_level || 'Not assigned'}
              </span>
            </div>

            <div className="subject-row">
              <strong>Account Status</strong>
              <span>
                {selectedStudent.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>

            <div className="subject-row">
  <strong>Account Status</strong>

  <div style={{
    display: 'flex',
    gap: '12px',
    alignItems: 'center',
    flexWrap: 'wrap'
  }}>
    <span className={
      selectedStudent.is_active
        ? 'status-active'
        : 'status-inactive'
    }>
      {selectedStudent.is_active ? 'Active' : 'Inactive'}
    </span>

    <button
      className="primary-btn"
      onClick={() => toggleStudentStatus(selectedStudent)}
    >
      {selectedStudent.is_active ? 'Deactivate Account' : 'Activate Account'}
    </button>
  </div>
</div>

            <div className="subject-row">
              <strong>User ID</strong>
              <span style={{ wordBreak: 'break-all' }}>
                {selectedStudent.user_id}
              </span>
            </div>

            <div className="subject-row">
              <strong>Registration Date</strong>
              <span>
                {selectedStudent.created_at
                  ? new Date(selectedStudent.created_at).toLocaleDateString()
                  : 'Not available'}
              </span>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default StudentManagement;
