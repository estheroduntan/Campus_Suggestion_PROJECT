import React, { useState, useEffect } from 'react';
import Nav from '../../components/user/Nav';
import Sidebar from '../../components/user/SideBar';
import Footer from '../../components/Footer';
import { Link, useParams } from 'react-router-dom'; // Import useParams
import { doc, getDoc } from 'firebase/firestore'; // Import Firestore functions
import { db } from '../../firebase/firebaseConfig'; // Import db
import {
  FaTag,
  FaUser,
  FaCalendarAlt,
  FaThumbsUp,
  FaSyncAlt,
  FaPaperclip,
  FaArrowLeft,
  FaEdit,
  FaTrashAlt,
  FaEye,
  FaFileAlt,
  FaLightbulb,
  FaCommentAlt,
  FaHistory,
  FaPenAlt,
  FaChevronLeft
} from 'react-icons/fa';

function ViewMySuggestion() {
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const { id } = useParams(); // Get suggestion ID from URL
  const [suggestionDetails, setSuggestionDetails] = useState(null); // State for suggestion details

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

  useEffect(() => {
    const fetchSuggestionDetails = async (suggestionId) => {
      if (!suggestionId) {
        console.error("No suggestion ID provided.");
        setSuggestionDetails(null); // Or set an error state
        return;
      }

      try {
        const suggestionRef = doc(db, 'suggestions', suggestionId);
        const suggestionSnap = await getDoc(suggestionRef);

        if (suggestionSnap.exists()) {
          const data = suggestionSnap.data();
          setSuggestionDetails({ id: suggestionSnap.id, ...data });
        } else {
          console.log("No such suggestion document!");
          setSuggestionDetails(null); // Indicate suggestion not found
        }
      } catch (error) {
        console.error("Error fetching suggestion details:", error);
        setSuggestionDetails(null); // Indicate error
      }
    };

    fetchSuggestionDetails(id);
  }, [id]); // Depend on 'id'

  const handleDelete = () => {
    // Add your delete logic here
    console.log('Suggestion deleted');
    setShowDeleteConfirm(false);
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) { // Use optional chaining
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'in progress':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getHistoryIcon = (iconType) => {
    switch (iconType) {
      case 'ai':
        return <FaLightbulb className="text-purple-500" />;
      case 'admin':
        return <FaUser className="text-blue-500" />;
      case 'forward':
        return <FaSyncAlt className="text-green-500" />;
      default:
        return <FaHistory className="text-gray-500" />;
    }
  };

  if (!suggestionDetails) {
    return (
      <div className="flex flex-col min-h-screen bg-gray-50">
        <Nav
          isMobile={isMobile}
          sidebarOpen={sidebarOpen}
          sidebarCollapsed={sidebarCollapsed}
          setSidebarOpen={setSidebarOpen}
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
            } p-6`}>
            <div className="p-6 bg-white rounded-lg shadow-sm animate-pulse">
              <div className="h-8 w-1/3 mb-4 bg-gray-200 rounded"></div>
              <div className="space-y-4">
                <div className="h-4 w-full bg-gray-200 rounded"></div>
                <div className="h-4 w-2/3 bg-gray-200 rounded"></div>
                <div className="h-4 w-1/2 bg-gray-200 rounded"></div>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Nav
        isMobile={isMobile}
        sidebarOpen={sidebarOpen}
        sidebarCollapsed={sidebarCollapsed}
        setSidebarOpen={setSidebarOpen}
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
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-green-700 to-green-500 p-6 text-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <FaEye className="h-6 w-6 mr-3" />
                    <h1 className="text-2xl font-bold">
                      Suggestion #{suggestionDetails.id}
                    </h1>
                  </div>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(suggestionDetails.status)}`}>
                    {suggestionDetails.status || 'Unknown'} {/* Use suggestionDetails and provide default */}
                  </span>
                </div>
                <p className="mt-2 text-indigo-100">{suggestionDetails.title}</p>
              </div>

              {/* Main Content */}
              <div className="p-6">
                {/* Metadata Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  <div className="flex items-start">
                    <div className="bg-green-100 p-3 rounded-lg mr-4">
                      <FaLightbulb className="h-6 w-6 text-green-600" />
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">Category</h3>
                      <p className="mt-1 text-gray-900">
                        {typeof suggestionDetails.category === 'object' && suggestionDetails.category !== null
                          ? suggestionDetails.category.category || 'Uncategorized'
                          : suggestionDetails.category || 'Uncategorized'}
                      </p> {/* Use suggestionDetails and provide default */}
                    </div>
                  </div>

                  <div className="flex items-start">
                    <div className="bg-blue-100 p-3 rounded-lg mr-4">
                      <FaUser className="h-6 w-6 text-cyan-600" />
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">Submitted By</h3>
                      {/* Assuming matricNumber is available in Firestore data */}
                      <p className="mt-1 text-gray-900">{suggestionDetails.matricNumber || 'N/A'}</p> {/* Use suggestionDetails and provide default */}
                    </div>
                  </div>

                  <div className="flex items-start">
                    <div className="bg-teal-100 p-3 rounded-lg mr-4">
                      <FaCalendarAlt className="h-6 w-6 text-teal-600" />
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">Date Submitted</h3>
                      {/* Assuming createdAt is a Firestore Timestamp */}
                      <p className="mt-1 text-gray-900">{suggestionDetails.createdAt?.toDate().toLocaleDateString() || 'N/A'}</p> {/* Use suggestionDetails and provide default */}
                    </div>
                  </div>

                  <div className="flex items-start">
                    <div className="bg-green-100 p-3 rounded-lg mr-4">
                      <FaThumbsUp className="h-6 w-6 text-green-600" />
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">Votes</h3>
                      <p className="mt-1 text-gray-900">{suggestionDetails.voteCount || 0}</p> {/* Use suggestionDetails and provide default */}
                    </div>
                  </div>
                </div>

                {/* Suggestion Message */}
                <div className="mb-8">
                  <div className="flex items-center mb-4">
                    <div className="bg-indigo-100 p-2 rounded-lg mr-3">
                      <FaPenAlt className="h-5 w-5 text-indigo-600" />
                    </div>
                    <h2 className="text-lg font-medium text-gray-900">Suggestion Details</h2>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-gray-700 whitespace-pre-line">{suggestionDetails.description || 'No message provided.'}</p> {/* Use suggestionDetails and provide default */}
                  </div>
                </div>

                {/* Attachment */}
                {(suggestionDetails.attachmentUrl || suggestionDetails.attachmentURL) && (
                  <div className="mb-8">
                    <div className="flex items-center mb-4">
                      <div className="bg-purple-100 p-2 rounded-lg mr-3">
                        <FaPaperclip className="h-5 w-5 text-purple-600" />
                      </div>
                      <h2 className="text-lg font-medium text-gray-900">Attachment</h2>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-lg flex items-center">
                      <FaFileAlt className="h-6 w-6 text-gray-500 mr-3" />
                      <a
                        href={suggestionDetails.attachmentUrl || suggestionDetails.attachmentURL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 hover:underline"
                      >
                        View Attachment
                      </a>
                    </div>
                  </div>
                )}

                {/* Admin Feedback */}
                <div className="mb-8">
                  <div className="flex items-center mb-4">
                    <div className="bg-blue-100 p-2 rounded-lg mr-3">
                      <FaCommentAlt className="h-5 w-5 text-blue-600" />
                    </div>
                    <h2 className="text-lg font-medium text-gray-900">Admin Feedback</h2>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className={`${suggestionDetails.adminFeedback === 'No feedback yet.' ? 'text-gray-500 italic' : 'text-gray-700'}`}> {/* Use suggestionDetails */}
                      {suggestionDetails.adminFeedback || 'No feedback yet.'} {/* Use suggestionDetails and provide default */}
                    </p>
                  </div>
                </div>

                {/* History Log */}
                {suggestionDetails.history && Array.isArray(suggestionDetails.history) && suggestionDetails.history.length > 0 && (
                  <div>
                    <div className="flex items-center mb-4">
                      <div className="bg-teal-100 p-2 rounded-lg mr-3">
                        <FaHistory className="h-5 w-5 text-teal-600" />
                      </div>
                      <h2 className="text-lg font-medium text-gray-900">Activity Log</h2>
                    </div>
                    <div className="flow-root">
                      <ul className="-mb-8">
                        {suggestionDetails.history.map((log, index) => (
                          <li key={index}>
                            <div className="relative pb-8">
                              {index !== suggestionDetails.history.length - 1 ? (
                                <span className="absolute top-4 left-7 -ml-px h-full w-0.5 bg-gray-200" aria-hidden="true"></span>
                              ) : null}
                              <div className="relative flex items-start space-x-3">
                                <div className="relative">
                                  <div className="bg-gray-100 p-2 rounded-lg">
                                    {getHistoryIcon(log.icon)}
                                  </div>
                                </div>
                                <div className="min-w-0 flex-1 pt-1.5">
                                  <div className="flex justify-between space-x-4">
                                    <div>
                                      <p className="text-sm text-gray-800">{log.action}</p>
                                    </div>
                                    <div className="text-right text-sm whitespace-nowrap text-gray-500">
                                      <time dateTime={typeof log.date === 'object' && log.date !== null && log.date.toDate ? log.date.toDate().toISOString() : log.date}>
                                        {typeof log.date === 'object' && log.date !== null && log.date.toDate
                                          ? log.date.toDate().toLocaleDateString() + ' ' + log.date.toDate().toLocaleTimeString()
                                          : log.date}
                                      </time>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
                  <div className="flex flex-wrap justify-between gap-3">
                    <Link
                      to="/my-suggestions"
                      className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                    >
                      <FaChevronLeft className="-ml-1 mr-2 h-4 w-4" />
                      Back to My Suggestions
                    </Link>

                    <div className="flex flex-wrap gap-3">
                      <Link
                        to={`/edit-suggestion/${suggestionDetails.id}`}
                        className="inline-flex items-center px-4 py-2 border border-yellow-400 rounded-md shadow-sm text-sm font-medium text-yellow-700 bg-yellow-50 hover:bg-yellow-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500"
                      >
                        <FaEdit className="-ml-1 mr-2 h-4 w-4" />
                        Edit Suggestion
                      </Link>

                      {showDeleteConfirm ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => setShowDeleteConfirm(false)}
                            className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={handleDelete}
                            className="inline-flex items-center px-3 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                          >
                            <FaTrashAlt className="-ml-1 mr-2 h-4 w-4" />
                            Confirm Delete
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setShowDeleteConfirm(true)}
                          className="inline-flex items-center px-4 py-2 border border-red-300 rounded-md shadow-sm text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                        >
                          <FaTrashAlt className="-ml-1 mr-2 h-4 w-4" />
                          Withdraw Suggestion
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
}

export default ViewMySuggestion;
