import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    // Only the bcrypt hash is stored, never the password itself.
    // `select: false` means it's left out of queries unless asked for explicitly.
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true }, // adds createdAt and updatedAt
);

// What gets sent to the browser: `id` instead of `_id`, and never the hash.
userSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.passwordHash;
    return ret;
  },
});

export const User = mongoose.model('User', userSchema);
