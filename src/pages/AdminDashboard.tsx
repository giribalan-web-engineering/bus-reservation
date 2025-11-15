import { useEffect, useState } from "react";
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
    BarChart, Bar, ResponsiveContainer, PieChart, Pie, Cell
} from "recharts";

interface Booking {
    id: number;
    bus_id: number;
    passengerName: string;
    passengerEmail: string;
    passengerPhone: string;
    selectedSeats: string[];
    totalAmount: number;
    status: string;
    createdAt: string;
}

interface StatusData {
    name: string;
    value: number;
    color: string;
    [key: string]: string | number;
}

interface ChartData {
    date: string;
    count?: number;
    revenue?: number;
}

const AdminDashboard = () => {
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [totalBookings, setTotalBookings] = useState<number>(0);
    const [confirmedBookings, setConfirmedBookings] = useState<number>(0);
    const [cancelledBookings, setCancelledBookings] = useState<number>(0);
    const [totalRevenue, setTotalRevenue] = useState<number>(0);
    const [bookingsOverTime, setBookingsOverTime] = useState<ChartData[]>([]);
    const [revenueOverTime, setRevenueOverTime] = useState<ChartData[]>([]);
    const [statusData, setStatusData] = useState<StatusData[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetchBookings();
    }, []);

    const fetchBookings = async () => {
        try {
            setLoading(true);
            setError(null);

            // Fetch all bookings from MySQL database
            const response = await fetch('http://localhost:5000/api/bookings/all');

            if (!response.ok) {
                throw new Error('Failed to fetch bookings');
            }

            const data: Booking[] = await response.json();
            console.log('Fetched bookings:', data);

            setBookings(data);
            setTotalBookings(data.length);

            // Calculate confirmed and cancelled bookings
            const confirmed = data.filter((b: Booking) => b.status === 'confirmed').length;
            const cancelled = data.filter((b: Booking) => b.status === 'cancelled').length;
            setConfirmedBookings(confirmed);
            setCancelledBookings(cancelled);

            // Calculate total revenue (only from confirmed bookings)
            const revenue = data
                .filter((b: Booking) => b.status === 'confirmed')
                .reduce((sum: number, b: Booking) => sum + (parseFloat(String(b.totalAmount)) || 0), 0);
            setTotalRevenue(revenue);

            // Prepare status data for pie chart
            setStatusData([
                { name: 'Confirmed', value: confirmed, color: '#10b981' },
                { name: 'Cancelled', value: cancelled, color: '#ef4444' }
            ]);

            // Process bookings over time (only confirmed bookings)
            const bookingsMap: { [key: string]: number } = {};
            const revenueMap: { [key: string]: number } = {};

            data.forEach((b: Booking) => {
                if (b.createdAt && b.status === 'confirmed') {
                    // Extract date from createdAt timestamp
                    const date = new Date(b.createdAt).toISOString().split("T")[0];
                    bookingsMap[date] = (bookingsMap[date] || 0) + 1;
                    revenueMap[date] = (revenueMap[date] || 0) + (parseFloat(String(b.totalAmount)) || 0);
                }
            });

            // Sort dates and prepare chart data
            const sortedDates = Object.keys(bookingsMap).sort();

            setBookingsOverTime(sortedDates.map((date: string) => ({
                date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                count: bookingsMap[date]
            })));

            setRevenueOverTime(sortedDates.map((date: string) => ({
                date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                revenue: revenueMap[date] || 0
            })));

            setLoading(false);
        } catch (err) {
            console.error("Error fetching bookings:", err);
            setError(err instanceof Error ? err.message : 'An error occurred');
            setLoading(false);
        }
    };

    // Custom label renderer for pie chart
    const renderCustomLabel = (entry: any) => {
        const { name, value, percent } = entry;
        return `${name}: ${value} (${(percent * 100).toFixed(0)}%)`;
    };

    if (loading) {
        return (
            <div style={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
            }}>
                <div style={{ textAlign: 'center', color: 'white' }}>
                    <div style={{
                        width: '50px',
                        height: '50px',
                        border: '4px solid rgba(255,255,255,0.3)',
                        borderTop: '4px solid white',
                        borderRadius: '50%',
                        animation: 'spin 1s linear infinite',
                        margin: '0 auto 20px'
                    }}></div>
                    <p>Loading dashboard...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div style={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
            }}>
                <div style={{
                    background: 'white',
                    padding: '40px',
                    borderRadius: '12px',
                    textAlign: 'center',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
                }}>
                    <p style={{ color: '#ef4444', marginBottom: '20px', fontSize: '18px' }}>Error: {error}</p>
                    <button
                        onClick={fetchBookings}
                        style={{
                            padding: '12px 30px',
                            background: '#667eea',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '16px',
                            fontWeight: 'bold'
                        }}
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div style={{ minHeight: '100vh', background: '#f7fafc' }}>
            {/* Navigation Bar */}
            <nav style={{
                background: 'white',
                padding: '1rem 2rem',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                position: 'sticky',
                top: 0,
                zIndex: 100
            }}>
                <div style={{
                    fontSize: '24px',
                    fontWeight: 'bold',
                    color: '#667eea',
                    cursor: 'pointer'
                }}>
                    🚌 Admin Dashboard
                </div>
                <button
                    onClick={() => window.location.href = '/add-bus'}
                    style={{
                        padding: '12px 24px',
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '16px',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        transition: 'transform 0.2s, box-shadow 0.2s',
                        boxShadow: '0 2px 8px rgba(102, 126, 234, 0.3)'
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)';
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 2px 8px rgba(102, 126, 234, 0.3)';
                    }}
                >
                    <span style={{ fontSize: '20px' }}>➕</span>
                    Add Bus
                </button>
            </nav>

            <header style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                padding: '3rem 2rem',
                color: 'white',
                textAlign: 'center'
            }}>
                <h1 style={{ fontSize: '42px', marginBottom: '10px', fontWeight: 'bold' }}>Business Analytics</h1>
                <p style={{ fontSize: '18px', opacity: 0.95 }}>Real-time overview of bus reservations and revenue</p>
            </header>

            {/* Stats Grid */}
            <section style={{
                maxWidth: '1400px',
                margin: '0 auto',
                padding: '40px 20px'
            }}>
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                    gap: '24px',
                    marginBottom: '40px'
                }}>
                    <div style={{
                        background: 'white',
                        padding: '28px',
                        borderRadius: '16px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                        border: '1px solid #e2e8f0'
                    }}>
                        <div style={{ fontSize: '48px', marginBottom: '10px' }}>📊</div>
                        <div style={{ fontSize: '14px', color: '#718096', marginBottom: '8px', fontWeight: '500' }}>
                            Total Bookings
                        </div>
                        <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#2d3748' }}>
                            {totalBookings}
                        </div>
                        <div style={{ fontSize: '13px', color: '#a0aec0', marginTop: '8px' }}>
                            All time bookings
                        </div>
                    </div>

                    <div style={{
                        background: 'white',
                        padding: '28px',
                        borderRadius: '16px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                        border: '1px solid #d1fae5'
                    }}>
                        <div style={{ fontSize: '48px', marginBottom: '10px' }}>✓</div>
                        <div style={{ fontSize: '14px', color: '#718096', marginBottom: '8px', fontWeight: '500' }}>
                            Confirmed Bookings
                        </div>
                        <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#10b981' }}>
                            {confirmedBookings}
                        </div>
                        <div style={{ fontSize: '13px', color: '#a0aec0', marginTop: '8px' }}>
                            {totalBookings > 0 ? `${((confirmedBookings / totalBookings) * 100).toFixed(1)}%` : '0%'} of total
                        </div>
                    </div>

                    <div style={{
                        background: 'white',
                        padding: '28px',
                        borderRadius: '16px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                        border: '1px solid #fee2e2'
                    }}>
                        <div style={{ fontSize: '48px', marginBottom: '10px' }}>✕</div>
                        <div style={{ fontSize: '14px', color: '#718096', marginBottom: '8px', fontWeight: '500' }}>
                            Cancelled Bookings
                        </div>
                        <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#ef4444' }}>
                            {cancelledBookings}
                        </div>
                        <div style={{ fontSize: '13px', color: '#a0aec0', marginTop: '8px' }}>
                            {totalBookings > 0 ? `${((cancelledBookings / totalBookings) * 100).toFixed(1)}%` : '0%'} of total
                        </div>
                    </div>

                    <div style={{
                        background: 'white',
                        padding: '28px',
                        borderRadius: '16px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                        border: '1px solid #fef3c7'
                    }}>
                        <div style={{ fontSize: '48px', marginBottom: '10px' }}>💰</div>
                        <div style={{ fontSize: '14px', color: '#718096', marginBottom: '8px', fontWeight: '500' }}>
                            Total Revenue
                        </div>
                        <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#f59e0b' }}>
                            ₹{totalRevenue.toLocaleString()}
                        </div>
                        <div style={{ fontSize: '13px', color: '#a0aec0', marginTop: '8px' }}>
                            From confirmed bookings
                        </div>
                    </div>
                </div>

                {/* Charts Grid */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(500px, 1fr))',
                    gap: '24px'
                }}>
                    <div style={{
                        background: 'white',
                        padding: '28px',
                        borderRadius: '16px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                        border: '1px solid #e2e8f0'
                    }}>
                        <h3 style={{
                            fontSize: '20px',
                            fontWeight: 'bold',
                            color: '#2d3748',
                            marginBottom: '20px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px'
                        }}>
                            📈 Confirmed Bookings Over Time
                        </h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <LineChart data={bookingsOverTime} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#718096" />
                                <YAxis tick={{ fontSize: 12 }} stroke="#718096" />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: '#fff',
                                        border: '1px solid #e2e8f0',
                                        borderRadius: '8px',
                                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                                    }}
                                />
                                <Legend />
                                <Line
                                    type="monotone"
                                    dataKey="count"
                                    stroke="#667eea"
                                    strokeWidth={3}
                                    dot={{ fill: '#667eea', r: 5 }}
                                    activeDot={{ r: 7 }}
                                    name="Confirmed Bookings"
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>

                    <div style={{
                        background: 'white',
                        padding: '28px',
                        borderRadius: '16px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                        border: '1px solid #e2e8f0'
                    }}>
                        <h3 style={{
                            fontSize: '20px',
                            fontWeight: 'bold',
                            color: '#2d3748',
                            marginBottom: '20px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px'
                        }}>
                            💵 Revenue Over Time
                        </h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={revenueOverTime} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#718096" />
                                <YAxis tick={{ fontSize: 12 }} stroke="#718096" />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: '#fff',
                                        border: '1px solid #e2e8f0',
                                        borderRadius: '8px',
                                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                                    }}
                                    formatter={(value: any) => `₹${Number(value).toLocaleString()}`}
                                />
                                <Legend />
                                <Bar
                                    dataKey="revenue"
                                    fill="#10b981"
                                    radius={[8, 8, 0, 0]}
                                    name="Revenue (₹)"
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    <div style={{
                        background: 'white',
                        padding: '28px',
                        borderRadius: '16px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                        border: '1px solid #e2e8f0'
                    }}>
                        <h3 style={{
                            fontSize: '20px',
                            fontWeight: 'bold',
                            color: '#2d3748',
                            marginBottom: '20px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px'
                        }}>
                            📊 Booking Status Distribution
                        </h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={statusData}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={renderCustomLabel}
                                    outerRadius={100}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {statusData.map((entry: StatusData, index: number) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>

                    <div style={{
                        background: 'white',
                        padding: '28px',
                        borderRadius: '16px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                        border: '1px solid #e2e8f0'
                    }}>
                        <h3 style={{
                            fontSize: '20px',
                            fontWeight: 'bold',
                            color: '#2d3748',
                            marginBottom: '20px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px'
                        }}>
                            📋 Quick Stats
                        </h3>
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: '20px'
                        }}>
                            <div style={{
                                padding: '20px',
                                background: '#f7fafc',
                                borderRadius: '12px',
                                textAlign: 'center'
                            }}>
                                <div style={{ fontSize: '14px', color: '#718096', marginBottom: '8px' }}>
                                    Avg Revenue/Booking
                                </div>
                                <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#667eea' }}>
                                    ₹{confirmedBookings > 0 ? Math.round(totalRevenue / confirmedBookings).toLocaleString() : 0}
                                </div>
                            </div>
                            <div style={{
                                padding: '20px',
                                background: '#f7fafc',
                                borderRadius: '12px',
                                textAlign: 'center'
                            }}>
                                <div style={{ fontSize: '14px', color: '#718096', marginBottom: '8px' }}>
                                    Cancellation Rate
                                </div>
                                <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#ef4444' }}>
                                    {totalBookings > 0 ? ((cancelledBookings / totalBookings) * 100).toFixed(1) : 0}%
                                </div>
                            </div>
                            <div style={{
                                padding: '20px',
                                background: '#f7fafc',
                                borderRadius: '12px',
                                textAlign: 'center'
                            }}>
                                <div style={{ fontSize: '14px', color: '#718096', marginBottom: '8px' }}>
                                    Success Rate
                                </div>
                                <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#10b981' }}>
                                    {totalBookings > 0 ? ((confirmedBookings / totalBookings) * 100).toFixed(1) : 0}%
                                </div>
                            </div>
                            <div style={{
                                padding: '20px',
                                background: '#f7fafc',
                                borderRadius: '12px',
                                textAlign: 'center'
                            }}>
                                <div style={{ fontSize: '14px', color: '#718096', marginBottom: '8px' }}>
                                    Total Transactions
                                </div>
                                <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#2d3748' }}>
                                    {totalBookings}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <style>{`
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
};

export default AdminDashboard;