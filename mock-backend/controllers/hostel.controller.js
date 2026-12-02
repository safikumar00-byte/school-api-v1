/**
 * Hostel Management Controller
 */
const {
  mockHostelRooms,
  mockHostelBeds,
  mockHostelVisitors,
  mockHostelMealPlans,
  mockHostelProducts,
} = require('../data/hostel.data');
const { formatPaginatedResponse, applyScopeFilter } = require('../utils/response');
const { pushNotification } = require('./events.controller');

let hostelRooms = [...mockHostelRooms];
let hostelBeds = [...mockHostelBeds];
let hostelVisitors = [...mockHostelVisitors];
let hostelMealPlans = [...mockHostelMealPlans];
let hostelProducts = [...mockHostelProducts];

function recalculateRoomStats() {
  hostelRooms = hostelRooms.map((room) => {
    const roomBeds = hostelBeds.filter((b) => b.room === room.id);
    const capacity = roomBeds.length > 0 ? roomBeds.length : (room.capacity || 0);
    const occupied = roomBeds.filter((b) => b.is_occupied).length;
    const available = Math.max(0, capacity - occupied);
    const status =
      room.status === 'Maintenance'
        ? 'Maintenance'
        : available === 0
          ? 'Full'
          : 'Available';
    return {
      ...room,
      capacity,
      occupied,
      available,
      status,
    };
  });
}

// Hostel Rooms
function getHostelRooms(req, res) {
  recalculateRoomStats();
  let filtered = applyScopeFilter(req, hostelRooms);

  if (req.query.room_type) {
    const rt = String(req.query.room_type).toLowerCase();
    filtered = filtered.filter((r) => String(r.room_type || '').toLowerCase().includes(rt));
  }
  if (req.query.status) {
    const st = String(req.query.status).toLowerCase();
    filtered = filtered.filter((r) => String(r.status || '').toLowerCase() === st);
  }
  if (req.query.floor) {
    const fl = parseInt(req.query.floor, 10);
    filtered = filtered.filter((r) => r.floor === fl);
  }

  return res.json(formatPaginatedResponse(req, filtered));
}

function createHostelRoom(req, res) {
  const roomNumber = (req.body.room_number || '').trim();
  if (!roomNumber) {
    return res.status(400).json({ detail: 'Room number is required.' });
  }
  if (hostelRooms.some((r) => r.room_number.toLowerCase() === roomNumber.toLowerCase())) {
    return res.status(409).json({ detail: `Room ${roomNumber} already exists.` });
  }
  const capacity = parseInt(req.body.capacity, 10) || 2;
  if (capacity <= 0) {
    return res.status(400).json({ detail: 'Room capacity must be greater than zero.' });
  }

  const branchId = parseInt(req.body.branch, 10) || req.user?.branch?.id || 1;
  const organisation = req.user?.organization?.id || (branchId === 3 ? 2 : 1);
  const maxRoomId = hostelRooms.reduce((max, r) => Math.max(max, r.id || 0), 0);

  const newRoom = {
    id: maxRoomId + 1,
    room_number: roomNumber,
    name: `Room ${roomNumber}`,
    block: req.body.block || 'Block A',
    floor: parseInt(req.body.floor, 10) || 1,
    capacity,
    occupied: 0,
    available: capacity,
    room_type: req.body.room_type || 'Standard Double',
    gender: req.body.gender || 'Boys',
    amenities: Array.isArray(req.body.amenities) ? req.body.amenities : ['Wi-Fi', 'Study Tables'],
    status: 'Available',
    branch: { id: branchId, name: branchId === 3 ? 'South Campus (Org B)' : 'Main Campus (Central)' },
    organisation,
  };
  hostelRooms.push(newRoom);

  let maxBedId = hostelBeds.reduce((max, b) => Math.max(max, b.id || 0), 0);
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let i = 0; i < capacity; i++) {
    maxBedId++;
    hostelBeds.push({
      id: maxBedId,
      bed_number: `${roomNumber}-${letters[i] || i + 1}`,
      room: newRoom.id,
      student: null,
      allocation_date: null,
      is_occupied: false,
      branch: branchId,
      organisation,
    });
  }

  return res.status(201).json(newRoom);
}

function updateHostelRoom(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = hostelRooms.findIndex((r) => r.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Room not found.' });

  const current = hostelRooms[index];
  if (req.body.capacity !== undefined) {
    const nextCap = parseInt(req.body.capacity, 10);
    if (isNaN(nextCap) || nextCap < current.occupied) {
      return res.status(400).json({ detail: `Capacity cannot be less than currently occupied beds (${current.occupied}).` });
    }
  }
  hostelRooms[index] = { ...current, ...req.body };
  recalculateRoomStats();
  return res.json(hostelRooms[index]);
}

// Hostel Beds & Student Allocations
function getHostelBeds(req, res) {
  let filtered = applyScopeFilter(req, hostelBeds);
  if (req.query.room) {
    const rId = parseInt(req.query.room, 10);
    filtered = filtered.filter((b) => b.room === rId);
  }
  if (req.query.occupied !== undefined) {
    const wantOccupied = String(req.query.occupied) === 'true';
    filtered = filtered.filter((b) => Boolean(b.is_occupied) === wantOccupied);
  }
  // Attach room metadata for booking/allocation screens
  const enriched = filtered.map((b) => {
    const roomObj = hostelRooms.find((r) => r.id === b.room);
    return {
      ...b,
      room_number: roomObj?.room_number || 'H-101',
      floor: roomObj?.floor || 1,
      block: roomObj?.block || 'Block A',
    };
  });
  return res.json(formatPaginatedResponse(req, enriched));
}

function findStudentAllocationConflict(student) {
  const sid = student?.id;
  const sname = (student?.name || '').trim().toLowerCase();
  return hostelBeds.find(
    (b) =>
      b.is_occupied &&
      b.student &&
      ((sid && b.student.id === sid) || (sname && (b.student.name || '').toLowerCase() === sname))
  );
}

function assignBed(req, res) {
  const bedId = parseInt(req.params.bedId, 10);
  const bed = hostelBeds.find((b) => b.id === bedId);
  if (!bed) {
    return res.status(404).json({ detail: 'Hostel bed not found.' });
  }
  const room = hostelRooms.find((r) => r.id === bed.room);
  if (room && room.status === 'Maintenance') {
    return res.status(400).json({ detail: `Room ${room.room_number} is currently under maintenance.` });
  }
  if (bed.is_occupied) {
    return res.status(409).json({ detail: `Bed ${bed.bed_number} is already occupied by ${bed.student?.name}.` });
  }

  const student = req.body.student || {
    id: parseInt(req.body.student_id, 10) || Date.now(),
    name: req.body.student_name || 'Assigned Student',
    roll_number: req.body.roll_number || '10A99',
    class_name: req.body.class_name || 'Grade 10 - A',
  };

  if (!(student.name || '').trim()) {
    return res.status(400).json({ detail: 'Student name is required for bed assignment.' });
  }

  const existing = findStudentAllocationConflict(student);
  if (existing && !req.body.allow_transfer) {
    const existingRoom = hostelRooms.find((r) => r.id === existing.room);
    return res.status(409).json({
      detail: `${student.name} already occupies ${existingRoom?.room_number || 'a room'} (${existing.bed_number}). Release or transfer first.`,
    });
  }

  bed.is_occupied = true;
  bed.student = student;
  bed.allocation_date = new Date().toISOString().split('T')[0];
  recalculateRoomStats();

  const updatedRoom = hostelRooms.find((r) => r.id === bed.room);
  pushNotification({
    title: `Hostel Bed Allocated`,
    message: `${student.name} assigned to ${updatedRoom?.room_number || 'Room'} (${bed.bed_number}).`,
    notification_type: 'Hostel',
    notification_sub_type: 'Allocation',
    link: '/hostel/hostel-rooms',
    branch: bed.branch || 1,
    organisation: bed.organisation || 1,
  });

  return res.json({ detail: 'Bed assigned successfully.', bed, room: updatedRoom });
}

function allocateStudentToRoom(req, res) {
  const roomId = parseInt(req.params.roomId, 10);
  const room = hostelRooms.find((r) => r.id === roomId);
  if (!room) return res.status(404).json({ detail: 'Hostel room not found.' });
  if (room.status === 'Maintenance') {
    return res.status(400).json({ detail: `Room ${room.room_number} is under maintenance.` });
  }
  const freeBed = hostelBeds.find((b) => b.room === roomId && !b.is_occupied);
  if (!freeBed) {
    return res.status(400).json({ detail: `Room ${room.room_number} is at full capacity.` });
  }
  req.params.bedId = String(freeBed.id);
  return assignBed(req, res);
}

function releaseBed(req, res) {
  const bedId = parseInt(req.params.bedId, 10);
  const bed = hostelBeds.find((b) => b.id === bedId);
  if (!bed) return res.status(404).json({ detail: 'Hostel bed not found.' });
  const prevStudent = bed.student?.name || 'Student';
  bed.is_occupied = false;
  bed.student = null;
  bed.allocation_date = null;
  recalculateRoomStats();
  return res.json({ detail: `${prevStudent} released from bed ${bed.bed_number}.`, bed });
}

function transferBed(req, res) {
  const fromBedId = parseInt(req.body.from_bed_id, 10);
  const targetRoomId = parseInt(req.body.target_room_id, 10);
  const fromBed = hostelBeds.find((b) => b.id === fromBedId);
  if (!fromBed || !fromBed.is_occupied || !fromBed.student) {
    return res.status(404).json({ detail: 'Active source bed allocation not found.' });
  }
  const targetRoom = hostelRooms.find((r) => r.id === targetRoomId);
  if (!targetRoom) return res.status(404).json({ detail: 'Target room not found.' });
  if (targetRoom.status === 'Maintenance') {
    return res.status(400).json({ detail: `Target room ${targetRoom.room_number} is under maintenance.` });
  }
  const targetBed = hostelBeds.find((b) => b.room === targetRoomId && !b.is_occupied);
  if (!targetBed) {
    return res.status(400).json({ detail: `Target room ${targetRoom.room_number} has no vacant beds.` });
  }

  targetBed.is_occupied = true;
  targetBed.student = { ...fromBed.student };
  targetBed.allocation_date = new Date().toISOString().split('T')[0];

  fromBed.is_occupied = false;
  fromBed.student = null;
  fromBed.allocation_date = null;
  recalculateRoomStats();

  return res.json({
    detail: `${targetBed.student.name} transferred to Room ${targetRoom.room_number} (${targetBed.bed_number}).`,
    fromBed,
    targetBed,
  });
}

function getHostelStudents(req, res) {
  const occupiedBeds = applyScopeFilter(req, hostelBeds).filter((b) => b.is_occupied && b.student);
  const students = occupiedBeds.map((b) => {
    const room = hostelRooms.find((r) => r.id === b.room);
    const nameParts = (b.student.name || 'Student').split(' ');
    return {
      id: b.student.id,
      bed_id: b.id,
      bed_number: b.bed_number,
      first_name: nameParts[0],
      last_name: nameParts.slice(1).join(' '),
      name: b.student.name,
      email: `${(b.student.name || 'student').toLowerCase().replace(/\s+/g, '.')}@student.visionariesai.com`,
      standard: { name: b.student.class_name || 'Grade 10' },
      room: room ? { id: room.id, room_number: room.room_number, floor: room.floor } : undefined,
      allocation_date: b.allocation_date || '2026-06-01',
      status: 'Allocated',
      is_active: true,
      branch: b.branch,
      organisation: b.organisation,
    };
  });
  return res.json(formatPaginatedResponse(req, students));
}

// Hostel Visitors
function getHostelVisitors(req, res) {
  let filtered = applyScopeFilter(req, hostelVisitors);

  if (req.query.visitor_type) {
    const vt = String(req.query.visitor_type).toLowerCase();
    filtered = filtered.filter((v) => String(v.visitor_type || '').toLowerCase() === vt);
  }
  if (req.query.status) {
    const st = String(req.query.status).toLowerCase().replace(/\s+/g, '_');
    filtered = filtered.filter((v) => String(v.status || '').toLowerCase().replace(/\s+/g, '_') === st);
  }
  if (req.query.search) {
    const q = String(req.query.search).toLowerCase();
    filtered = filtered.filter(
      (v) =>
        (v.visitor_name && v.visitor_name.toLowerCase().includes(q)) ||
        (v.student_name && v.student_name.toLowerCase().includes(q))
    );
  }

  return res.json(formatPaginatedResponse(req, filtered));
}

function createHostelVisitor(req, res) {
  const visitorName = (req.body.visitor_name || req.body.name || req.body.title || '').trim();
  if (!visitorName) {
    return res.status(400).json({ detail: 'Visitor name is required.' });
  }
  const phone = (req.body.phone_number || req.body.phone || '').trim();
  const branch = parseInt(req.body.branch, 10) || req.user?.branch?.id || 1;
  const organisation = req.user?.organization?.id || (branch === 3 ? 2 : 1);
  const nowIso = new Date().toISOString();
  const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const maxId = hostelVisitors.reduce((max, v) => Math.max(max, v.id || 0), 0);

  const newItem = {
    id: maxId + 1,
    name: visitorName,
    visitor_name: visitorName,
    visitor_type: req.body.visitor_type || 'parent',
    student_name: req.body.student_name || 'Aarav Patel',
    student: { id: 7, name: req.body.student_name || 'Aarav Patel' },
    phone: phone || '+91 98765 00000',
    phone_number: phone || '+91 98765 00000',
    purpose: req.body.purpose || 'Visit',
    visit_date: nowIso.split('T')[0],
    in_time: req.body.in_time || timeStr,
    out_time: null,
    check_in_time: nowIso,
    check_out_time: null,
    room_number: req.body.room_number || 'H-101',
    status: req.body.status || 'checked_in',
    id_proof: req.body.id_proof || 'Government ID',
    branch,
    organisation,
  };
  hostelVisitors.unshift(newItem);

  pushNotification({
    title: `Hostel Visitor Registered: ${visitorName}`,
    message: `Visiting ${newItem.student_name} (${newItem.room_number}).`,
    notification_type: 'Hostel',
    notification_sub_type: 'Visitor',
    link: '/hostel/hostel-visitors',
    branch,
    organisation,
  });

  return res.status(201).json(newItem);
}

function checkOutVisitor(req, res) {
  const visitorId = parseInt(req.params.visitorId, 10);
  const visitor = hostelVisitors.find((v) => v.id === visitorId);
  if (!visitor) return res.status(404).json({ detail: 'Visitor not found.' });
  const nowIso = new Date().toISOString();
  const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  visitor.status = 'checked_out';
  visitor.out_time = timeStr;
  visitor.check_out_time = nowIso;
  return res.json({ detail: 'Visitor checked out successfully.', visitor });
}

function updateVisitorStatus(req, res) {
  const visitorId = parseInt(req.params.visitorId, 10);
  const visitor = hostelVisitors.find((v) => v.id === visitorId);
  if (!visitor) return res.status(404).json({ detail: 'Visitor not found.' });
  visitor.status = req.body.status || 'checked_in';
  if (visitor.status === 'checked_out') {
    visitor.check_out_time = new Date().toISOString();
    visitor.out_time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return res.json({ detail: 'Visitor status updated.', visitor });
}

// Hostel Meal Plans
function getHostelMealPlans(req, res) {
  let filtered = applyScopeFilter(req, hostelMealPlans);
  if (req.query.meal_type) {
    const mt = String(req.query.meal_type).toLowerCase();
    filtered = filtered.filter((m) => String(m.meal_type || '').toLowerCase() === mt);
  }
  return res.json(formatPaginatedResponse(req, filtered));
}

function createMealPlan(req, res) {
  const branch = parseInt(req.body.branch, 10) || req.user?.branch?.id || 1;
  const newItem = {
    id: hostelMealPlans.reduce((max, m) => Math.max(max, m.id || 0), 0) + 1,
    name: req.body.name || 'Custom Meal Plan',
    day: req.body.day || 'Daily',
    meal_type: req.body.meal_type || 'breakfast',
    day_of_week: req.body.day_of_week || 'All Days',
    breakfast: req.body.breakfast || 'Standard Breakfast',
    lunch: req.body.lunch || 'Standard Lunch',
    dinner: req.body.dinner || 'Standard Dinner',
    menu_items: Array.isArray(req.body.menu_items) ? req.body.menu_items : [],
    special_notes: req.body.special_notes || '',
    price: req.body.price || 4000,
    is_active: true,
    branch,
    organisation: req.user?.organization?.id || 1,
  };
  hostelMealPlans.push(newItem);
  return res.status(201).json(newItem);
}

function updateMealPlan(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = hostelMealPlans.findIndex((p) => p.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Not found.' });
  hostelMealPlans[index] = { ...hostelMealPlans[index], ...req.body };
  return res.json(hostelMealPlans[index]);
}

// Hostel Products (Inventory)
function computeProductStatus(qty, minQty) {
  if (qty <= 0) return 'Out of Stock';
  if (qty <= (minQty || 5)) return 'Low Stock';
  return 'In Stock';
}

function getHostelProducts(req, res) {
  let filtered = applyScopeFilter(req, hostelProducts);
  if (req.query.category) {
    const c = String(req.query.category).toLowerCase();
    filtered = filtered.filter((p) => String(p.category || '').toLowerCase() === c);
  }
  if (req.query.status) {
    const st = String(req.query.status).toLowerCase().replace(/_/g, ' ');
    filtered = filtered.filter((p) => String(p.status || '').toLowerCase() === st);
  }
  return res.json(formatPaginatedResponse(req, filtered));
}

function createHostelProduct(req, res) {
  const qty = req.body.quantity !== undefined ? parseInt(req.body.quantity, 10) : 10;
  const price = req.body.price !== undefined ? parseFloat(req.body.price) : (parseFloat(req.body.unit_price) || 100);
  if (qty < 0 || price < 0) {
    return res.status(400).json({ detail: 'Product stock quantity and unit price cannot be negative.' });
  }
  const minQty = parseInt(req.body.min_quantity || req.body.minimum_stock, 10) || 5;
  const branch = parseInt(req.body.branch, 10) || req.user?.branch?.id || 1;
  const newItem = {
    id: hostelProducts.reduce((max, p) => Math.max(max, p.id || 0), 0) + 1,
    name: req.body.name || 'Hostel Supply Item',
    sku: req.body.sku || `HST-${Date.now().toString().slice(-4)}`,
    category: req.body.category || 'General',
    quantity: qty,
    min_quantity: minQty,
    minimum_stock: minQty,
    unit: req.body.unit || 'units',
    price,
    unit_price: price,
    location: req.body.location || 'Hostel Store',
    status: computeProductStatus(qty, minQty),
    branch,
    organisation: req.user?.organization?.id || 1,
  };
  hostelProducts.push(newItem);
  return res.status(201).json(newItem);
}

function updateHostelProduct(req, res) {
  const id = parseInt(req.params.id, 10);
  const index = hostelProducts.findIndex((p) => p.id === id);
  if (index === -1) return res.status(404).json({ detail: 'Not found.' });

  const current = hostelProducts[index];
  let nextQty = current.quantity;
  if (req.body.delta !== undefined) {
    nextQty = current.quantity + parseInt(req.body.delta, 10);
  } else if (req.body.quantity !== undefined) {
    nextQty = parseInt(req.body.quantity, 10);
  }
  if (isNaN(nextQty) || nextQty < 0) {
    return res.status(400).json({ detail: 'Insufficient hostel stock: quantity cannot become negative.' });
  }
  const minQty = parseInt(req.body.min_quantity || req.body.minimum_stock, 10) || current.min_quantity || 5;

  hostelProducts[index] = {
    ...current,
    ...req.body,
    quantity: nextQty,
    min_quantity: minQty,
    minimum_stock: minQty,
    status: req.body.status === 'maintenance' ? 'maintenance' : computeProductStatus(nextQty, minQty),
  };
  return res.json(hostelProducts[index]);
}

module.exports = {
  getHostelRooms,
  createHostelRoom,
  updateHostelRoom,
  getHostelBeds,
  assignBed,
  allocateStudentToRoom,
  releaseBed,
  transferBed,
  getHostelStudents,
  getHostelVisitors,
  createHostelVisitor,
  checkOutVisitor,
  updateVisitorStatus,
  getHostelMealPlans,
  createMealPlan,
  updateMealPlan,
  getHostelProducts,
  createHostelProduct,
  updateHostelProduct,
};
