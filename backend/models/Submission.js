import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema({
  patientId: {
    type: String,
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true
  },
  note: {
    type: String,
    default: ''
  },
  originalImages: [{
    url: {
      type: String,
      required: true
    },
    filename: {
      type: String,
      required: true
    },
    originalName: {
      type: String,
      required: true
    }
  }],
  annotatedImages: [{
    url: {
      type: String,
      required: true
    },
    filename: {
      type: String,
      required: true
    },
    originalName: {
      type: String,
      required: true
    }
  }],
  // Keep for backward compatibility
  originalImageUrl: {
    type: String,
    default: ''
  },
  annotatedImageUrl: {
    type: String,
    default: ''
  },
  annotationData: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  reportUrl: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['uploaded', 'annotated', 'reported'],
    default: 'uploaded'
  },
  adminNotes: {
    type: String,
    default: ''
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  }
}, {
  timestamps: true
});

export default mongoose.model('Submission', submissionSchema);