const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  filePath: { type: String, required: true },
  fileSize: Number,
  pages: { type: Number, default: 1 },
  status: { type: String, enum: ['pending', 'signed', 'rejected'], default: 'pending' },
  signers: [{
    name: String,
    email: String,
    token: String,
    status: { type: String, enum: ['pending', 'signed', 'rejected'], default: 'pending' },
    signedAt: Date,
  }],
  finalizedPath: String,
}, { timestamps: true });

module.exports = mongoose.model('Document', documentSchema);
