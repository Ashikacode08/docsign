const mongoose = require('mongoose');

const signatureSchema = new mongoose.Schema({
  documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  signerEmail: String,
  x: { type: Number, required: true },
  y: { type: Number, required: true },
  page: { type: Number, default: 1 },
  width: { type: Number, default: 160 },
  height: { type: Number, default: 50 },
  status: { type: String, enum: ['pending', 'signed', 'rejected'], default: 'pending' },
  signatureData: String, // base64 image or text
  reason: String,
  signedAt: Date,
}, { timestamps: true });

module.exports = mongoose.model('Signature', signatureSchema);
