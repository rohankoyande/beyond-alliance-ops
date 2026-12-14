const mongoose = require('mongoose');


const systemSchema = new mongoose.Schema({
  systemType: {
    type: String,
    enum: ['Lighting', 'Home Theatre', 'Audio', 'Motorised Curtains', 'Network'],
    required: true
  },
  label: { type: String, required: true }, // e.g "Living Room Lighting"
  contractType: {
    type: String,
    enum: ['Warranty', 'AMC', 'Pay-per-Visit'],
    required: true
  },
  contractExpiry: Date
});


const clientSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true },
  address: { type: String, required: true },
  systems:   [systemSchema]
}, { timestamps: true });

module.exports = mongoose.model('Client', clientSchema);


