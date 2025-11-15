import { useState, useEffect } from 'react';
import { Calendar, MapPin, Clock, Bus, AlertTriangle, CheckCircle, X, Loader } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import html2pdf from 'html2pdf.js';

export default function MyBookings() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past' | 'cancelled'>('all');
  const [showCancelDialog, setShowCancelDialog] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (user) {
      fetchBookings();
    } else {
      setLoading(false);
    }
  }, [user]);

  const fetchBookings = async () => {
    if (!user || !user.email) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:5000/api/bookings/user/${user.email}`);

      if (!response.ok) {
        throw new Error('Failed to fetch bookings');
      }

      const data = await response.json();
      setBookings(data);
    } catch (error) {
      console.error('Error fetching bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-8 px-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-md w-full">
          <p className="text-gray-600 mb-4">Please log in to view your bookings</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading bookings...</p>
        </div>
      </div>
    );
  }

  const today = new Date().toISOString().split('T')[0];

  const filteredBookings = bookings.filter(booking => {
    const bookingDate = new Date(booking.date).toISOString().split('T')[0];

    switch (filter) {
      case 'upcoming':
        return bookingDate >= today && booking.status === 'confirmed';
      case 'past':
        return bookingDate < today;
      case 'cancelled':
        return booking.status === 'cancelled';
      default:
        return true;
    }
  });

  const handleCancelBooking = async (bookingId: string) => {
    const booking = bookings.find(b => b.id === bookingId);

    if (!booking) {
      alert('Booking not found');
      return;
    }

    // Check if cancellation is allowed (2 hours before departure)
    if (!canCancelBooking(booking)) {
      alert('Cancellation is only allowed up to 2 hours before departure time');
      return;
    }

    try {
      setCancelling(true);
      console.log('=== CANCELLATION PROCESS START ===');
      console.log('Booking ID:', bookingId);
      console.log('Bus ID:', booking.busId);
      console.log('Selected Seats:', booking.selectedSeats);

      // Step 1: Update booking status to cancelled
      const updateBookingResponse = await fetch(`http://localhost:5000/api/bookings/${bookingId}/cancel`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!updateBookingResponse.ok) {
        throw new Error('Failed to cancel booking');
      }

      console.log('Booking status updated to cancelled');

      // Step 2: Release seats (update status to available)
      const releaseSeatPayload = {
        seatNumbers: booking.selectedSeats,
        status: 0 // 0 = available
      };

      const releaseSeatResponse = await fetch(`http://localhost:5000/api/buses/${booking.busId}/seats/update`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(releaseSeatPayload)
      });

      if (!releaseSeatResponse.ok) {
        throw new Error('Failed to release seats');
      }

      console.log('Seats released successfully');

      // Step 3: Increase seats_available count in buses table
      const increaseSeatsResponse = await fetch(`http://localhost:5000/api/buses/${booking.busId}/increase-seats`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          count: booking.selectedSeats.length
        })
      });

      if (!increaseSeatsResponse.ok) {
        throw new Error('Failed to update available seats count');
      }

      console.log('Available seats count increased');
      console.log('=== CANCELLATION PROCESS COMPLETE ===');

      // Refresh bookings from database
      await fetchBookings();
      setShowCancelDialog(null);
      alert('Booking cancelled successfully. Your seats have been released.');

    } catch (error) {
      console.error('Error cancelling booking:', error);
      alert('Failed to cancel booking. Please try again or contact support.');
    } finally {
      setCancelling(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'cancelled':
        return <X className="h-5 w-5 text-red-600" />;
      default:
        return null;
    }
  };

  const handleDownloadTicket = async (booking: any) => {
    try {
      const tempContainer = document.createElement('div');
      tempContainer.style.position = 'absolute';
      tempContainer.style.left = '-9999px';
      tempContainer.style.top = '0';

      const bookingDate = new Date(booking.date);
      const formattedDate = bookingDate.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });

      tempContainer.innerHTML = `
        <div style="font-family: Arial, sans-serif; width: 190mm; background: white; box-sizing: border-box;">
          <div style="background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: white; padding: 15px 20px; text-align: center;">
            <h1 style="font-size: 20px; margin: 0 0 5px 0; font-weight: bold;">🚌 Bus E-Ticket</h1>
            <div style="background: rgba(255,255,255,0.2); display: inline-block; padding: 4px 12px; border-radius: 12px; font-size: 11px; font-weight: bold;">
              ID: ${booking.id}
            </div>
            <span style="background: ${booking.status === 'confirmed' ? '#10b981' : '#ef4444'}; color: white; display: inline-block; padding: 4px 12px; border-radius: 12px; margin-left: 10px; font-size: 11px; text-transform: uppercase;">
              ${booking.status}
            </span>
          </div>
          
          <div style="padding: 15px 20px;">
            ${booking.status === 'cancelled' ? `
            <div style="background: #fee2e2; border-left: 3px solid #ef4444; padding: 8px 12px; border-radius: 6px; margin-bottom: 12px;">
              <div style="font-weight: bold; color: #991b1b; font-size: 11px;">⚠️ CANCELLED - Not valid for travel</div>
            </div>
            ` : ''}

            <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 15px; background: #f8fafc; border-radius: 8px; margin-bottom: 12px;">
              <div style="flex: 1; text-align: center;">
                <div style="font-size: 16px; font-weight: bold; color: #1e293b; margin-bottom: 2px;">${booking.source}</div>
                <div style="font-size: 13px; color: #2563eb; font-weight: 600;">${booking.departureTime}</div>
                <div style="font-size: 10px; color: #64748b;">${formattedDate}</div>
              </div>
              <div style="flex: 0 0 40px; text-align: center; font-size: 18px; color: #2563eb;">→</div>
              <div style="flex: 1; text-align: center;">
                <div style="font-size: 16px; font-weight: bold; color: #1e293b; margin-bottom: 2px;">${booking.destination}</div>
                <div style="font-size: 13px; color: #2563eb; font-weight: 600;">${booking.arrivalTime}</div>
                <div style="font-size: 10px; color: #64748b;">${formattedDate}</div>
              </div>
            </div>

            <div style="display: flex; gap: 10px; margin-bottom: 12px;">
              <div style="flex: 1; background: #f8fafc; padding: 10px; border-radius: 6px; border-left: 3px solid #2563eb;">
                <div style="font-size: 9px; color: #64748b; text-transform: uppercase; margin-bottom: 3px;">Bus Name</div>
                <div style="font-size: 13px; color: #1e293b; font-weight: 600;">${booking.busName}</div>
              </div>
              <div style="flex: 1; background: #f8fafc; padding: 10px; border-radius: 6px; border-left: 3px solid #2563eb;">
                <div style="font-size: 9px; color: #64748b; text-transform: uppercase; margin-bottom: 3px;">Operator</div>
                <div style="font-size: 13px; color: #1e293b; font-weight: 600;">${booking.operator}</div>
              </div>
            </div>

            <div style="background: #f8fafc; padding: 10px; border-radius: 6px; margin-bottom: 12px;">
              <div style="font-size: 9px; color: #64748b; margin-bottom: 5px; text-transform: uppercase;">Selected Seats</div>
              <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                ${booking.selectedSeats.map((seat: string) => `<span style="background: #2563eb; color: white; padding: 4px 10px; border-radius: 12px; font-weight: 600; font-size: 11px;">${seat}</span>`).join('')}
              </div>
            </div>

            <div style="background: #f8fafc; padding: 10px; border-radius: 6px; margin-bottom: 12px;">
              <div style="font-size: 11px; font-weight: bold; color: #1e293b; margin-bottom: 8px; padding-bottom: 6px; border-bottom: 1px solid #e2e8f0;">Passenger Details</div>
              <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; font-size: 11px;">
                <div>
                  <div style="color: #64748b; margin-bottom: 2px;">Name</div>
                  <div style="color: #1e293b; font-weight: 600;">${booking.passengerName}</div>
                </div>
                <div>
                  <div style="color: #64748b; margin-bottom: 2px;">Phone</div>
                  <div style="color: #1e293b; font-weight: 600;">${booking.passengerPhone}</div>
                </div>
                <div>
                  <div style="color: #64748b; margin-bottom: 2px;">Email</div>
                  <div style="color: #1e293b; font-weight: 600; font-size: 10px;">${booking.passengerEmail}</div>
                </div>
                <div>
                  <div style="color: #64748b; margin-bottom: 2px;">Booked On</div>
                  <div style="color: #1e293b; font-weight: 600;">${new Date(booking.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</div>
                </div>
              </div>
            </div>

            <div style="background: #1e293b; color: white; padding: 12px 15px; border-radius: 6px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
              <span style="font-size: 13px; font-weight: 600;">Total Amount ${booking.status === 'cancelled' ? '(Refundable)' : 'Paid'}</span>
              <span style="font-size: 22px; font-weight: bold;">₹${booking.totalAmount.toLocaleString()}</span>
            </div>

            ${booking.status === 'confirmed' ? `
            <div style="background: #fef3c7; border-left: 3px solid #f59e0b; padding: 10px; border-radius: 6px; margin-bottom: 8px;">
              <div style="font-weight: bold; color: #92400e; margin-bottom: 5px; font-size: 10px;">Important:</div>
              <ul style="list-style: none; padding: 0; margin: 0; color: #92400e; font-size: 9px; line-height: 1.5;">
                <li>• Carry valid ID proof • Arrive 15 min early</li>
                <li>• Computer-generated ticket • Cancel up to 2 hrs before</li>
              </ul>
            </div>
            ` : ''}
          </div>

          <div style="text-align: center; padding: 10px; background: #f8fafc; border-top: 2px dashed #cbd5e1; color: #64748b; font-size: 9px;">
            <p style="margin: 0;">Thank you! Support: support@busticket.com</p>
          </div>
        </div>
      `;

      document.body.appendChild(tempContainer);

      const element = tempContainer.firstElementChild;

      const opt = {
        margin: [5, 10, 5, 10],
        filename: `ticket-${booking.id}.pdf`,
        image: { type: 'jpeg', quality: 0.95 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          logging: false,
          windowWidth: 800
        },
        jsPDF: {
          unit: 'mm',
          format: 'a4',
          orientation: 'portrait'
        },
        pagebreak: { mode: 'avoid-all' }
      };

      await html2pdf().set(opt).from(element).save();

      setTimeout(() => {
        if (document.body.contains(tempContainer)) {
          document.body.removeChild(tempContainer);
        }
      }, 100);

    } catch (error) {
      console.error('PDF generation error:', error);
      alert('Failed to generate PDF. Please try again.');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const canCancelBooking = (booking: any) => {
    if (booking.status !== 'confirmed') return false;

    try {
      // Parse the date properly
      let bookingDate = new Date(booking.date);

      // If date is invalid, try parsing just the date part
      if (isNaN(bookingDate.getTime())) {
        const datePart = booking.date.split('T')[0];
        bookingDate = new Date(datePart);
      }

      // Extract time parts from departureTime
      const timeParts = booking.departureTime.split(':');
      const hours = parseInt(timeParts[0]) || 0;
      const minutes = parseInt(timeParts[1]) || 0;

      // Set the time on the booking date
      bookingDate.setHours(hours, minutes, 0, 0);

      const now = new Date();
      const timeDifference = bookingDate.getTime() - now.getTime();
      const hoursUntilDeparture = timeDifference / (1000 * 3600);

      // If calculation failed, don't allow cancellation
      if (isNaN(hoursUntilDeparture)) {
        return false;
      }

      return hoursUntilDeparture > 2;
    } catch (error) {
      console.error('Error checking cancellation eligibility:', error);
      return false;
    }
  };

  const getTimeUntilDeparture = (booking: any) => {
    try {
      // Parse the date properly - handle both ISO and other formats
      let bookingDate = new Date(booking.date);

      // If date is invalid, try parsing just the date part
      if (isNaN(bookingDate.getTime())) {
        const datePart = booking.date.split('T')[0];
        bookingDate = new Date(datePart);
      }

      // Extract time parts from departureTime (format: "HH:MM" or "HH:MM:SS")
      const timeParts = booking.departureTime.split(':');
      const hours = parseInt(timeParts[0]) || 0;
      const minutes = parseInt(timeParts[1]) || 0;

      // Set the time on the booking date
      bookingDate.setHours(hours, minutes, 0, 0);

      const now = new Date();
      const timeDifference = bookingDate.getTime() - now.getTime();
      const hoursUntilDeparture = timeDifference / (1000 * 3600);

      if (isNaN(hoursUntilDeparture)) {
        return 'Time unavailable';
      }

      if (hoursUntilDeparture < 0) {
        return 'Departed';
      } else if (hoursUntilDeparture < 2) {
        const minutes = Math.floor(hoursUntilDeparture * 60);
        return `Departs in ${minutes} min (Cannot cancel)`;
      } else if (hoursUntilDeparture < 24) {
        return `Departs in ${Math.floor(hoursUntilDeparture)} hours`;
      } else {
        const days = Math.floor(hoursUntilDeparture / 24);
        return `Departs in ${days} day${days > 1 ? 's' : ''}`;
      }
    } catch (error) {
      console.error('Error calculating time until departure:', error);
      return 'Time unavailable';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">My Bookings</h1>
          <p className="text-gray-600">Manage all your bus bookings in one place</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'all', label: 'All Bookings' },
              { key: 'upcoming', label: 'Upcoming' },
              { key: 'past', label: 'Past' },
              { key: 'cancelled', label: 'Cancelled' }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key as any)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${filter === tab.key
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredBookings.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
            <Bus className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-800 mb-2">No Bookings Found</h2>
            <p className="text-gray-600 mb-6">
              {filter === 'all'
                ? "You haven't made any bookings yet"
                : `No ${filter} bookings found`}
            </p>
            <button
              onClick={() => window.location.href = '/search'}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Book Your First Trip
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredBookings.map((booking) => (
              <div key={booking.id} className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-200">
                <div className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between mb-6">
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="text-xl font-bold text-gray-800">{booking.busName}</h3>
                          <p className="text-gray-600">{booking.operator}</p>
                        </div>
                        <div className={`flex items-center space-x-2 px-3 py-1 rounded-full border text-sm font-medium ${getStatusColor(booking.status)}`}>
                          {getStatusIcon(booking.status)}
                          <span className="capitalize">{booking.status}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                        <div className="flex items-center space-x-2">
                          <MapPin className="h-5 w-5 text-gray-400" />
                          <div>
                            <p className="font-medium text-gray-800">{booking.source}</p>
                            <p className="text-sm text-gray-600">From</p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <MapPin className="h-5 w-5 text-gray-400" />
                          <div>
                            <p className="font-medium text-gray-800">{booking.destination}</p>
                            <p className="text-sm text-gray-600">To</p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <Calendar className="h-5 w-5 text-gray-400" />
                          <div>
                            <p className="font-medium text-gray-800">
                              {new Date(booking.date).toLocaleDateString()}
                            </p>
                            <p className="text-sm text-gray-600">Date</p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <Clock className="h-5 w-5 text-gray-400" />
                          <div>
                            <p className="font-medium text-gray-800">
                              {booking.departureTime} - {booking.arrivalTime}
                            </p>
                            <p className="text-sm text-gray-600">Time</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-3">
                        <div>
                          <span className="font-medium">Booking ID:</span> {booking.id}
                        </div>
                        <div>
                          <span className="font-medium">Seats:</span> {booking.selectedSeats.join(', ')}
                        </div>
                        <div>
                          <span className="font-medium">Booked on:</span> {new Date(booking.createdAt).toLocaleDateString()}
                        </div>
                      </div>

                      {booking.status === 'confirmed' && (
                        <div className="text-sm">
                          <span className={`font-medium ${canCancelBooking(booking) ? 'text-blue-600' : 'text-orange-600'}`}>
                            {getTimeUntilDeparture(booking)}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="lg:ml-6 mt-4 lg:mt-0 text-center lg:text-right">
                      <div className="mb-4">
                        <p className="text-2xl font-bold text-gray-800">₹{booking.totalAmount.toLocaleString()}</p>
                        <p className="text-sm text-gray-600">{booking.selectedSeats.length} seat(s)</p>
                      </div>

                      <div className="flex flex-col space-y-2">
                        {canCancelBooking(booking) && (
                          <button
                            onClick={() => setShowCancelDialog(booking.id)}
                            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
                          >
                            Cancel Booking
                          </button>
                        )}
                        <button
                          onClick={() => handleDownloadTicket(booking)}
                          className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
                        >
                          Download Ticket
                        </button>
                      </div>
                    </div>
                  </div>

                  {booking.status === 'cancelled' && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <div className="flex items-center space-x-2">
                        <AlertTriangle className="h-5 w-5 text-red-600" />
                        <span className="text-red-800 font-medium">This booking has been cancelled</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {showCancelDialog && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl p-8 max-w-md w-full">
              <div className="text-center">
                <AlertTriangle className="h-16 w-16 text-red-600 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-gray-800 mb-4">Cancel Booking?</h2>
                <p className="text-gray-600 mb-6">
                  Are you sure you want to cancel this booking? Your seats will be released and made available for other passengers.
                </p>
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6 text-left">
                  <p className="text-sm text-yellow-800">
                    <strong>Refund Policy:</strong> Your refund will be processed within 5-7 business days.
                  </p>
                </div>
                <div className="flex space-x-4">
                  <button
                    onClick={() => setShowCancelDialog(null)}
                    disabled={cancelling}
                    className="flex-1 border border-gray-300 text-gray-700 py-3 rounded-lg hover:bg-gray-50 transition-colors font-medium disabled:opacity-50"
                  >
                    Keep Booking
                  </button>
                  <button
                    onClick={() => handleCancelBooking(showCancelDialog)}
                    disabled={cancelling}
                    className="flex-1 bg-red-600 text-white py-3 rounded-lg hover:bg-red-700 transition-colors font-medium disabled:opacity-50 flex items-center justify-center"
                  >
                    {cancelling ? (
                      <>
                        <Loader className="h-5 w-5 animate-spin mr-2" />
                        Cancelling...
                      </>
                    ) : (
                      'Yes, Cancel'
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}