import Section from '../models/Section.js';
import Schedule from '../models/Schedule.js';
import Alert from '../models/Alert.js';
import { detectAndEmitChange } from '../utils/dataChangeDetector.js';

export const createSection = async (req, res) => {
  const { course, year, name, schoolYear, semester } = req.body;
  if (!course || !year || !name) {
    return res.json({ success: false, message: 'Missing required fields' });
  }
  try {
    const normalizedSchoolYear = schoolYear || '';
    const normalizedSemester = semester || '';

    const existingSection = await Section.findOne({
      course,
      year,
      name,
      schoolYear: normalizedSchoolYear,
      semester: normalizedSemester,
    });

    if (existingSection) {
      return res.status(409).json({
        success: false,
        message: `Section ${name} already exists for the selected semester and school year`,
      });
    }

    const newSection = new Section({
      course,
      year,
      name,
      schoolYear: normalizedSchoolYear,
      semester: normalizedSemester,
    });
    await newSection.save();

    const alert = await Alert.create({
      type: 'section-created',
      message: `Section ${name} created for ${course} ${year}.`,
      link: '/admin/section-management'
    });
    req.io?.emit('new-alert', alert);

    res.json({ success: true, section: newSection });
  } catch (error) {
    console.error('Error creating section:', error);
    if (error?.code === 11000) {
      return res.status(409).json({ success: false, message: 'This section already exists for the selected semester and school year' });
    }
    res.json({ success: false, message: 'Error saving section' });
  }
};

export const getSections = async (req, res) => {
  const { course, year, schoolYear, semester } = req.query;
  if (!course || !year) {
    return res.json({ success: false, message: 'Missing course or year query' });
  }
  try {
    const query = { course, year, archived: false };
    if (schoolYear) query.schoolYear = { $in: [schoolYear, '', null] };
    if (semester) query.semester = { $in: [semester, '', null] };
    const sections = await Section.find(query);
    detectAndEmitChange('sections', sections, req.io, 'data-updated:sections');
    res.json(sections);
  } catch (error) {
    console.error('Error fetching sections:', error);
    res.json({ success: false, message: 'Error fetching sections' });
  }
};

export const getArchivedSections = async (req, res) => {
  try {
    const { course, year, schoolYear, semester } = req.query;
    const filter = { archived: true };
    if (course) filter.course = course;
    if (year) filter.year = year;
    if (schoolYear) filter.schoolYear = { $in: [schoolYear, '', null] };
    if (semester) filter.semester = { $in: [semester, '', null] };
    const archivedSections = await Section.find(filter);
    res.json(archivedSections);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching archived sections', error: error.message });
  }
};

export const archiveSection = async (req, res) => {
  try {
    const section = await Section.findById(req.params.id);
    if (!section) return res.status(404).json({ success: false, message: 'Section not found' });

    section.archived = true;
    await section.save();

    const scheduleUpdate = await Schedule.updateMany(
      {
        course: section.course,
        year: section.year,
        section: section.name,
        ...(section.schoolYear ? { schoolYear: section.schoolYear } : {}),
        ...(section.semester ? { semester: section.semester } : {}),
      },
      { archived: true }
    );

    res.json({
      success: true,
      section,
      affectedSchedules: scheduleUpdate.modifiedCount || 0,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error archiving section', error: error.message });
  }
};

export const restoreSection = async (req, res) => {
  try {
    const section = await Section.findById(req.params.id);
    if (!section) return res.status(404).json({ success: false, message: 'Section not found' });

    section.archived = false;
    await section.save();

    const scheduleUpdate = await Schedule.updateMany(
      {
        course: section.course,
        year: section.year,
        section: section.name,
        ...(section.schoolYear ? { schoolYear: section.schoolYear } : {}),
        ...(section.semester ? { semester: section.semester } : {}),
      },
      { archived: false }
    );

    res.json({
      success: true,
      section,
      restoredSchedules: scheduleUpdate.modifiedCount || 0,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error restoring section', error: error.message });
  }
};

export const permanentDeleteSection = async (req, res) => {
  try {
    const sectionId = req.params.id;
    const section = await Section.findById(sectionId);
    if (!section) {
      return res.status(404).json({ success: false, message: 'Section not found' });
    }
    const deleteSchedulesResult = await Schedule.deleteMany({
      section: section.name,
      course: section.course,
      year: section.year,
      ...(section.schoolYear ? { schoolYear: section.schoolYear } : {}),
      ...(section.semester ? { semester: section.semester } : {}),
    });
    await Section.findByIdAndDelete(sectionId);
    res.json({
      success: true,
      message: 'Section and associated schedules permanently deleted',
      deletedSchedules: deleteSchedulesResult.deletedCount
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error permanently deleting section', error: error.message });
  }
};
