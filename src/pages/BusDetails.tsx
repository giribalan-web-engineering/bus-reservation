import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

interface Bus {
    id: number;
    name: string;
    operator: string;
    type: string;
    departure_time: string;
    arrival_time: string;
    duration: string;
    price: number;
    seats_available: number;
    total_seats: number;
    rating: number;
    source: string;
    destination: string;
    travel_date: string;
}

const BusDetails = () => {
    const navigate = useNavigate();
    const [buses, setBuses] = useState<Bus[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState<string>("");
    const [filterType, setFilterType] = useState<string>("all");

    useEffect(() => {
        // Check if admin is logged in
        const isAdmin = typeof window !== 'undefined' ? localStorage.getItem('isAdmin') : null;
        if (!isAdmin) {
            navigate('/admin');
            return;
        }

        fetchBuses();
    }, [navigate]);

    const fetchBuses = async () => {
        try {
            setLoading(true);
            setError(null);

            const response = await fetch('http://localhost:5000/api/buses/all');

            if (!response.ok) {
                throw new Error('Failed to fetch buses');
            }

            const data: Bus[] = await response.json();
            setBuses(data);
            setLoading(false);
        } catch (err) {
            console.error("Error fetching buses:", err);
            setError(err instanceof Error ? err.message : 'An error occurred');
            setLoading(false);
        }
    };

    const handleLogout = () => {
        if (typeof window !== 'undefined') {
            localStorage.removeItem('adminToken');
            localStorage.removeItem('adminEmail');
            localStorage.removeItem('adminName');
            localStorage.removeItem('isAdmin');
        }
        navigate('/admin');
    };

    const handleDeleteBus = async (busId: number) => {
        if (!window.confirm('Are you sure you want to delete this bus?')) {
            return;
        }

        try {
            const response = await fetch(`http://localhost:5000/api/buses/${busId}`, {
                method: 'DELETE'
            });

            if (!response.ok) {
                throw new Error('Failed to delete bus');
            }

            // Refresh the bus list
            fetchBuses();
            alert('Bus deleted successfully');
        } catch (err) {
            console.error("Error deleting bus:", err);
            alert('Failed to delete bus');
        }
    };

    // Filter buses based on search and filter
    const filteredBuses = buses.filter(bus => {
        const matchesSearch =
            bus.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            bus.operator.toLowerCase().includes(searchTerm.toLowerCase()) ||
            bus.source.toLowerCase().includes(searchTerm.toLowerCase()) ||
            bus.destination.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesType = filterType === "all" || bus.type === filterType;

        return matchesSearch && matchesType;
    });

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
                    <p>Loading buses...</p>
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
                    textAlign: 'center'
                }}>
                    <p style={{ color: '#ef4444', marginBottom: '20px' }}>Error: {error}</p>
                    <button
                        onClick={fetchBuses}
                        style={{
                            padding: '10px 30px',
                            background: '#667eea',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '16px'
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
                alignItems: 'center'
            }}>
                <div
                    onClick={() => navigate("/admin-dashboard")}
                    style={{
                        fontSize: '24px',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                        color: '#667eea'
                    }}
                >
                    🚌 Bus Management
                </div>
                <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                    <span
                        onClick={() => navigate("/admin-dashboard")}
                        style={{ cursor: 'pointer', color: '#4a5568' }}
                    >
                        Dashboard
                    </span>
                    <span
                        onClick={() => navigate("/driver-details")}
                        style={{ cursor: 'pointer', color: '#4a5568' }}
                    >
                        Driver Details
                    </span>
                    <span
                        onClick={handleLogout}
                        style={{ cursor: 'pointer', color: '#ef4444' }}
                    >
                        Logout
                    </span>
                </div>
            </nav>

            {/* Header */}
            <header style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                padding: '3rem 2rem',
                color: 'white',
                textAlign: 'center'
            }}>
                <h1 style={{ fontSize: '36px', marginBottom: '10px' }}>Bus Fleet Management</h1>
                <p style={{ fontSize: '18px', opacity: 0.9 }}>Manage your bus inventory and schedules</p>
            </header>

            {/* Controls */}
            <div style={{
                maxWidth: '1200px',
                margin: '0 auto',
                padding: '30px 20px'
            }}>
                <div style={{
                    display: 'flex',
                    gap: '20px',
                    marginBottom: '30px',
                    flexWrap: 'wrap'
                }}>
                    <input
                        type="text"
                        placeholder="Search buses by name, operator, source, or destination..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{
                            flex: 1,
                            minWidth: '300px',
                            padding: '12px 20px',
                            border: '2px solid #e2e8f0',
                            borderRadius: '8px',
                            fontSize: '16px'
                        }}
                    />
                    <select
                        value={filterType}
                        onChange={(e) => setFilterType(e.target.value)}
                        style={{
                            padding: '12px 20px',
                            border: '2px solid #e2e8f0',
                            borderRadius: '8px',
                            fontSize: '16px',
                            background: 'white',
                            cursor: 'pointer'
                        }}
                    >
                        <option value="all">All Types</option>
                        <option value="AC">AC</option>
                        <option value="Non-AC">Non-AC</option>
                        <option value="Sleeper">Sleeper</option>
                        <option value="Semi-Sleeper">Semi-Sleeper</option>
                    </select>
                    <button
                        onClick={() => navigate('/add-bus')}
                        style={{
                            padding: '12px 30px',
                            background: '#10b981',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '16px',
                            fontWeight: 'bold',
                            cursor: 'pointer'
                        }}
                    >
                        + Add New Bus
                    </button>
                </div>

                {/* Stats */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '20px',
                    marginBottom: '30px'
                }}>
                    <div style={{
                        background: 'white',
                        padding: '20px',
                        borderRadius: '12px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                        textAlign: 'center'
                    }}>
                        <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#667eea' }}>
                            {buses.length}
                        </div>
                        <div style={{ color: '#718096', marginTop: '5px' }}>Total Buses</div>
                    </div>
                    <div style={{
                        background: 'white',
                        padding: '20px',
                        borderRadius: '12px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                        textAlign: 'center'
                    }}>
                        <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#10b981' }}>
                            {buses.reduce((sum, bus) => sum + bus.seats_available, 0)}
                        </div>
                        <div style={{ color: '#718096', marginTop: '5px' }}>Available Seats</div>
                    </div>
                    <div style={{
                        background: 'white',
                        padding: '20px',
                        borderRadius: '12px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                        textAlign: 'center'
                    }}>
                        <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#f59e0b' }}>
                            {buses.reduce((sum, bus) => sum + bus.total_seats, 0)}
                        </div>
                        <div style={{ color: '#718096', marginTop: '5px' }}>Total Capacity</div>
                    </div>
                    <div style={{
                        background: 'white',
                        padding: '20px',
                        borderRadius: '12px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                        textAlign: 'center'
                    }}>
                        <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#ef4444' }}>
                            {filteredBuses.length}
                        </div>
                        <div style={{ color: '#718096', marginTop: '5px' }}>Filtered Results</div>
                    </div>
                </div>

                {/* Bus List */}
                {filteredBuses.length === 0 ? (
                    <div style={{
                        background: 'white',
                        padding: '60px',
                        borderRadius: '12px',
                        textAlign: 'center',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                    }}>
                        <div style={{ fontSize: '48px', marginBottom: '20px' }}>🔍</div>
                        <h3 style={{ color: '#4a5568', marginBottom: '10px' }}>No buses found</h3>
                        <p style={{ color: '#718096' }}>Try adjusting your search or filter criteria</p>
                    </div>
                ) : (
                    <div style={{
                        display: 'grid',
                        gap: '20px'
                    }}>
                        {filteredBuses.map((bus) => (
                            <div
                                key={bus.id}
                                style={{
                                    background: 'white',
                                    padding: '24px',
                                    borderRadius: '12px',
                                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                                    transition: 'transform 0.2s',
                                    cursor: 'pointer'
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.transform = 'translateY(-2px)';
                                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.transform = 'translateY(0)';
                                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                                }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                                            <h3 style={{ fontSize: '22px', color: '#2d3748', margin: 0 }}>{bus.name}</h3>
                                            <span style={{
                                                padding: '4px 12px',
                                                background: '#edf2f7',
                                                borderRadius: '20px',
                                                fontSize: '14px',
                                                color: '#4a5568'
                                            }}>
                                                {bus.type}
                                            </span>
                                        </div>
                                        <p style={{ color: '#718096', marginBottom: '15px' }}>{bus.operator}</p>

                                        <div style={{
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                                            gap: '15px',
                                            marginTop: '15px'
                                        }}>
                                            <div>
                                                <div style={{ fontSize: '12px', color: '#a0aec0', marginBottom: '5px' }}>Route</div>
                                                <div style={{ color: '#2d3748', fontWeight: 'bold' }}>
                                                    {bus.source} → {bus.destination}
                                                </div>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '12px', color: '#a0aec0', marginBottom: '5px' }}>Timing</div>
                                                <div style={{ color: '#2d3748' }}>
                                                    {bus.departure_time} - {bus.arrival_time}
                                                </div>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '12px', color: '#a0aec0', marginBottom: '5px' }}>Duration</div>
                                                <div style={{ color: '#2d3748' }}>{bus.duration}</div>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '12px', color: '#a0aec0', marginBottom: '5px' }}>Travel Date</div>
                                                <div style={{ color: '#2d3748' }}>{new Date(bus.travel_date).toLocaleDateString()}</div>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '12px', color: '#a0aec0', marginBottom: '5px' }}>Price</div>
                                                <div style={{ color: '#10b981', fontWeight: 'bold', fontSize: '18px' }}>
                                                    ₹{bus.price}
                                                </div>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '12px', color: '#a0aec0', marginBottom: '5px' }}>Seats</div>
                                                <div style={{ color: '#2d3748' }}>
                                                    <span style={{
                                                        color: bus.seats_available < 10 ? '#ef4444' : '#10b981',
                                                        fontWeight: 'bold'
                                                    }}>
                                                        {bus.seats_available}
                                                    </span>
                                                    {' '}/ {bus.total_seats}
                                                </div>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '12px', color: '#a0aec0', marginBottom: '5px' }}>Rating</div>
                                                <div style={{ color: '#f59e0b', fontWeight: 'bold' }}>
                                                    ⭐ {bus.rating.toFixed(1)}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', gap: '10px', marginLeft: '20px' }}>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                navigate(`/edit-bus/${bus.id}`);
                                            }}
                                            style={{
                                                padding: '8px 16px',
                                                background: '#3b82f6',
                                                color: 'white',
                                                border: 'none',
                                                borderRadius: '6px',
                                                cursor: 'pointer',
                                                fontSize: '14px'
                                            }}
                                        >
                                            Edit
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeleteBus(bus.id);
                                            }}
                                            style={{
                                                padding: '8px 16px',
                                                background: '#ef4444',
                                                color: 'white',
                                                border: 'none',
                                                borderRadius: '6px',
                                                cursor: 'pointer',
                                                fontSize: '14px'
                                            }}
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <style>{`
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
};

export default BusDetails;