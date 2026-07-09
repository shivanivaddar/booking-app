const express = require('express');
const { authenticate, requireOwner } = require('../middleware/auth');
const Listing = require('../models/Listing');

const router = express.Router();

// Anyone (even logged out) can browse listings
router.get('/', async (req, res, next) => {
  try {
    const listings = await Listing.find({ isActive: true }).limit(50);
    res.json({ listings });
  } catch (err) {
    next(err);
  }
});

// Only authenticated owners (or admins) can create a listing
router.post('/', authenticate, requireOwner, async (req, res, next) => {
  try {
    const listing = await Listing.create({ ...req.body, owner: req.user._id });
    res.status(201).json({ listing });
  } catch (err) {
    next(err);
  }
});

// Only the owning owner (or an admin) can update their own listing
router.patch('/:id', authenticate, requireOwner, async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    const isOwnerOfListing = listing.owner.equals(req.user._id);
    if (!isOwnerOfListing && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You do not own this listing' });
    }

    Object.assign(listing, req.body);
    await listing.save();
    res.json({ listing });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
