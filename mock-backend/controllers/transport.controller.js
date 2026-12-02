/**
 * Transport Management Controller
 */
const {
  mockTransportVehicles,
  mockTransportTrips,
  mockTransportDrivers,
  mockTransportAssignments,
} = require('../data/transport.data');
const { formatPaginatedResponse, applyScopeFilter } = require('../utils/response');
const { pushNotification } = require('./events.controller');

let vehicles = [...mockTransportVehicles];
let trips = [...mockTransportTrips];
let drivers = [...mockTransportDrivers];
let assignments = [...mockTransportAssignments];

function getStudentAssignmentsForUser(req) {
  const role = (req.user?.role || '').toLowerCase();
  if (role !== 'student' && role !== 'parent') return null;
  return assignments.filter((a) =>
    role === 'student'
      ? a.student_id === req.user?.id || a.student_name === req.user?.name
      : a.parent_name === req.user?.name || a.student_id === 11
  );
}

function recalculateVehicleOccupancy() {
  vehicles = vehicles.map((v) => {
    const activeCount = assignments.filter((a) => a.vehicle_id === v.id && a.status === 'Active').length;
    return { ...v, occupied_seats: activeCount };
  });
  trips = trips.map((t) => {
    const activeCount = assignments.filter((a) => a.trip_id === t.id && a.status === 'Active').length;
    return { ...t, passenger_count: activeCount, total_passengers: activeCount };
  });
}

function getVehicles(req, res) {
  let filtered = applyScopeFilter(req, vehicles);
  const personalAssignments = getStudentAssignmentsForUser(req);
  if (personalAssignments) {
    const allowedIds = new Set(personalAssignments.map((a) => a.vehicle_id));
    filtered = filtered.filter((v) => allowedIds.has(v.id));
  }
  return res.json(formatPaginatedResponse(req, filtered));
}

function createVehicle(req, res) {
  const seats = parseInt(req.body.seats, 10) || 40;
  if (seats <= 0) {
    return res.status(400).json({ detail: 'Vehicle seat capacity must be positive.' });
  }
  const branch = parseInt(req.body.branch, 10) || req.user?.branch?.id || 1;
  const organisation = req.user?.organization?.id || (branch === 3 ? 2 : 1);
  const maxId = vehicles.reduce((max, v) => Math.max(max, v.id || 0), 0);

  const newItem = {
    id: maxId + 1,
    name: req.body.name || 'School Bus',
    type: req.body.type || 'Bus',
    vehicle_type: req.body.vehicle_type || req.body.type || 'Bus',
    seats,
    total_seats: seats,
    occupied_seats: 0,
    registration_number: req.body.registration_number || req.body.license_plate || `KA-01-EQ-${9000 + maxId}`,
    license_plate: req.body.license_plate || req.body.registration_number || `KA-01-EQ-${9000 + maxId}`,
    driver_id: req.body.driver_id ? parseInt(req.body.driver_id, 10) : null,
    status: req.body.status || 'active',
    date_of_joining: new Date().toISOString().split('T')[0],
    license_expiry: req.body.license_expiry || '2029-12-31',
    branch,
    organisation,
  };
  vehicles.push(newItem);
  return res.status(201).json(newItem);
}

function updateVehicle(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = vehicles.findIndex((v) => v.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Vehicle not found.' });

  const nextSeats = req.body.seats !== undefined ? parseInt(req.body.seats, 10) : vehicles[index].seats;
  if (nextSeats <= 0) {
    return res.status(400).json({ detail: 'Vehicle seat capacity must be positive.' });
  }
  if (nextSeats < (vehicles[index].occupied_seats || 0)) {
    return res.status(400).json({ detail: `Cannot reduce capacity below ${vehicles[index].occupied_seats} assigned passengers.` });
  }

  vehicles[index] = {
    ...vehicles[index],
    ...req.body,
    seats: nextSeats,
    total_seats: nextSeats,
  };
  return res.json(vehicles[index]);
}

function deleteVehicle(req, res) {
  const id = parseInt(req.params.id, 10);
  vehicles = vehicles.filter((v) => v.id !== id);
  return res.status(204).send();
}

function getTrips(req, res) {
  let filtered = applyScopeFilter(req, trips);
  const personalAssignments = getStudentAssignmentsForUser(req);
  if (personalAssignments) {
    const allowedIds = new Set(personalAssignments.map((a) => a.trip_id));
    filtered = filtered.filter((t) => allowedIds.has(t.id));
  }
  return res.json(formatPaginatedResponse(req, filtered));
}

function createTrip(req, res) {
  const vehicleId = parseInt(req.body.vehicle_id, 10) || null;
  const driverId = parseInt(req.body.driver_id, 10) || null;
  const matchedVehicle = vehicles.find((v) => v.id === vehicleId);
  const matchedDriver = drivers.find((d) => d.id === driverId);
  const branch = parseInt(req.body.branch, 10) || req.user?.branch?.id || 1;
  const organisation = req.user?.organization?.id || (branch === 3 ? 2 : 1);
  const maxId = trips.reduce((max, t) => Math.max(max, t.id || 0), 0);

  const normalizedStops = Array.isArray(req.body.stops)
    ? req.body.stops.map((s, idx) =>
        typeof s === 'string'
          ? { id: Date.now() + idx, stop_name: s, pickup_time: '' }
          : s
      )
    : [];

  const newItem = {
    id: maxId + 1,
    route_name: req.body.route_name || `${req.body.start_point || 'Route'} → ${req.body.end_point || 'Campus'}`,
    vehicle_id: matchedVehicle ? matchedVehicle.id : vehicleId,
    vehicle_name: matchedVehicle ? matchedVehicle.name : (req.body.vehicle_name || 'School Bus 01'),
    driver_id: matchedDriver ? matchedDriver.id : driverId,
    primary_driver_name: matchedDriver ? matchedDriver.name : (req.body.primary_driver_name || 'Driver'),
    secondary_driver_name: req.body.secondary_driver_name || '',
    start_point: req.body.start_point || 'Start',
    end_point: req.body.end_point || 'Main Campus',
    passenger_count: 0,
    total_passengers: 0,
    capacity: matchedVehicle ? matchedVehicle.seats : (req.body.capacity || 40),
    status: req.body.status || 'active',
    departure_time: req.body.departure_time || '07:30 AM',
    parking_location: req.body.parking_location || 'Central Bus Bay',
    stops: normalizedStops,
    branch,
    organisation,
  };
  trips.push(newItem);

  pushNotification({
    title: `New Transport Route Created`,
    message: `${newItem.route_name} (${newItem.vehicle_name}) departs at ${newItem.departure_time}.`,
    notification_type: 'Transport',
    notification_sub_type: 'Route',
    link: '/transport',
    branch,
    organisation,
  });

  return res.status(201).json(newItem);
}

function updateTrip(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = trips.findIndex((t) => t.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Trip not found.' });

  const updates = { ...req.body };
  if (req.body.vehicle_id) {
    const v = vehicles.find((vh) => vh.id === parseInt(req.body.vehicle_id, 10));
    if (v) {
      updates.vehicle_id = v.id;
      updates.vehicle_name = v.name;
      updates.capacity = v.seats;
    }
  }
  if (req.body.driver_id) {
    const d = drivers.find((dr) => dr.id === parseInt(req.body.driver_id, 10));
    if (d) {
      updates.driver_id = d.id;
      updates.primary_driver_name = d.name;
    }
  }

  trips[index] = { ...trips[index], ...updates };
  return res.json(trips[index]);
}

function deleteTrip(req, res) {
  const id = parseInt(req.params.id, 10);
  trips = trips.filter((t) => t.id !== id);
  return res.status(204).send();
}

function getDrivers(req, res) {
  let filtered = applyScopeFilter(req, drivers);
  const personalAssignments = getStudentAssignmentsForUser(req);
  if (personalAssignments) {
    const allowedTripIds = new Set(personalAssignments.map((a) => a.trip_id));
    const allowedVehicleIds = new Set(personalAssignments.map((a) => a.vehicle_id));
    const driverNames = new Set(
      trips.filter((t) => allowedTripIds.has(t.id)).map((t) => t.primary_driver_name)
    );
    const driverIds = new Set(
      vehicles.filter((v) => allowedVehicleIds.has(v.id)).map((v) => v.driver_id)
    );
    filtered = filtered.filter((d) => driverIds.has(d.id) || driverNames.has(d.name));
  }
  return res.json(formatPaginatedResponse(req, filtered));
}

function createDriver(req, res) {
  const name = (req.body.name || `${req.body.first_name || ''} ${req.body.last_name || ''}`).trim();
  if (!name) return res.status(400).json({ detail: 'Driver name is required.' });
  const branch = parseInt(req.body.branch, 10) || req.user?.branch?.id || 1;
  const organisation = req.user?.organization?.id || (branch === 3 ? 2 : 1);
  const parts = name.split(' ');
  const newItem = {
    id: drivers.reduce((max, d) => Math.max(max, d.id || 0), 0) + 1,
    name,
    first_name: parts[0],
    last_name: parts.slice(1).join(' '),
    phone: req.body.phone || '+91 98765 00000',
    license_number: req.body.license_number || 'KA01-NEW-0001',
    license_expiry: req.body.license_expiry || '2029-12-31',
    experience_years: parseInt(req.body.experience_years, 10) || 5,
    is_active: true,
    branch,
    organisation,
  };
  drivers.push(newItem);
  return res.status(201).json(newItem);
}

function getTransportAssignments(req, res) {
  let filtered = applyScopeFilter(req, assignments);
  const personal = getStudentAssignmentsForUser(req);
  if (personal) {
    filtered = personal;
  }
  return res.json(formatPaginatedResponse(req, filtered));
}

function assignStudentTransport(req, res) {
  const studentName = (req.body.student_name || '').trim();
  const studentId = parseInt(req.body.student_id, 10) || Date.now();
  const tripId = parseInt(req.body.trip_id, 10);
  const matchedTrip = trips.find((t) => t.id === tripId);
  if (!studentName || !matchedTrip) {
    return res.status(400).json({ detail: 'Valid student name and transport route/trip are required.' });
  }

  const vehicle = vehicles.find((v) => v.id === matchedTrip.vehicle_id);
  const maxSeats = vehicle ? vehicle.seats : (matchedTrip.capacity || 40);
  const currentPass = assignments.filter((a) => a.trip_id === matchedTrip.id && a.status === 'Active').length;
  if (currentPass >= maxSeats) {
    return res.status(400).json({ detail: `${matchedTrip.vehicle_name} is at full seat capacity (${maxSeats}).` });
  }

  const existingActive = assignments.find(
    (a) =>
      a.status === 'Active' &&
      ((req.body.student_id && a.student_id === studentId) || a.student_name.toLowerCase() === studentName.toLowerCase())
  );
  if (existingActive && !req.body.overwrite) {
    return res.status(409).json({
      detail: `${studentName} is already assigned to ${existingActive.route_name} (${existingActive.stop_name}).`,
    });
  }

  if (existingActive) {
    existingActive.vehicle_id = matchedTrip.vehicle_id;
    existingActive.vehicle_name = matchedTrip.vehicle_name;
    existingActive.trip_id = matchedTrip.id;
    existingActive.route_name = matchedTrip.route_name;
    existingActive.stop_name = req.body.stop_name || matchedTrip.stops?.[0]?.stop_name || 'Main Stop';
    existingActive.pickup_time = req.body.pickup_time || matchedTrip.departure_time;
    recalculateVehicleOccupancy();
    return res.json(existingActive);
  }

  const maxId = assignments.reduce((max, a) => Math.max(max, a.id || 0), 0);
  const newItem = {
    id: maxId + 1,
    student_id: studentId,
    student_name: studentName,
    parent_name: req.body.parent_name || '',
    standard: req.body.standard || 'Grade 10',
    section: req.body.section || 'Section A',
    vehicle_id: matchedTrip.vehicle_id,
    vehicle_name: matchedTrip.vehicle_name,
    trip_id: matchedTrip.id,
    route_name: matchedTrip.route_name,
    stop_name: req.body.stop_name || matchedTrip.stops?.[0]?.stop_name || 'Main Stop',
    pickup_time: req.body.pickup_time || matchedTrip.departure_time,
    fee_status: req.body.fee_status || 'Paid',
    status: 'Active',
    branch: matchedTrip.branch || 1,
    organisation: matchedTrip.organisation || 1,
  };
  assignments.unshift(newItem);
  recalculateVehicleOccupancy();

  pushNotification({
    title: `Transport Pass Assigned`,
    message: `${studentName} assigned to ${matchedTrip.vehicle_name} (${newItem.stop_name}).`,
    notification_type: 'Transport',
    notification_sub_type: 'Assignment',
    link: '/transport',
    branch: newItem.branch,
    organisation: newItem.organisation,
  });

  return res.status(201).json(newItem);
}

function removeTransportAssignment(req, res) {
  const id = parseInt(req.params.id, 10);
  assignments = assignments.filter((a) => a.id !== id);
  recalculateVehicleOccupancy();
  return res.status(204).send();
}

module.exports = {
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  getTrips,
  createTrip,
  updateTrip,
  deleteTrip,
  getDrivers,
  createDriver,
  getTransportAssignments,
  assignStudentTransport,
  removeTransportAssignment,
};
