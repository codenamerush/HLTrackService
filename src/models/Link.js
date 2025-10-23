import mongoose from 'mongoose';

const LinkSchema = new mongoose.Schema(
  {
    alias: { type: String, required: true },
    url: { type: String, required: true },
    campaignId: { type: String, required: true, index: true },
    accountId: { type: String, required: true },
    isVanity: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Compound unique index to enforce per-account alias uniqueness
LinkSchema.index({ accountId: 1, alias: 1 }, { unique: true });

export default mongoose.model('Link', LinkSchema);