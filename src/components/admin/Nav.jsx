import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth, db } from '../../firebase/firebaseConfig';
import Fpi_logo from '../../assets/images/fpi image.png';
import { FaBell, FaTimes, FaBars, FaUser } from 'react-icons/fa';
import { collection, query, where, getCountFromServer } from 'firebase/firestore';

function Nav({ isMobile, sidebarOpen, sidebarCollapsed, setSidebarOpen }) {
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [pendingCount, setPendingCount] = useState(0);
    const navigate = useNavigate();

    // Fetch pending suggestions count
    useEffect(() => {
        const fetchPendingCount = async () => {
            try {
                const suggestionsRef = collection(db, 'suggestions');
                const pendingQuery = query(suggestionsRef, where('status', '==', 'Pending'));
                const pendingSnapshot = await getCountFromServer(pendingQuery);
                setPendingCount(pendingSnapshot.data().count);
            } catch (error) {
                console.error('Error fetching pending count:', error);
                setPendingCount(0);
            }
        };

        fetchPendingCount();

        // Set up an interval to refresh the count every 5 minutes
        const intervalId = setInterval(fetchPendingCount, 5 * 60 * 1000);

        return () => clearInterval(intervalId);
    }, []);

    const handleLogout = async () => {
        try {
            await signOut(auth);
            navigate('/admin/login'); // Redirect to admin login page after logout
        } catch (error) {
            console.error('Admin Logout Error:', error);
            // Optionally show an error message to the user
        }
    };

    return (
        <nav
            className={`fixed top-0 z-40 bg-white shadow-md transition-all duration-300 ${
                isMobile
                    ? 'left-0 right-0'
                    : sidebarCollapsed
                    ? 'left-20 right-0'
                    : 'left-64 right-0'
            }`}
            aria-label="Main navigation"
        >
            <div className="px-4 mx-auto max-w-7xl sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Left side - Mobile menu button and logo */}
                    <div className="flex items-center">
                        {isMobile && (
                            <button
                                onClick={() => setSidebarOpen(!sidebarOpen)}
                                className="inline-flex items-center justify-center p-2 rounded-md text-gray-500 hover:text-green-600 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500"
                                aria-expanded={sidebarOpen}
                                aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
                            >
                                {sidebarOpen ? (
                                    <FaTimes className="w-5 h-5" />
                                ) : (
                                    <FaBars className="w-5 h-5" />
                                )}
                            </button>
                        )}
                        {isMobile && (
                            <Link
                                to="/admin" // Link to admin dashboard
                                className="ml-2 focus:outline-none focus:ring-2 focus:ring-green-500 rounded"
                            >
                                <img
                                    src={Fpi_logo}
                                    alt="Company Logo"
                                    className="w-10 h-auto"
                                />
                            </Link>
                        )}
                    </div>

                    {/* Right side - User controls */}
                    <div className="flex items-center space-x-4">
                        {/* Notification button */}
                        <Link
                            to="/admin/pending-suggestion"
                            className="relative p-1 rounded-full text-gray-600 hover:text-green-600 focus:outline-none focus:ring-2 focus:ring-green-500"
                            aria-label="Pending Suggestions"
                        >
                            <FaBell className="w-5 h-5" />
                            {pendingCount > 0 && (
                                <span className="absolute flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-red-500 rounded-full -top-1 -right-1">
                                    {pendingCount > 9 ? '9+' : pendingCount}
                                </span>
                            )}
                        </Link>

                        {/* User dropdown */}
                        <div className="relative">
                            <button
                                className="flex items-center text-sm rounded-full focus:outline-none focus:ring-2 focus:ring-green-500"
                                aria-label="User menu"
                                onClick={() => setIsDropdownOpen(!isDropdownOpen)} // Toggle dropdown
                            >
                                <div className="flex items-center justify-center w-8 h-8 text-green-800 bg-green-100 rounded-full">
                                    <FaUser className="w-4 h-4" />
                                </div>
                            </button>
                            {/* Dropdown menu */}
                            {isDropdownOpen && (
                                <div className="absolute right-0 z-50 w-48 py-1 mt-2 origin-top-right bg-white rounded-md shadow-lg ring-1 ring-black ring-opacity-5">
                                    {/* Example: Profile link (if applicable for admin) */}
                                    {/* <Link
                                        to="/admin/profile" // Replace with your actual admin profile route
                                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                        onClick={() => setIsDropdownOpen(false)} // Close dropdown on click
                                    >
                                        Your Profile
                                    </Link> */}
                                    {/* Logout button */}
                                    <button
                                        onClick={handleLogout}
                                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                    >
                                        Sign out
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </nav>
    );
}

export default Nav;