const mongoose = require('mongoose');
const { Schema } = mongoose;

const reviewSchema = new Schema(
  {
    listing: {
      type: Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
      index: true,
    },
    booking: {
      type: Schema.Types.ObjectId,
      ref: 'Booking',
      required: true, // only completed bookings can be reviewed
      unique: true, // one review per booking
    },
    reviewer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      maxlength: 2000,
    },
    // Owner's public reply to the review
    ownerResponse: {
      text: { type: String, maxlength: 1000 },
      respondedAt: { type: Date },
    },
    isVisible: {
      type: Boolean,
      default: true, // allows soft-moderation without deleting data
    },
  },
  { timestamps: true }
);

reviewSchema.index({ listing: 1, isVisible: 1 });

module.exports = mongoose.model('Review', reviewSchema);
