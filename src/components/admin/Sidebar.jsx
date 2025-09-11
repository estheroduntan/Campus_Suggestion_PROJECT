import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom'; // Import useNavigate
import { signOut } from 'firebase/auth'; // Import signOut
import { auth } from '../../firebase/firebaseConfig'; // Import auth
import {
  FaHome,
  FaLightbulb,
  FaSignOutAlt,
  FaChevronLeft,
  FaLayerGroup,
  FaCog,
  FaBullhorn,
  FaChevronRight,
  FaRobot
} from 'react-icons/fa';

function Sidebar({ isMobile, sidebarOpen, sidebarCollapsed, setSidebarOpen, setSidebarCollapsed }) {
  const navigate = useNavigate(); // Initialize useNavigate

  const toggleCollapse = () => {
    if (isMobile) {
      setSidebarOpen(false);
    } else {
      setSidebarCollapsed(!sidebarCollapsed);
    }
  };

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
    <aside className={`fixed z-30 h-full -mt-[4.2rem] pt-[4.2rem] md:pt-1 bg-green-800 text-white transition-all duration-300 ${
      isMobile
        ? `${sidebarOpen ? 'w-64' : '-left-64'}`
        : `${sidebarCollapsed ? 'w-20' : 'w-64'}`
    }`}>
        <div className="flex flex-col h-full">
            {/* Sidebar header */}
            <div className="p-4 border-b border-green-700">
                <div className="flex items-center justify-between">
                    {(!sidebarCollapsed || isMobile) && (
                        <div>
                            <h1 className="text-xl font-bold">🎓 SuggestionBox</h1>
                            <p className="text-xs opacity-80">Admin Panel</p> {/* Changed to Admin Panel */}
                        </div>
                    )}
                    <button
                        onClick={toggleCollapse}
                        className="p-1 rounded-full hover:bg-green-700"
                    >
                        {isMobile ? (
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        ) : sidebarCollapsed ? (
                            <FaChevronRight />
                        ) : (
                            <FaChevronLeft />
                        )}
                    </button>
                </div>
            </div>

            {/* Navigation links */}
            <nav className="flex flex-col flex-grow gap-1 p-2">
                <NavLink
                    to="/admin"
                    end // Add the 'end' prop here
                    onClick={() => isMobile && setSidebarOpen(false)}
                    className={({ isActive }) =>
                        `flex items-center gap-3 p-3 rounded-lg hover:bg-green-700 transition-colors ${
                        isActive ? 'bg-green-700 font-medium' : ''
                        } ${sidebarCollapsed && !isMobile ? 'justify-center' : ''}`
                    }
                    >
                    <FaHome className="text-lg" />
                    {(!sidebarCollapsed || isMobile) && <span>Dashboard</span>}
                </NavLink>

                <NavLink
                    to="/admin/suggestions"
                    className={({ isActive }) =>
                    `flex items-center gap-3 p-3 rounded-lg hover:bg-green-700 transition-colors ${
                    isActive ? 'bg-green-700 font-medium' : ''
                    } ${sidebarCollapsed && !isMobile ? 'justify-center' : ''}`
                    }
                >
                    <FaLightbulb className="text-lg" />
                    {(!sidebarCollapsed || isMobile) && <span>Suggestions</span>}
                </NavLink>

                <NavLink
                    to="/admin/categories"
                    className={({ isActive }) =>
                    `flex items-center gap-3 p-3 rounded-lg hover:bg-green-700 transition-colors ${
                        isActive ? 'bg-green-700 font-medium' : ''
                    } ${sidebarCollapsed && !isMobile ? 'justify-center' : ''}`
                    }
                >
                    <FaLayerGroup className="text-lg" />
                    {(!sidebarCollapsed || isMobile) && <span>Categories</span>}
                </NavLink>

                <NavLink
                    to="/admin/announcement"
                    className={({ isActive }) =>
                    `flex items-center gap-3 p-3 rounded-lg hover:bg-green-700 transition-colors ${
                        isActive ? 'bg-green-700 font-medium' : ''
                    } ${sidebarCollapsed && !isMobile ? 'justify-center' : ''}`
                    }
                >
                    <FaBullhorn className="text-lg" />
                    {(!sidebarCollapsed || isMobile) && <span>Announcement</span>}
                </NavLink>

                <NavLink
                    to="/admin/settings"
                    className={({ isActive }) =>
                    `flex items-center gap-3 p-3 rounded-lg hover:bg-green-700 transition-colors ${
                        isActive ? 'bg-green-700 font-medium' : ''
                    } ${sidebarCollapsed && !isMobile ? 'justify-center' : ''}`
                    }
                >
                    <FaCog className="text-lg" />
                    {(!sidebarCollapsed || isMobile) && <span>Settings</span>}
                </NavLink>

                <NavLink
                    to="/admin/ai-categorization"
                    className={({ isActive }) =>
                    `flex items-center gap-3 p-3 rounded-lg hover:bg-green-700 transition-colors ${
                        isActive ? 'bg-green-700 font-medium' : ''
                    } ${sidebarCollapsed && !isMobile ? 'justify-center' : ''}`
                    }
                >
                    <FaRobot className="text-lg" />
                    {(!sidebarCollapsed || isMobile) && <span>AI Categorization</span>}
                </NavLink>

                <NavLink
                    to="/admin/data-utilities"
                    className={({ isActive }) =>
                    `flex items-center gap-3 p-3 rounded-lg hover:bg-green-700 transition-colors ${
                        isActive ? 'bg-green-700 font-medium' : ''
                    } ${sidebarCollapsed && !isMobile ? 'justify-center' : ''}`
                    }
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    {(!sidebarCollapsed || isMobile) && <span>Data Utilities</span>}
                </NavLink>

                <button
                    onClick={handleLogout} // Add onClick handler
                    className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                    sidebarCollapsed && !isMobile ? 'justify-center' : ''
                    } bg-red-600 hover:bg-red-700`}
                >
                    <FaSignOutAlt className="text-lg" />
                    {(!sidebarCollapsed || isMobile) && <span>Logout</span>}
                </button>
            </nav>

            {(!sidebarCollapsed || isMobile) && (
                <div className="p-4 text-xs text-center text-green-200 opacity-70">
                    © {new Date().getFullYear()} SuggestionBox
                </div>
            )}
        </div>
    </aside>
  );
}

export default Sidebar;