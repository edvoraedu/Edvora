import mongoose from 'mongoose';

// Singleton-style collection: there will only ever be one document here,
// holding institute-wide branding (name + logo) shown across the admin portal.
const settingsSchema = new mongoose.Schema({
  instituteName: {
    type: String,
    trim: true,
    default: 'Educo'
  },
  instituteLogo: {
    type: String,
    default: ''
  },
  landingPageConfig: {
    type: Object,
    default: {}
  },
  themeConfig: {
    type: Object,
    default: {}
  }
}, {
  timestamps: true
});

// Super Admin can switch the registration fee off as a promotion. It is on unless switched off.
settingsSchema.statics.isRegistrationFeeOn = async function () {
  const settings = await this.findOne().select('themeConfig').lean();
  return settings?.themeConfig?.registrationFeeEnabled !== false;
};

const Settings = mongoose.model('Settings', settingsSchema);

export default Settings;