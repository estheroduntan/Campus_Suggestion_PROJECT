import React, { useState, useEffect } from 'react';
import Nav from '../../components/user/Nav';
import Sidebar from '../../components/user/SideBar';
import { Link } from 'react-router-dom';
import Footer from '../../components/Footer';
import {
  FaBullhorn,
  FaPaperclip,
  FaCalendarAlt,
  FaUserTie,
  FaChevronRight
} from 'react-icons/fa';
import { db } from '../../firebase/firebaseConfig'; // Import db
import { doc, updateDoc } from 'firebase/firestore'; // Import Firestore functions


function AnnouncementUser({ currentUser, viewedAnnouncements, setViewedAnnouncements, announcements, loading, unviewedCount }) { // Receive props
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [expandedAnnouncement, setExpandedAnnouncement] = useState(null);

  // Use announcements prop instead of fetching locally
  useEffect(() => {
    // Mark all announcements as viewed when the component mounts
    const markAllAsViewed = async () => {
      if (currentUser && announcements.length > 0) {
        const userDocRef = doc(db, 'users', currentUser.uid);
        const allAnnouncementIds = announcements.map(ann => ann.id);
        const newViewedAnnouncements = [...new Set([...viewedAnnouncements, ...allAnnouncementIds])]; // Add new announcements to viewed list

        if (newViewedAnnouncements.length > viewedAnnouncements.length) { // Only update if there are new announcements to mark as viewed
           await updateDoc(userDocRef, {
            viewedAnnouncements: newViewedAnnouncements
          });
          setViewedAnnouncements(newViewedAnnouncements); // Update local state in App.jsx
        }
      }
    };

    markAllAsViewed();
  }, [currentUser, announcements, viewedAnnouncements, setViewedAnnouncements]); // Rerun when currentUser, announcements, or viewedAnnouncements change


  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile) setSidebarOpen(false);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'normal': return 'bg-green-100 text-green-800';
      case 'low': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString) => {
    const options = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  const toggleExpand = (id) => { // No need to update Firestore here, handled by useEffect on mount
    if (expandedAnnouncement === id) {
      setExpandedAnnouncement(null);
    } else {
      setExpandedAnnouncement(id);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      {/* Nav component will receive unviewedCount from App.jsx */}
      <Nav
        isMobile={isMobile}
        sidebarOpen={sidebarOpen}
        sidebarCollapsed={sidebarCollapsed}
        setSidebarOpen={setSidebarOpen}
        unviewedCount={unviewedCount}
      />

      <div className="flex flex-1 pt-16">
        <Sidebar
          isMobile={isMobile}
          sidebarOpen={sidebarOpen}
          sidebarCollapsed={sidebarCollapsed}
          setSidebarOpen={setSidebarOpen}
          setSidebarCollapsed={setSidebarCollapsed}
        />

        <main className={`flex-1 transition-all duration-300 ${
          isMobile ? 'ml-0' : sidebarCollapsed ? 'ml-20' : 'ml-64'
        } p-4 md:p-6`}>
          <div className="p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
            <div className="flex items-center mb-6">
              <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <FaBullhorn className="text-green-600" /> Announcements
              </h1>
            </div>

            {loading ? ( // Use loading prop from App.jsx
              <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
              </div>
            ) : announcements.length > 0 ? ( // Use announcements prop
              <div className="space-y-4">
                {announcements.map(announcement => (
                  <div
                    key={announcement.id}
                    className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow"
                  >
                    <div
                      className={`p-4 cursor-pointer ${expandedAnnouncement === announcement.id ? 'bg-gray-50' : ''}`}
                      onClick={() => toggleExpand(announcement.id)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="text-lg font-semibold text-gray-800">
                              {announcement.title}
                            </h3>
                            <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPriorityColor(announcement.priority)}`}>
                              {announcement.priority.charAt(0).toUpperCase() + announcement.priority.slice(1)}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-2">
                            <span className="flex items-center">
                              <FaUserTie className="mr-1" />
                              {announcement.author}
                            </span>
                            <span className="flex items-center">
                              <FaCalendarAlt className="mr-1" />
                              {formatDate(announcement.date)}
                            </span>
                          </div>
                        </div>
                        <FaChevronRight
                          className={`mt-1 text-gray-400 transition-transform ${
                            expandedAnnouncement === announcement.id ? 'transform rotate-90' : ''
                          }`}
                        />
                      </div>
                    </div>

                    {expandedAnnouncement === announcement.id && (
                      <div className="px-4 pb-4">
                        <div className="border-t border-gray-200 pt-4">
                          <p className="text-gray-600 whitespace-pre-line mb-4">
                            {announcement.message}
                          </p>

                          {announcement.attachment && (
                            <div className="mt-3">
                              <a
                                href="#"
                                className="inline-flex items-center px-3 py-2 text-sm text-green-600 bg-green-50 rounded-md hover:underline"
                              >
                                <FaPaperclip className="mr-2" />
                                {announcement.attachment.name} {/* Use .name for attachment */}
                              </a>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500 rounded-lg bg-gray-50">
                <FaBullhorn className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No announcements available</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Check back later for updates
                </p>
              </div>
            )}
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
}

export default AnnouncementUser;