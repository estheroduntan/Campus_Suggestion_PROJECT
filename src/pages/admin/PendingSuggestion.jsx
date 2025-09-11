import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Nav from '../../components/admin/Nav';
import Sidebar from '../../components/admin/SideBar';
import Footer from '../../components/Footer';
import { db, auth, storage } from '../../firebase/firebaseConfig';
import {
  collection,
  query,
  orderBy,
  getDocs,
  doc,
  updateDoc,
  Timestamp,
  arrayUnion,
  getDoc
} from 'firebase/firestore';
import { ref, getDownloadURL } from 'firebase/storage';
import { onAuthStateChanged } from 'firebase/auth';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {
  FaClock,
  FaCheck,
  FaTimes,
  FaComment,
  FaThumbsUp,
  FaUser,
  FaCalendarAlt,
  FaTag,
  FaPaperclip,
  FaSearch,
  FaFilter,
  FaSpinner
} from 'react-icons/fa';

function PendingSuggestion() {
  const navigate = useNavigate();

  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortByVotes, setSortByVotes] = useState('default'); // 'default', 'highest', 'lowest'
  const [feedback, setFeedback] = useState('');
  const [activeSuggestion, setActiveSuggestion] = useState(null);

  // Authentication and processing states
  const [currentUser, setCurrentUser] = useState(null);
  const [error, setError] = useState(null);
  const [processingId, setProcessingId] = useState(null);
  const [attachmentUrls, setAttachmentUrls] = useState({});

  // Check authentication
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        // User is signed in
        setCurrentUser(user);

        // In a real app, you would check if the user has admin privileges here
        // For example, by checking a custom claim or a role in Firestore
      } else {
        // User is signed out, redirect to login
        navigate('/admin/login');
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  // Fetch pending suggestions from Firestore
  useEffect(() => {
    if (!currentUser) return; // Don't fetch if not authenticated

    const fetchPendingSuggestions = async () => {
      setLoading(true);
      setError(null);

      try {
        // Create a query to fetch all pending suggestions
        const suggestionsRef = collection(db, 'suggestions');

        // First, let's try to get all suggestions without filtering
        // This helps us debug if the issue is with the where clause or the orderBy
        let q;
        try {
          q = query(
            suggestionsRef,
            orderBy('createdAt', 'desc')
          );

          // Log the query for debugging
          console.log('Fetching all suggestions ordered by createdAt');
        } catch (queryError) {
          console.error('Error creating query with orderBy:', queryError);

          // Fallback to a simpler query without ordering
          q = query(suggestionsRef);
          console.log('Fallback: Fetching all suggestions without ordering');
        }

        const snapshot = await getDocs(q);
        console.log(`Retrieved ${snapshot.docs.length} suggestions from Firestore`);

        const pendingSuggestions = [];

        // Process each suggestion document
        for (const docSnapshot of snapshot.docs) {
          const suggestionData = docSnapshot.data();

          // Log the document data for debugging
          console.log(`Document ID: ${docSnapshot.id}, Status: ${suggestionData.status}`);

          // Filter for pending suggestions in JavaScript instead of in the query
          // This allows us to handle case sensitivity and different status formats
          if (suggestionData.status &&
              (suggestionData.status.toLowerCase() === 'pending' ||
               suggestionData.status === 'pending')) {

            // Get user info if not anonymous
            let submittedBy = 'Anonymous';
            let matricNo = 'N/A';

            if (suggestionData.userId && !suggestionData.isAnonymous) {
              try {
                const userDoc = await getDoc(doc(db, 'users', suggestionData.userId));
                if (userDoc.exists()) {
                  const userData = userDoc.data();
                  submittedBy = userData.fullName || 'Unknown';
                  matricNo = userData.matricNumber || 'N/A';
                }
              } catch (userError) {
                console.error('Error fetching user data:', userError);
                // Continue with default submittedBy value
              }
            } else if (suggestionData.matricNumber) {
              // If matricNumber is directly stored in the suggestion
              matricNo = suggestionData.matricNumber;
              submittedBy = 'Student';
            }

            // Format date with better error handling
            let createdAt;
            let formattedDate;

            try {
              // Handle different timestamp formats
              if (suggestionData.createdAt) {
                if (typeof suggestionData.createdAt.toDate === 'function') {
                  // Firestore Timestamp
                  createdAt = suggestionData.createdAt.toDate();
                } else if (suggestionData.createdAt instanceof Date) {
                  // JavaScript Date
                  createdAt = suggestionData.createdAt;
                } else if (suggestionData.createdAt._seconds) {
                  // Firestore Timestamp in serialized form
                  createdAt = new Date(suggestionData.createdAt._seconds * 1000);
                } else {
                  // Fallback
                  createdAt = new Date();
                }
              } else {
                createdAt = new Date();
              }

              formattedDate = createdAt.toISOString();
            } catch (dateError) {
              console.error('Error formatting date:', dateError);
              createdAt = new Date();
              formattedDate = createdAt.toISOString();
            }

            // Add to suggestions array
            pendingSuggestions.push({
              id: docSnapshot.id,
              title: suggestionData.title || 'No Title',
              category: suggestionData.category || 'Uncategorized',
              submittedBy: submittedBy,
              matricNo: matricNo,
              date: formattedDate,
              votes: suggestionData.voteCount || 0,
              comments: 0, // We'll need to implement comment counting if needed
              message: suggestionData.description || suggestionData.message || '',
              attachment: suggestionData.attachmentUrl ? suggestionData.attachmentUrl.split('/').pop() : null,
              attachmentUrl: suggestionData.attachmentUrl || null,
              createdAt: createdAt, // Keep original date for sorting if needed
              aiCategorized: suggestionData.aiCategorized || false,
              aiConfidence: suggestionData.aiConfidence || suggestionData.aiCategoryConfidence || null
            });

            // If there's an attachment, fetch the URL
            if (suggestionData.attachmentUrl) {
              try {
                const url = await getDownloadURL(ref(storage, suggestionData.attachmentUrl));
                setAttachmentUrls(prev => ({
                  ...prev,
                  [docSnapshot.id]: url
                }));
              } catch (storageError) {
                console.error('Error getting attachment URL:', storageError);
                // Continue without attachment URL
              }
            }
          }
        }

        setSuggestions(pendingSuggestions);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching pending suggestions:', error);

        // Provide more detailed error message for debugging
        let errorMessage = 'Failed to load pending suggestions. Please try again.';

        if (error.code) {
          // Firebase error
          switch (error.code) {
            case 'permission-denied':
              errorMessage = 'You do not have permission to access this data. Please check your authentication.';
              break;
            case 'unavailable':
              errorMessage = 'The Firebase service is currently unavailable. Please try again later.';
              break;
            case 'not-found':
              errorMessage = 'The requested collection was not found.';
              break;
            case 'invalid-argument':
              errorMessage = 'Invalid query parameters. Please contact support.';
              break;
            default:
              errorMessage = `Firebase error: ${error.code}. ${error.message}`;
          }
        } else if (error.message) {
          // Generic error with message
          errorMessage = `Error: ${error.message}`;
        }

        setError(errorMessage);
        setLoading(false);
        toast.error('Failed to load pending suggestions');

        // Log additional debugging information
        console.log('Current user:', currentUser);
        console.log('Firebase config:', {
          projectId: db._projectId || 'unknown',
          appName: db._appName || 'unknown'
        });
      }
    };

    fetchPendingSuggestions();
  }, [currentUser]);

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

  const filteredSuggestions = (() => {
    let filtered = suggestions.filter(suggestion => {
      // Filter by category
      if (selectedFilter !== 'all' && suggestion.category !== selectedFilter) {
        return false;
      }
      // Filter by search term
      if (searchTerm && !suggestion.title.toLowerCase().includes(searchTerm.toLowerCase())) {
        return false;
      }
      return true;
    });

    // Apply vote-based sorting
    if (sortByVotes === 'highest') {
      filtered = filtered.sort((a, b) => b.votes - a.votes);
    } else if (sortByVotes === 'lowest') {
      filtered = filtered.sort((a, b) => a.votes - b.votes);
    } else {
      // Default sorting by creation date (newest first)
      filtered = filtered.sort((a, b) => b.createdAt - a.createdAt);
    }

    return filtered;
  })();

  const handleApprove = async (id) => {
    if (processingId) return; // Prevent multiple submissions

    setProcessingId(id);

    try {
      // Get the suggestion document reference
      const suggestionRef = doc(db, 'suggestions', id);

      // Update the suggestion status to Approved
      await updateDoc(suggestionRef, {
        status: 'Approved',
        updatedAt: Timestamp.now(),
        updatedBy: currentUser?.uid || 'admin',
        history: arrayUnion({
          date: Timestamp.now(),
          action: `Approved by Admin (${currentUser?.displayName || currentUser?.email || 'Unknown'})`
        })
      });

      // Update local state
      setSuggestions(prev => prev.filter(s => s.id !== id));
      toast.success('Suggestion approved successfully');
    } catch (error) {
      console.error('Error approving suggestion:', error);
      toast.error('Failed to approve suggestion');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id) => {
    if (processingId) return; // Prevent multiple submissions

    if (!feedback.trim()) {
      toast.error('Please provide feedback before rejecting');
      return;
    }

    setProcessingId(id);

    try {
      // Get the suggestion document reference
      const suggestionRef = doc(db, 'suggestions', id);

      // Update the suggestion status to Rejected with feedback
      await updateDoc(suggestionRef, {
        status: 'Rejected',
        adminFeedback: feedback,
        updatedAt: Timestamp.now(),
        updatedBy: currentUser?.uid || 'admin',
        history: arrayUnion({
          date: Timestamp.now(),
          action: `Rejected by Admin (${currentUser?.displayName || currentUser?.email || 'Unknown'}) with feedback`
        })
      });

      // Update local state
      setSuggestions(prev => prev.filter(s => s.id !== id));
      toast.success('Suggestion rejected successfully');

      // Reset form
      setFeedback('');
      setActiveSuggestion(null);
    } catch (error) {
      console.error('Error rejecting suggestion:', error);
      toast.error('Failed to reject suggestion');
    } finally {
      setProcessingId(null);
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

  const categories = [
    'all',
    'Academics',
    'Campus Facilities',
    'Library Services',
    'Student Services',
    'Technology'
  ];

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      {/* Toast Container for notifications */}
      <ToastContainer position="top-right" autoClose={3000} hideProgressBar={false} />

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
          <div className="p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
              <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <FaClock className="text-yellow-500" /> Pending Suggestions
              </h1>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 mt-4 md:mt-0">
                {/* Search Input */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FaSearch className="text-gray-400" />
                  </div>
                  <input
                    type="text"
                    placeholder="Search suggestions..."
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>

                {/* Category Filter */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FaFilter className="text-gray-400" />
                  </div>
                  <select
                    className="pl-10 pr-8 py-2 border border-gray-300 rounded-md appearance-none focus:outline-none focus:ring-2 focus:ring-green-500"
                    value={selectedFilter}
                    onChange={(e) => setSelectedFilter(e.target.value)}
                  >
                    {categories.map((category, index) => (
                      <option key={`${category}-${index}`} value={category}>
                        {category === 'all' ? 'All Categories' : category}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Vote Sorting */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                    </svg>
                  </div>
                  <select
                    className="pl-10 pr-8 py-2 border border-gray-300 rounded-md appearance-none focus:outline-none focus:ring-2 focus:ring-green-500"
                    value={sortByVotes}
                    onChange={(e) => setSortByVotes(e.target.value)}
                  >
                    <option value="default">Default (Newest First)</option>
                    <option value="highest">Highest Votes First</option>
                    <option value="lowest">Lowest Votes First</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Results Summary */}
            {!loading && !error && filteredSuggestions.length > 0 && (
              <div className="mb-6 p-4 bg-gray-50 rounded-lg border">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="flex items-center text-sm text-gray-600">
                    <FaClock className="w-4 h-4 mr-2 text-yellow-500" />
                    <span className="font-medium">{filteredSuggestions.length}</span> pending suggestions
                  </div>
                  {sortByVotes !== 'default' && (
                    <div className="flex items-center text-sm text-blue-600">
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                      </svg>
                      Sorted by {sortByVotes === 'highest' ? 'highest votes first' : 'lowest votes first'}
                    </div>
                  )}
                </div>
              </div>
            )}

            {loading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
              </div>
            ) : error ? (
              <div className="p-8 text-center text-red-600 rounded-lg bg-red-50">
                <FaTimes className="mx-auto h-12 w-12 text-red-500" />
                <h3 className="mt-2 text-lg font-medium">{error}</h3>
                <p className="mt-1 text-sm">Please try refreshing the page or contact support if the problem persists.</p>
                <button
                  onClick={() => window.location.reload()}
                  className="mt-4 px-4 py-2 text-sm text-white bg-red-600 rounded-md hover:bg-red-700"
                >
                  Refresh Page
                </button>
              </div>
            ) : filteredSuggestions.length > 0 ? (
              <div className="space-y-6">
                {filteredSuggestions.map(suggestion => (
                  <div key={suggestion.id} className="p-5 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="text-xl font-semibold text-gray-800">"{suggestion.title}"</h3>
                      <span className="px-3 py-1 text-xs font-semibold text-yellow-800 bg-yellow-100 rounded-full">
                        Pending Review
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div className="flex items-center">
                        <FaUser className="text-gray-500 mr-2" />
                        <p><span className="font-medium">Submitted By:</span> {suggestion.submittedBy} ({suggestion.matricNo})</p>
                      </div>
                      <div className="flex items-center">
                        <FaCalendarAlt className="text-gray-500 mr-2" />
                        <p><span className="font-medium">Date:</span> {formatDate(suggestion.date)}</p>
                      </div>
                      <div className="flex items-center">
                        <FaTag className="text-gray-500 mr-2" />
                        <p><span className="font-medium">Category:</span> {suggestion.category}</p>
                      </div>
                      <div className="flex items-center">
                        <FaThumbsUp className="text-gray-500 mr-2" />
                        <p className={sortByVotes !== 'default' ? 'font-bold text-blue-700' : ''}>
                          <span className="font-medium">Votes:</span>
                          <span className={`ml-1 ${sortByVotes !== 'default' ? 'bg-blue-100 px-2 py-1 rounded-md' : ''}`}>
                            {suggestion.votes}
                            {sortByVotes !== 'default' && (
                              <svg className="w-3 h-3 ml-1 inline text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={sortByVotes === 'highest' ? "M5 15l7-7 7 7" : "M19 9l-7 7-7-7"} />
                              </svg>
                            )}
                          </span>
                        </p>
                      </div>
                      {suggestion.aiCategorized && suggestion.aiConfidence !== null && suggestion.aiConfidence !== undefined && (
                        <div className="flex items-center">
                          <svg className="w-4 h-4 text-gray-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                          </svg>
                          <p><span className="font-medium">AI Confidence:</span> {suggestion.aiConfidence}%</p>
                        </div>
                      )}
                    </div>

                    <div className="mb-4">
                      <h4 className="font-medium text-gray-700 mb-2">Suggestion Details:</h4>
                      <p className="text-gray-600 whitespace-pre-line p-3 bg-gray-50 rounded-md">
                        {suggestion.message}
                      </p>
                    </div>

                    {suggestion.attachment && (
                      <div className="mb-4">
                        <h4 className="font-medium text-gray-700 mb-2">Attachment:</h4>
                        {attachmentUrls[suggestion.id] ? (
                          <a
                            href={attachmentUrls[suggestion.id]}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center px-3 py-2 text-green-600 bg-green-50 rounded-md hover:underline"
                          >
                            <FaPaperclip className="mr-2" /> {suggestion.attachment}
                          </a>
                        ) : (
                          <div className="inline-flex items-center px-3 py-2 text-gray-600 bg-gray-50 rounded-md">
                            <FaPaperclip className="mr-2" /> {suggestion.attachment} (Loading...)
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="pt-4 border-t border-gray-200">
                      {activeSuggestion === suggestion.id ? (
                        <div className="space-y-4">
                          <div>
                            <label htmlFor="feedback" className="block mb-2 font-medium text-gray-700">
                              Feedback (required for rejection)
                            </label>
                            <textarea
                              id="feedback"
                              rows="3"
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                              placeholder="Provide feedback for the student..."
                              value={feedback}
                              onChange={(e) => setFeedback(e.target.value)}
                            ></textarea>
                          </div>
                          <div className="flex justify-end gap-3">
                            <button
                              onClick={() => setActiveSuggestion(null)}
                              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => handleReject(suggestion.id)}
                              className="px-4 py-2 text-white bg-red-600 rounded-md hover:bg-red-700 flex items-center gap-2"
                              disabled={processingId === suggestion.id}
                            >
                              {processingId === suggestion.id ? (
                                <>
                                  <FaSpinner className="animate-spin" /> Processing...
                                </>
                              ) : (
                                <>
                                  <FaTimes /> Reject with Feedback
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => handleApprove(suggestion.id)}
                              className="px-4 py-2 text-white bg-green-600 rounded-md hover:bg-green-700 flex items-center gap-2"
                              disabled={processingId === suggestion.id}
                            >
                              {processingId === suggestion.id ? (
                                <>
                                  <FaSpinner className="animate-spin" /> Processing...
                                </>
                              ) : (
                                <>
                                  <FaCheck /> Approve
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex justify-end gap-3">
                          <button
                            onClick={() => setActiveSuggestion(suggestion.id)}
                            className="px-4 py-2 text-white bg-green-600 rounded-md hover:bg-green-700 flex items-center gap-2"
                            disabled={processingId === suggestion.id}
                          >
                            {processingId === suggestion.id ? (
                              <>
                                <FaSpinner className="animate-spin" /> Processing...
                              </>
                            ) : (
                              <>
                                <FaComment /> Review
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500 rounded-lg bg-gray-50">
                <FaClock className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No pending suggestions found</h3>
                <p className="mt-1 text-sm text-gray-500">
                  {searchTerm || selectedFilter !== 'all' ?
                    'Try adjusting your search or filter' :
                    'All suggestions have been reviewed'}
                </p>
                {(searchTerm || selectedFilter !== 'all') && (
                  <button
                    onClick={() => {
                      setSearchTerm('');
                      setSelectedFilter('all');
                    }}
                    className="mt-4 px-4 py-2 text-sm text-white bg-green-600 rounded-md hover:bg-green-700"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            )}
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
}

export default PendingSuggestion;