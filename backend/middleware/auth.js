const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) return res.status(401).json({ message: 'Not authorized, no token' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) return res.status(401).json({ message: 'User not found' });
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Token invalid or expired' });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin access only' });
  next();
};

const teacherOnly = (req, res, next) => {
  if (req.user.role !== 'teacher' && req.user.role !== 'admin')
    return res.status(403).json({ message: 'Teacher access only' });
  next();
};

const wardenOnly = (req, res, next) => {
  if (req.user.role !== 'warden' && req.user.role !== 'admin')
    return res.status(403).json({ message: 'Warden access only' });
  next();
};

const adminOrWarden = (req, res, next) => {
  if (req.user.role !== 'admin' && req.user.role !== 'warden')
    return res.status(403).json({ message: 'Admin or Warden access only' });
  next();
};

module.exports = { protect, adminOnly, teacherOnly, wardenOnly, adminOrWarden };