import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faGraduationCap,
  faCode,
  faChevronRight,
  faCalendarAlt,
} from '@fortawesome/free-solid-svg-icons';
import Sidebar from '../common/Sidebar.jsx';
import Header from '../common/Header.jsx';

const ScheduleManagement = () => {
  const navigate = useNavigate();
  const [hoveredCard, setHoveredCard] = useState(null);
  const currentYear = new Date().getFullYear();
  const defaultSchoolYear = `${currentYear}-${currentYear + 1}`;
  const defaultSemester = '1st Semester';

  const [selectedSchoolYear, setSelectedSchoolYear] = useState(() => {
    const storedSchoolYear = localStorage.getItem('scheduleManagement.schoolYear');
    return storedSchoolYear || defaultSchoolYear;
  });
  const [selectedSemester, setSelectedSemester] = useState(() => {
    const storedSemester = localStorage.getItem('scheduleManagement.semester');
    return storedSemester === '2nd Semester' ? '2nd Semester' : defaultSemester;
  });

  useEffect(() => {
    localStorage.setItem('scheduleManagement.schoolYear', selectedSchoolYear);
  }, [selectedSchoolYear]);

  useEffect(() => {
    localStorage.setItem('scheduleManagement.semester', selectedSemester);
  }, [selectedSemester]);

  const courses = [
    {
      id: 'bsit',
      name: 'BS Information Technology',
      shortName: 'BSIT',
      icon: faGraduationCap,
      gradient: 'linear-gradient(135deg, #0D1A63 0%, #0D1A63 100%)',
      bgGradient: 'linear-gradient(135deg, #0D1A63 0%, #1e3a72 20%, #2d4a81 40%)',
      color: '#0D1A63',
      lightColor: '#e0e7ff',
    },
    {
      id: 'bsemc-dat',
      name: 'BS Entertainment and Multimedia Computing',
      shortName: 'BSEMC-DAT',
      icon: faCode,
      gradient: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
      bgGradient: 'linear-gradient(135deg, #ea580c 0%, #f97316 50%, #fb923c 100%)',
      color: '#f97316',
      lightColor: '#fff7ed',
    }
  ];

  const yearLevels = [
    { id: '1styear', label: '1st Year', year: 1, description: 'Foundation courses' },
    { id: '2ndyear', label: '2nd Year', year: 2, description: 'Core subjects' },
    { id: '3rdyear', label: '3rd Year', year: 3, description: 'Advanced topics' },
    { id: '4thyear', label: '4th Year', year: 4, description: 'Capstone projects' }
  ];

  const filterPanelStyle = {
    background: '#ffffff',
    padding: '24px',
    borderRadius: '20px',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
    border: '1px solid rgba(226, 232, 240, 0.8)',
    marginBottom: '24px',
    position: 'relative',
    overflow: 'hidden',
  };

  const filterGridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
    gap: '18px',
  };

  const filterFieldStyle = {
    padding: '16px 18px',
    background: 'linear-gradient(135deg, #f8fafc 0%, #ffffff 100%)',
    border: '1px solid #e2e8f0',
    borderRadius: '16px',
    boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.75)',
  };

  const filterLabelStyle = {
    display: 'block',
    fontSize: '12px',
    color: '#0f172a',
    fontWeight: '800',
    marginBottom: '8px',
    letterSpacing: '0.3px',
  };

  const filterSelectStyle = {
    width: '100%',
    padding: '14px 16px',
    borderRadius: '14px',
    border: '2px solid #dbe2ea',
    fontSize: '15px',
    fontWeight: '600',
    color: '#0f172a',
    background: '#ffffff',
    outline: 'none',
    boxSizing: 'border-box',
  };

  const handleYearClick = (courseId, yearId) => {
    const params = new URLSearchParams({
      schoolYear: selectedSchoolYear,
      semester: selectedSemester,
    });
    navigate(`/admin/schedule-management/${courseId}/${yearId}?${params.toString()}`);
  };

  return (
    <div className="dashboard-container" style={{ display: 'flex', minHeight: '100vh', background: '#fafafa' }}>
      <Sidebar />
      <main className="main-content" style={{ flex: 1, padding: '1rem', overflowY: 'auto', background: '#fafafa' }}>
        <Header title="Schedule Management" />
        <div className="dashboard-content" style={{ marginTop: '140px', padding: '0 20px 40px', background: '#fafafa' }}>
          {/* Header Card */}
          <div style={{
            background: 'linear-gradient(135deg, #0D1A63 0%, #1e3a8a 100%)',
            borderRadius: '16px',
            padding: '28px 32px',
            marginBottom: '32px',
            boxShadow: '0 4px 20px rgba(13, 26, 99, 0.15)',
            display: 'flex',
            alignItems: 'center',
            gap: '20px'
          }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '14px',
              background: 'rgba(255, 255, 255, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backdropFilter: 'blur(10px)'
            }}>
              <FontAwesomeIcon icon={faCalendarAlt} style={{ fontSize: '32px', color: '#ffffff' }} />
            </div>
            <div>
              <h2 style={{ margin: '0 0 6px 0', fontSize: '24px', fontWeight: '700', color: '#ffffff' }}>
                Schedule Management
              </h2>
              <p style={{ margin: 0, fontSize: '15px', color: 'rgba(255, 255, 255, 0.85)', fontWeight: '500', lineHeight: '1.5' }}>
                Select a course and year level to manage class schedules, view sections, and organize academic timetables
              </p>
            </div>
          </div>
          <div style={filterPanelStyle}>
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '4px',
              background: 'linear-gradient(135deg, #0D1A63 0%, #1d4ed8 100%)',
            }} />
            <div style={filterGridStyle}>
              <div style={filterFieldStyle}>
                <label style={filterLabelStyle}>
                School Year
                </label>
                <input
                  type="text"
                  value={selectedSchoolYear}
                  onChange={(e) => setSelectedSchoolYear(e.target.value)}
                  style={filterSelectStyle}
                  placeholder="e.g. 2025-2026"
                />
              </div>
              <div style={filterFieldStyle}>
                <label style={filterLabelStyle}>
                Semester
                </label>
                <select
                  value={selectedSemester}
                  onChange={(e) => setSelectedSemester(e.target.value)}
                  style={filterSelectStyle}
                >
                  <option value="1st Semester">1st Semester</option>
                  <option value="2nd Semester">2nd Semester</option>
                </select>
              </div>
            </div>
          </div>
          <div style={{
            margin: '0 0 24px 0',
            padding: '12px 16px',
            background: '#fef3c7',
            border: '1px solid #fbbf24',
            borderRadius: '8px',
            fontSize: '13px',
            color: '#92400e',
            fontWeight: '500',
          }}>
            <strong>Note:</strong> Straight class hour max - It should have 1hr vacant, not three consecutive classes.
          </div>
          {/* Enhanced Course Cards */}
          {courses.map((course) => (
            <div
              key={course.id}
              style={{
                background: '#ffffff',
                padding: '36px',
                borderRadius: '24px',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
                border: '1px solid rgba(226, 232, 240, 0.8)',
                marginBottom: '32px',
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.3s ease',
              }}
              onMouseEnter={() => setHoveredCard(course.id)}
              onMouseLeave={() => setHoveredCard(null)}
            >
              {/* Top gradient accent */}
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '6px',
                background: course.gradient,
              }} />

              {/* Course Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '20px',
                  marginBottom: '32px',
                  paddingBottom: '24px',
                  borderBottom: '2px solid #f1f5f9',
                }}
              >
                <div
                  style={{
                    width: '72px',
                    height: '72px',
                    borderRadius: '18px',
                    background: course.gradient,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: `0 8px 24px ${course.color}30`,
                    transition: 'all 0.3s ease',
                    transform: hoveredCard === course.id ? 'scale(1.1) rotate(5deg)' : 'scale(1) rotate(0deg)',
                  }}
                >
                  <FontAwesomeIcon icon={course.icon} style={{ fontSize: 32, color: 'white' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <h3 style={{
                    fontSize: '26px',
                    fontWeight: '800',
                    color: '#1e293b',
                    margin: '0 0 6px 0',
                    letterSpacing: '-0.5px',
                  }}>
                    {course.shortName}
                  </h3>
                  <p style={{
                    fontSize: '15px',
                    color: '#64748b',
                    margin: 0,
                    fontWeight: '500',
                  }}>
                    {course.name}
                  </p>
                </div>
              </div>

              {/* Year Level Buttons Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '20px',
                }}
              >
                {yearLevels.map((year) => (
                  <button
                    key={year.id}
                    onClick={() => handleYearClick(course.id, year.id)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      padding: '24px',
                      background: 'white',
                      color: course.color,
                      border: '2px solid #e2e8f0',
                      borderRadius: '18px',
                      cursor: 'pointer',
                      fontSize: '16px',
                      fontWeight: '700',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      minHeight: '120px',
                      position: 'relative',
                      overflow: 'hidden',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-4px)';
                      e.currentTarget.style.borderColor = course.color;
                      e.currentTarget.style.boxShadow = `0 8px 20px ${course.color}20`;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.borderColor = '#e2e8f0';
                      e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.05)';
                    }}
                  >
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      width: '100%',
                      marginBottom: '12px',
                    }}>
                      <div
                        style={{
                          fontSize: '36px',
                          fontWeight: '800',
                          width: '56px',
                          height: '56px',
                          background: course.lightColor,
                          borderRadius: '14px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: course.color,
                          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
                        }}
                      >
                        {year.year}
                      </div>
                      <FontAwesomeIcon
                        icon={faChevronRight}
                        style={{
                          fontSize: 18,
                          color: course.color,
                          opacity: 0.6,
                          transition: 'transform 0.3s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateX(4px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateX(0)';
                        }}
                      />
                    </div>

                    <div style={{ width: '100%' }}>
                      <div style={{
                        fontSize: '18px',
                        fontWeight: '700',
                        marginBottom: '4px',
                        color: '#1e293b',
                      }}>
                        {year.label}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </main>

      <style>{`
        @media (max-width: 768px) {
          div[style*="grid-template-columns: repeat(auto-fit, minmax(240px, 1fr))"] {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};

export default ScheduleManagement;
