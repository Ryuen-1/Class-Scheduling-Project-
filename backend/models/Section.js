import mongoose from 'mongoose';


const sectionSchema = new mongoose.Schema({
  course: { type: String, required: true },
  year: { type: String, required: true },
  schoolYear: { type: String, default: '' },
  semester: { type: String, default: '' },
  name: { type: String, required: true },
  archived: { type: Boolean, default: false },
}, {
  timestamps: true,
  versionKey: '__v',
  optimisticConcurrency: true
});

// Indexes for faster queries and uniqueness constraint
sectionSchema.index(
  { course: 1, year: 1, schoolYear: 1, semester: 1, name: 1 },
  { unique: true }
); // Ensure unique sections per academic term
sectionSchema.index({ archived: 1 });
sectionSchema.index({ course: 1, year: 1 }); // For course/year queries
sectionSchema.index({ schoolYear: 1, semester: 1 });

const Section = mongoose.model('Section', sectionSchema);
export default Section;
