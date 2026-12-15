import mongoose from 'mongoose';

const lessonSchema = new mongoose.Schema({
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: [true, 'Course is required']
  },
  title: {
    type: String,
    required: [true, 'Lesson title is required'],
    trim: true
  },
  description: {
    type: String,
    trim: true,
    default: ''
  },
  content: {
    type: String,
    trim: true,
    default: ''
  },
  videoUrl: {
    type: String,
    trim: true,
    default: ''
  },
  videoType: {
    type: String,
    enum: ['youtube', 'vimeo', 'upload', 'embed', 'none', 'signed', 'drm'],
    default: 'none'
  },
  videoThumbnail: {
    type: String,
    trim: true,
    default: ''
  },
  // Secure video fields
  originalVideoUrl: {
    type: String,
    trim: true,
    default: ''
  },
  videoProvider: {
    type: String,
    enum: ['youtube', 'vimeo', 's3', 'cloudflare', 'mux', 'vimeo-pro', 'brightcove', 'none'],
    default: 'none'
  },
  videoProviderId: {
    type: String,
    trim: true,
    default: ''
  },
  videoHlsUrl: {
    type: String,
    trim: true,
    default: ''
  },
  videoDashUrl: {
    type: String,
    trim: true,
    default: ''
  },
  enableDrm: {
    type: Boolean,
    default: false
  },
  drmKey: {
    type: String,
    trim: true,
    default: ''
  },
  // Availability of the lesson video, controlled by the teacher
  videoStatus: {
    type: String,
    enum: ['available', 'unavailable', 'processing'],
    default: 'available'
  },
  // Exact video length in seconds (used for completion %)
  videoDurationSeconds: {
    type: Number,
    default: 0
  },
  // Topic / unit label used by students to filter videos
  topic: {
    type: String,
    trim: true,
    default: ''
  },
  // Study materials (PDF, images, docs) attached to this lesson
  materials: [{
    name: { type: String, trim: true, default: '' },
    url: { type: String, trim: true, default: '' },
    mimetype: { type: String, trim: true, default: '' },
    size: { type: Number, default: 0 },
    uploadedAt: { type: Date, default: Date.now },
  }],
  // Teacher-set viewing window. Outside it the video is locked.
  // null = no limit on that side.
  accessStartAt: {
    type: Date,
    default: null
  },
  accessEndAt: {
    type: Date,
    default: null
  },
  // Maximum number of times one student may start this video (Play clicks).
  // 0 = unlimited.
  maxViewsPerStudent: {
    type: Number,
    default: 0,
    min: 0
  },
  watermarkEnabled: {
    type: Boolean,
    default: true
  },
  downloadProtected: {
    type: Boolean,
    default: true
  },
  duration: {
    type: Number,
    default: 0 // duration in minutes
  },
  order: {
    type: Number,
    default: 0
  },
  parentLessonId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lesson',
    default: null
  },
  lessonNumber: {
    type: String,
    trim: true,
    default: ''
  },
  materials: [{
    title: {
      type: String,
      trim: true
    },
    fileUrl: {
      type: String,
      trim: true
    },
    fileName: {
      type: String,
      trim: true
    },
    fileType: {
      type: String,
      trim: true
    },
    fileSize: {
      type: String,
      trim: true
    }
  }],
  isPreview: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['draft', 'published'],
    default: 'draft'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Update the updatedAt field before saving
lessonSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for faster queries
lessonSchema.index({ courseId: 1, order: 1 });
lessonSchema.index({ courseId: 1, status: 1 });

const Lesson = mongoose.model('Lesson', lessonSchema);

export default Lesson;
