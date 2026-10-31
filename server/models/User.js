import mongoose from 'mongoose';

const { Schema } = mongoose;

const userRoles = ['ADMIN', 'RESIDENT', 'GUARD'];

const userSchema = new Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name cannot exceed 100 characters'],
    },
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      lowercase: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [50, 'Username cannot exceed 50 characters'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      sparse: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email format'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: userRoles,
        message: 'Role must be one of: ADMIN, RESIDENT, GUARD',
      },
      required: [true, 'Role is required'],
    },
    flatId: {
      type: Schema.Types.ObjectId,
      ref: 'Flat',
      default: null,
      validate: {
        validator(v) {
          return v === null || this.role === 'RESIDENT';
        },
        message: 'flatId can only be set for residents',
      },
    },
    assignedGateIds: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Gate',
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
  },
);

userSchema.index({ role: 1, isActive: 1 });

export default mongoose.model('User', userSchema);
