import mongoose from 'mongoose';

const { Schema } = mongoose;

const passStatuses = ['ACTIVE', 'USED', 'EXPIRED', 'REVOKED'];

const visitorPassSchema = new Schema(
  {
    residentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Resident is required'],
      index: true,
    },
    visitorName: {
      type: String,
      required: [true, 'Visitor name is required'],
      trim: true,
      maxlength: [100, 'Visitor name cannot exceed 100 characters'],
    },
    visitorPhone: {
      type: String,
      trim: true,
      default: '',
      maxlength: [20, 'Phone cannot exceed 20 characters'],
    },
    purpose: {
      type: String,
      trim: true,
      default: 'Guest',
      maxlength: [100, 'Purpose cannot exceed 100 characters'],
    },
    pinDigest: {
      type: String,
      required: [true, 'PIN digest is required'],
    },
    status: {
      type: String,
      enum: {
        values: passStatuses,
        message: 'Status must be one of: ACTIVE, USED, EXPIRED, REVOKED',
      },
      default: 'ACTIVE',
      index: true,
    },
    validFrom: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: [true, 'Expiry date is required'],
      index: true,
    },
    usedAt: {
      type: Date,
      default: null,
    },
    verifiedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    gateId: {
      type: Schema.Types.ObjectId,
      ref: 'Gate',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.pinDigest;
        delete ret.__v;
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
  },
);

visitorPassSchema.index({ status: 1, expiresAt: 1 });

export default mongoose.model('VisitorPass', visitorPassSchema);
