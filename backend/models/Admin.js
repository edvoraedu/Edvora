import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const adminSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  role: {
    type: String,
    enum: ['admin', 'super_admin', 'site_operator'],
    default: 'admin'
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  },
  profileImage: {
    type: String,
    default: ''
  },
  phone: {
    type: String,
    trim: true,
    default: ''
  }
}, {
  timestamps: true
});

// Hash password before saving
adminSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Compare password method - bcrypt only
adminSchema.methods.comparePassword = async function(candidatePassword) {
  if (!this.password) return false;
  // If password looks like a bcrypt hash, use bcrypt comparison
  if (this.password.startsWith('$2a$') || this.password.startsWith('$2b$')) {
    try {
      return await bcrypt.compare(candidatePassword, this.password);
    } catch (err) {
      return false;
    }
  }
  // Legacy plaintext check for migration - hash immediately on match
  if (candidatePassword === this.password) {
    try {
      this.password = await bcrypt.hash(candidatePassword, 10);
      await this.save();
    } catch (e) {
      // Ignore save errors during comparison
    }
    return true;
  }
  return false;
};

// Remove password from JSON output
adminSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

const Admin = mongoose.model('Admin', adminSchema);

export default Admin;