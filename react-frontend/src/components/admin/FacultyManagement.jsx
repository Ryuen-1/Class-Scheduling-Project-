import React, { useState, useEffect, useCallback } from "react";
import Sidebar from "../common/Sidebar.jsx";
import Header from "../common/Header.jsx";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTrash,
  faPlus,
  faUserPlus,
  faCopy,
  faChalkboardTeacher,
  faDownload,
  faSave,
  faUsers,
  faFileAlt,
} from "@fortawesome/free-solid-svg-icons";
import TableSortHeader from '../common/TableSortHeader.jsx';
import { io } from "socket.io-client";
import { useToast } from "../common/ToastProvider.jsx";
import ConfirmationDialog from "../common/ConfirmationDialog.jsx";
import { SkeletonTable } from "../common/SkeletonLoader.jsx";
import EmptyState from "../common/EmptyState.jsx";
import apiClient from '../../services/apiClient.js';
import { scheduleTimeSlots, allTimeSlots } from "../../data/scheduleTimeSlots.js";
import jsPDF from 'jspdf';
import 'jspdf-autotable';
const InstructorWorkload = React.lazy(() => import('./InstructorWorkload.jsx'));

  const socket = io(process.env.REACT_APP_API_BASE || "http://localhost:5000", {
  autoConnect: false,
});

const Modal = ({ show, onClose, title, children, actions }) => {
  if (!show) return null;
  return (
    <div
      style={{
        position: "fixed",
        zIndex: 1000,
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        background: "rgba(0,0,0,0.6)",
        // add class for download cloning tweaks
        className: undefined,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        animation: 'fadeIn 0.2s ease-out',
        backdropFilter: 'blur(4px)',
      }}
      className="modal-overlay"
      onClick={onClose}
    >
      <div
        style={{
          position: "relative",
          background: "var(--card-bg)",
          padding: 24,
          borderRadius: 16,
          minWidth: 360,
          maxWidth: "90vw",
          maxHeight: "90vh",
          overflowY: "auto",
          boxShadow: "0 25px 70px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.2)",
          fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
          animation: 'scaleIn 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          transform: 'scale(1)',
          transition: 'transform 0.2s ease',
          border: "1px solid rgba(15, 44, 99, 0.1)"
        }}
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'scale(1.01)';
          e.currentTarget.style.boxShadow = "0 30px 80px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.2)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1)';
          e.currentTarget.style.boxShadow = "0 25px 70px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.2)";
        }}
      >
        {title && (
          <h2 style={{ 
            marginBottom: 18, 
            color: '#0D1A63', 
            fontSize: '22px', 
            fontWeight: '700'
          }}>
            {title}
          </h2>
        )}
        <div style={{ marginBottom: 18 }}>{children}</div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          {actions}
        </div>
      </div>
    </div>
  );
};

const FacultyManagement = () => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState("active");
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [semesterFilter, setSemesterFilter] = useState('all');
  const [schoolYearFilter, setSchoolYearFilter] = useState('all');
  const [sortConfig, setSortConfig] = useState({ key: 'instructorId', direction: 'asc' });
  const [downloadingSchedule, setDownloadingSchedule] = useState({});
  const [schedulePreview, setSchedulePreview] = useState({ show: false, url: '', fileName: '', instructorName: '' });
  const [confirmDialog, setConfirmDialog] = useState({
    show: false,
    title: "",
    message: "",
    onConfirm: null,
    destructive: false,
  });

  // Add Instructor states
  const [showAddModal, setShowAddModal] = useState(false);
  const [addEmail, setAddEmail] = useState("");
  const [addDepartment, setAddDepartment] = useState("");
  const [addLoading, setAddLoading] = useState(false);

  // Workload modal states
  const [showWorkloadModal, setShowWorkloadModal] = useState(false);
  const [workloadInstructorId, setWorkloadInstructorId] = useState(null);
  const [downloadInProgress, setDownloadInProgress] = useState(false);

  // Complete Registration states
  const [showCompleteRegModal, setShowCompleteRegModal] = useState(false);
  const [completeRegData, setCompleteRegData] = useState({
    email: "",
    firstname: "",
    lastname: "",
    contact: "",
    department: "",
    password: "",
  });
  const [completeRegLoading, setCompleteRegLoading] = useState(false);

  // Edit Instructor states
  const [showEditModal, setShowEditModal] = useState(false);
  const [editInstructorData, setEditInstructorData] = useState({
    _id: "",
    firstname: "",
    lastname: "",
    email: "",
    contact: "",
    department: "",
    schoolYear: "",
    semester: "",
  });
  const [editLoading, setEditLoading] = useState(false);

  // Fetch instructors function
  const fetchInstructors = useCallback(async () => {
    setLoading(true);
    try {
      // Include archived instructors so they can be displayed in the archived tab
      const res = await apiClient.getInstructors({ showArchived: true });
      const data = res.data;

      // Normalize response: API may return an array or an object { success, instructors }
      if (Array.isArray(data)) {
        setInstructors(data);
      } else if (data && Array.isArray(data.instructors)) {
        setInstructors(data.instructors);
      } else if (data && Array.isArray(data.data)) {
        // Some older endpoints return { data: [...] }
        setInstructors(data.data);
      } else {
        // Fallback: empty array
        setInstructors([]);
      }
    } catch (err) {
      console.error('Error loading instructors', err);
      showToast('Error loading instructors.', 'error');
      setInstructors([]);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  // Initialize search from URL query (?q=)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('q');
    if (q) setSearchQuery(q);
  }, []);

  useEffect(() => {
    fetchInstructors();

    socket.connect();

    socket.on("new-alert", (alertData) => {
      console.log("Received new alert via socket", alertData);
      fetchInstructors();
    });

    return () => {
      socket.off("new-alert");
      socket.disconnect();
    };
  }, [fetchInstructors]);

  const showConfirm = (title, message, onConfirm, destructive = false) =>
    setConfirmDialog({
      show: true,
      title,
      message,
      onConfirm: () => {
        onConfirm();
        setConfirmDialog({ show: false, title: "", message: "", onConfirm: null });
      },
      destructive,
    });

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Instructor ID "${text}" copied to clipboard!`, 'success');
    } catch (err) {
      console.error('Failed to copy: ', err);
      showToast("Failed to copy instructor ID to clipboard", 'error');
    }
  };


  const handleSort = (key, direction) => {
    setSortConfig({ key, direction });
  };

  // Get unique departments for filter
  const departments = [...new Set(instructors.map(inst => inst.department).filter(Boolean))].sort();

  let filteredInstructors = instructors.filter((inst) => {
    if (activeTab === "active") return inst.status === "active";
    else if (activeTab === "pending") return inst.status === "pending";
    else if (activeTab === "archived") return inst.status === "archived";
    return true;
  });

  // Filter by search query
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    filteredInstructors = filteredInstructors.filter(inst =>
      (inst.firstname && inst.firstname.toLowerCase().includes(q)) ||
      (inst.lastname && inst.lastname.toLowerCase().includes(q)) ||
      (inst.email && inst.email.toLowerCase().includes(q)) ||
      (inst.instructorId && inst.instructorId.toLowerCase().includes(q)) ||
      (inst.department && inst.department.toLowerCase().includes(q)) ||
      (inst.contact && inst.contact.toLowerCase().includes(q))
    );
  }

  // Filter by department
  if (departmentFilter !== 'all') {
    filteredInstructors = filteredInstructors.filter(inst => inst.department === departmentFilter);
  }

  if (semesterFilter !== 'all') {
    filteredInstructors = filteredInstructors.filter(inst => (inst.semester || '') === semesterFilter);
  }

  if (schoolYearFilter !== 'all') {
    filteredInstructors = filteredInstructors.filter(inst => (inst.schoolYear || '') === schoolYearFilter);
  }

  // Sort instructors
  filteredInstructors = [...filteredInstructors].sort((a, b) => {
    let aValue = a[sortConfig.key];
    let bValue = b[sortConfig.key];

    // Handle name sorting (combine firstname and lastname)
    if (sortConfig.key === 'name') {
      aValue = `${a.firstname || ''} ${a.lastname || ''}`.trim();
      bValue = `${b.firstname || ''} ${b.lastname || ''}`.trim();
    }

    // Handle string sorting
    if (typeof aValue === 'string') {
      aValue = aValue.toLowerCase();
      bValue = (bValue || '').toLowerCase();
    }

    // Handle null/undefined values
    if (!aValue && bValue) return 1;
    if (aValue && !bValue) return -1;
    if (!aValue && !bValue) return 0;

    if (aValue < bValue) {
      return sortConfig.direction === 'asc' ? -1 : 1;
    }
    if (aValue > bValue) {
      return sortConfig.direction === 'asc' ? 1 : -1;
    }
    return 0;
  });

  const btnStyle = (bg) => ({
    padding: "8px 14px",
    backgroundColor: bg,
    color: "white",
    border: "none",
    borderRadius: 8,
    cursor: "pointer",
    fontSize: 13,
    fontWeight: "600",
    transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
    display: "flex",
    alignItems: "center",
    gap: "6px"
  });

  // Download Academic Teaching Load PDF for instructor
  const handleDownloadTeachingLoad = async (inst) => {
    const email = (inst.email || '').trim();
    if (!email) {
      showToast('Instructor email is missing.', 'error');
      return;
    }

    setDownloadingSchedule((prev) => ({ ...prev, [inst._id]: true }));
    try {
      const response = await apiClient.get(`/api/schedule/instructor/${encodeURIComponent(email)}`);
      const schedules = Array.isArray(response.data) ? response.data : [];

      if (schedules.length === 0) {
        showToast('No schedules found for this instructor.', 'info');
        return;
      }

      // Generate Academic Teaching Load PDF
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 15;
      const contentWidth = pageWidth - (margin * 2);

      const drawCell = (x, y, width, height) => {
        doc.rect(x, y, width, height);
      };

      let currentY = 20;

      // Title: ACADEMIC TEACHING LOAD
      doc.setFont(undefined, 'bold');
      doc.setFontSize(16);
      doc.text('ACADEMIC TEACHING LOAD', pageWidth / 2, currentY, { align: 'center' });
      currentY += 15;

      // Meta Info Table
      const metaColWidths = [35, contentWidth * 0.45, 35, contentWidth * 0.35];
      const metaRowHeight = 8;

      // Row 1: College | Department
      let x = margin;
      doc.setFont(undefined, 'bold');
      doc.setFontSize(10);
      drawCell(x, currentY, metaColWidths[0], metaRowHeight);
      doc.text('College', x + 2, currentY + 5);
      x += metaColWidths[0];

      doc.setFont(undefined, 'normal');
      drawCell(x, currentY, metaColWidths[1], metaRowHeight);
      doc.text('College of Technologies', x + 2, currentY + 5);
      x += metaColWidths[1];

      doc.setFont(undefined, 'bold');
      drawCell(x, currentY, metaColWidths[2], metaRowHeight);
      doc.text('Department', x + 2, currentY + 5);
      x += metaColWidths[2];

      doc.setFont(undefined, 'normal');
      drawCell(x, currentY, metaColWidths[3], metaRowHeight);
      doc.text(inst.department || 'Information Technology', x + 2, currentY + 5);

      currentY += metaRowHeight;

      // Row 2: Semester | School Year
      x = margin;
      doc.setFont(undefined, 'bold');
      drawCell(x, currentY, metaColWidths[0], metaRowHeight);
      doc.text('Semester', x + 2, currentY + 5);
      x += metaColWidths[0];

      doc.setFont(undefined, 'normal');
      drawCell(x, currentY, metaColWidths[1], metaRowHeight);
      doc.text(inst.semester || '1st Semester', x + 2, currentY + 5);
      x += metaColWidths[1];

      doc.setFont(undefined, 'bold');
      drawCell(x, currentY, metaColWidths[2], metaRowHeight);
      doc.text('School Year', x + 2, currentY + 5);
      x += metaColWidths[2];

      doc.setFont(undefined, 'normal');
      drawCell(x, currentY, metaColWidths[3], metaRowHeight);
      doc.text(inst.schoolYear || '2024-2025', x + 2, currentY + 5);

      currentY += metaRowHeight;

      // Row 3: Name of Faculty
      x = margin;
      drawCell(x, currentY, metaColWidths[0], metaRowHeight);
      doc.setFont(undefined, 'bold');
      doc.text('Name of Faculty', x + 2, currentY + 5);
      x += metaColWidths[0];

      doc.setFont(undefined, 'normal');
      drawCell(x, currentY, metaColWidths[1] + metaColWidths[2] + metaColWidths[3], metaRowHeight);
      const facultyName = `${inst.firstname || ''} ${inst.lastname || ''}`.toUpperCase();
      doc.text(facultyName || 'FACULTY NAME', x + 2, currentY + 5);

      currentY += metaRowHeight + 10;

      // Message
      doc.setFont(undefined, 'italic');
      doc.setFontSize(10);
      doc.text('Please be informed of your academic teaching load this semester.', margin, currentY);
      currentY += 10;

      // Schedule Table
      const colWidths = [25, 35, contentWidth - 25 - 35 - 20 - 25, 20, 25];
      const headers = ['DAY', 'TIME', 'COURSE CODE & DESCRIPTIVE TITLE', 'UNITS', 'ROOM'];

      // Helper to decode HTML entities in day field
      const decodeDay = (day) => {
        if (!day) return '';
        let decoded = day;
        // Decode multiple times to handle nested encoding
        for (let i = 0; i < 5; i++) {
          decoded = decoded.replace(/&amp;/g, '&').replace(/&#x2F;/g, '/').replace(/&#x2f;/g, '/');
        }
        return decoded;
      };

      const getScheduleUnits = (schedule) => {
        const rawUnits = schedule?.units ?? schedule?.creditUnits;
        const parsedUnits = Number(rawUnits);
        if (Number.isFinite(parsedUnits) && parsedUnits > 0) return parsedUnits;
        return 5;
      };

      const formatUnits = (value) => (Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, ''));

      // Prepare table data - display all time slots from configuration
      const tableBody = [];

      // Map to group schedules by day and time
      const schedulesByDayTime = {};
      schedules.forEach((schedule) => {
        const dayKey = decodeDay(schedule.day).toLowerCase();
        const timeKey = schedule.timeDisplay || schedule.time || '';
        const key = `${dayKey}|${timeKey}`;
        schedulesByDayTime[key] = schedule;
        // Also try the time with "start - end" format in case schedule.time is just start time
        if (timeKey && !timeKey.includes('-')) {
          const slot = allTimeSlots.find(s => s.start === timeKey || s.start.replace(' ', '') === timeKey.replace(' ', ''));
          if (slot) {
            const formattedTime = `${slot.start} - ${slot.end}`;
            const key2 = `${dayKey}|${formattedTime}`;
            schedulesByDayTime[key2] = schedule;
          }
        }
      });

      // Get the day configurations in order
      const dayConfigs = [
        { key: 'monday/thursday', label: 'Mon/Thurs' },
        { key: 'wednesday', label: 'Wed' },
        { key: 'tuesday/friday', label: 'Tue/Fri' }
      ];

      // Build rows for all time slots for each day
      dayConfigs.forEach((dayConfig) => {
        const timeSlots = scheduleTimeSlots[dayConfig.key] || [];
        timeSlots.forEach((slot, index) => {
          const timeDisplay = `${slot.start} - ${slot.end}`;
          const dayLabel = index === 0 ? dayConfig.label : ''; // Only show day on first time slot
          
          // Check if there's a schedule for this day/time combination
          const key = `${dayConfig.key}|${timeDisplay}`;
          const schedule = schedulesByDayTime[key];

          if (schedule) {
            const units = getScheduleUnits(schedule);
            const courseSection = `${schedule.subject || ''}${schedule.subject && (schedule.course || schedule.year || schedule.section) ? ' (' : ''}${schedule.course?.toUpperCase() || ''}${schedule.course && schedule.year ? ' ' : ''}${schedule.year || ''}${schedule.section ? schedule.section : ''}${schedule.subject && (schedule.course || schedule.year || schedule.section) ? ')' : ''}`;
            tableBody.push([
              dayLabel,
              timeDisplay,
              courseSection,
              formatUnits(units),
              schedule.room || ''
            ]);
          } else {
            // Empty row for unscheduled time slot
            tableBody.push([dayLabel, timeDisplay, '', '', '']);
          }
        });
      });

      // Generate table
      doc.autoTable({
        startY: currentY,
        head: [headers],
        body: tableBody,
        theme: 'grid',
        headStyles: {
          fillColor: [255, 255, 255],
          textColor: [0, 0, 0],
          fontStyle: 'bold',
          fontSize: 10,
          halign: 'center',
          valign: 'middle',
          lineColor: [0, 0, 0],
          lineWidth: 0.5
        },
        bodyStyles: {
          textColor: [0, 0, 0],
          fontSize: 9,
          halign: 'left',
          valign: 'middle',
          lineColor: [0, 0, 0],
          lineWidth: 0.5
        },
        columnStyles: {
          0: { cellWidth: colWidths[0], halign: 'center' },
          1: { cellWidth: colWidths[1], halign: 'center' },
          2: { cellWidth: colWidths[2] },
          3: { cellWidth: colWidths[3], halign: 'center' },
          4: { cellWidth: colWidths[4], halign: 'center' }
        },
        margin: { left: margin, right: margin },
        styles: {
          cellPadding: { top: 4, bottom: 4, left: 5, right: 5 },
          lineColor: [0, 0, 0],
          lineWidth: 0.5
        }
      });

      // Total units (dynamic)
      const totalUnits = schedules.reduce((sum, schedule) => sum + getScheduleUnits(schedule), 0);
      const totalY = (doc.lastAutoTable?.finalY || currentY) + 6;
      const unitsColX = margin + colWidths[0] + colWidths[1] + colWidths[2];
      const unitsColCenter = unitsColX + (colWidths[3] / 2);
      doc.setFont(undefined, 'bold');
      doc.setFontSize(10);
      doc.text('Total No. of Units', unitsColX - 2, totalY, { align: 'right' });
      doc.text(formatUnits(totalUnits), unitsColCenter, totalY, { align: 'center' });

      // Signature section (bottom of page)
      const pageHeight = doc.internal.pageSize.getHeight();
      let sigY = pageHeight - 40;
      doc.setFont(undefined, 'normal');
      doc.setFontSize(10);

      const colGap = 12;
      const colWidth = (contentWidth - (colGap * 2)) / 3;
      const sigStartX = margin;

      // Labels
      doc.text('Prepared by/Date', sigStartX, sigY);
      doc.text('Reviewed by/Date', sigStartX + colWidth + colGap, sigY);
      doc.text('Approved by/Date', sigStartX + (colWidth + colGap) * 2, sigY);
      sigY += 14;

      // Signature lines
      doc.line(sigStartX, sigY, sigStartX + colWidth, sigY);
      doc.line(sigStartX + colWidth + colGap, sigY, sigStartX + (colWidth * 2) + colGap, sigY);
      doc.line(sigStartX + (colWidth + colGap) * 2, sigY, sigStartX + (colWidth * 3) + (colGap * 2), sigY);
      sigY += 5;

      doc.setFont(undefined, 'bold');
      doc.text('Dr. Sales G. Aribe, Jr.', sigStartX, sigY);
      doc.text('Dr. Marilou O Espina', sigStartX + colWidth + colGap, sigY);
      doc.text('Dr. Hazel Jean M. Abejuela', sigStartX + (colWidth + colGap) * 2, sigY);
      sigY += 5;

      doc.setFont(undefined, 'normal');
      doc.text('Department Head', sigStartX, sigY);
      doc.text('College Dean', sigStartX + colWidth + colGap, sigY);
      doc.text('VPAA', sigStartX + (colWidth + colGap) * 2, sigY);

      // Preview
      const fullName = `${inst.firstname || ''} ${inst.lastname || ''}`.trim();
      const fileName = `academic-teaching-load-${(fullName || 'instructor').replace(/\s+/g, '-').toLowerCase()}.pdf`;
      const pdfBlob = doc.output('blob');
      const previewUrl = URL.createObjectURL(pdfBlob);

      setSchedulePreview({
        show: true,
        url: previewUrl,
        fileName: fileName,
        instructorName: fullName,
      });

      showToast('Academic Teaching Load PDF generated.', 'success');
    } catch (error) {
      console.error('Error generating teaching load PDF:', error);
      showToast('Failed to generate teaching load PDF.', 'error');
    } finally {
      setDownloadingSchedule((prev) => ({ ...prev, [inst._id]: false }));
    }
  };

  const closeSchedulePreview = () => {
    if (schedulePreview.url) {
      URL.revokeObjectURL(schedulePreview.url);
    }
    setSchedulePreview({ show: false, url: '', fileName: '', instructorName: '' });
  };


  const handleArchive = (id) =>
    showConfirm("Archive Instructor", "Are you sure you want to archive this instructor?", async () => {
      try {
        const res = await apiClient.patch(`/api/instructors/${id}/archive`);
        if (res.data.success) {
          showToast('Instructor archived successfully.', 'success');
          fetchInstructors(); // Refresh the list to ensure consistency
        }
      } catch (err) {
        console.error('Error archiving instructor', err);
        showToast('Error archiving instructor.', 'error');
      }
    });

  const handleRestore = (id) =>
    showConfirm("Restore Instructor", "Restore this instructor to active?", async () => {
      try {
        const res = await apiClient.patch(`/api/instructors/${id}/restore`);
        if (res.data.success) {
          showToast('Instructor restored successfully.', 'success');
          fetchInstructors(); // Refresh the list to ensure consistency
        }
      } catch (err) {
        console.error('Error restoring instructor', err);
        showToast('Error restoring instructor.', 'error');
      }
    });

  const handleDeletePermanently = (instructor) =>
    showConfirm(
      "Delete Permanently",
      `Are you sure you want to permanently delete "${instructor.firstname} ${instructor.lastname}"? This action cannot be undone.`,
      async () => {
        try {
          const res = await apiClient.delete(`/api/instructors/${instructor._id}/permanent`);
          if (res.data.success) {
            showToast('Instructor permanently deleted.', 'success');
            fetchInstructors();
          }
        } catch (err) {
          console.error('Error deleting instructor permanently', err);
          showToast('Error deleting instructor permanently.', 'error');
        }
      },
      true
    );

  const handleEditInstructor = (instructor) => {
    setEditInstructorData({
      _id: instructor._id,
      firstname: instructor.firstname,
      lastname: instructor.lastname,
      email: instructor.email,
      contact: instructor.contact,
      department: instructor.department,
      schoolYear: instructor.schoolYear || "",
      semester: instructor.semester || "",
    });
    setShowEditModal(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setEditLoading(true);
    try {
      const res = await apiClient.put(`/api/instructors/${editInstructorData._id}`, {
        firstname: editInstructorData.firstname,
        lastname: editInstructorData.lastname,
        email: editInstructorData.email,
        contact: editInstructorData.contact,
        department: editInstructorData.department,
        schoolYear: editInstructorData.schoolYear,
        semester: editInstructorData.semester,
      });
      if (res.data.success) {
        showToast('Instructor updated successfully!', 'success');
        setShowEditModal(false);
        fetchInstructors();
      } else {
        showToast(res.data.message || 'Failed to update instructor', 'error');
      }
    } catch (err) {
      console.error('Error updating instructor:', err);
      showToast(err.response?.data?.message || 'Error updating instructor', 'error');
    } finally {
      setEditLoading(false);
    }
  };


  const handleAddInstructor = (e) => {
    e.preventDefault();
    setAddLoading(true);

    // Store email before clearing for toast message
    const emailToSend = addEmail;

    apiClient.post("/api/registration/send-registration", {
      email: addEmail,
      department: addDepartment,
    })
      .then(async (res) => {
        const data = res.data;
        
        // Handle different response formats
        // Format 1: { success: true, ... }
        // Format 2: { results: [...], total: ... }
        // Format 3: { message: "...", instructorId: ... }
        
        if (data.success === false || (data.error && !data.success)) {
          throw new Error(data.error || data.message || "Failed to send registration email");
        }
        
        // Check if results array exists and has success status
        if (data.results && Array.isArray(data.results)) {
          const failedResults = data.results.filter(r => r.status === 'failed');
          if (failedResults.length > 0) {
            throw new Error(failedResults[0].error || "Failed to send registration email");
          }
        }
        
        // Close modal and clear fields immediately on success
        setShowAddModal(false);
        setAddEmail("");
        setAddDepartment("");
        
        // Show success message
        const instructorIdMsg = data.instructorId ? ` (Instructor ID: ${data.instructorId})` : '';
        showToast(`Registration link sent successfully to ${emailToSend}!${instructorIdMsg}`, 'success');
        
        // Refresh instructor list
        fetchInstructors();
        
        return data;
      })
      .catch((err) => {
        showToast(err.message || "Error sending registration email. Please try again.", 'error');
      })
      .finally(() => setAddLoading(false));
  };

  const handleCompleteRegChange = (e) => {
    setCompleteRegData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleCompleteRegSubmit = async (e) => {
    e.preventDefault();
    setCompleteRegLoading(true);

    try {
      const response = await apiClient.post("/api/instructors/complete-registration", completeRegData);
      const data = response.data;

      if (!data.success) {
        throw new Error(data.message || "Registration failed");
      }

      setShowCompleteRegModal(false);
      setCompleteRegData({
        email: "",
        firstname: "",
        lastname: "",
        contact: "",
        department: "",
        password: "",
      });
      
      // Show success message with instructor ID if available
      const instructorId = data.instructor?.id ? ` (Instructor ID: ${data.instructor.id})` : '';
      showToast(`Registration completed successfully!${instructorId}`, 'success');
      fetchInstructors();
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setCompleteRegLoading(false);
    }
  };



  return (
    <div className="dashboard-container" style={{ display: "flex", height: "100vh", background: '#fafafa' }}>
      <Sidebar />
      <main className="main-content" style={{ flex: 1, padding: '1rem', overflowY: 'auto', background: '#fafafa' }}>
        <Header title="Faculty Management" />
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
              <FontAwesomeIcon icon={faUsers} style={{ fontSize: '32px', color: '#ffffff' }} />
            </div>
            <div>
              <h2 style={{ margin: '0 0 6px 0', fontSize: '24px', fontWeight: '700', color: '#ffffff' }}>
                Faculty Management
              </h2>
              <p style={{ margin: 0, fontSize: '15px', color: 'rgba(255, 255, 255, 0.85)', fontWeight: '500', lineHeight: '1.5' }}>
                Manage instructors and faculty members efficiently
              </p>
            </div>
          </div>
          {/* Filters */}
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08), 0 0 0 1px rgba(0, 0, 0, 0.05)',
            marginBottom: '24px',
            border: '1px solid rgba(15, 44, 99, 0.08)',
            overflow: 'hidden'
          }}>
            {/* Top accent bar */}
            <div style={{
              height: '4px',
              background: 'linear-gradient(90deg, #0D1A63 0%, #3b82f6 50%, #0D1A63 100%)'
            }} />
            <div style={{ padding: '20px 24px' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '16px'
              }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #0D1A63 0%, #1e3a8a 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <FontAwesomeIcon icon={faUsers} style={{ fontSize: '16px', color: '#ffffff' }} />
                </div>
                <span style={{ fontSize: '14px', fontWeight: '700', color: '#1e293b', letterSpacing: '0.3px' }}>
                  Filter Faculty List
                </span>
              </div>
              <div style={{ display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' }}>
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                style={{
                  padding: '10px 14px',
                  border: '2px solid #e5e7eb',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  minWidth: '180px',
                  background: '#fff',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
                  outline: 'none',
                  color: '#1e293b'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#0D1A63';
                  e.target.style.boxShadow = '0 0 0 4px rgba(37, 99, 235, 0.1), 0 4px 12px rgba(0, 0, 0, 0.1)';
                  e.target.style.transform = 'translateY(-2px)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#e5e7eb';
                  e.target.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.06)';
                  e.target.style.transform = 'translateY(0)';
                }}
              >
                <option value="all">All Departments</option>
                {departments.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
              <input
                type="text"
                value={schoolYearFilter === 'all' ? '' : (schoolYearFilter || '')}
                onChange={(e) => setSchoolYearFilter(e.target.value || 'all')}
                placeholder="School Year (e.g. 2025-2026)"
                style={{
                  padding: '10px 14px',
                  border: '2px solid #e5e7eb',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: '600',
                  minWidth: '160px',
                  background: '#fff',
                  color: '#1e293b'
                }}
              />
              <select
                value={semesterFilter}
                onChange={(e) => setSemesterFilter(e.target.value)}
                style={{
                  padding: '10px 14px',
                  border: '2px solid #e5e7eb',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: '600',
                  minWidth: '160px',
                  background: '#fff',
                  color: '#1e293b'
                }}
              >
                <option value="all">All Semesters</option>
                <option value="1st Semester">1st Semester</option>
                <option value="2nd Semester">2nd Semester</option>
              </select>
            </div>
            </div>
          </div>

          {/* Tabs */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
            <div style={{ 
              display: "flex", 
              gap: 8,
              background: '#f1f5f9',
              padding: '4px',
              borderRadius: '10px',
              boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.06)'
            }}>
              <button
                onClick={() => setActiveTab("active")}
                style={{ 
                  ...btnStyle(activeTab === "active" ? "#059669" : "transparent"),
                  background: activeTab === "active" ? "#059669" : "transparent",
                  color: activeTab === "active" ? "#fff" : "#64748b",
                  transform: activeTab === "active" ? "scale(1.02)" : "scale(1)",
                  boxShadow: activeTab === "active" ? "0 4px 12px rgba(5, 150, 105, 0.2)" : "none",
                  fontWeight: activeTab === "active" ? "700" : "600"
                }}
                onMouseEnter={(e) => {
                  if (activeTab !== "active") {
                    e.currentTarget.style.background = "#e2e8f0";
                    e.currentTarget.style.transform = "scale(1.02)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (activeTab !== "active") {
                    e.currentTarget.style.background = "transparent";
                    e.currentTarget.style.transform = "scale(1)";
                  }
                }}
              >
                Active ({instructors.filter(i => i.status === "active").length})
              </button>
              <button
                onClick={() => setActiveTab("pending")}
                style={{ 
                  ...btnStyle(activeTab === "pending" ? "#d97706" : "transparent"),
                  background: activeTab === "pending" ? "#d97706" : "transparent",
                  color: activeTab === "pending" ? "#fff" : "#64748b",
                  transform: activeTab === "pending" ? "scale(1.02)" : "scale(1)",
                  boxShadow: activeTab === "pending" ? "0 4px 12px rgba(217, 119, 6, 0.2)" : "none",
                  fontWeight: activeTab === "pending" ? "700" : "600"
                }}
                onMouseEnter={(e) => {
                  if (activeTab !== "pending") {
                    e.currentTarget.style.background = "#e2e8f0";
                    e.currentTarget.style.transform = "scale(1.02)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (activeTab !== "pending") {
                    e.currentTarget.style.background = "transparent";
                    e.currentTarget.style.transform = "scale(1)";
                  }
                }}
              >
                Pending ({instructors.filter(i => i.status === "pending").length})
              </button>
              <button
                onClick={() => setActiveTab("archived")}
                style={{ 
                  ...btnStyle(activeTab === "archived" ? "#b91c1c" : "transparent"),
                  background: activeTab === "archived" ? "#b91c1c" : "transparent",
                  color: activeTab === "archived" ? "#fff" : "#64748b",
                  transform: activeTab === "archived" ? "scale(1.02)" : "scale(1)",
                  boxShadow: activeTab === "archived" ? "0 4px 12px rgba(185, 28, 28, 0.2)" : "none",
                  fontWeight: activeTab === "archived" ? "700" : "600"
                }}
                onMouseEnter={(e) => {
                  if (activeTab !== "archived") {
                    e.currentTarget.style.background = "#e2e8f0";
                    e.currentTarget.style.transform = "scale(1.02)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (activeTab !== "archived") {
                    e.currentTarget.style.background = "transparent";
                    e.currentTarget.style.transform = "scale(1)";
                  }
                }}
              >
                Archived ({instructors.filter(i => i.status === "archived").length})
              </button>
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <button
                style={{
                  ...btnStyle("#0D1A63"),
                  background: "#0D1A63",
                  boxShadow: "0 4px 12px rgba(37, 99, 235, 0.2)"
                }}
                onClick={() => setShowAddModal(true)}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-3px)";
                  e.currentTarget.style.background = "#1d4ed8";
                  e.currentTarget.style.boxShadow = "0 6px 20px rgba(37, 99, 235, 0.3)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.background = "#0D1A63";
                  e.currentTarget.style.boxShadow = "0 4px 12px rgba(37, 99, 235, 0.2)";
                }}
              >
                <FontAwesomeIcon icon={faPlus} /> Add Instructor
              </button>
            </div>
          </div>


          {loading ? (
            <div style={{
              background: '#fff',
              padding: '24px',
              borderRadius: '12px',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
            }}>
              <SkeletonTable rows={5} cols={9} />
            </div>
          ) : filteredInstructors.length === 0 ? (
            <EmptyState
              icon={faUserPlus}
              title={`No ${activeTab} instructors`}
              message={
                activeTab === "active" 
                  ? "Get started by adding your first instructor to the system."
                  : activeTab === "pending"
                  ? "No instructors are currently pending registration."
                  : "No archived instructors found."
              }
              actionLabel={activeTab === "active" ? "Add Your First Instructor" : undefined}
              onAction={activeTab === "active" ? () => setShowAddModal(true) : undefined}
            />
          ) : (
            <div style={{ 
              overflowX: "auto", 
              borderRadius: "16px", 
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.12), 0 0 0 1px rgba(0, 0, 0, 0.05)",
              background: "#fff",
              border: "1px solid rgba(15, 44, 99, 0.1)",
              WebkitOverflowScrolling: 'touch'
            }}>
              <table style={{ width: "100%", minWidth: 1650, borderCollapse: "collapse", background: "white", borderRadius: "16px", overflow: "hidden" }}>
                <thead style={{ 
                  background: "#0D1A63", 
                  color: "white",
                  boxShadow: "0 4px 12px rgba(15, 44, 99, 0.2)"
                }}>
                  <tr>
                    <TableSortHeader
                      sortKey="instructorId"
                      currentSort={sortConfig}
                      onSort={handleSort}
                      style={{
                        padding: 12,
                        fontSize: 13,
                        fontWeight: "700",
                        whiteSpace: "nowrap",
                        background: sortConfig.key === 'instructorId' ? 'rgba(255, 255, 255, 0.1)' : '#0D1A63',
                        position: 'sticky',
                        left: 0,
                        zIndex: 20,
                        boxShadow: '2px 0 0 rgba(255,255,255,0.08), 8px 0 10px rgba(2, 6, 23, 0.12)'
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        Instructor ID
                        <span style={{ 
                          fontSize: "10px", 
                          color: "#f97316", 
                          fontWeight: "500",
                          background: "rgba(249, 115, 22, 0.1)",
                          padding: "2px 6px",
                          borderRadius: "4px"
                        }}>
                          Unique ID
                        </span>
                      </div>
                    </TableSortHeader>
                    <TableSortHeader
                      sortKey="name"
                      currentSort={sortConfig}
                      onSort={handleSort}
                      style={{
                        padding: 12,
                        fontSize: 13,
                        fontWeight: "700",
                        whiteSpace: "nowrap",
                        background: sortConfig.key === 'name' ? 'rgba(255, 255, 255, 0.1)' : 'transparent'
                      }}
                    >
                      Name
                    </TableSortHeader>
                    <TableSortHeader
                      sortKey="email"
                      currentSort={sortConfig}
                      onSort={handleSort}
                      style={{
                        padding: 12,
                        fontSize: 13,
                        fontWeight: "700",
                        whiteSpace: "nowrap",
                        background: sortConfig.key === 'email' ? 'rgba(255, 255, 255, 0.1)' : 'transparent'
                      }}
                    >
                      Email
                    </TableSortHeader>
                    <TableSortHeader
                      sortKey="contact"
                      currentSort={sortConfig}
                      onSort={handleSort}
                      style={{
                        padding: 12,
                        fontSize: 13,
                        fontWeight: "700",
                        whiteSpace: "nowrap",
                        background: sortConfig.key === 'contact' ? 'rgba(255, 255, 255, 0.1)' : 'transparent'
                      }}
                    >
                      Contact Number
                    </TableSortHeader>
                    <TableSortHeader
                      sortKey="department"
                      currentSort={sortConfig}
                      onSort={handleSort}
                      style={{
                        padding: 12,
                        fontSize: 13,
                        fontWeight: "700",
                        whiteSpace: "nowrap",
                        background: sortConfig.key === 'department' ? 'rgba(255, 255, 255, 0.1)' : 'transparent'
                      }}
                    >
                      Department
                    </TableSortHeader>
                    <th style={{ padding: 12, textAlign: "left", fontSize: 13, fontWeight: "700", whiteSpace: "nowrap", minWidth: 150 }}>
                      School Year
                    </th>
                    <th style={{ padding: 12, textAlign: "left", fontSize: 13, fontWeight: "700", whiteSpace: "nowrap", minWidth: 210 }}>
                      Semester
                    </th>
                    <th style={{ padding: 12, textAlign: "left", fontSize: 13, fontWeight: "700", whiteSpace: "nowrap" }}>
                      Status
                    </th>
                    <th style={{ padding: 12, textAlign: "left", fontSize: 13, fontWeight: "700", whiteSpace: "nowrap", minWidth: 360 }}>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInstructors.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ padding: 40, textAlign: "center", color: "#6b7280" }}>
                        No instructors found in this category.
                      </td>
                    </tr>
                  ) : (
                    filteredInstructors.map((inst, index) => (
                      <tr
                        key={inst._id}
                        style={{ 
                          borderBottom: "1px solid #f1f5f9", 
                          transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                          background: index % 2 === 0 ? "white" : "#fafafa",
                          cursor: "default",
                          animation: `fadeInUp 0.4s ease-out ${index * 0.03}s both`
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = "#f0f9ff";
                          e.currentTarget.style.transform = "scale(1.01)";
                          e.currentTarget.style.boxShadow = "0 2px 8px rgba(15, 44, 99, 0.1)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = index % 2 === 0 ? "white" : "#fafafa";
                          e.currentTarget.style.transform = "scale(1)";
                          e.currentTarget.style.boxShadow = "none";
                        }}
                      >
                        <td style={{
                          padding: 12,
                          fontSize: 13,
                          fontWeight: "600",
                          color: "#0D1A63",
                          position: 'sticky',
                          left: 0,
                          zIndex: 10,
                          background: index % 2 === 0 ? 'white' : '#fafafa',
                          boxShadow: '8px 0 10px rgba(2, 6, 23, 0.08)'
                        }}>
                          {inst.instructorId && inst.instructorId.trim() !== "" ? (
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <span style={{
                                background: "#0D1A63",
                                color: "white",
                                padding: "4px 8px",
                                borderRadius: "6px",
                                fontSize: "12px",
                                fontWeight: "700",
                                letterSpacing: "0.5px",
                                display: "inline-block",
                                minWidth: "60px",
                                textAlign: "center"
                              }}>
                                ID-{inst.instructorId}
                              </span>
                              <button
                                onClick={() => copyToClipboard(inst.instructorId)}
                                style={{
                                  background: "transparent",
                                  border: "none",
                                  color: "#6b7280",
                                  cursor: "pointer",
                                  padding: "4px",
                                  borderRadius: "4px",
                                  transition: "all 0.2s ease"
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.color = "#0D1A63";
                                  e.currentTarget.style.background = "#f3f4f6";
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.color = "#6b7280";
                                  e.currentTarget.style.background = "transparent";
                                }}
                                title="Copy Instructor ID"
                              >
                                <FontAwesomeIcon icon={faCopy} size="sm" />
                              </button>
                            </div>
                          ) : (
                            <span style={{ 
                              color: "#9ca3af", 
                              fontStyle: "italic",
                              fontSize: "12px"
                            }}>
                              Pending
                            </span>
                          )}
                        </td>
                        <td style={{ padding: 12, fontSize: 13, fontWeight: "600" }}>
                          {(inst.firstname && inst.lastname) ? `${inst.firstname} ${inst.lastname}` : inst.name || <span style={{ color: "#9ca3af", fontStyle: "italic" }}>Pending Registration</span>}
                        </td>
                        <td style={{ padding: 12, fontSize: 13 }}>{inst.email}</td>
                        <td style={{ padding: 12, fontSize: 13 }}>{inst.contact || <span style={{ color: "#9ca3af" }}>---</span>}</td>
                        <td style={{ padding: 12, fontSize: 13 }}>{inst.department || <span style={{ color: "#9ca3af" }}>---</span>}</td>
                        <td style={{ padding: 12, fontSize: 13 }}>
                          {inst.schoolYear || <span style={{ color: "#9ca3af" }}>---</span>}
                        </td>
                        <td style={{ padding: 12, fontSize: 13 }}>
                          {inst.semester || <span style={{ color: "#9ca3af" }}>---</span>}
                        </td>
                        <td style={{ padding: 12 }}>
                          <span
                            style={{
                              padding: "3px 10px",
                              borderRadius: 5,
                              fontSize: 11,
                              fontWeight: "700",
                              textTransform: "uppercase",
                              background: inst.status === "active" ? "#dcfce7" : inst.status === "pending" ? "#fef3c7" : "#fee2e2",
                              color: inst.status === "active" ? "#16a34a" : inst.status === "pending" ? "#d97706" : "#dc2626",
                            }}
                          >
                            {inst.status}
                          </span>
                        </td>
                        <td style={{ padding: 12, minWidth: 360 }}>
                          <div style={{ display: "flex", gap: 8, flexWrap: "nowrap", whiteSpace: 'nowrap' }}>
                            {inst.status !== "archived" && (
                              <button
                                onClick={() => handleEditInstructor(inst)}
                                style={{
                                  ...btnStyle("#2563eb"),
                                  background: "#2563eb",
                                  boxShadow: "0 2px 8px rgba(37, 99, 235, 0.2)"
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.transform = "scale(1.08)";
                                  e.currentTarget.style.background = "#1d4ed8";
                                  e.currentTarget.style.boxShadow = "0 4px 12px rgba(37, 99, 235, 0.3)";
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.transform = "scale(1)";
                                  e.currentTarget.style.background = "#2563eb";
                                  e.currentTarget.style.boxShadow = "0 2px 8px rgba(37, 99, 235, 0.2)";
                                }}
                              >
                                <FontAwesomeIcon icon={faSave} /> Edit
                              </button>
                            )}
                            {inst.status !== "archived" && (
                              <button
                                onClick={() => handleArchive(inst._id)}
                                style={{
                                  ...btnStyle("#dc2626"),
                                  background: "#dc2626",
                                  boxShadow: "0 2px 8px rgba(220, 38, 38, 0.2)"
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.transform = "scale(1.08)";
                                  e.currentTarget.style.background = "#b91c1c";
                                  e.currentTarget.style.boxShadow = "0 4px 12px rgba(220, 38, 38, 0.3)";
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.transform = "scale(1)";
                                  e.currentTarget.style.background = "#dc2626";
                                  e.currentTarget.style.boxShadow = "0 2px 8px rgba(220, 38, 38, 0.2)";
                                }}
                              >
                                <FontAwesomeIcon icon={faTrash} /> Archive
                              </button>
                            )}
                            {inst.status === "archived" && (
                              <>
                                <button
                                  onClick={() => handleRestore(inst._id)}
                                  style={{
                                    ...btnStyle("#10b981"),
                                    background: "#10b981",
                                    boxShadow: "0 2px 8px rgba(16, 185, 129, 0.2)"
                                  }}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.transform = "scale(1.08)";
                                    e.currentTarget.style.background = "#059669";
                                    e.currentTarget.style.boxShadow = "0 4px 12px rgba(16, 185, 129, 0.3)";
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.transform = "scale(1)";
                                    e.currentTarget.style.background = "#10b981";
                                    e.currentTarget.style.boxShadow = "0 2px 8px rgba(16, 185, 129, 0.2)";
                                  }}
                                >
                                  <FontAwesomeIcon icon={faUserPlus} /> Restore
                                </button>
                                <button
                                  onClick={() => handleDeletePermanently(inst)}
                                  style={{
                                    ...btnStyle("#dc2626"),
                                    background: "#7f1d1d",
                                    boxShadow: "0 2px 8px rgba(127, 29, 29, 0.2)"
                                  }}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.transform = "scale(1.08)";
                                    e.currentTarget.style.background = "#450a0a";
                                    e.currentTarget.style.boxShadow = "0 4px 12px rgba(127, 29, 29, 0.3)";
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.transform = "scale(1)";
                                    e.currentTarget.style.background = "#7f1d1d";
                                    e.currentTarget.style.boxShadow = "0 2px 8px rgba(127, 29, 29, 0.2)";
                                  }}
                                >
                                  <FontAwesomeIcon icon={faTrash} /> Delete Permanently
                                </button>
                              </>
                            )}
                            {inst.status === "active" && (
                              <button
                                onClick={() => {
                                  setWorkloadInstructorId(inst._id);
                                  setShowWorkloadModal(true);
                                }}
                                style={{
                                  ...btnStyle("#0D1A63"),
                                  background: "#0D1A63",
                                  boxShadow: "0 2px 8px rgba(37, 99, 235, 0.2)"
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.transform = "scale(1.08)";
                                  e.currentTarget.style.background = "#1d4ed8";
                                  e.currentTarget.style.boxShadow = "0 4px 12px rgba(37, 99, 235, 0.3)";
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.transform = "scale(1)";
                                  e.currentTarget.style.background = "#0D1A63";
                                  e.currentTarget.style.boxShadow = "0 2px 8px rgba(37, 99, 235, 0.2)";
                                }}
                              >
                                <FontAwesomeIcon icon={faChalkboardTeacher} /> View Workload
                              </button>
                            )}
                            {inst.status === "active" && (
                              <button
                                onClick={() => handleDownloadTeachingLoad(inst)}
                                disabled={!!downloadingSchedule[inst._id]}
                                style={{
                                  ...btnStyle("#16a34a"),
                                  background: "#16a34a",
                                  boxShadow: "0 2px 8px rgba(22, 163, 74, 0.2)",
                                  opacity: downloadingSchedule[inst._id] ? 0.65 : 1,
                                }}
                              >
                                <FontAwesomeIcon icon={faFileAlt} /> {downloadingSchedule[inst._id] ? 'Downloading...' : 'Teaching Load'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Add Instructor Modal */}
      <Modal
        show={showAddModal}
        onClose={() => !addLoading && setShowAddModal(false)}
        title="Add Instructor"
        actions={
          <>
            <button 
              onClick={() => setShowAddModal(false)} 
              style={{
                ...btnStyle("#6b7280"),
                background: "#6b7280",
                boxShadow: "0 4px 12px rgba(107, 114, 128, 0.2)"
              }} 
              disabled={addLoading}
              onMouseEnter={(e) => {
                if (!addLoading) {
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.background = "#4b5563";
                  e.currentTarget.style.boxShadow = "0 6px 16px rgba(107, 114, 128, 0.25)";
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.background = "#6b7280";
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(107, 114, 128, 0.2)";
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="addInstructorForm"
              disabled={addLoading}
              style={{
                ...btnStyle("#0D1A63"),
                background: "#0D1A63",
                boxShadow: "0 4px 12px rgba(37, 99, 235, 0.2)",
                opacity: addLoading ? 0.7 : 1,
                cursor: addLoading ? "not-allowed" : "pointer",
              }}
              onMouseEnter={(e) => {
                if (!addLoading) {
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.background = "#1d4ed8";
                  e.currentTarget.style.boxShadow = "0 6px 20px rgba(37, 99, 235, 0.3)";
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.background = "#0D1A63";
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(37, 99, 235, 0.2)";
              }}
            >
              {addLoading ? "Sending..." : "Send Registration Link"}
            </button>
          </>
        }
      >
        <form
          id="addInstructorForm"
          onSubmit={handleAddInstructor}
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
        >
          <p style={{ fontSize: 13, color: "#6b7280", margin: 0, lineHeight: 1.5 }}>
            Enter the instructor's email and department. A registration link will be sent where they can complete their profile.
          </p>

          <div>
            <label style={{ display: "block", marginBottom: 5, fontWeight: "600", fontSize: 13 }}>
              Instructor Email *
            </label>
            <input
              type="email"
              placeholder="instructor@buksu.edu.ph"
              value={addEmail}
              onChange={(e) => setAddEmail(e.target.value)}
              required
              disabled={addLoading}
              style={{
                width: "100%",
                padding: "10px 14px",
                border: "2px solid #e5e7eb",
                borderRadius: 8,
                fontSize: 13,
                outline: "none",
                transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                background: "#fff",
                boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
              }}
              onFocus={(e) => {
                e.target.style.borderColor = "#0D1A63";
                e.target.style.boxShadow = "0 0 0 3px rgba(37, 99, 235, 0.1), 0 2px 8px rgba(0, 0, 0, 0.1)";
                e.target.style.transform = "translateY(-1px)";
              }}
              onBlur={(e) => {
                e.target.style.borderColor = "#e5e7eb";
                e.target.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.05)";
                e.target.style.transform = "translateY(0)";
              }}
            />
          </div>

          <div>
            <label style={{ display: "block", marginBottom: 5, fontWeight: "600", fontSize: 13 }}>
              Department *
            </label>
            <input
              type="text"
              placeholder="e.g., Computer Science, Mathematics, Engineering"
              value={addDepartment}
              onChange={(e) => setAddDepartment(e.target.value)}
              required
              disabled={addLoading}
              style={{
                width: "100%",
                padding: "10px 14px",
                border: "2px solid #e5e7eb",
                borderRadius: 8,
                fontSize: 13,
                outline: "none",
                transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                background: "#fff",
                boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
              }}
              onFocus={(e) => {
                e.target.style.borderColor = "#0D1A63";
                e.target.style.boxShadow = "0 0 0 3px rgba(37, 99, 235, 0.1), 0 2px 8px rgba(0, 0, 0, 0.1)";
                e.target.style.transform = "translateY(-1px)";
              }}
              onBlur={(e) => {
                e.target.style.borderColor = "#e5e7eb";
                e.target.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.05)";
                e.target.style.transform = "translateY(0)";
              }}
            />
          </div>
        </form>
      </Modal>

      {/* Complete Registration Modal */}
      <Modal
        show={showCompleteRegModal}
        onClose={() => !completeRegLoading && setShowCompleteRegModal(false)}
        title="Complete Instructor Registration"
        actions={
          <>
            <button 
              onClick={() => setShowCompleteRegModal(false)} 
              disabled={completeRegLoading} 
              style={{
                ...btnStyle("#6b7280"),
                background: "#6b7280",
                boxShadow: "0 4px 12px rgba(107, 114, 128, 0.2)"
              }}
              onMouseEnter={(e) => {
                if (!completeRegLoading) {
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.background = "#4b5563";
                  e.currentTarget.style.boxShadow = "0 6px 16px rgba(107, 114, 128, 0.25)";
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.background = "#6b7280";
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(107, 114, 128, 0.2)";
              }}
            >
              Cancel
            </button>
            <button
              form="completeRegForm"
              type="submit"
              disabled={completeRegLoading}
              style={{ 
                ...btnStyle("#10b981"), 
                background: "#10b981",
                boxShadow: "0 4px 12px rgba(16, 185, 129, 0.2)",
                opacity: completeRegLoading ? 0.7 : 1 
              }}
              onMouseEnter={(e) => {
                if (!completeRegLoading) {
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.background = "#059669";
                  e.currentTarget.style.boxShadow = "0 6px 20px rgba(16, 185, 129, 0.3)";
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.background = "#10b981";
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(16, 185, 129, 0.2)";
              }}
            >
              {completeRegLoading ? "Completing..." : "Complete Registration"}
            </button>
          </>
        }
      >
        <form id="completeRegForm" onSubmit={handleCompleteRegSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {['email', 'firstname', 'lastname', 'contact', 'department', 'password'].map((field) => (
            <input
              key={field}
              type={field === 'email' ? 'email' : field === 'password' ? 'password' : 'text'}
              name={field}
              placeholder={field.charAt(0).toUpperCase() + field.slice(1).replace(/([A-Z])/g, ' $1')}
              value={completeRegData[field]}
              onChange={handleCompleteRegChange}
              required
              disabled={completeRegLoading}
              minLength={field === 'password' ? 6 : undefined}
              style={{
                width: "100%",
                padding: "10px 14px",
                border: "2px solid #e5e7eb",
                borderRadius: 8,
                fontSize: 13,
                outline: "none",
                transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                background: "#fff",
                boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
              }}
              onFocus={(e) => {
                e.target.style.borderColor = "#0D1A63";
                e.target.style.boxShadow = "0 0 0 3px rgba(37, 99, 235, 0.1), 0 2px 8px rgba(0, 0, 0, 0.1)";
                e.target.style.transform = "translateY(-1px)";
              }}
              onBlur={(e) => {
                e.target.style.borderColor = "#e5e7eb";
                e.target.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.05)";
                e.target.style.transform = "translateY(0)";
              }}
            />
          ))}
        </form>
      </Modal>

      {/* Edit Instructor Modal */}
      <Modal
        show={showEditModal}
        onClose={() => !editLoading && setShowEditModal(false)}
        title="Edit Instructor"
        actions={
          <>
            <button 
              onClick={() => setShowEditModal(false)} 
              style={{
                ...btnStyle("#6b7280"),
                background: "#6b7280",
                boxShadow: "0 4px 12px rgba(107, 114, 128, 0.2)"
              }} 
              disabled={editLoading}
              onMouseEnter={(e) => {
                if (!editLoading) {
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.background = "#4b5563";
                  e.currentTarget.style.boxShadow = "0 6px 20px rgba(107, 114, 128, 0.3)";
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.background = "#6b7280";
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(107, 114, 128, 0.2)";
              }}
            >
              Cancel
            </button>
            <button
              form="editInstructorForm"
              type="submit"
              disabled={editLoading}
              style={{ 
                ...btnStyle("#10b981"), 
                background: "#10b981",
                boxShadow: "0 4px 12px rgba(16, 185, 129, 0.2)",
                opacity: editLoading ? 0.7 : 1 
              }}
              onMouseEnter={(e) => {
                if (!editLoading) {
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.background = "#059669";
                  e.currentTarget.style.boxShadow = "0 6px 20px rgba(16, 185, 129, 0.3)";
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.background = "#10b981";
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(16, 185, 129, 0.2)";
              }}
            >
              {editLoading ? "Updating..." : "Update Instructor"}
            </button>
          </>
        }
      >
        <form id="editInstructorForm" onSubmit={handleSaveEdit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {['firstname', 'lastname', 'email', 'contact', 'department'].map((field) => (
            <input
              key={field}
              type={field === 'email' ? 'email' : 'text'}
              name={field}
              placeholder={field.charAt(0).toUpperCase() + field.slice(1)}
              value={editInstructorData[field]}
              onChange={(e) => setEditInstructorData({ ...editInstructorData, [field]: e.target.value })}
              required
              disabled={editLoading}
              style={{
                width: "100%",
                padding: "10px 14px",
                border: "2px solid #e5e7eb",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 500,
                color: "#1f2937",
                background: "#f9fafb",
                transition: "all 0.2s ease",
              }}
              onFocus={(e) => {
                e.target.style.borderColor = "#0D1A63";
                e.target.style.boxShadow = "0 0 0 3px rgba(13, 26, 99, 0.1)";
                e.target.style.background = "#fff";
              }}
              onBlur={(e) => {
                e.target.style.borderColor = "#e5e7eb";
                e.target.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.05)";
                e.target.style.background = "#f9fafb";
              }}
            />
          ))}
          <input
            type="text"
            name="schoolYear"
            placeholder="School Year (e.g. 2025-2026)"
            value={editInstructorData.schoolYear}
            onChange={(e) => setEditInstructorData({ ...editInstructorData, schoolYear: e.target.value })}
            disabled={editLoading}
            style={{
              width: "100%",
              padding: "10px 14px",
              border: "2px solid #e5e7eb",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 500,
              color: "#1f2937",
              background: "#f9fafb",
              transition: "all 0.2s ease",
            }}
            onFocus={(e) => {
              e.target.style.borderColor = "#0D1A63";
              e.target.style.boxShadow = "0 0 0 3px rgba(13, 26, 99, 0.1)";
              e.target.style.background = "#fff";
            }}
            onBlur={(e) => {
              e.target.style.borderColor = "#e5e7eb";
              e.target.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.05)";
              e.target.style.background = "#f9fafb";
            }}
          />
          <select
            name="semester"
            value={editInstructorData.semester}
            onChange={(e) => setEditInstructorData({ ...editInstructorData, semester: e.target.value })}
            disabled={editLoading}
            style={{
              width: "100%",
              padding: "10px 14px",
              border: "2px solid #e5e7eb",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 500,
              color: "#1f2937",
              background: "#f9fafb",
              transition: "all 0.2s ease",
            }}
            onFocus={(e) => {
              e.target.style.borderColor = "#0D1A63";
              e.target.style.boxShadow = "0 0 0 3px rgba(13, 26, 99, 0.1)";
              e.target.style.background = "#fff";
            }}
            onBlur={(e) => {
              e.target.style.borderColor = "#e5e7eb";
              e.target.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.05)";
              e.target.style.background = "#f9fafb";
            }}
          >
            <option value="">Select Semester</option>
            <option value="1st Semester">1st Semester</option>
            <option value="2nd Semester">2nd Semester</option>
          </select>
        </form>
      </Modal>

      {/* Confirmation Dialog */}
      <ConfirmationDialog
        show={confirmDialog.show}
        title={confirmDialog.title}
        message={confirmDialog.message}
        onConfirm={confirmDialog.onConfirm || (() => {})}
        onCancel={() => setConfirmDialog({ show: false, title: "", message: "", onConfirm: null, destructive: false })}
        destructive={confirmDialog.destructive}
        confirmText={confirmDialog.destructive ? "Delete" : "Confirm"}
      />

      {/* Workload Modal */}
      <Modal
        show={showWorkloadModal}
        onClose={() => { setShowWorkloadModal(false); setWorkloadInstructorId(null); }}
        title="Instructor Workload"
        actions={
          <>
            <button
              onClick={() => { setShowWorkloadModal(false); setWorkloadInstructorId(null); }}
              style={{
                background: '#6b7280',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '8px 12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Close
            </button>
          </>
        }
      >
        {workloadInstructorId && (
          <div style={{ minWidth: '90vw', maxWidth: 1200 }}>
            <React.Suspense fallback={<div style={{ padding: 40 }}>Loading workload...</div>}>
              <InstructorWorkload overrideId={workloadInstructorId} onDownloadChange={setDownloadInProgress} />
            </React.Suspense>
            {downloadInProgress && (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                <div style={{ width: '100%', height: '100%', background: 'var(--primary)', opacity: 0.92, position: 'absolute', top: 0, left: 0 }} />
                <div style={{ zIndex: 2000, textAlign: 'center', color: '#fff' }}>
                  <div className="spinner" style={{ margin: '0 auto 18px', width: 64, height: 64, border: '8px solid rgba(255,255,255,0.15)', borderTop: '8px solid #fff', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                  <div style={{ fontSize: 18, fontWeight: 700 }}>Preparing download...</div>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Schedule Preview Modal */}
      <Modal
        show={schedulePreview.show}
        onClose={closeSchedulePreview}
        title="Schedule PDF Preview"
        actions={
          <>
            <button
              onClick={closeSchedulePreview}
              style={{
                ...btnStyle('#6b7280'),
                background: '#6b7280',
              }}
            >
              Cancel
            </button>
            <a
              href={schedulePreview.url}
              download={schedulePreview.fileName}
              onClick={() => {
                showToast('Schedule downloaded.', 'success');
                setTimeout(() => closeSchedulePreview(), 200);
              }}
              style={{
                ...btnStyle('#0e7490'),
                background: '#0e7490',
                textDecoration: 'none',
              }}
            >
              <FontAwesomeIcon icon={faDownload} /> Download
            </a>
          </>
        }
      >
        <div style={{ minWidth: '85vw', maxWidth: 1100 }}>
          <div style={{ fontSize: 13, color: '#475569', marginBottom: 10 }}>
            Preview for: <strong>{schedulePreview.instructorName || 'Instructor'}</strong>
          </div>
          <iframe
            title="instructor-schedule-preview"
            src={schedulePreview.url}
            style={{ width: '100%', height: '70vh', border: '1px solid #cbd5e1', borderRadius: 10, background: '#fff' }}
          />
        </div>
      </Modal>
    </div>
  );
};

export default FacultyManagement;
