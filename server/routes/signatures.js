const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const Signature = require('../models/Signature');
const Document = require('../models/Document');
const auth = require('../middleware/auth');
const auditLog = require('../middleware/auditLog');

// POST /api/signatures — save signature position
router.post('/', auth, auditLog('ADD_SIGNATURE_FIELD'), async (req, res) => {
  try {
    const { documentId, x, y, page, width, height, signerEmail } = req.body;
    const doc = await Document.findOne({ _id: documentId, owner: req.user.id });
    if (!doc) return res.status(404).json({ message: 'Document not found' });
    const sig = await Signature.create({
      documentId, userId: req.user.id, signerEmail, x, y, page, width, height,
    });
    res.status(201).json(sig);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/signatures/:id — get all signatures for a document
router.get('/:id', auth, async (req, res) => {
  try {
    const sigs = await Signature.find({ documentId: req.params.id });
    res.json(sigs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/signatures/finalize — embed signatures into PDF using pdf-lib
router.post('/finalize', auth, auditLog('FINALIZE_DOCUMENT'), async (req, res) => {
  try {
    const { documentId } = req.body;
    const doc = await Document.findOne({ _id: documentId, owner: req.user.id });
    if (!doc) return res.status(404).json({ message: 'Document not found' });

    const sigs = await Signature.find({ documentId, status: 'signed' });
    const filePath = path.join(__dirname, '../uploads', doc.filePath);
    const pdfBytes = fs.readFileSync(filePath);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const pages = pdfDoc.getPages();

    for (const sig of sigs) {
      const pg = pages[sig.page - 1];
      if (!pg) continue;
      const { height: pgH } = pg.getSize();
      // Convert from top-left coords to pdf-lib bottom-left
      const pdfY = pgH - sig.y - sig.height;
      pg.drawRectangle({
        x: sig.x, y: pdfY, width: sig.width, height: sig.height,
        borderColor: rgb(0, 0, 0.8), borderWidth: 1,
        color: rgb(0.95, 0.95, 1),
      });
      pg.drawText(sig.signatureData || 'Signed', {
        x: sig.x + 6, y: pdfY + 12, size: 11, font, color: rgb(0, 0, 0.6),
      });
      if (sig.signedAt) {
        pg.drawText(new Date(sig.signedAt).toLocaleDateString(), {
          x: sig.x + 6, y: pdfY + 2, size: 7, font, color: rgb(0.4, 0.4, 0.4),
        });
      }
    }

    const finalBytes = await pdfDoc.save();
    const finalName = `signed-${Date.now()}-${doc.filePath}`;
    const finalPath = path.join(__dirname, '../uploads', finalName);
    fs.writeFileSync(finalPath, finalBytes);

    doc.finalizedPath = finalName;
    doc.status = 'signed';
    await doc.save();

    res.json({ message: 'PDF finalized', finalizedPath: finalName });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/signatures/send-link — generate token & email signer
router.post('/send-link', auth, async (req, res) => {
  try {
    const { documentId, signerEmail, signerName, x, y, page } = req.body;
    const doc = await Document.findOne({ _id: documentId, owner: req.user.id });
    if (!doc) return res.status(404).json({ message: 'Document not found' });

    const token = crypto.randomBytes(32).toString('hex');
    const sig = await Signature.create({
      documentId, signerEmail, x: x || 100, y: y || 300, page: page || 1,
    });

    // Add signer to document
    doc.signers.push({ name: signerName, email: signerEmail, token, status: 'pending' });
    await doc.save();

    const signingUrl = `${process.env.FRONTEND_URL}/sign/${documentId}?token=${token}&sigId=${sig._id}`;

    // Send email (uses env SMTP config or falls back silently)
    try {
      const transporter = nodemailer.createTransporter({
        host: process.env.SMTP_HOST || 'smtp.ethereal.email',
        port: parseInt(process.env.SMTP_PORT) || 587,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM || 'noreply@docsign.app',
        to: signerEmail,
        subject: `Please sign: ${doc.name}`,
        html: `<p>Hi ${signerName || signerEmail},</p>
               <p>You have been requested to sign a document.</p>
               <p><a href="${signingUrl}" style="padding:10px 20px;background:#2563eb;color:white;text-decoration:none;border-radius:5px;">Sign Document</a></p>
               <p>Or copy this link: ${signingUrl}</p>`,
      });
    } catch (_) { /* email optional */ }

    res.json({ message: 'Signing link sent', signingUrl, signatureId: sig._id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/signatures/:sigId/respond — signer accepts or rejects
router.patch('/:sigId/respond', async (req, res) => {
  try {
    const { status, signatureData, reason } = req.body;
    if (!['signed', 'rejected'].includes(status))
      return res.status(400).json({ message: 'Invalid status' });
    const sig = await Signature.findByIdAndUpdate(
      req.params.sigId,
      { status, signatureData, reason, signedAt: status === 'signed' ? new Date() : undefined },
      { new: true }
    );
    if (!sig) return res.status(404).json({ message: 'Signature not found' });

    // Update document signer status
    await Document.updateOne(
      { _id: sig.documentId, 'signers.token': req.body.token },
      { $set: { 'signers.$.status': status, 'signers.$.signedAt': new Date() } }
    );

    res.json(sig);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
