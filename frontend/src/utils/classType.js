// How a class is held. "Hybrid" is the value stored for a class given both ways.
export const CLASS_TYPES = [
  { value: 'Physical', label: 'Physical' },
  { value: 'Online', label: 'Online' },
  { value: 'Hybrid', label: 'Both (Physical and Online)' },
];

export const classTypeLabel = (type) => (type === 'Hybrid' ? 'Physical and Online' : type || 'Online');

// A Physical class is held at the institute, so Online students cannot pick it
export const isClassOpenTo = (course, studentMode) => studentMode === 'physical' || course.classType !== 'Physical';
