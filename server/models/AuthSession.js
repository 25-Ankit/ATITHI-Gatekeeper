import mongoose from 'mongoose';

const { Schema } = mongoose;

const authSessionSchema = new Schema(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    lastUsedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

authSessionSchema.methods.isRevoked = function isRevoked() {
  return this.revokedAt !== null;
};

authSessionSchema.methods.isExpired = function isExpired() {
  return new Date() > this.expiresAt;
};

authSessionSchema.methods.isValid = function isValid() {
  return !this.isRevoked() && !this.isExpired();
};

export default mongoose.model('AuthSession', authSessionSchema);
