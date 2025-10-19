import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { apiNotify } from '../utils/api';

const Navbar = () => {
  const { user, role, logout } = useAuth();
  const { showToast } = useNotification();

  const handleLogout = async () => {
    console.log('Logging out');
    try {
      await logout();
      console.log('Logged out successfully');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const handleTestNotify = async () => {
    console.log('Testing notification');
    try {
      const idToken = await user.getIdToken();
      await apiNotify({ message: 'Test notification from frontend' }, idToken);
      showToast('Test notification sent!');
    } catch (error) {
      console.error('Test notify failed:', error);
      showToast('Test notification failed');
    }
  };

  return (
    <nav className="bg-blue-600 text-white p-4 shadow-md">
      <div className="container mx-auto flex justify-between items-center">
        <h1 className="text-xl font-bold">DLTitans Visitor Management</h1>
        {user && (
          <div className="flex items-center space-x-4">
            <span className="text-sm">Role: {role}</span>
            <button
              onClick={handleTestNotify}
              className="bg-green-500 hover:bg-green-600 px-3 py-1 rounded text-sm"
            >
              Test Notify
            </button>
            <button
              onClick={handleLogout}
              className="bg-red-500 hover:bg-red-600 px-3 py-1 rounded text-sm"
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
