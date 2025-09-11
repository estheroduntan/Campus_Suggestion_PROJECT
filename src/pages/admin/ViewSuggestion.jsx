import React, { useState, useEffect } from 'react';
import Nav from '../../components/admin/Nav';
import Sidebar from '../../components/admin/SideBar';
import Footer from '../../components/Footer';
import AICategoryFeedback from '../../components/admin/AICategoryFeedback';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { db, auth } from '../../firebase/firebaseConfig';
import { doc, getDoc, updateDoc, Timestamp, arrayUnion } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {
  FaEye, FaFileDownload, FaCheck, FaTimes, FaComment, FaHistory,
  FaTag, FaUser, FaCalendarAlt, FaThumbsUp, FaSpinner, FaArrowLeft,
  FaChevronRight, FaClipboardList, FaRobot, FaEnvelope, FaDownload
} from 'react-icons/fa';

function ViewSuggestion() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);

  // Authentication and data states
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [suggestion, setSuggestion] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Status confirmation dialog
  const [statusConfirmation, setStatusConfirmation] = useState({
    show: false,
    newStatus: null
  });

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
        navigate('/login');
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  // Handle window resize for responsive layout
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

  // Fetch suggestion data
  useEffect(() => {
    if (!id || !currentUser) return;

    const fetchSuggestion = async () => {
      setLoading(true);
      setError(null);

      try {
        // Get suggestion document
        const suggestionRef = doc(db, 'suggestions', id);
        const suggestionSnap = await getDoc(suggestionRef);

        if (!suggestionSnap.exists()) {
          setError('Suggestion not found');
          setLoading(false);
          return;
        }

        const suggestionData = suggestionSnap.data();

        // Format date
        const createdAt = suggestionData.createdAt?.toDate() || new Date();
        const formattedDate = createdAt.toLocaleDateString('en-US', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        });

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
            // Continue with default values
          }
        } else if (suggestionData.matricNumber) {
          // If matricNumber is directly stored in the suggestion
          matricNo = suggestionData.matricNumber;
        }


        // Create suggestion object
        const formattedSuggestion = {
          id: suggestionSnap.id,
          title: suggestionData.title || 'No Title',
          category: suggestionData.category || 'Uncategorized',
          submittedBy: submittedBy,
          matricNo: matricNo,
          date: formattedDate,
          votes: suggestionData.voteCount || 0,
          status: suggestionData.status || 'Pending',
          message: suggestionData.description || suggestionData.message || '',
          attachmentUrl: suggestionData.attachmentUrl,
          attachmentURL: suggestionData.attachmentURL,
          history: suggestionData.history || [],
          createdAt: createdAt, // Keep original date for sorting if needed
          aiCategorized: suggestionData.aiCategorized || false, // Flag if this was categorized by AI
          aiConfidence: suggestionData.aiConfidence || suggestionData.aiCategoryConfidence || null, // AI confidence score if available
          adminFeedback: suggestionData.adminFeedback || '', // Admin feedback if any
          manuallyRecategorized: suggestionData.manuallyRecategorized || false, // Flag if category was manually corrected
          aiCorrectedBy: suggestionData.aiCorrectedBy || null, // Who corrected the category
          aiCorrectionDate: suggestionData.aiCorrectionDate || null // When the category was corrected
        };

        // Add view history entry
        try {
          await updateDoc(suggestionRef, {
            history: arrayUnion({
              date: Timestamp.now(),
              action: `Viewed by Admin (${currentUser.displayName || currentUser.email || 'Unknown'})`
            })
          });

          // Add to local state as well
          formattedSuggestion.history.push({
            date: new Date().toLocaleDateString('en-US', {
              day: '2-digit',
              month: 'short',
              year: 'numeric'
            }),
            action: `Viewed by Admin (${currentUser.displayName || currentUser.email || 'Unknown'})`
          });
        } catch (historyError) {
          console.error('Error updating view history:', historyError);
          // Continue without updating history
        }

        setSuggestion(formattedSuggestion);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching suggestion:', error);
        setError('Failed to load suggestion. Please try again.');
        setLoading(false);
      }
    };

    fetchSuggestion();
  }, [id, currentUser]);

  // Show status confirmation dialog
  const showStatusConfirmation = (newStatus) => {
    setStatusConfirmation({
      show: true,
      newStatus
    });
  };

  // Cancel status change
  const cancelStatusChange = () => {
    setStatusConfirmation({
      show: false,
      newStatus: null
    });
  };

  // Update suggestion status in Firestore
  const handleStatusChange = async () => {
    if (!suggestion || !statusConfirmation.newStatus) {
      cancelStatusChange();
      return;
    }

    setSubmitting(true);

    try {
      // Update status in Firestore
      const suggestionRef = doc(db, 'suggestions', suggestion.id);
      await updateDoc(suggestionRef, {
        status: statusConfirmation.newStatus,
        updatedAt: Timestamp.now(),
        updatedBy: currentUser?.uid || 'admin',
        history: arrayUnion({
          date: Timestamp.now(),
          action: `Status changed to ${statusConfirmation.newStatus} by Admin (${currentUser?.displayName || currentUser?.email || 'Unknown'})`
        })
      });

      // Update local state
      setSuggestion({
        ...suggestion,
        status: statusConfirmation.newStatus,
        history: [
          ...suggestion.history,
          {
            date: new Date().toLocaleDateString('en-US', {
              day: '2-digit',
              month: 'short',
              year: 'numeric'
            }),
            action: `Status changed to ${statusConfirmation.newStatus} by Admin (${currentUser?.displayName || currentUser?.email || 'Unknown'})`
          }
        ]
      });

      // Success message
      toast.success(`Suggestion ${statusConfirmation.newStatus.toLowerCase()} successfully`);

      // Close confirmation dialog
      cancelStatusChange();
    } catch (error) {
      console.error('Error updating suggestion status:', error);
      toast.error('Failed to update suggestion status');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = () => {
    showStatusConfirmation('Approved');
  };

  const handleReject = () => {
    showStatusConfirmation('Rejected');
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();

    if (!feedback.trim() || !suggestion) {
      return;
    }

    setSubmitting(true);

    try {
      // Update feedback in Firestore
      const suggestionRef = doc(db, 'suggestions', suggestion.id);
      await updateDoc(suggestionRef, {
        adminFeedback: feedback,
        updatedAt: Timestamp.now(),
        updatedBy: currentUser?.uid || 'admin',
        history: arrayUnion({
          date: Timestamp.now(),
          action: `Feedback added by Admin (${currentUser?.displayName || currentUser?.email || 'Unknown'})`
        })
      });

      // Update local state
      setSuggestion({
        ...suggestion,
        adminFeedback: feedback,
        history: [
          ...suggestion.history,
          {
            date: new Date().toLocaleDateString('en-US', {
              day: '2-digit',
              month: 'short',
              year: 'numeric'
            }),
            action: `Feedback added by Admin (${currentUser?.displayName || currentUser?.email || 'Unknown'})`
          }
        ]
      });

      // Success message
      toast.success('Feedback submitted successfully');

      // Reset form
      setFeedback('');
      setShowFeedbackForm(false);
    } catch (error) {
      console.error('Error submitting feedback:', error);
      toast.error('Failed to submit feedback');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      {/* Toast Container for notifications */}
      <ToastContainer position="top-right" autoClose={3000} hideProgressBar={false} />

      {/* Status Change Confirmation Dialog */}
      {statusConfirmation.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="p-6 bg-white rounded-lg shadow-xl max-w-md w-full">
            <h3 className="mb-4 text-lg font-medium text-gray-900">
              {statusConfirmation.newStatus === 'Approved' ? 'Approve Suggestion' : 'Reject Suggestion'}
            </h3>
            <p className="mb-6 text-gray-600">
              Are you sure you want to {statusConfirmation.newStatus === 'Approved' ? 'approve' : 'reject'} this suggestion?
              {suggestion && (
                <span className="font-medium block mt-2">"{suggestion.title}"</span>
              )}
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={cancelStatusChange}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                onClick={handleStatusChange}
                className={`px-4 py-2 text-sm font-medium text-white border border-transparent rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                  statusConfirmation.newStatus === 'Approved'
                    ? 'bg-green-600 hover:bg-green-700 focus:ring-green-500'
                    : 'bg-red-600 hover:bg-red-700 focus:ring-red-500'
                }`}
                disabled={submitting}
              >
                {submitting ? (
                  <span className="flex items-center">
                    <FaSpinner className="animate-spin mr-2" />
                    Processing...
                  </span>
                ) : (
                  'Confirm'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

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
          }`}
        >
          <div className="p-4 md:p-6">
            {/* Loading State */}
            {loading && (
              <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
              </div>
            )}

            {/* Error State */}
            {!loading && error && (
              <div className="p-8 text-center rounded-lg bg-red-50 text-red-600">
                <svg className="w-12 h-12 mx-auto text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <h3 className="mt-2 text-lg font-medium">{error}</h3>
                <p className="mt-1 text-sm">Please try refreshing the page or contact support if the problem persists.</p>
                <button
                  onClick={() => navigate('/admin/suggestions')}
                  className="mt-4 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  Back to Suggestions
                </button>
              </div>
            )}

            {/* Suggestion Details */}
            {!loading && !error && suggestion && (
              <div className="space-y-6">
                {/* Header Card */}
                <div className="p-6 bg-gradient-to-r from-green-600 to-green-700 rounded-lg shadow-md">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-white bg-opacity-20 rounded-full">
                        <FaEye className="text-white text-xl" />
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                          <span>#{suggestion.id}</span>
                        </h2>
                        <p className="text-green-100 text-sm mt-1">
                          Submitted on {suggestion.date}
                        </p>
                      </div>
                    </div>
                    <span className={`px-4 py-1.5 text-sm font-medium rounded-full shadow-sm ${
                      suggestion.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                      suggestion.status === 'Approved' ? 'bg-green-100 text-green-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {suggestion.status}
                    </span>
                  </div>
                </div>

                {/* Main Content Card */}
                <div className="p-6 bg-white rounded-lg shadow-md">
                  {/* Suggestion Details */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="flex items-start gap-3">
                      <FaTag className="mt-1 text-green-500" />
                      <div>
                        <p className="text-sm font-medium text-gray-500">Title</p>
                        <p className="font-medium">"{suggestion.title}"</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <FaUser className="mt-1 text-green-500" />
                      <div>
                        <p className="text-sm font-medium text-gray-500">Submitted By</p>
                        <p className="font-medium">{suggestion.submittedBy} ({suggestion.matricNo})</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <FaCalendarAlt className="mt-1 text-green-500" />
                      <div>
                        <p className="text-sm font-medium text-gray-500">Date Submitted</p>
                        <p className="font-medium">{suggestion.date}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <FaThumbsUp className="mt-1 text-green-500" />
                      <div>
                        <p className="text-sm font-medium text-gray-500">Votes</p>
                        <p className="font-medium">{suggestion.votes}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 md:col-span-2">
                      <FaTag className="mt-1 text-green-500" />
                      <div className="w-full">
                        <p className="text-sm font-medium text-gray-500">Category</p>
                        <div className="flex flex-col mt-1">
                          <p className="font-medium">{suggestion.category}</p>

                          {/* AI Categorization badges below category */}
                          {suggestion.aiCategorized && (
                            <div className="flex flex-wrap items-center gap-2 mt-2">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                <svg className="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                                </svg>
                                AI Categorized
                              </span>
                              {suggestion.aiConfidence !== null && suggestion.aiConfidence !== undefined && (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                  {suggestion.aiConfidence}% Confidence
                                </span>
                              )}

                              {/* Show badge for manually recategorized suggestions */}
                              {suggestion.manuallyRecategorized && (
                                <span
                                  className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 cursor-help"
                                  title={`Manually corrected ${suggestion.aiCorrectionDate ? `on ${new Date(suggestion.aiCorrectionDate.seconds * 1000).toLocaleDateString()}` : ''} ${suggestion.aiCorrectedBy ? `by ${suggestion.aiCorrectedBy}` : ''}`}
                                >
                                  <svg className="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                  </svg>
                                  Manually Corrected
                                </span>
                              )}
                            </div>
                          )}

                          {/* AI Categorization Feedback Component */}
                          <div className="mt-2">
                            <AICategoryFeedback
                              suggestionId={suggestion.id}
                              category={suggestion.category}
                              aiCategorized={suggestion.aiCategorized}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Suggestion Message */}
                  <div className="pt-4 border-t border-gray-200 mt-6">
                    <h4 className="flex items-center gap-2 mb-2 text-lg font-semibold text-gray-800">
                      <FaComment className="text-green-500" /> Message
                    </h4>
                    <div className="p-4 text-gray-700 bg-gray-50 rounded-md">
                      {suggestion.message}
                    </div>
                  </div>

                  {/* Attachment */}
                  {(suggestion.attachmentUrl || suggestion.attachmentURL) && (
                    <div className="pt-4 border-t border-gray-200 mt-6">
                      <h4 className="flex items-center gap-2 mb-2 text-lg font-semibold text-gray-800">
                        <FaFileDownload className="text-green-500" /> Attachment
                      </h4>
                      <a
                        href={suggestion.attachmentUrl || suggestion.attachmentURL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center px-4 py-2 text-green-600 bg-green-50 rounded-md hover:bg-green-100"
                      >
                        <FaFileDownload className="mr-2" /> View Attachment
                      </a>
                    </div>
                  )}

                  {/* Admin Feedback (if exists) */}
                  {suggestion.adminFeedback && (
                    <div className="pt-4 border-t border-gray-200 mt-6">
                      <h4 className="flex items-center gap-2 mb-2 text-lg font-semibold text-gray-800">
                        <FaComment className="text-green-500" /> Admin Feedback
                      </h4>
                      <div className="p-4 bg-blue-50 rounded-md">
                        <p className="text-gray-700 whitespace-pre-line">{suggestion.adminFeedback}</p>
                      </div>
                    </div>
                  )}

                  {/* Admin Actions */}
                  <div className="pt-4 border-t border-gray-200 mt-6">
                    <h4 className="mb-3 text-lg font-semibold text-gray-800">Admin Actions</h4>
                    <div className="flex flex-wrap gap-3">
                      {suggestion.status !== 'Approved' && (
                        <button
                          onClick={handleApprove}
                          className="flex items-center px-4 py-2 text-white bg-green-600 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                          disabled={submitting}
                        >
                          {submitting ? (
                            <FaSpinner className="animate-spin mr-2" />
                          ) : (
                            <FaCheck className="mr-2" />
                          )}
                          Approve
                        </button>
                      )}
                      {suggestion.status !== 'Rejected' && (
                        <button
                          onClick={handleReject}
                          className="flex items-center px-4 py-2 text-white bg-red-600 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                          disabled={submitting}
                        >
                          {submitting ? (
                            <FaSpinner className="animate-spin mr-2" />
                          ) : (
                            <FaTimes className="mr-2" />
                          )}
                          Reject
                        </button>
                      )}
                      <button
                        onClick={() => setShowFeedbackForm(!showFeedbackForm)}
                        className="flex items-center px-4 py-2 text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                        disabled={submitting}
                      >
                        <FaComment className="mr-2" /> {showFeedbackForm ? 'Cancel Feedback' : 'Add Feedback'}
                      </button>
                    </div>

                    {showFeedbackForm && (
                      <form onSubmit={handleFeedbackSubmit} className="mt-4">
                        <div className="mb-3">
                          <label htmlFor="feedback" className="block text-sm font-medium text-gray-700 mb-1">
                            Feedback to Student
                          </label>
                          <textarea
                            id="feedback"
                            value={feedback}
                            onChange={(e) => setFeedback(e.target.value)}
                            placeholder="Enter your feedback here..."
                            className="w-full p-3 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                            rows={4}
                            disabled={submitting}
                            required
                          />
                        </div>
                        <div className="flex justify-end gap-3 mt-2">
                          <button
                            type="button"
                            onClick={() => setShowFeedbackForm(false)}
                            className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                            disabled={submitting}
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="inline-flex items-center px-4 py-2 text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                            disabled={submitting}
                          >
                            {submitting ? (
                              <span className="flex items-center">
                                <FaSpinner className="animate-spin mr-2" />
                                Submitting...
                              </span>
                            ) : (
                              <>
                                <FaComment className="mr-2" />
                                Submit Feedback
                              </>
                            )}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>

                  {/* History Log */}
                  <div className="pt-4 border-t border-gray-200 mt-6">
                    <h4 className="flex items-center gap-2 mb-3 text-lg font-semibold text-gray-800">
                      <FaHistory className="text-green-500" /> History Log
                    </h4>
                    {suggestion.history && suggestion.history.length > 0 ? (
                      <ul className="space-y-3">
                        {suggestion.history.map((item, index) => (
                          <li key={index} className="flex items-start gap-3">
                            <span className="inline-flex items-center px-2 py-1 text-xs font-medium text-gray-700 bg-gray-100 rounded-md">
                              {typeof item.date === 'string' ? item.date : item.date.toDate?.().toLocaleDateString('en-US', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric'
                              })}
                            </span>
                            <span className="text-gray-600">{item.action}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-gray-500">No history available</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          <Footer />
        </main>
      </div>
    </div>
  );
}

export default ViewSuggestion;
