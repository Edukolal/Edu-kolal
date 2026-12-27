
import React, { useState, useEffect } from 'react';
import { supabase } from './supabase';

function ExaminationPapers() {
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [paperTitle, setPaperTitle] = useState('');
  const [selectedClass, setSelectedClass] = useState('Grade 10');
  const [subject, setSubject] = useState('');
  const [paperType, setPaperType] = useState('Objective');
  const [examYear, setExamYear] = useState('2026');
  const [price, setPrice] = useState('20');

  const [subjects, setSubjects] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const learningLevels = [
    'Grade 10',
    'Grade 11',
    'Form 4'
  ];

  useEffect(() => {
    const loadSubjects = async () => {
      const { data, error } = await supabase
        .from('subjects')
        .select('id, name')
        .eq('class_level', selectedClass)
        .eq('is_active', true)
        .order('name');

      if (error) {
        console.error('Subject loading error:', error);
        return;
      }

      setSubjects(data || []);
    };

    loadSubjects();
  }, [selectedClass]);

  const uploadPaper = async () => {
    if (!selectedFile || !paperTitle || !subject) {
      alert('Enter the paper title, select a subject and choose a file.');
      return;
    }

    const selectedSubject = subjects.find(
      (item) => item.name === subject
    );

    if (!selectedSubject) {
      alert('Please select a valid subject.');
      return;
    }

    setUploading(true);

    const filePath = `${selectedClass}/${Date.now()}_${selectedFile.name}`;

    const { error: uploadError } = await supabase.storage
      .from('examination-papers')
      .upload(filePath, selectedFile);

    if (uploadError) {
      alert(uploadError.message);
      setUploading(false);
      return;
    }

    const classLevelNumber =
      selectedClass === 'Grade 10' ? 10 :
      selectedClass === 'Grade 11' ? 11 : 4;

    const { error: insertError } = await supabase
      .from('papers')
      .insert({
        title: paperTitle,
        subject_id: selectedSubject.id,
        class_level: classLevelNumber,
        file_path: filePath
      });

    if (insertError) {
      alert(insertError.message);
      setUploading(false);
      return;
    }

    alert('Examination paper uploaded successfully!');

    setSelectedFile(null);
    setPaperTitle('');
    setSubject('');
    setShowForm(false);
    setUploading(false);
  };

  return (
    <section className="content-panel">
      <h2>Examination Papers Management</h2>
      <p>Manage examination resources on Edu.kolal.</p>

      <div className="form-group">
        <label>Paper title</label>
        <input
          type="text"
          value={paperTitle}
          onChange={(e) => setPaperTitle(e.target.value)}
          placeholder="Enter examination paper title"
        />
      </div>

      <div className="form-group">
        <label>Learning level</label>
        <select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
        >
          {learningLevels.map((level) => (
            <option key={level} value={level}>
              {level}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label>Subject</label>
        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        >
          <option value="">Select subject</option>
          {subjects.map((item) => (
            <option key={item.id} value={item.name}>
              {item.name}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label>Paper type</label>
        <select
          value={paperType}
          onChange={(e) => setPaperType(e.target.value)}
        >
          <option value="Objective">Objective</option>
          <option value="Structured">Structured</option>
          <option value="Mixed">Mixed</option>
        </select>
      </div>

      <div className="form-group">
        <label>Examination year</label>
        <input
          type="number"
          value={examYear}
          onChange={(e) => setExamYear(e.target.value)}
        />
      </div>

      <div className="form-group">
        <label>Paper price (KSh)</label>
        <input
          type="number"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
      </div>

      <button
        type="button"
        className="primary-button"
        onClick={() => setShowForm(!showForm)}
      >
        {showForm ? 'Close Form' : 'Prepare Paper'}
      </button>

      {showForm && (
        <div className="form-group">
          <label>Upload examination paper</label>

          <input
            type="file"
            accept=".pdf,.doc,.docx"
            onChange={(e) => {
              setSelectedFile(e.target.files[0] || null);
            }}
          />

          {selectedFile && (
            <p>Selected file: {selectedFile.name}</p>
          )}

          <p>Accepted formats: PDF and Word documents.</p>

          <button
            type="button"
            className="primary-button"
            onClick={uploadPaper}
            disabled={uploading}
          >
            {uploading ? 'Uploading...' : 'Upload Paper'}
          </button>
        </div>
      )}

      <div className="papers-summary">
        <h3>Paper details preview</h3>
        <p><strong>Title:</strong> {paperTitle || 'Not entered'}</p>
        <p><strong>Level:</strong> {selectedClass}</p>
        <p><strong>Subject:</strong> {subject || 'Not selected'}</p>
        <p><strong>Type:</strong> {paperType}</p>
        <p><strong>Year:</strong> {examYear}</p>
        <p><strong>Price:</strong> KSh {price}</p>
      </div>
    </section>
  );
}

export default ExaminationPapers;
