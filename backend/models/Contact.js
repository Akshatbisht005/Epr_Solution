const mongoose = require('mongoose');

/**
 * Contact Schema — stores all EPR inquiry submissions.
 */
const contactSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [120, 'Name cannot exceed 120 characters']
  },
  company: {
    type: String,
    trim: true,
    default: '',
    maxlength: [200, 'Company name cannot exceed 200 characters']
  },
  phone: {
    type: String,
    required: [true, 'Phone is required'],
    trim: true,
    maxlength: [20, 'Phone cannot exceed 20 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    trim: true,
    lowercase: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    maxlength: [200, 'Email cannot exceed 200 characters']
  },
  city: {
    type: String,
    trim: true,
    default: '',
    maxlength: [100, 'City cannot exceed 100 characters']
  },
  epr_category: {
    type: String,
    trim: true,
    default: '',
    enum: {
      values: ['', 'Plastic Waste', 'E-Waste', 'Battery', 'Tyre', 'All Categories'],
      message: '{VALUE} is not a valid EPR category'
    }
  },
  message: {
    type: String,
    trim: true,
    default: '',
    maxlength: [2000, 'Message cannot exceed 2000 characters']
  },
  // Metadata
  createdAt: {
    type: Date,
    default: Date.now
  },
  isRead: {
    type: Boolean,
    default: false
  },
  // Track which form was submitted (hero / contact section)
  source: {
    type: String,
    default: 'website'
  }
}, {
  timestamps: true // Adds createdAt + updatedAt automatically
});

// Index for efficient admin queries
contactSchema.index({ createdAt: -1 });
contactSchema.index({ email: 1 });
contactSchema.index({ isRead: 1 });

module.exports = mongoose.model('Contact', contactSchema);
