
import React, { useState, useEffect } from 'react';
import { supabase } from './supabase';

function ExaminationPapers() {
  const [showForm, setShowForm] = useState(false);
  const [paperTitle, setPaperTitle] = useState('');
  const [selectedClass, setSelectedClass] = useState('Grade 10');
  const [subject, setSubject] = useState('');
  const [paperType, setPaperType] = useState('Objective');
  const [examYear, setExamYear] = useState('2026');
  const [duration, setDuration] = useState('120');
  const [totalMarks, setTotalMarks] = useState('100');
  const [price, setPrice] = useState('20');
  const [sourceType, setSourceType] = useState('original');

  const [subjects, setSubjects] = useState([]);
  const [papers, setPapers] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [openingPaper, setOpeningPaper] = useState(null);

  const learningLevels = [
    'Grade 10',
    'Grade 11',
    'Form 4'
  ];

  const getDefaultDuration = (subjectName) => {
    return subjectName?.toLowerCase().includes('math')
      ? '150'
      : '120';
  };

  useEffect(() => {
    loadSubjects();
  }, [selectedClass]);

  useEffect(() => {
    loadPapers();
  }, []);

  const loadSubjects = async () => {
    setSubject('');
    setDuration('120');

    const { data, error } = await supabase
      .from('subjects')
      .select('id, name')
      .eq('class_level', selectedClass)
      .eq('is_active', true)
      .order('name');

    if (error) {
      console.error('Subject loading error:', error);
      alert(error.message);
      return;
    }

    setSubjects(data || []);
  };

  const loadPapers = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from('papers')
      .select('*, subjects(name)')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Paper loading error:', error);
      alert(error.message);
      setLoading(false);
      return;
    }

    setPapers(data || []);
    setLoading(false);
  };

  const uploadPaper = async () => {
    if (!paperTitle.trim() || !subject || !selectedFile) {
      alert('Enter the paper title, select a subject and choose a file.');
      return;
    }

    if (!duration || Number(duration) <= 0) {
      alert('Enter a valid examination duration.');
      return;
    }

    if (totalMarks === '' || Number(totalMarks) < 0) {
      alert('Enter valid total marks.');
      return;
    }

    if (price === '' || Number(price) < 0) {
      alert('Enter a valid paper price.');
      return;
    }

    const allowedExtensions = /\.(pdf|doc|docx)$/i;

    if (!allowedExtensions.test(selectedFile.name)) {
      alert('Please select a PDF or Word document.');
      return;
    }

    const selectedSubject = subjects.find(
      (item) => item.name === subject
    );

    if (!selectedSubject) {
      alert('Please select a valid subject.');
      return;
    }

    const classLevelNumber =
      selectedClass === 'Grade 10' ? 10 :
      selectedClass === 'Grade 11' ? 11 : 4;

    setUploading(true);

    let filePath = null;

    try {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error('Please sign in again before uploading.');
      }

      const safeFileName = selectedFile.name.replace(
        /[^a-zA-Z0-9._-]/g,
        '_'
      );

      filePath =
        `${selectedClass}/${Date.now()}_${safeFileName}`;

      const { error: uploadError } = await supabase.storage
        .from('examination-papers')
        .upload(filePath, selectedFile);

      if (uploadError) {
        throw uploadError;
      }

      const { error: insertError } = await supabase
        .from('papers')
        .insert({
          title: paperTitle.trim(),
          subject_id: selectedSubject.id,
          class_level: classLevelNumber,
          duration_minutes: Number(duration),
          total_marks: Number(totalMarks),
          price_kes: Number(price),
          source_type: sourceType,
          file_path: filePath,
          created_by: user.id
        });

      if (insertError) {
        await supabase.storage
          .from('examination-papers')
          .remove([filePath]);

        throw insertError;
      }

      alert('Examination paper uploaded successfully!');

      setPaperTitle('');
      setSubject('');
      setSelectedFile(null);
      setDuration('120');
      setTotalMarks('100');
      setPrice('20');
      setShowForm(false);

      await loadPapers();

    } catch (error) {
      console.error('Paper upload error:', error);
      alert(error.message || 'Paper upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const openPaper = async (paper) => {
    if (!paper.file_path) {
      alert('No document is attached to this paper.');
      return;
    }

    setOpeningPaper(paper.id);

    try {
      const { data, error } = await supabase.storage
        .from('examination-papers')
        .createSignedUrl(paper.file_path, 60);

      if (error) {
        throw error;
      }

      window.location.assign(data.signedUrl);

    } catch (error) {
      console.error('Document opening error:', error);
      alert(error.message || 'Could not open the document.');
    } finally {
      setOpeningPaper(null);
    }
  };

  const getLevelName = (level) => {
    if (level === 10) return 'Grade 10';
    if (level === 11) return 'Grade 11';
    if (level === 4) return 'Form 4';
    return 'Unknown level';
  };

  return (
    <section className="content-panel">

      <h2>Examination Papers Management</h2>
      <p>Manage examination resources on Edu.kolal.</p>

      <button
        type="button"
        className="primary-button"
        onClick={() => setShowForm(!showForm)}
      >
        {showForm ? 'Close Form' : 'Prepare Paper'}
      </button>

      {showForm && (
        <div className="paper-upload-form">

          <h3>Prepare Examination Paper</h3>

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
              onChange={(e) => {
                const selected = e.target.value;
                setSubject(selected);
                setDuration(getDefaultDuration(selected));
              }}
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
            <label>Duration (minutes)</label>
            <input
              type="number"
              min="1"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
            <small>
              Mathematics: 150 minutes. Other subjects: 120 minutes.
            </small>
          </div>

          <div className="form-group">
            <label>Total marks</label>
            <input
              type="number"
              min="0"
              value={totalMarks}
              onChange={(e) => setTotalMarks(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Paper price (KSh)</label>
            <input
              type="number"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Paper source</label>
            <select
              value={sourceType}
              onChange={(e) => setSourceType(e.target.value)}
            >
              <option value="original">Original</option>
              <option value="licensed">Licensed</option>
            </select>
          </div>

          <div className="form-group">
            <label>Upload examination paper</label>
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) =>
                setSelectedFile(e.target.files[0] || null)
              }
            />

            {selectedFile && (
              <p>Selected file: {selectedFile.name}</p>
            )}

            <p>Accepted formats: PDF and Word documents.</p>
          </div>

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

      <hr />

      <div className="papers-library">

        <h3>Uploaded Examination Papers</h3>

        {loading ? (
          <p>Loading examination papers...</p>
        ) : papers.length === 0 ? (
          <p>No examination papers uploaded yet.</p>
        ) : (
          papers.map((paper) => (
            <div className="paper-card" key={paper.id}>

              <h4>{paper.title}</h4>

              <p>
                <strong>Level:</strong>{' '}
                {getLevelName(paper.class_level)}
              </p>

              <p>
                <strong>Subject:</strong>{' '}
                {paper.subjects?.name || 'Unknown subject'}
              </p>

              <p>
                <strong>Duration:</strong>{' '}
                {paper.duration_minutes} minutes
              </p>

              <p>
                <strong>Total marks:</strong>{' '}
                {paper.total_marks}
              </p>

              <p>
                <strong>Price:</strong>{' '}
                KSh {paper.price_kes}
              </p>

              <p>
                <strong>Status:</strong>{' '}
                {paper.status}
              </p>

              <button
                type="button"
                className="primary-button"
                onClick={() => openPaper(paper)}
                disabled={openingPaper === paper.id}
              >
                {openingPaper === paper.id
                  ? 'Opening...'
                  : 'View Document'}
              </button>

            </div>
          ))
        )}

      </div>

    </section>
  );
}

export default ExaminationPapers;
