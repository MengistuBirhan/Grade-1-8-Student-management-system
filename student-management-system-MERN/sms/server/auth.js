const jwt = require('jsonwebtoken');
const { User } = require('./models');
const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const protect = async (req, res, next) => {
  try {
    const t = (req.headers.authorization || '').replace('Bearer ', '');
    const { id } = jwt.verify(t, process.env.JWT_SECRET);
    req.user = await User.findById(id);
    if (!req.user || !req.user.active) throw new Error();
    next();
  } catch { res.status(401).json({ message: 'Please sign in again' }); }
};
const allow = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'You do not have permission' });
module.exports = { sign, protect, allow };
