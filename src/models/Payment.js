const mongoose = require('mongoose');
const { Schema } = mongoose;

const paymentSchema = new Schema(
  {
    booking: {
      type: Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    payer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'USD',
    },
    status: {
      type: String,
      enum: ['pending', 'succeeded', 'failed', 'refunded', 'partially_refunded'],
      default: 'pending',
      index: true,
    },
    provider: {
      type: String,
      enum: ['stripe', 'paypal', 'manual'],
      default: 'stripe',
    },
    // ID returned by the payment provider (e.g. Stripe PaymentIntent ID).
    // Kept unique+sparse so retries before a provider ID exists don't collide.
    providerTransactionId: {
      type: String,
      unique: true,
      sparse: true,
    },
    refundedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    failureReason: {
      type: String,
    },
    paidAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

paymentSchema.index({ booking: 1, status: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
