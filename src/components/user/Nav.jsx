import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signOut, onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../../firebase/firebaseConfig';
import Fpi_logo from '../../assets/images/fpi image.png';
import defaultAvatar from '../../assets/images/avatar-placeholder.jpg'; // Default avatar

function Nav({ isMobile, sidebarOpen, sidebarCollapsed, setSidebarOpen, unviewedCount }) {
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [user, setUser] = useState(null);
    const [profileImage, setProfileImage] = useState(defaultAvatar);
    const navigate = useNavigate();

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
        });
        return () => unsubscribeAuth();
    }, []);

    useEffect(() => {
        if (user) {
            const userDocRef = doc(db, 'users', user.uid);
            const unsubscribeFirestore = onSnapshot(userDocRef, (docSnap) => {
                if (docSnap.exists()) {
                    const userData = docSnap.data();
                    setProfileImage(userData.profileImage || defaultAvatar);
                } else {
                    setProfileImage(defaultAvatar);
                }
            }, (error) => {
                console.error('Error fetching profile image:', error);
                setProfileImage(defaultAvatar);
            });

            return () => unsubscribeFirestore();
        }
    }, [user]);

    const handleLogout = async () => {
        try {
            await signOut(auth);
            navigate('/login');
        } catch (error) {
            console.error('Logout Error:', error);
        }
    };

    return (
        <nav className={`fixed top-0 z-40 bg-white shadow-md transition-all duration-300 ${
            isMobile
                ? 'left-0 right-0'
                : sidebarCollapsed
                ? 'left-20 right-0'
                : 'left-64 right-0'
        }`}>
        <div className="px-4 mx-auto max-w-7xl sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
            {/* Left side - Mobile menu button and logo */}
            <div className="flex items-center">
                {isMobile && (
                <button
                    onClick={() => setSidebarOpen(!sidebarOpen)}
                    className="inline-flex items-center justify-center p-2 text-gray-500 rounded-md hover:text-green-600 hover:bg-gray-100"
                >
                    <span className="sr-only">Open sidebar</span>
                    {sidebarOpen ? (
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    ) : (
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                    )}
                </button>
                )}
                {isMobile && (
                    <Link to="/dashboard" className="ml-2">
                        <img src={Fpi_logo} alt="Company Logo" className="w-10 h-auto" />
                    </Link>
                )}
            </div>

            {/* Right side - User controls */}
            <div className="flex items-center space-x-4">
                {/* Notification button */}
                <Link to="/announcement" className="relative p-1 text-gray-600 rounded-full hover:text-green-600 focus:outline-none focus:ring-2 focus:ring-green-500">
                  <span className="sr-only">Notifications</span>
                  <span className="text-xl">🔔</span>
                  {unviewedCount > 0 && (
                    <span className="absolute flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-red-500 rounded-full -top-1 -right-1">
                      {unviewedCount > 9 ? '9+' : unviewedCount}
                    </span>
                  )}
                </Link>

                {/* User dropdown */}
                <div className="relative">
                    <button
                        className="flex items-center text-sm rounded-full focus:outline-none"
                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    >
                        <img
                            src={profileImage}
                            alt="User"
                            className="object-cover w-8 h-8 rounded-full"
                            onError={(e) => { e.target.src = defaultAvatar; }} // Fallback if image fails to load
                        />
                    </button>
                    {/* Dropdown menu */}
                    {isDropdownOpen && (
                        <div className="absolute right-0 z-50 w-48 py-1 mt-2 origin-top-right bg-white rounded-md shadow-lg ring-1 ring-black ring-opacity-5">
                            {/* Example: Profile link */}
                            <Link
                                to="/profile" // Replace with your actual profile route
                                className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                onClick={() => setIsDropdownOpen(false)} // Close dropdown on click
                            >
                                Your Profile
                            </Link>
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
