const mongoose = require('mongoose');
const { Schema } = mongoose;

const bookingSchema = new Schema(
  {
    listing: {
      type: Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
      index: true,
    },
    renter: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // Denormalized for cheaper "my listings' bookings" queries without
    // re-populating through Listing every time. Kept in sync on creation.
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
      validate: {
        validator: function validateEndAfterStart(value) {
          return value > this.startDate;
        },
        message: 'endDate must be after startDate',
      },
    },
    guestsCount: {
      type: Number,
      required: true,
      min: 1,
    },
    // Snapshot pricing at time of booking so later price changes on the
    // listing don't retroactively alter historical bookings.
    priceBreakdown: {
      nightlyRate: { type: Number, required: true },
      nights: { type: Number, required: true },
      cleaningFee: { type: Number, default: 0 },
      serviceFee: { type: Number, default: 0 },
      totalPrice: { type: Number, required: true },
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'completed', 'rejected'],
      default: 'pending',
      index: true,
    },
    cancellation: {
      cancelledBy: { type: Schema.Types.ObjectId, ref: 'User' },
      reason: { type: String },
      cancelledAt: { type: Date },
    },
  },
  { timestamps: true }
);

// Prevent a listing from being double-booked for overlapping dates at the
// query layer (application logic still must check for overlap on create).
bookingSchema.index({ listing: 1, startDate: 1, endDate: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
