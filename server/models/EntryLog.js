import mongoose from 'mongoose';

const { Schema } = mongoose;

const visitorTypes = ['EXPECTED', 'WALK_IN', 'RECURRING', 'MANUAL'];
const decisions = ['APPROVED', 'REJECTED', 'PENDING'];
const entryMethods = ['PRE_APPROVED', 'WALK_IN_APPROVAL', 'STAFF_RECURRING', 'MANUAL_RETROSPECTIVE'];

const entryLogSchema = new Schema(
  {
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
      maxlength: [20, 'Visitor phone cannot exceed 20 characters'],
    },
    purpose: {
      type: String,
      trim: true,
      default: 'Visitor',
      maxlength: [100, 'Purpose cannot exceed 100 characters'],
    },
    residentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    passId: {
      type: Schema.Types.ObjectId,
      ref: 'VisitorPass',
      default: null,
    },
    guardId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Guard is required'],
      index: true,
    },
    gateId: {
      type: Schema.Types.ObjectId,
      ref: 'Gate',
      default: null,
      index: true,
    },
    visitorType: {
      type: String,
      enum: {
        values: visitorTypes,
        message: 'Visitor type must be one of: EXPECTED, WALK_IN, RECURRING, MANUAL',
      },
      default: 'EXPECTED',
    },
    entryMethod: {
      type: String,
      enum: {
        values: entryMethods,
        message: 'Entry method must be one of: PRE_APPROVED, WALK_IN_APPROVAL, STAFF_RECURRING, MANUAL_RETROSPECTIVE',
      },
      default: null,
      index: true,
    },
    decision: {
      type: String,
      enum: {
        values: decisions,
        message: 'Decision must be one of: APPROVED, REJECTED, PENDING',
      },
      default: 'PENDING',
    },
    entryAt: {
      type: Date,
      default: null,
      index: true,
    },
    recordedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    exitAt: {
      type: Date,
      default: null,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Rejection reason cannot exceed 300 characters'],
    },
    manualEntryReason: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Manual entry reason cannot exceed 500 characters'],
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

entryLogSchema.index({ residentId: 1, entryAt: -1 });
entryLogSchema.index({ guardId: 1, entryAt: -1 });

export default mongoose.model('EntryLog', entryLogSchema);
