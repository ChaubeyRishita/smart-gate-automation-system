import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { createVisitor, approveVisitor, denyVisitor, fetchVisitors } from '../utils/api';

const ResidentDashboard = () => {
  const { user, getIdToken, householdId } = useAuth();
  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    purpose: '',
  });

  useEffect(() => {
    loadVisitors();
  }, []);

  const loadVisitors = async () => {
    console.log('Loading visitors for resident, householdId:', householdId);
    try {
      const idToken = await getIdToken();
      const response = await fetchVisitors(idToken);
      // Filter visitors for current user's household
      const userVisitors = response.visitors.filter(v => v.hostHouseholdId === householdId);
      console.log('Filtered household visitors:', userVisitors);
      setVisitors(userVisitors);
    } catch (error) {
      console.error('Error loading visitors:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateVisitor = async (e) => {
    e.preventDefault();
    console.log('Creating visitor:', formData, 'for household:', householdId);
    try {
      const idToken = await getIdToken();
      await createVisitor({ ...formData, hostHouseholdId: householdId, createdBy: user.uid }, idToken);
      setFormData({ name: '', phone: '', purpose: '' });
      loadVisitors();
    } catch (error) {
      console.error('Error creating visitor:', error);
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
    <div className="min-h-screen bg-gray-100">
      <div className="container mx-auto p-6">
        <h1 className="text-3xl font-bold mb-6">Resident Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Create Visitor Form */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">Create Visitor Request</h2>
            <form onSubmit={handleCreateVisitor} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Name</label>
                <input
                  type="text"
                  required
                  className="mt-1 block w-full border-2 border-gray-400 rounded-md px-3 py-2 bg-white text-black placeholder-black"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Phone</label>
                <input
                  type="tel"
                  required
                  className="mt-1 block w-full border-2 border-gray-400 rounded-md px-3 py-2 bg-white text-black placeholder-black"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Purpose</label>
                <textarea
                  required
                  className="mt-1 block w-full border-2 border-gray-400 rounded-md px-3 py-2 bg-white text-black placeholder-black"
                  value={formData.purpose}
                  onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                />
              </div>
              <button
                type="submit"
                className="w-full bg-blue-500 text-white py-2 px-4 rounded-md hover:bg-blue-600"
              >
                Create Request
              </button>
            </form>
          </div>
          {/* Visitors List */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">My Visitors</h2>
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
                    <p className="text-sm text-gray-600">Status: <span className={`font-semibold ${visitor.status === 'approved' ? 'text-green-600' : visitor.status === 'denied' ? 'text-red-600' : 'text-yellow-600'}`}>{visitor.status}</span></p>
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
      </div>
    </div>
  );
};

export default ResidentDashboard;
