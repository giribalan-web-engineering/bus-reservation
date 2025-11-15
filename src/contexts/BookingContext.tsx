import React, { createContext, useContext, useState } from 'react';

interface Booking {
  id: string;
  busId: string;
  busName: string;
  operator: string;
  source: string;
  destination: string;
  date: string;
  departureTime: string;
  arrivalTime: string;
  selectedSeats: string[];
  totalAmount: number;
  status: 'confirmed' | 'cancelled';
  createdAt: string;
  passengerName: string;
  passengerPhone: string;
  passengerEmail: string;
}

interface BookingContextType {
  bookings: Booking[];
  currentBooking: Booking | null;
  setCurrentBooking: (booking: Booking | null) => void;
  addBooking: (booking: Omit<Booking, 'id' | 'createdAt'>) => string;
  cancelBooking: (id: string) => void;
  getBookingById: (id: string) => Booking | undefined;
}

const BookingContext = createContext<BookingContextType | undefined>(undefined);

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [bookings, setBookings] = useState<Booking[]>(() => {
    const stored = localStorage.getItem('bookings');
    return stored ? JSON.parse(stored) : [];
  });
  const [currentBooking, setCurrentBooking] = useState<Booking | null>(null);

  const addBooking = (bookingData: Omit<Booking, 'id' | 'createdAt'>): string => {
    const newBooking: Booking = {
      ...bookingData,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
    };

    const updatedBookings = [...bookings, newBooking];
    setBookings(updatedBookings);
    localStorage.setItem('bookings', JSON.stringify(updatedBookings));
    return newBooking.id;
  };

  const cancelBooking = (id: string) => {
    const updatedBookings = bookings.map(booking =>
      booking.id === id ? { ...booking, status: 'cancelled' as const } : booking
    );
    setBookings(updatedBookings);
    localStorage.setItem('bookings', JSON.stringify(updatedBookings));
  };

  const getBookingById = (id: string) => {
    return bookings.find(booking => booking.id === id);
  };

  return (
    <BookingContext.Provider value={{
      bookings,
      currentBooking,
      setCurrentBooking,
      addBooking,
      cancelBooking,
      getBookingById,
    }}>
      {children}
    </BookingContext.Provider>
  );
}

export function useBooking() {
  const context = useContext(BookingContext);
  if (!context) {
    throw new Error('useBooking must be used within a BookingProvider');
  }
  return context;
}