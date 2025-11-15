import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, User, Users, Loader } from 'lucide-react';
import { useBooking } from '../contexts/BookingContext';
import { useAuth } from '../contexts/AuthContext';

interface Seat {
  id: number;
  bus_id: number;
  seat_number: string;
  type: 'single' | 'double';
  status: number; // 0 = available, 1 = booked
  price: number;
}

interface DisplaySeat {
  id: string;
  number: string;
  type: 'single' | 'double';
  status: 'available' | 'booked' | 'selected';
  price: number;
}

export default function SeatSelection() {
  const navigate = useNavigate();
  const { busId } = useParams<{ busId: string }>();
  const { setCurrentBooking } = useBooking();
  const { user } = useAuth();

  const [selectedBus, setSelectedBus] = useState<any>(null);
  const [seats, setSeats] = useState<DisplaySeat[]>([]);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadBusAndSeats();
  }, [busId]);

  const loadBusAndSeats = async () => {
    try {
      setLoading(true);
      setError(null);

      if (!busId) {
        throw new Error('Bus ID not found');
      }

      // Always fetch fresh bus details from API
      const busResponse = await fetch(`http://localhost:5000/api/buses/${busId}`);

      if (!busResponse.ok) {
        throw new Error('Failed to fetch bus details');
      }

      const busData = await busResponse.json();
      console.log('Bus data from database:', busData);
      setSelectedBus(busData);

      // Fetch seats from database
      const seatsResponse = await fetch(`http://localhost:5000/api/buses/${busId}/seats`);

      if (!seatsResponse.ok) {
        throw new Error('Failed to fetch seats from server');
      }

      const seatsData: Seat[] = await seatsResponse.json();

      console.log('Seats from database:', seatsData);

      // Transform database seats to display format
      const transformedSeats: DisplaySeat[] = seatsData.map((seat) => ({
        id: seat.seat_number,
        number: seat.seat_number,
        type: seat.type,
        status: seat.status === 1 ? 'booked' : 'available',
        price: seat.price
      }));

      setSeats(transformedSeats);
      setLoading(false);

    } catch (err) {
      console.error('Error loading seats:', err);
      setError(err instanceof Error ? err.message : 'Failed to load seats');
      setLoading(false);
    }
  };

  const handleSeatClick = (seatId: string) => {
    const seat = seats.find(s => s.id === seatId);
    if (!seat || seat.status === 'booked') return;

    if (selectedSeats.includes(seatId)) {
      // Deselect seat
      setSelectedSeats(prev => prev.filter(id => id !== seatId));
      setSeats(prev => prev.map(s =>
        s.id === seatId ? { ...s, status: 'available' } : s
      ));
    } else {
      // Select seat (max 6)
      if (selectedSeats.length >= 6) {
        alert('Maximum 6 seats can be selected per booking');
        return;
      }
      setSelectedSeats(prev => [...prev, seatId]);
      setSeats(prev => prev.map(s =>
        s.id === seatId ? { ...s, status: 'selected' } : s
      ));
    }
  };

  const getSeatColor = (seat: DisplaySeat) => {
    switch (seat.status) {
      case 'available':
        return 'bg-green-100 text-green-800 border-green-300 hover:bg-green-200';
      case 'selected':
        return 'bg-blue-500 text-white border-blue-600';
      case 'booked':
        return 'bg-red-100 text-red-800 border-red-300 cursor-not-allowed opacity-60';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getTotalAmount = () => {
    return selectedSeats.reduce((total, seatId) => {
      const seat = seats.find(s => s.id === seatId);
      return total + Number(seat?.price || 0);
    }, 0);
  };

  const handleProceedToBooking = async () => {
    if (!user) {
      alert('Please log in to proceed with booking');
      navigate('/login');
      return;
    }

    if (selectedSeats.length === 0) {
      alert('Please select at least one seat');
      return;
    }

    try {
      console.log('=== BOOKING PROCESS START ===');
      console.log('Bus ID:', busId);
      console.log('Selected Seats:', selectedSeats);
      console.log('User:', user);

      // Step 1: Update seat status to booked FIRST
      const updatePayload = {
        seatNumbers: selectedSeats,
        status: 1 // 1 = booked
      };

      console.log('Sending seat update request:', updatePayload);

      const seatUpdateResponse = await fetch(`http://localhost:5000/api/buses/${busId}/seats/update`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updatePayload)
      });

      const updateResult = await seatUpdateResponse.json();
      console.log('Seat update response:', updateResult);

      if (!seatUpdateResponse.ok) {
        console.error('Seat update failed:', updateResult);
        throw new Error('Failed to update seat status');
      }

      console.log('Seats updated successfully, affected rows:', updateResult.affectedRows);

      // Step 2: Decrease seats_available in buses table
      const decreaseSeatsResponse = await fetch(`http://localhost:5000/api/buses/${busId}/decrease-seats`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          count: selectedSeats.length
        })
      });

      const decreaseResult = await decreaseSeatsResponse.json();
      console.log('Decrease seats response:', decreaseResult);

      if (!decreaseSeatsResponse.ok) {
        console.error('Failed to decrease seats_available:', decreaseResult);
        // Rollback seat status update
        await fetch(`http://localhost:5000/api/buses/${busId}/seats/update`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            seatNumbers: selectedSeats,
            status: 0
          })
        });
        throw new Error('Failed to update available seats count');
      }

      console.log('Seats available decreased successfully');

      // Step 3: Create booking for each selected seat
      const bookingPromises = selectedSeats.map(async (seatNumber) => {
        const seat = seats.find(s => s.id === seatNumber);

        return fetch('http://localhost:5000/api/bookings', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            bus_id: busId,
            user_id: user.id,
            user_name: user.name,
            user_email: user.email,
            user_phone: user.phone,
            seat_numbers: seatNumber,
            total_amount: seat?.price || 0,
            status: 'confirmed'
          })
        });
      });

      const responses = await Promise.all(bookingPromises);
      const allSuccessful = responses.every(r => r.ok);

      if (allSuccessful) {
        // Step 4: Update booking context
        setCurrentBooking({
          id: Date.now().toString(),
          busId: selectedBus.id,
          busName: selectedBus.name,
          operator: selectedBus.operator || '',
          source: selectedBus.source || '',
          destination: selectedBus.destination || '',
          date: selectedBus.travel_date || '',
          departureTime: selectedBus.departure_time || '',
          arrivalTime: selectedBus.arrival_time || '',
          selectedSeats,
          totalAmount: getTotalAmount(),
          passengerName: user.name,
          passengerPhone: user.phone,
          passengerEmail: user.email,
          status: 'confirmed',
          createdAt: new Date().toISOString()
        });

        alert('Booking successful!');
        navigate('/booking-confirmation');
      } else {
        // Rollback: Release the seats and increase seats_available
        await fetch(`http://localhost:5000/api/buses/${busId}/seats/update`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            seatNumbers: selectedSeats,
            status: 0
          })
        });

        // Rollback: Increase seats_available
        await fetch(`http://localhost:5000/api/buses/${busId}/increase-seats`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            count: selectedSeats.length
          })
        });

        alert('Booking failed. Please try again.');
      }
    } catch (err) {
      console.error('Booking error:', err);
      // Rollback: Release the seats and increase seats_available on error
      try {
        await fetch(`http://localhost:5000/api/buses/${busId}/seats/update`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            seatNumbers: selectedSeats,
            status: 0
          })
        });

        // Rollback: Increase seats_available
        await fetch(`http://localhost:5000/api/buses/${busId}/increase-seats`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            count: selectedSeats.length
          })
        });
      } catch (rollbackErr) {
        console.error('Rollback error:', rollbackErr);
      }
      alert('Something went wrong. Please try again.');
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading seats...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-4">
            <p className="text-red-800 font-medium mb-2">Error Loading Seats</p>
            <p className="text-red-600 text-sm">{error}</p>
          </div>
          <button
            onClick={loadBusAndSeats}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors mr-2"
          >
            Try Again
          </button>
          <button
            onClick={() => navigate('/search')}
            className="bg-gray-600 text-white px-6 py-3 rounded-lg hover:bg-gray-700 transition-colors"
          >
            Back to Search
          </button>
        </div>
      </div>
    );
  }

  // No bus data
  if (!selectedBus) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Bus information not found</p>
          <button
            onClick={() => navigate('/search')}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Back to Search
          </button>
        </div>
      </div>
    );
  }

  // Main render
  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/search')}
            className="flex items-center space-x-2 text-blue-600 hover:text-blue-700 mb-4 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>Back to Search</span>
          </button>

          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h1 className="text-2xl font-bold text-gray-800 mb-4">Select Your Seats</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div>
                <span className="font-medium text-gray-700">Bus:</span>
                <p className="text-gray-900">{selectedBus.name || 'N/A'}</p>
              </div>
              <div>
                <span className="font-medium text-gray-700">Route:</span>
                <p className="text-gray-900">{selectedBus.source || 'N/A'} → {selectedBus.destination || 'N/A'}</p>
              </div>
              <div>
                <span className="font-medium text-gray-700">Date:</span>
                <p className="text-gray-900">
                  {selectedBus.travel_date
                    ? new Date(selectedBus.travel_date).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    })
                    : 'N/A'
                  }
                </p>
              </div>
              <div>
                <span className="font-medium text-gray-700">Time:</span>
                <p className="text-gray-900">{selectedBus.departure_time || 'N/A'} - {selectedBus.arrival_time || 'N/A'}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Seat Map */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold text-gray-800">Choose Your Seats</h2>
                  <div className="text-sm text-gray-600">
                    🚗 Driver
                  </div>
                </div>

                {/* Legend */}
                <div className="flex flex-wrap gap-4 mb-6 text-sm">
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-green-100 border border-green-300 rounded"></div>
                    <span>Available</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-blue-500 border border-blue-600 rounded"></div>
                    <span>Selected</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-red-100 border border-red-300 rounded"></div>
                    <span>Booked</span>
                  </div>
                </div>
              </div>

              {/* Seat Layout */}
              {seats.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <p>No seats available for this bus.</p>
                </div>
              ) : (
                <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                  {seats.map((seat) => (
                    <button
                      key={seat.id}
                      onClick={() => handleSeatClick(seat.id)}
                      className={`
                        relative rounded-lg border-2 transition-all duration-200 transform hover:scale-105
                        ${seat.type === 'double' ? 'w-16 h-16' : 'w-16 h-16'}
                        ${getSeatColor(seat)}
                        ${seat.status === 'booked' ? 'cursor-not-allowed' : 'cursor-pointer'}
                      `}
                      disabled={seat.status === 'booked'}
                      title={`Seat ${seat.number} - ₹${seat.price} - ${seat.type}`}
                    >
                      {seat.type === 'double' ? (
                        <div className="flex items-center justify-center h-full gap-1">
                          <div className="flex flex-col items-center justify-center flex-1">
                            {seat.status === 'selected' ? (
                              <User className="w-5 h-5" />
                            ) : (
                              <Users className="w-6 h-6 opacity-70" />
                            )}
                          </div>
                          <span className="text-xs font-bold absolute bottom-1">{seat.number}</span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full">
                          {seat.status === 'selected' ? (
                            <User className="w-8 h-8" />
                          ) : (
                            <span className="text-sm font-semibold">{seat.number}</span>
                          )}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Booking Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg p-6 sticky top-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-6">Booking Summary</h2>

              <div className="space-y-4 mb-6">
                <div className="flex justify-between">
                  <span className="text-gray-600">Selected Seats:</span>
                  <span className="font-medium">
                    {selectedSeats.length > 0 ? selectedSeats.join(', ') : 'None'}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-600">Number of Seats:</span>
                  <span className="font-medium">{selectedSeats.length}</span>
                </div>

                <div className="border-t pt-4">
                  <div className="flex justify-between text-lg font-semibold">
                    <span>Total Amount:</span>
                    <span className="text-blue-600">₹{getTotalAmount().toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {selectedSeats.length > 0 && (
                <div className="mb-6">
                  <h3 className="font-medium text-gray-800 mb-3">Selected Seat Details:</h3>
                  <div className="space-y-2 text-sm">
                    {selectedSeats.map(seatId => {
                      const seat = seats.find(s => s.id === seatId);
                      return (
                        <div key={seatId} className="flex justify-between">
                          <span>Seat {seatId} ({seat?.type}):</span>
                          <span className="font-medium">₹{seat?.price}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                onClick={handleProceedToBooking}
                disabled={selectedSeats.length === 0}
                className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                <Users className="h-5 w-5" />
                <span>Proceed to Book</span>
              </button>

              <p className="text-xs text-gray-500 mt-4 text-center">
                Maximum 6 seats can be selected per booking
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}