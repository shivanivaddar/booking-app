const { verifyAccessToken } = require('../utils/jwt');
const User = require('../models/User');

// Verifies the JWT access token and attaches req.user.
// Expects header: Authorization: Bearer <token>
async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({ message: 'Missing or malformed Authorization header' });
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch (err) {
      const message = err.name === 'TokenExpiredError' ? 'Access token expired' : 'Invalid access token';
      return res.status(401).json({ message });
    }

    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'User not found or deactivated' });
    }

    req.user = user; // full user doc (password/refreshTokenHash excluded via select:false)
    next();
  } catch (err) {
    next(err);
  }
}

// Role-based access control. Usage: authorize('owner'), authorize('owner', 'admin')
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied. Requires role: ${allowedRoles.join(' or ')}`,
      });
    }
    next();
  };
}

// Convenience wrapper for "owner OR admin" — the common case for listing management
const requireOwner = authorize('owner', 'admin');
const requireRenter = authorize('renter', 'admin');

module.exports = { authenticate, authorize, requireOwner, requireRenter };
