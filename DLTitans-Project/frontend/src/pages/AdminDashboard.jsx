import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { approveVisitor, denyVisitor, fetchVisitors } from '../utils/api';

const AdminDashboard = () => {
  const { user, getIdToken } = useAuth();
  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadVisitors();
  }, []);

  const loadVisitors = async () => {
    console.log('Loading all visitors for admin');
    try {
      const idToken = await getIdToken();
      const response = await fetchVisitors(idToken);
      setVisitors(response.visitors);
    } catch (error) {
      console.error('Error loading visitors:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (visitorId) => {
    console.log('Approving visitor:', visitorId);
    try {
      const idToken = await getIdToken();
      await approveVisitor(visitorId, user.uid, idToken);
      loadVisitors();
    } catch (error) {
      console.error('Error approving visitor:', error);
    }
  };

  const handleDeny = async (visitorId) => {
    console.log('Denying visitor:', visitorId);
    try {
      const idToken = await getIdToken();
      await denyVisitor(visitorId, user.uid, idToken);
      loadVisitors();
    } catch (error) {
      console.error('Error denying visitor:', error);
    }
  };

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-semibold mb-4">All Visitors</h2>
        {loading ? (
          <p>Loading...</p>
        ) : visitors.length === 0 ? (
          <p>No visitors found.</p>
        ) : (
          <div className="space-y-4">
            {visitors.map((visitor) => (
              <div key={visitor.id} className="border border-gray-200 rounded-md p-4">
                <h3 className="font-semibold">{visitor.name}</h3>
                <p className="text-sm text-gray-600">Phone: {visitor.phone}</p>
                <p className="text-sm text-gray-600">Purpose: {visitor.purpose}</p>
                <p className="text-sm text-gray-600">Host Household: {visitor.hostHouseholdId}</p>
                <p className="text-sm text-gray-600">Status: <span className={`font-semibold ${visitor.status === 'approved' ? 'text-green-600' : visitor.status === 'denied' ? 'text-red-600' : visitor.status === 'checked-in' ? 'text-blue-600' : visitor.status === 'checked-out' ? 'text-purple-600' : 'text-yellow-600'}`}>{visitor.status}</span></p>
                {visitor.status === 'pending' && (
                  <div className="mt-2 space-x-2">
                    <button
                      onClick={() => handleApprove(visitor.id)}
                      className="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleDeny(visitor.id)}
                      className="bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600"
                    >
                      Deny
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
