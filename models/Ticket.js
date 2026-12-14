const mongoose = require('mongoose');


const logSchema = new mongoose.Schema({
  actor: { type: String, required: true }, // e.g. "Coordinator", "Tech - Rohan"
  action: { type: String, required: true }, // e.g. "Status Changed", "Visit Note"
  note: String,
  createdAt: { type: Date, default: Date.now }
});


const ticketSchema = new mongoose.Schema({
  ticketCode: { type: String, unique: true, required: true }, // e.g. "BA-1001"
  client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  systemLabel: { type: String, required: true },
  systemType: { type: String, required: true },
  billingType: {
    type: String,
    enum: ['Warranty', 'AMC', 'Pay-per-Visit'],
    required: true
  },
  issueDescription: { type: String, required: true },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High', 'Urgent'],
    default: 'Medium'
  },
  status: {
    type: String,
    enum: [
      'New',
      'Assigned',
      'In Progress',
      'Waiting on Parts',
      'Waiting on Approval',
      'Pending Verification',
      'Closed',
      'Reopened'
    ],
    default: 'New'
  },
  assignedTech: { type: String, default: 'Unassigned' },
  reopenCount: { type: Number, default: 0 },
  closedAt: Date,
  logs: [logSchema]
}, { timestamps: true });

module.exports = mongoose.model('Ticket', ticketSchema);
 