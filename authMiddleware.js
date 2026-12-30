const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'task_manager_secret_key_2026';

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'يجب تسجيل الدخول أولاً (Token مفقود)' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'الـ Token غير صالح أو منتهي الصلاحية' });
  }
}

module.exports = { authMiddleware, JWT_SECRET };
