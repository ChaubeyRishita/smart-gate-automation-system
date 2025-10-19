import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { checkinVisitor, checkoutVisitor, fetchVisitors } from '../utils/api';

const GuardDashboard = () => {
  const { user, getIdToken } = useAuth();
  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadVisitors();
  }, []);

  const loadVisitors = async () => {
    console.log('Loading approved visitors for guard');
    try {
      const idToken = await getIdToken();
      const response = await fetchVisitors(idToken);
      // Filter approved visitors
      const approvedVisitors = response.visitors.filter(v => v.status === 'approved' || v.status === 'checked-in');
      setVisitors(approvedVisitors);
    } catch (error) {
      console.error('Error loading visitors:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckin = async (visitorId) => {
    console.log('Checking in visitor:', visitorId);
    try {
      const idToken = await getIdToken();
      await checkinVisitor(visitorId, user.uid, idToken);
      loadVisitors();
    } catch (error) {
      console.error('Error checking in visitor:', error);
    }
  };

  const handleCheckout = async (visitorId) => {
    console.log('Checking out visitor:', visitorId);
    try {
      const idToken = await getIdToken();
      await checkoutVisitor(visitorId, user.uid, idToken);
      loadVisitors();
    } catch (error) {
      console.error('Error checking out visitor:', error);
    }
  };

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Guard Dashboard</h1>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-semibold mb-4">Approved Visitors</h2>
        {loading ? (
          <p>Loading...</p>
        ) : visitors.length === 0 ? (
          <p>No approved visitors.</p>
        ) : (
          <div className="space-y-4">
            {visitors.map((visitor) => (
              <div key={visitor.id} className="border border-gray-200 rounded-md p-4">
                <h3 className="font-semibold">{visitor.name}</h3>
                <p className="text-sm text-gray-600">Phone: {visitor.phone}</p>
                <p className="text-sm text-gray-600">Purpose: {visitor.purpose}</p>
                <p className="text-sm text-gray-600">Status: <span className={`font-semibold ${visitor.status === 'checked-in' ? 'text-blue-600' : 'text-green-600'}`}>{visitor.status}</span></p>
                {visitor.status === 'approved' && (
                  <button
                    onClick={() => handleCheckin(visitor.id)}
                    className="mt-2 bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600"
                  >
                    Check In
                  </button>
                )}
                {visitor.status === 'checked-in' && (
                  <button
                    onClick={() => handleCheckout(visitor.id)}
                    className="mt-2 bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600"
                  >
                    Check Out
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default GuardDashboard;
