import { useState } from 'react';
import { MapPin, Calendar, Search, Filter, Clock, Wifi, Tv, Coffee, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Bus {
  id: string;
  name: string;
  operator: string;
  type: 'AC Sleeper' | 'Non-AC Sleeper' | 'AC Seater' | 'Non-AC Seater' | 'Semi-Sleeper';
  departureTime: string;
  arrivalTime: string;
  duration: string;
  price: number;
  seatsAvailable: number;
  totalSeats: number;
  amenities: string[];
  rating: number;
  source: string;
  destination: string;
  date: string;
}

export default function BusSearch() {
  const navigate = useNavigate();
  const [searchData, setSearchData] = useState({
    source: '',
    destination: '',
    date: new Date().toISOString().split('T')[0]
  });
  const [buses, setBuses] = useState<Bus[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);
  const [filters, setFilters] = useState({
    busType: '',
    minPrice: '',
    maxPrice: '',
    departureTime: ''
  });

  const handleSearch = async () => {
    if (!searchData.source || !searchData.destination) {
      alert('Please enter both source and destination');
      return;
    }

    setLoading(true);
    setError('');
    setSearched(true);

    try {
      const API_URL = 'http://localhost:5000/api/buses/search';

      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          source: searchData.source,
          destination: searchData.destination,
          date: searchData.date
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.buses && Array.isArray(data.buses)) {
        setBuses(data.buses);
      } else {
        setBuses([]);
        setError('Invalid response format from server');
      }
    } catch (err) {
      setError('Failed to search buses. Please check your connection and try again.');
      console.error('Error searching buses:', err);
      setBuses([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSeatSelection = (bus: Bus) => {
    try {
      sessionStorage.setItem('selectedBus', JSON.stringify(bus));
      navigate(`/seat-selection/${bus.id}`);
    } catch (err) {
      console.error('Error storing bus data:', err);
      alert('Failed to proceed to seat selection');
    }
  };

  const getAmenityIcon = (amenity: string) => {
    const amenityLower = amenity.toLowerCase();
    if (amenityLower.includes('wifi')) return <Wifi className="h-4 w-4" />;
    if (amenityLower.includes('tv')) return <Tv className="h-4 w-4" />;
    if (amenityLower.includes('coffee') || amenityLower.includes('refreshment')) return <Coffee className="h-4 w-4" />;
    if (amenityLower.includes('security')) return <Shield className="h-4 w-4" />;
    return null;
  };

  const matchesDepartureTimeFilter = (departureTime: string, filter: string) => {
    if (!filter) return true;

    const hour = parseInt(departureTime.split(':')[0]);

    switch (filter) {
      case '0': // Early Morning (00:00 - 06:00)
        return hour >= 0 && hour < 6;
      case '06': // Morning (06:00 - 12:00)
        return hour >= 6 && hour < 12;
      case '12': // Afternoon (12:00 - 18:00)
        return hour >= 12 && hour < 18;
      case '18': // Evening (18:00 - 24:00)
        return hour >= 18 && hour < 24;
      default:
        return true;
    }
  };

  const filteredBuses = buses.filter(bus => {
    const matchesBusType = !filters.busType || bus.type === filters.busType;
    const matchesMinPrice = !filters.minPrice || bus.price >= parseInt(filters.minPrice);
    const matchesMaxPrice = !filters.maxPrice || bus.price <= parseInt(filters.maxPrice);
    const matchesDepartureTime = matchesDepartureTimeFilter(bus.departureTime, filters.departureTime);

    return matchesBusType && matchesMinPrice && matchesMaxPrice && matchesDepartureTime;
  });

  const resetFilters = () => {
    setFilters({
      busType: '',
      minPrice: '',
      maxPrice: '',
      departureTime: ''
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Search Form */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <h1 className="text-2xl font-bold text-gray-800 mb-6">Search Buses</h1>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">From</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  value={searchData.source}
                  onChange={(e) => setSearchData(prev => ({ ...prev, source: e.target.value }))}
                  placeholder="Source city"
                  className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">To</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  value={searchData.destination}
                  onChange={(e) => setSearchData(prev => ({ ...prev, destination: e.target.value }))}
                  placeholder="Destination city"
                  className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <input
                  type="date"
                  value={searchData.date}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setSearchData(prev => ({ ...prev, date: e.target.value }))}
                  className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </div>
            </div>
            <div className="flex items-end">
              <button
                onClick={handleSearch}
                disabled={loading}
                className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                <Search className="h-5 w-5" />
                <span>{loading ? 'Searching...' : 'Search'}</span>
              </button>
            </div>
          </div>
          {error && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Filters Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg p-6 sticky top-8">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-2">
                  <Filter className="h-5 w-5 text-gray-600" />
                  <h2 className="text-lg font-semibold text-gray-800">Filters</h2>
                </div>
                {(filters.busType || filters.minPrice || filters.maxPrice || filters.departureTime) && (
                  <button
                    onClick={resetFilters}
                    className="text-sm text-blue-600 hover:text-blue-700"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">Bus Type</label>
                  <select
                    value={filters.busType}
                    onChange={(e) => setFilters(prev => ({ ...prev, busType: e.target.value }))}
                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  >
                    <option value="">All Types</option>
                    <option value="AC Sleeper">AC Sleeper</option>
                    <option value="Non-AC Sleeper">Non-AC Sleeper</option>
                    <option value="AC Seater">AC Seater</option>
                    <option value="Non-AC Seater">Non-AC Seater</option>
                    <option value="Semi-Sleeper">Semi-Sleeper</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">Price Range</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      placeholder="Min"
                      value={filters.minPrice}
                      onChange={(e) => setFilters(prev => ({ ...prev, minPrice: e.target.value }))}
                      className="p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    />
                    <input
                      type="number"
                      placeholder="Max"
                      value={filters.maxPrice}
                      onChange={(e) => setFilters(prev => ({ ...prev, maxPrice: e.target.value }))}
                      className="p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">Departure Time</label>
                  <select
                    value={filters.departureTime}
                    onChange={(e) => setFilters(prev => ({ ...prev, departureTime: e.target.value }))}
                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  >
                    <option value="">Any Time</option>
                    <option value="0">Early Morning (12:00 AM  - 06:00 AM)</option>
                    <option value="06">Morning (06:00 AM - 12:00 PM)</option>
                    <option value="12">Afternoon (12:00 PM - 06:00 PM)</option>
                    <option value="18">Evening (06:00 PM- 12:00 AM)</option>
                  </select>
                </div>

                {filteredBuses.length > 0 && buses.length > 0 && (
                  <div className="pt-4 border-t">
                    <p className="text-sm text-gray-600">
                      Showing {filteredBuses.length} of {buses.length} buses
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bus Results */}
          <div className="lg:col-span-3">
            {loading ? (
              <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Searching for buses...</p>
              </div>
            ) : filteredBuses.length > 0 ? (
              <div className="space-y-4">
                <div className="bg-blue-50 rounded-lg p-4">
                  <p className="text-blue-800 font-medium">
                    {filteredBuses.length} bus{filteredBuses.length !== 1 ? 'es' : ''} found for{' '}
                    <span className="font-bold">{searchData.source}</span> to{' '}
                    <span className="font-bold">{searchData.destination}</span> on{' '}
                    <span className="font-bold">{new Date(searchData.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  </p>
                </div>

                {filteredBuses.map((bus) => (
                  <div key={bus.id} className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-200">
                    <div className="p-6">
                      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex-1">
                          <div className="flex items-start justify-between mb-4">
                            <div>
                              <h3 className="text-xl font-bold text-gray-800">{bus.name}</h3>
                              <p className="text-gray-600">{bus.operator}</p>
                              <div className="flex items-center space-x-2 mt-1">
                                <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium">
                                  {bus.type}
                                </span>
                                <div className="flex items-center">
                                  <span className="text-yellow-500">★</span>
                                  <span className="text-sm text-gray-600 ml-1">{bus.rating}</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                            <div className="flex items-center space-x-2">
                              <Clock className="h-5 w-5 text-gray-400" />
                              <div>
                                <p className="font-semibold text-gray-800">{bus.departureTime}</p>
                                <p className="text-sm text-gray-600">Departure</p>
                              </div>
                            </div>
                            <div className="text-center">
                              <p className="text-sm text-gray-600">{bus.duration}</p>
                              <div className="border-t border-gray-300 w-full mt-1"></div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Clock className="h-5 w-5 text-gray-400" />
                              <div>
                                <p className="font-semibold text-gray-800">{bus.arrivalTime}</p>
                                <p className="text-sm text-gray-600">Arrival</p>
                              </div>
                            </div>
                          </div>

                          {bus.amenities && bus.amenities.length > 0 && (
                            <div className="flex flex-wrap items-center gap-3 mb-4">
                              {bus.amenities.map((amenity, index) => (
                                <div key={index} className="flex items-center space-x-1 text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded">
                                  {getAmenityIcon(amenity)}
                                  <span>{amenity}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          <p className="text-sm text-gray-600">
                            <span className={bus.seatsAvailable <= 5 ? 'text-red-600 font-semibold' : 'text-green-600 font-semibold'}>
                              {bus.seatsAvailable} seats available
                            </span> out of {bus.totalSeats}
                          </p>
                        </div>

                        <div className="lg:ml-6 mt-4 lg:mt-0 text-center lg:text-right">
                          <div className="mb-4">
                            <p className="text-2xl font-bold text-gray-800">₹{bus.price}</p>
                            <p className="text-sm text-gray-600">per seat</p>
                          </div>
                          <button
                            onClick={() => handleSeatSelection(bus)}
                            disabled={bus.seatsAvailable === 0}
                            className="w-full lg:w-auto bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                          >
                            {bus.seatsAvailable === 0 ? 'Sold Out' : 'Select Seats'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : searched && buses.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
                <p className="text-gray-600 mb-4">No buses found for this route</p>
                <p className="text-sm text-gray-500">Try searching for a different date or route</p>
              </div>
            ) : buses.length > 0 && filteredBuses.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
                <p className="text-gray-600 mb-4">No buses match your filter criteria</p>
                <button
                  onClick={resetFilters}
                  className="text-blue-600 hover:text-blue-700 font-medium"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
                <Search className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-2">Enter your travel details and search for buses</p>
                <p className="text-sm text-gray-500">Select source, destination and date to find available buses</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}