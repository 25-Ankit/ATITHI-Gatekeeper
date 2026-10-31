import mongoose from 'mongoose';

const { Schema } = mongoose;

const sosStatuses = ['OPEN', 'ACKNOWLEDGED', 'RESOLVED'];

const sosAlertSchema = new Schema(
  {
    residentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Resident is required'],
      index: true,
    },
    acknowledgedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: {
        values: sosStatuses,
        message: 'Status must be one of: OPEN, ACKNOWLEDGED, RESOLVED',
      },
      default: 'OPEN',
      index: true,
    },
    acknowledgedAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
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

export default mongoose.model('SosAlert', sosAlertSchema);
