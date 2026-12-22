/** Fields common to customers and staff, which live in separate collections. */
export const accountFields = () => ({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  },
  passwordHash: { type: String, select: false },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  phone: { type: String, trim: true, maxlength: 40, default: '' },
  active: { type: Boolean, default: true },
  lastLoginAt: Date,
});
