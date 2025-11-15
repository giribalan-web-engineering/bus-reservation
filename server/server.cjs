const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const app = express();
app.use(cors());
app.use(bodyParser.json());

// MySQL connection
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'busbook'
});

db.connect(err => {
  if (err) {
    console.error('DB connection failed:', err);
    process.exit(1);
  } else {
    console.log('Connected to MySQL');
    db.query('UPDATE buses SET travel_date = CURRENT_DATE', (err, result) => {
      if (err) {
        console.error('Error updating date:', err);
      } else {
        console.log('Date updated successfully!');
      }
    });
  }
});

// Signup route
app.post('/signup', async (req, res) => {
  const { name, email, phone, password } = req.body;
  try {
    const [existing] = await db.promise().query('SELECT * FROM users WHERE email = ?', [email]);
    if (existing.length > 0) return res.status(400).json({ message: 'Email already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);

    await db.promise().query(
      'INSERT INTO users (name, email, phone, password) VALUES (?, ?, ?, ?)',
      [name, email, phone, hashedPassword]
    );

    return res.json({ success: true, message: 'User registered successfully' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
});

// Login route
app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const [results] = await db.promise().query('SELECT * FROM users WHERE email = ?', [email]);
    if (results.length === 0) return res.status(400).json({ success: false, message: 'Invalid credentials' });

    const user = results[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ success: false, message: 'Invalid credentials' });

    const { password: _, ...userWithoutPassword } = user;
    return res.json({ success: true, user: userWithoutPassword });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Fixed populateSeats function - uses the passed connection
async function populateSeats(connection, busId, totalSeats, basePrice) {
  try {
    for (let i = 1; i <= totalSeats; i++) {
      const seatNumber = i.toString().padStart(2, '0');
      const type = 'single';
      const price = basePrice * (i % 4 === 1 || i % 4 === 0 ? 1.2 : 1);
      const status = 'available';

      await connection.execute(
        'INSERT INTO seats (bus_id, seat_number, type, price, status) VALUES (?, ?, ?, ?, ?)',
        [busId, seatNumber, type, price, status]
      );
    }
    console.log(`Inserted ${totalSeats} seats for bus ID ${busId}`);
    return true;
  } catch (err) {
    console.error('Error inserting seats:', err);
    throw err;
  }
}

// FIXED: Add Bus route - now uses db.promise() instead of creating new connection
app.post('/add-bus', async (req, res) => {
  const connection = db.promise(); // Use the existing db connection

  try {
    await connection.beginTransaction();

    const {
      name, operator, type, departure_time, arrival_time, duration,
      price, seats_available, total_seats, rating, source, destination, travel_date
    } = req.body;

    // Insert the bus
    const [result] = await connection.execute(
      `INSERT INTO buses (name, operator, type, departure_time, arrival_time, duration, 
       price, seats_available, total_seats, rating, source, destination, travel_date) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, operator, type, departure_time, arrival_time, duration,
        price, seats_available, total_seats, rating, source, destination, travel_date]
    );

    const busId = result.insertId;

    // Automatically populate seats
    await populateSeats(connection, busId, parseInt(total_seats), parseFloat(price));

    await connection.commit();

    res.json({
      success: true,
      message: 'Bus and seats added successfully!',
      busId: busId
    });
  } catch (err) {
    await connection.rollback();
    console.error('Error adding bus:', err);
    res.status(500).json({
      success: false,
      message: 'Error adding bus: ' + err.message
    });
  }
});



// Change Password route
app.post('/change-password', async (req, res) => {
  const { userId, currentPassword, newPassword } = req.body;
  try {
    const [results] = await db.promise().query('SELECT * FROM users WHERE id = ?', [userId]);
    if (results.length === 0) return res.status(404).json({ success: false, message: 'User not found' });

    const user = results[0];
    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) return res.status(400).json({ success: false, message: 'Current password is incorrect' });

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await db.promise().query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, userId]);

    return res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Update Profile route
// Update Profile route
app.post('/update-profile', async (req, res) => {
  const { userId, name, email, phone } = req.body;

  try {
    // Check if email already exists for another user
    const [existing] = await db.promise().query(
      'SELECT * FROM users WHERE email = ? AND id != ?',
      [email, userId]
    );

    if (existing.length > 0) {
      return res.status(400).json({ success: false, message: 'Email already in use by another account' });
    }

    // Update user profile
    await db.promise().query(
      'UPDATE users SET name = ?, email = ?, phone = ? WHERE id = ?',
      [name, email, phone, userId]
    );

    // Fetch updated user data
    const [updatedUser] = await db.promise().query(
      'SELECT id, name, email, phone, created_at FROM users WHERE id = ?',
      [userId]
    );

    return res.json({
      success: true,
      message: 'Profile updated successfully',
      user: updatedUser[0]
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});
app.get('/api/buses/:busId', async (req, res) => {
  const { busId } = req.params;

  try {
    const [bus] = await db.promise().query(
      'SELECT * FROM buses WHERE id = ?',
      [busId]
    );

    if (!bus.length) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    res.json(bus[0]);
  } catch (err) {
    console.error('Error fetching bus:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get all seats for a specific bus
app.get('/api/buses/:busId/seats', async (req, res) => {
  const { busId } = req.params;

  try {
    const [seats] = await db.promise().query(
      'SELECT * FROM seats WHERE bus_id = ? ORDER BY seat_number',
      [busId]
    );

    console.log(`Found ${seats.length} seats for bus ${busId}`); // Debug log

    res.json(seats);
  } catch (err) {
    console.error('Error fetching seats:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});
app.get('/api/users/:userId/bookings', async (req, res) => {
  const { userId } = req.params;

  try {
    const [bookings] = await db.promise().query(
      `SELECT b.*, bus.name as bus_name, bus.source, bus.destination 
       FROM bookings b 
       JOIN buses bus ON b.bus_id = bus.id 
       WHERE b.user_id = ? 
       ORDER BY b.booking_date DESC`,
      [userId]
    );

    res.json(bookings);
  } catch (err) {
    console.error('Error fetching bookings:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Create a new booking
// Create a new booking - FIXED
app.post('/api/bookings', async (req, res) => {
  const { bus_id, user_id, user_name, user_email, user_phone, seat_numbers, total_amount, status } = req.body;

  try {
    // First verify the seat exists
    const [seatCheck] = await db.promise().query(
      'SELECT * FROM seats WHERE bus_id = ? AND seat_number = ?',
      [bus_id, seat_numbers]
    );

    if (seatCheck.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid seat number'
      });
    }

    const query = `
      INSERT INTO bookings (bus_id, user_name, user_email, user_phone, seat_numbers, total_amount, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
    `;

    const [result] = await db.promise().query(query, [
      bus_id,
      user_name,
      user_email,
      user_phone,
      seat_numbers,
      total_amount,
      status
    ]);

    res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      bookingId: result.insertId
    });

  } catch (error) {
    console.error('Booking creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create booking',
      error: error.message
    });
  }
});
// Update seat status - FIXED with affectedRows
app.put('/api/buses/:busId/seats/update', async (req, res) => {
  const { busId } = req.params;
  const { seatNumbers, status } = req.body;

  console.log('=== SEAT UPDATE REQUEST ===');
  console.log('Bus ID:', busId);
  console.log('Seat Numbers:', seatNumbers);
  console.log('New Status:', status);

  try {
    const placeholders = seatNumbers.map(() => '?').join(',');
    const query = `
      UPDATE seats 
      SET status = ? 
      WHERE bus_id = ? AND seat_number IN (${placeholders})
    `;

    console.log('Query:', query);
    console.log('Params:', [status, busId, ...seatNumbers]);

    // IMPORTANT: Capture the result array
    const [result] = await db.promise().query(query, [status, busId, ...seatNumbers]);

    console.log('Query result:', result);
    console.log('Rows affected:', result.affectedRows);

    res.status(200).json({
      success: true,
      message: 'Seats updated successfully',
      affectedRows: result.affectedRows  // Now this will have a value
    });

  } catch (error) {
    console.error('Seat update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update seats',
      error: error.message
    });
  }
});

// Get bookings by user email
app.get('/api/bookings/user/:email', async (req, res) => {
  const { email } = req.params;

  try {
    const [bookings] = await db.promise().query(
      `SELECT 
        b.*,
        bus.name as bus_name,
        bus.operator,
        bus.source,
        bus.destination,
        bus.travel_date,
        bus.departure_time,
        bus.arrival_time
       FROM bookings b 
       JOIN buses bus ON b.bus_id = bus.id 
       WHERE b.user_email = ? 
       ORDER BY b.created_at DESC`,
      [email]
    );

    // Transform to match frontend format
    const transformedBookings = bookings.map(booking => ({
      id: booking.id.toString(),
      busId: booking.bus_id,
      busName: booking.bus_name,
      operator: booking.operator,
      source: booking.source,
      destination: booking.destination,
      date: booking.travel_date,
      departureTime: booking.departure_time,
      arrivalTime: booking.arrival_time,
      selectedSeats: [booking.seat_numbers], // Single seat per booking
      totalAmount: parseFloat(booking.total_amount),
      passengerName: booking.user_name,
      passengerPhone: booking.user_phone,
      passengerEmail: booking.user_email,
      status: booking.status,
      createdAt: booking.created_at
    }));

    res.json(transformedBookings);
  } catch (err) {
    console.error('Error fetching bookings:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Cancel booking endpoint
app.put('/api/bookings/:bookingId/cancel', (req, res) => {
  const { bookingId } = req.params;

  const query = `
    UPDATE bookings 
    SET status = 'cancelled' 
    WHERE id = ?
  `;

  db.query(query, [bookingId], (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ success: true, affectedRows: result.affectedRows });
  });
});

app.put('/api/buses/:busId/decrease-seats', (req, res) => {
  const { busId } = req.params;
  const { count } = req.body;

  const query = `
    UPDATE buses 
    SET seats_available = seats_available - ? 
    WHERE id = ? AND seats_available >= ?
  `;

  db.query(query, [count, busId, count], (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ success: true, affectedRows: result.affectedRows });
  });
});

app.put('/api/buses/:busId/increase-seats', (req, res) => {
  const { busId } = req.params;
  const { count } = req.body;

  const query = `
    UPDATE buses 
    SET seats_available = seats_available + ? 
    WHERE id = ?
  `;

  db.query(query, [count, busId], (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ success: true, affectedRows: result.affectedRows });
  });
});

// Update bus available seats count
app.put('/api/buses/:busId/update-seats-count', async (req, res) => {
  const { busId } = req.params;
  const { seatsBooked } = req.body;

  try {
    // Decrease seats_available by the number of seats booked
    await db.promise().query(
      'UPDATE buses SET seats_available = seats_available - ? WHERE id = ?',
      [seatsBooked, busId]
    );

    res.json({ success: true, message: 'Bus seats count updated' });
  } catch (error) {
    console.error('Error updating bus seats count:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});



// Admin login endpoint
app.post('/api/admin/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    // Query admin from database
    const query = 'SELECT * FROM admin WHERE email = ?';

    db.query(query, [email], async (err, results) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ message: 'Server error' });
      }

      if (results.length === 0) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      const admin = results[0];

      // Compare password with hashed password
      const isPasswordValid = await bcrypt.compare(password, admin.password);

      if (!isPasswordValid) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      // Generate JWT token
      const token = jwt.sign(
        { id: admin.id, email: admin.email, role: 'admin' },
        'your-secret-key', // Change this to a secure secret key
        { expiresIn: '24h' }
      );

      // Send response
      res.json({
        success: true,
        token: token,
        admin: {
          id: admin.id,
          name: admin.name,
          email: admin.email
        }
      });
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});
// Backend API endpoint - Add this to your server.js
app.get('/api/bookings/all', (req, res) => {
  const query = `
    SELECT 
      id,
      bus_id,
      user_name as passengerName,
      user_email as passengerEmail,
      user_phone as passengerPhone,
      seat_numbers,
      total_amount as totalAmount,
      status,
      created_at as createdAt
    FROM bookings
    ORDER BY created_at DESC
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error('Error fetching bookings:', err);
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch bookings',
        details: err.message
      });
    }

    // Process the bookings data
    const bookings = results.map(booking => {
      let selectedSeats = [];

      // Handle seat_numbers parsing
      if (booking.seat_numbers) {
        if (typeof booking.seat_numbers === 'string') {
          try {
            // Try parsing as JSON array
            selectedSeats = JSON.parse(booking.seat_numbers);
          } catch {
            // If not JSON, split by comma
            selectedSeats = booking.seat_numbers.split(',').map(s => s.trim());
          }
        } else {
          selectedSeats = [booking.seat_numbers];
        }
      }

      return {
        id: booking.id,
        bus_id: booking.bus_id,
        passengerName: booking.passengerName,
        passengerEmail: booking.passengerEmail,
        passengerPhone: booking.passengerPhone,
        selectedSeats: selectedSeats,
        totalAmount: parseFloat(booking.totalAmount) || 0,
        status: booking.status,
        createdAt: booking.createdAt
      };
    });

    console.log(`Fetched ${bookings.length} bookings`);
    res.json(bookings);
  });
});
app.post('/api/buses/search', async (req, res) => {
  const { source, destination, date } = req.body;

  if (!source || !destination) {
    return res.status(400).json({ message: 'Source and destination required' });
  }

  try {
    const query = date
      ? 'SELECT * FROM buses WHERE source = ? AND destination = ? AND travel_date = ?'
      : 'SELECT * FROM buses WHERE source = ? AND destination = ?';

    const params = date ? [source, destination, date] : [source, destination];

    const [rows] = await db.promise().query(query, params);

    const buses = rows.map((bus, index) => ({
      id: bus.id || index + 1,   // fallback if no id column
      name: bus.name,
      operator: bus.operator,
      type: bus.type,
      departureTime: formatTo12Hour(bus.departure_time),
      arrivalTime: formatTo12Hour(bus.arrival_time),
      duration: bus.duration,
      price: bus.price,
      seatsAvailable: bus.seats_available,
      totalSeats: bus.total_seats,
      rating: bus.rating,
      source: bus.source,
      destination: bus.destination,
      date: bus.travel_date,
      amenities: bus.amenities ? bus.amenities.split(',') : []  // safe check
    }));

    res.json({ success: true, buses });
  } catch (err) {
    console.error('DB error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});
// Get all buses
app.get('/api/buses/all', async (req, res) => {
  try {
    const [buses] = await db.promise().query('SELECT * FROM buses ORDER BY travel_date DESC');
    res.json(buses);
  } catch (err) {
    console.error('Error fetching buses:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Delete bus
app.delete('/api/buses/:busId', async (req, res) => {
  const { busId } = req.params;
  try {
    await db.promise().query('DELETE FROM buses WHERE id = ?', [busId]);
    res.json({ success: true, message: 'Bus deleted successfully' });
  } catch (err) {
    console.error('Error deleting bus:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});
// Start server
const PORT = 5000;
app.listen(PORT, () => {
  console.log(` Server running on http://localhost:${PORT}`);
});

function formatTo12Hour(timeString) {
  if (!timeString) return '';
  const [hours, minutes] = timeString.split(':');
  const h = parseInt(hours);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const formattedHour = h % 12 || 12;
  return `${formattedHour}:${minutes} ${ampm}`;
}
