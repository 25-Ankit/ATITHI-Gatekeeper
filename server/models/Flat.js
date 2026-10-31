import mongoose from 'mongoose';

const { Schema } = mongoose;

const flatSchema = new Schema(
  {
    wing: {
      type: String,
      required: [true, 'Wing is required'],
      trim: true,
      uppercase: true,
      maxlength: [10, 'Wing cannot exceed 10 characters'],
    },
    flatNumber: {
      type: String,
      required: [true, 'Flat number is required'],
      trim: true,
      maxlength: [20, 'Flat number cannot exceed 20 characters'],
    },
    residentIds: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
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
        delete ret.__v;
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
  },
);

flatSchema.index({ wing: 1, flatNumber: 1 }, { unique: true });

export default mongoose.model('Flat', flatSchema);
