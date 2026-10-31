import mongoose from 'mongoose';

const { Schema } = mongoose;

const gateSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Gate name is required'],
      trim: true,
      maxlength: [100, 'Gate name cannot exceed 100 characters'],
    },
    code: {
      type: String,
      required: [true, 'Gate code is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: [20, 'Gate code cannot exceed 20 characters'],
    },
    location: {
      type: String,
      trim: true,
      default: '',
      maxlength: [200, 'Location cannot exceed 200 characters'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
  },
);

export default mongoose.model('Gate', gateSchema);
