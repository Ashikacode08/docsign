const AuditLog = require('../models/AuditLog');

module.exports = (action) => async (req, res, next) => {
  res.on('finish', async () => {
    try {
      await AuditLog.create({
        userId: req.user?.id,
        action,
        resourceId: req.body?.documentId || req.params?.id,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      });
    } catch (_) {}
  });
  next();
};
