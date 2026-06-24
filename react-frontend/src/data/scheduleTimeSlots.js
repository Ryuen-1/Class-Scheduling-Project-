// Schedule Time Slots Configuration
// Days and their available time slots

export const scheduleTimeSlots = {
  'monday/thursday': [
    { start: '7:30 AM', end: '10:00 AM' },
    { start: '10:00 AM', end: '12:30 PM' },
    { start: '12:30 PM', end: '3:00 PM' },
    { start: '3:00 PM', end: '5:30 PM' },
    { start: '5:30 PM', end: '8:00 PM' },
    { start: '8:00 PM', end: '9:00 PM' }
  ],
  'wednesday': [
    { start: '7:30 AM', end: '10:00 AM' },
    { start: '10:00 AM', end: '12:30 PM' },
    { start: '12:30 PM', end: '3:00 PM' },
    { start: '3:00 PM', end: '5:30 PM' },
    { start: '5:30 PM', end: '8:00 PM' },
    { start: '8:00 PM', end: '9:00 PM' }
  ],
  'tuesday/friday': [
    { start: '7:30 AM', end: '10:00 AM' },
    { start: '10:00 AM', end: '12:30 PM' },
    { start: '12:30 PM', end: '3:00 PM' },
    { start: '3:00 PM', end: '5:30 PM' },
    { start: '5:30 PM', end: '8:00 PM' },
    { start: '8:00 PM', end: '9:00 PM' }
  ]
};

// Flat list of all available time slots
export const allTimeSlots = [
  { start: '7:30 AM', end: '10:00 AM' },
  { start: '10:00 AM', end: '12:30 PM' },
  { start: '12:30 PM', end: '3:00 PM' },
  { start: '3:00 PM', end: '5:30 PM' },
  { start: '5:30 PM', end: '8:00 PM' },
  { start: '8:00 PM', end: '9:00 PM' }
];

// Days that can be scheduled
export const scheduleDays = [
  { value: 'monday/thursday', label: 'Mon/Thurs' },
  { value: 'wednesday', label: 'Wed' },
  { value: 'tuesday/friday', label: 'Tue/Fri' }
];

export default scheduleTimeSlots;
