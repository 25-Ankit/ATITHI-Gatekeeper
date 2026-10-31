import mongoose from 'mongoose';

const { Schema } = mongoose;

const recurringPassStatuses = ['ACTIVE', 'SUSPENDED', 'EXPIRED'];

const recurringPassSchema = new Schema(
  {
    residentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Resident is required'],
      index: true,
    },
    staffName: {
      type: String,
      required: [true, 'Staff name is required'],
      trim: true,
      maxlength: [100, 'Staff name cannot exceed 100 characters'],
    },
    staffType: {
      type: String,
      required: [true, 'Staff type is required'],
      trim: true,
      maxlength: [50, 'Staff type cannot exceed 50 characters'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: [20, 'Phone cannot exceed 20 characters'],
    },
    validFrom: {
      type: Date,
      default: Date.now,
    },
    validUntil: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: {
        values: recurringPassStatuses,
        message: 'Status must be one of: ACTIVE, SUSPENDED, EXPIRED',
      },
      default: 'ACTIVE',
      index: true,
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

export default mongoose.model('RecurringPass', recurringPassSchema);
