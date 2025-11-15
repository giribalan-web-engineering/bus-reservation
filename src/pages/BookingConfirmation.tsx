import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, Download, MapPin, User, Phone, Mail, Bus } from 'lucide-react';
import { useBooking } from '../contexts/BookingContext';
import { useAuth } from '../contexts/AuthContext';

export default function BookingConfirmation() {
  const navigate = useNavigate();
  const { currentBooking, addBooking } = useBooking();
  const { user } = useAuth();
  const [bookingId, setBookingId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isConfirmed, setIsConfirmed] = useState(false);

  useEffect(() => {
    if (!currentBooking || !user || isConfirmed) return;

    const confirmBooking = async () => {
      setIsLoading(true);
      await new Promise(resolve => setTimeout(resolve, 2000));

      const id = addBooking(currentBooking);
      setBookingId(id);
      setIsLoading(false);
      setIsConfirmed(true);  // prevent duplicates
    };

    confirmBooking();
  }, [currentBooking, user, addBooking, isConfirmed]);

  const generateTicketHTML = () => {
    // Add null check at the start
    if (!currentBooking) return '';

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Bus Ticket - ${bookingId}</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: 'Arial', sans-serif;
            background: #f5f5f5;
            padding: 20px;
        }
        .ticket-container {
            max-width: 800px;
            margin: 0 auto;
            background: white;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }
        .ticket-header {
            background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }
        .ticket-header h1 {
            font-size: 28px;
            margin-bottom: 10px;
        }
        .ticket-header p {
            font-size: 14px;
            opacity: 0.9;
        }
        .booking-id {
            background: rgba(255,255,255,0.2);
            display: inline-block;
            padding: 8px 20px;
            border-radius: 20px;
            margin-top: 15px;
            font-weight: bold;
            font-size: 16px;
        }
        .ticket-body {
            padding: 30px;
        }
        .journey-details {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 25px;
            background: #f8fafc;
            border-radius: 8px;
            margin-bottom: 25px;
            position: relative;
        }
        .journey-point {
            flex: 1;
            text-align: center;
        }
        .journey-arrow {
            flex: 0 0 60px;
            text-align: center;
            font-size: 24px;
            color: #2563eb;
        }
        .city-name {
            font-size: 22px;
            font-weight: bold;
            color: #1e293b;
            margin-bottom: 5px;
        }
        .time {
            font-size: 18px;
            color: #2563eb;
            font-weight: 600;
            margin-bottom: 3px;
        }
        .date {
            font-size: 14px;
            color: #64748b;
        }
        .info-section {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 20px;
            margin-bottom: 25px;
        }
        .info-card {
            background: #f8fafc;
            padding: 20px;
            border-radius: 8px;
            border-left: 4px solid #2563eb;
        }
        .info-label {
            font-size: 12px;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 5px;
        }
        .info-value {
            font-size: 16px;
            color: #1e293b;
            font-weight: 600;
        }
        .seats-section {
            background: #f8fafc;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 25px;
        }
        .seats-label {
            font-size: 14px;
            color: #64748b;
            margin-bottom: 10px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .seats-list {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
        }
        .seat-badge {
            background: #2563eb;
            color: white;
            padding: 8px 16px;
            border-radius: 20px;
            font-weight: 600;
            font-size: 14px;
        }
        .passenger-section {
            background: #f8fafc;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 25px;
        }
        .passenger-title {
            font-size: 16px;
            font-weight: bold;
            color: #1e293b;
            margin-bottom: 15px;
            padding-bottom: 10px;
            border-bottom: 2px solid #e2e8f0;
        }
        .passenger-info {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 15px;
        }
        .passenger-field {
            display: flex;
            flex-direction: column;
        }
        .total-section {
            background: #1e293b;
            color: white;
            padding: 25px;
            border-radius: 8px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 25px;
        }
        .total-label {
            font-size: 18px;
            font-weight: 600;
        }
        .total-amount {
            font-size: 32px;
            font-weight: bold;
        }
        .important-info {
            background: #fef3c7;
            border-left: 4px solid #f59e0b;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 25px;
        }
        .important-title {
            font-weight: bold;
            color: #92400e;
            margin-bottom: 10px;
            font-size: 14px;
        }
        .important-list {
            list-style: none;
            color: #92400e;
            font-size: 13px;
            line-height: 1.8;
        }
        .important-list li:before {
            content: "• ";
            font-weight: bold;
            margin-right: 5px;
        }
        .ticket-footer {
            text-align: center;
            padding: 20px;
            background: #f8fafc;
            border-top: 2px dashed #cbd5e1;
            color: #64748b;
            font-size: 12px;
        }
        .qr-placeholder {
            width: 120px;
            height: 120px;
            background: white;
            border: 2px solid #e2e8f0;
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 15px;
            font-size: 10px;
            color: #94a3b8;
        }
        @media print {
            body {
                background: white;
                padding: 0;
            }
            .ticket-container {
                box-shadow: none;
                max-width: 100%;
            }
        }
    </style>
</head>
<body>
    <div class="ticket-container">
        <div class="ticket-header">
            <h1>🚌 Bus Ticket</h1>
            <p>E-Ticket Confirmation</p>
            <div class="booking-id">Booking ID: ${bookingId}</div>
        </div>
        
        <div class="ticket-body">
            <div class="journey-details">
                <div class="journey-point">
                    <div class="city-name">${currentBooking.source}</div>
                    <div class="time">${currentBooking.departureTime}</div>
                    <div class="date">${currentBooking.date}</div>
                </div>
                <div class="journey-arrow">→</div>
                <div class="journey-point">
                    <div class="city-name">${currentBooking.destination}</div>
                    <div class="time">${currentBooking.arrivalTime}</div>
                    <div class="date">${currentBooking.date}</div>
                </div>
            </div>

            <div class="info-section">
                <div class="info-card">
                    <div class="info-label">Bus Name</div>
                    <div class="info-value">${currentBooking.busName}</div>
                </div>
                <div class="info-card">
                    <div class="info-label">Operator</div>
                    <div class="info-value">${currentBooking.operator}</div>
                </div>
            </div>

            <div class="seats-section">
                <div class="seats-label">Selected Seats</div>
                <div class="seats-list">
                    ${currentBooking.selectedSeats.map(seat => `<span class="seat-badge">${seat}</span>`).join('')}
                </div>
            </div>

            <div class="passenger-section">
                <div class="passenger-title">Passenger Details</div>
                <div class="passenger-info">
                    <div class="passenger-field">
                        <div class="info-label">Name</div>
                        <div class="info-value">${currentBooking.passengerName}</div>
                    </div>
                    <div class="passenger-field">
                        <div class="info-label">Phone</div>
                        <div class="info-value">${currentBooking.passengerPhone}</div>
                    </div>
                    <div class="passenger-field">
                        <div class="info-label">Email</div>
                        <div class="info-value">${currentBooking.passengerEmail}</div>
                    </div>
                    <div class="passenger-field">
                        <div class="info-label">Booking Date</div>
                        <div class="info-value">${new Date().toLocaleDateString()}</div>
                    </div>
                </div>
            </div>

            <div class="total-section">
                <span class="total-label">Total Amount Paid</span>
                <span class="total-amount">₹${currentBooking.totalAmount.toLocaleString()}</span>
            </div>

            <div class="important-info">
                <div class="important-title">Important Information:</div>
                <ul class="important-list">
                    <li>Please carry a valid ID proof during your journey</li>
                    <li>Arrive at the boarding point 15 minutes before departure</li>
                    <li>This is a computer-generated ticket and does not require a signature</li>
                    <li>Cancellation allowed up to 2 hours before departure</li>
                </ul>
            </div>

            <div class="qr-placeholder">
                QR Code<br/>Placeholder
            </div>
        </div>

        <div class="ticket-footer">
            <p>Thank you for choosing our service!</p>
            <p style="margin-top: 5px;">For support, contact us at support@busticket.com</p>
        </div>
    </div>
</body>
</html>`;
  };

  const handleDownloadTicket = () => {
    const ticketHTML = generateTicketHTML();

    // Add check for empty HTML
    if (!ticketHTML) {
      alert('Unable to generate ticket. Please try again.');
      return;
    }

    const blob = new Blob([ticketHTML], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bus-ticket-${bookingId}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    // Also open in new window for immediate viewing
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(ticketHTML);
      printWindow.document.close();
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-8 px-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-md w-full">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-6"></div>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">Confirming Your Booking</h2>
          <p className="text-gray-600">Please wait while we process your booking...</p>
        </div>
      </div>
    );
  }

  if (!currentBooking) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-8 px-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-md w-full">
          <p className="text-gray-600 mb-4">No booking information found</p>
          <button
            onClick={() => navigate('/')}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Success Header */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8 text-center">
          <div className="flex justify-center mb-6">
            <div className="bg-green-100 rounded-full p-4">
              <CheckCircle className="h-16 w-16 text-green-600" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Booking Confirmed!</h1>
          <p className="text-gray-600 text-lg mb-4">
            Your bus ticket has been successfully booked
          </p>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-blue-800 font-medium">
              Booking ID: <span className="font-bold text-blue-900">{bookingId}</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Booking Details */}
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <h2 className="text-2xl font-semibold text-gray-800 mb-6 flex items-center">
              <Bus className="h-6 w-6 mr-2 text-blue-600" />
              Journey Details
            </h2>

            <div className="space-y-6">
              <div className="flex items-center justify-between py-4 border-b">
                <div className="flex items-center space-x-3">
                  <MapPin className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="font-medium text-gray-800">From</p>
                    <p className="text-gray-600">{currentBooking.source}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gray-800">{currentBooking.departureTime}</p>
                  <p className="text-sm text-gray-600">{currentBooking.date}</p>
                </div>
              </div>

              <div className="flex items-center justify-between py-4 border-b">
                <div className="flex items-center space-x-3">
                  <MapPin className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="font-medium text-gray-800">To</p>
                    <p className="text-gray-600">{currentBooking.destination}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gray-800">{currentBooking.arrivalTime}</p>
                  <p className="text-sm text-gray-600">{currentBooking.date}</p>
                </div>
              </div>

              <div className="py-4 border-b">
                <div className="flex items-center space-x-3 mb-2">
                  <Bus className="h-5 w-5 text-gray-400" />
                  <p className="font-medium text-gray-800">Bus Information</p>
                </div>
                <p className="text-gray-600 ml-8">{currentBooking.busName}</p>
                <p className="text-sm text-gray-500 ml-8">{currentBooking.operator}</p>
              </div>

              <div className="py-4 border-b">
                <p className="font-medium text-gray-800 mb-2">Selected Seats</p>
                <div className="flex flex-wrap gap-2 ml-0">
                  {currentBooking.selectedSeats.map((seat) => (
                    <span key={seat} className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
                      {seat}
                    </span>
                  ))}
                </div>
              </div>

              <div className="py-4">
                <div className="flex justify-between items-center">
                  <p className="text-xl font-semibold text-gray-800">Total Amount</p>
                  <p className="text-2xl font-bold text-blue-600">₹{currentBooking.totalAmount.toLocaleString()}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Passenger Details */}
          <div className="space-y-8">
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <h2 className="text-2xl font-semibold text-gray-800 mb-6 flex items-center">
                <User className="h-6 w-6 mr-2 text-blue-600" />
                Passenger Details
              </h2>

              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <User className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="font-medium text-gray-800">Name</p>
                    <p className="text-gray-600">{currentBooking.passengerName}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <Phone className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="font-medium text-gray-800">Phone</p>
                    <p className="text-gray-600">{currentBooking.passengerPhone}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <Mail className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="font-medium text-gray-800">Email</p>
                    <p className="text-gray-600">{currentBooking.passengerEmail}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-6">What's Next?</h2>

              <div className="space-y-4">
                <button
                  onClick={handleDownloadTicket}
                  className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2"
                >
                  <Download className="h-5 w-5" />
                  <span>Download Ticket</span>
                </button>

                <button
                  onClick={() => navigate('/my-bookings')}
                  className="w-full border border-gray-300 text-gray-700 py-3 px-6 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
                >
                  View My Bookings
                </button>

                <button
                  onClick={() => navigate('/')}
                  className="w-full text-blue-600 py-3 px-6 rounded-lg font-semibold hover:bg-blue-50 transition-colors"
                >
                  Book Another Trip
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Important Information */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-6 mt-8">
          <h3 className="font-semibold text-yellow-800 mb-3">Important Information:</h3>
          <ul className="text-yellow-700 text-sm space-y-1">
            <li>• Please carry a valid ID proof during your journey</li>
            <li>• Arrive at the boarding point 15 minutes before departure</li>
            <li>• Download and save your ticket for easy access</li>
            <li>• Cancellation allowed up to 2 hours before departure</li>
          </ul>
        </div>
      </div>
    </div>
  );
}