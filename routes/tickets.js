const express = require('express');
const router = express.Router();
const Client = require('../models/Client');
const Ticket = require('../models/Ticket');


// 1. COORDINATOR QUEUE (Home Page)
router.get('/', async (req, res) => {
  const { status, priority } = req.query;
  const filter = {};
  if (status && status !== 'All') filter.status = status;
  if (priority && priority !== 'All') filter.priority = priority;

  const tickets = await Ticket.find(filter)
    .populate('client')
    .sort({ createdAt: -1 });

  res.render('index', { tickets, currentStatus: status || 'All', currentPriority: priority || 'All' });
});


// 2. QUICK-LOG FORM PAGE
router.get('/tickets/new', async (req, res) => {
  const clients = await Client.find().sort({ name: 1 });
  res.render('new', { clients });
});


// 3. CREATE TICKET (Includes 14-Day Reopen Rule)
router.post('/tickets', async (req, res) => {
  const { clientId, systemIndex, issueDescription, priority } = req.body;

  const client = await Client.findById(clientId);
  if (!client) return res.status(404).send('Client not found');

  const selectedSystem = client.systems[systemIndex];
  if (!selectedSystem) return res.status(400).send('Invalid system selected');

  // Check if same client + system was closed within the last 14 days
  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
  const recentClosedTicket = await Ticket.findOne({
    client: client._id,
    systemLabel: selectedSystem.label,
    status: 'Closed',
    closedAt: { $gte: fourteenDaysAgo }
  });


  if (recentClosedTicket) {
    // Reopen existing ticket instead of creating a duplicate
    recentClosedTicket.status = 'Reopened';
    recentClosedTicket.reopenCount += 1;
    recentClosedTicket.logs.push({
      actor: 'System / Staff',
      action: 'Reopened (14-Day Rule)',
      note: `Recurring issue reported: ${issueDescription}`
    });
    await recentClosedTicket.save();
    return res.redirect(`/tickets/${recentClosedTicket._id}`);
  }


  // Otherwise, generate a new Ticket Code and create a fresh ticket
  const count = await Ticket.countDocuments();
  const ticketCode = `BA-${1001 + count}`;

  const newTicket = await Ticket.create({
    ticketCode,
    client: client._id,
    systemLabel: selectedSystem.label,
    systemType: selectedSystem.systemType,
    billingType: selectedSystem.contractType,
    issueDescription,
    priority,
    status: 'New',
    logs: [
      { actor: 'Staff', action: 'Created', note: 'Complaint logged.' }
    ]
  });

  res.redirect(`/tickets/${newTicket._id}`);
});


// 4. TICKET DETAIL PAGE
router.get('/tickets/:id', async (req, res) => {
  const ticket = await Ticket.findById(req.params.id).populate('client');
  if (!ticket) return res.status(404).send('Ticket not found');
  res.render('show', { ticket });
});


// 5. COORDINATOR: Assign Technician & Update Status
router.post('/tickets/:id/assign', async (req, res) => {
  const { assignedTech, priority, note } = req.body;
  const ticket = await Ticket.findById(req.params.id);

  ticket.assignedTech = assignedTech;
  ticket.priority = priority;
  if (ticket.status === 'New' || ticket.status === 'Reopened') {
    ticket.status = 'Assigned';
  }
  ticket.logs.push({
    actor: 'Coordinator',
    action: 'Assigned Technician',
    note: note || `Assigned to ${assignedTech}`
  });

  await ticket.save();
  res.redirect(`/tickets/${ticket._id}`);
});


// 6. COORDINATOR: Two-Step Closure (Only Coordinator can Close)
router.post('/tickets/:id/close', async (req, res) => {
  const { verificationNote } = req.body;
  const ticket = await Ticket.findById(req.params.id);

  ticket.status = 'Closed';
  ticket.closedAt = new Date();
  ticket.logs.push({
    actor: 'Coordinator',
    action: 'Closed (Verified)',
    note: verificationNote || 'Client confirmed resolution.'
  });

  await ticket.save();
  res.redirect(`/tickets/${ticket._id}`);
});

// 7. TECHNICIAN VIEW (Active jobs only)
router.get('/technician', async (req, res) => {
  const tickets = await Ticket.find({
    status: { $nin: ['Closed'] }
  }).populate('client').sort({ priority: -1, createdAt: 1 });

  res.render('technician', { tickets });
});

// 8. TECHNICIAN: Update Work Status (Guardrail: Cannot set "Closed")
router.post('/tickets/:id/tech-update', async (req, res) => {
  const { status, visitNote } = req.body;
  const allowedTechStatuses = ['In Progress', 'Waiting on Parts', 'Waiting on Approval', 'Pending Verification'];

  if (!allowedTechStatuses.includes(status)) {
    return res.status(403).send('Technicians are not allowed to close tickets directly.');
  }

  const ticket = await Ticket.findById(req.params.id);
  ticket.status = status;
  ticket.logs.push({
    actor: ticket.assignedTech || 'Technician',
    action: `Updated to ${status}`,
    note: visitNote || 'No additional notes.'
  });

  await ticket.save();
  res.redirect('/technician');
});


// 9. MANAGEMENT DASHBOARD (KPIs)
router.get('/dashboard', async (req, res) => {
  const tickets = await Ticket.find().populate('client');

  const stats = {
    total: tickets.length,
    open: tickets.filter(t => t.status !== 'Closed').length,
    pendingVerification: tickets.filter(t => t.status === 'Pending Verification').length,
    reopened: tickets.filter(t => t.reopenCount > 0).length
  };

  // Breakdown by System Type
  const bySystem = {};
  tickets.forEach(t => {
    bySystem[t.systemType] = (bySystem[t.systemType] || 0) + 1;
  });

  res.render('dashboard', { stats, bySystem, tickets });
});


// 10. ADD NEW CLIENT FORM
router.get('/clients/new', (req, res) => {
  res.render('new-client');
});

// 11. SAVE NEW CLIENT
router.post('/clients', async (req, res) => {
  const { name, phone, address, systemType, label, contractType } = req.body;

  await Client.create({
    name,
    phone,
    address,
    systems: [
      { systemType, label, contractType }
    ]
  });

  // Redirect straight to Log Complaint so can use the new client immediately
  res.redirect('/tickets/new');
});


module.exports = router;
