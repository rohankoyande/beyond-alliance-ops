require('dotenv').config();
const mongoose = require('mongoose');
const Client = require('./models/Client');
const Ticket = require('./models/Ticket');

async function seedDB() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  await Client.deleteMany({});
  await Ticket.deleteMany({});

  const clients = await Client.insertMany([
    {
      name: 'Kapoor Residence',
      phone: '9820112233',
      address: 'Pali Hill, Bandra West, Mumbai',
      systems: [
        { systemType: 'Home Theatre', label: 'B&W 7.2 Home Theatre', contractType: 'AMC' },
        { systemType: 'Motorised Curtains', label: 'Master Bedroom Curtains', contractType: 'Pay-per-Visit' }
      ]
    },
    {
      name: 'Mehta Villa',
      phone: '9820445566',
      address: 'Juhu Tara Road, Mumbai',
      systems: [
        { systemType: 'Lighting', label: 'Lutron Automation Panels', contractType: 'Warranty' },
        { systemType: 'Audio', label: 'Sonos Multi-Room Audio', contractType: 'AMC' }
      ]
    }
  ]);

  const fourDaysAgo = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000);

  await Ticket.insertMany([
    {
      ticketCode: 'BA-1001',
      client: clients[0]._id,
      systemLabel: 'B&W 7.2 Home Theatre',
      systemType: 'Home Theatre',
      billingType: 'AMC',
      issueDescription: 'Projector HDMI handshake drops every 20 minutes.',
      priority: 'High',
      status: 'Closed',
      assignedTech: 'Rahul (AV Tech)',
      closedAt: fourDaysAgo,
      logs: [
        { actor: 'Coordinator', action: 'Created', note: 'Logged from WhatsApp message.' },
        { actor: 'Rahul (AV Tech)', action: 'Pending Verification', note: 'Replaced HDMI cable.' },
        { actor: 'Coordinator', action: 'Closed', note: 'Client confirmed working.' }
      ]
    },
    {
      ticketCode: 'BA-1002',
      client: clients[1]._id,
      systemLabel: 'Lutron Automation Panels',
      systemType: 'Lighting',
      billingType: 'Warranty',
      issueDescription: 'Living room dimming scene unresponsive on keypad.',
      priority: 'Urgent',
      status: 'Pending Verification',
      assignedTech: 'Amit (Lighting Tech)',
      logs: [
        { actor: 'Coordinator', action: 'Assigned', note: 'Assigned to Amit for morning visit.' },
        { actor: 'Amit (Lighting Tech)', action: 'Pending Verification', note: 'Reset dimmer module and updated firmware.' }
      ]
    }
  ]);

  console.log('Database seeded successfully!');
  mongoose.connection.close();
}

seedDB().catch(err => console.error(err));
