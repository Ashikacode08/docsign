const router = require('express').Router();
const AuditLog = require('../models/AuditLog');
const auth = require('../middleware/auth');

// GET /api/audit/:docId
router.get('/:docId', auth, async (req, res) => {
  try {
    const logs = await AuditLog.find({ resourceId: req.params.docId })
      .populate('userId', 'name email')
      .sort({ createdAt: -1 });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/audit (all logs for user)
router.get('/', auth, async (req, res) => {
  try {
    const logs = await AuditLog.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
