import React, { useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore'; // Import Firestore functions
import { db } from '../../firebase/firebaseConfig'; // Import db
import Nav from '../../components/user/Nav';
import Sidebar from '../../components/user/SideBar';
import { Link, useParams } from 'react-router-dom';
import Footer from '../../components/Footer';

function Suggestion() {
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [suggestionDetails, setSuggestionDetails] = useState(null);
  const { id } = useParams(); // Use 'id' to match the route parameter name
  const [isUpvoted, setIsUpvoted] = useState(false);
  const [showCommentForm, setShowCommentForm] = useState(false);
  const [comment, setComment] = useState('');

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
    const fetchSuggestionDetails = async (id) => {
      if (!id) {
        console.error("No suggestion ID provided.");
        setSuggestionDetails(null); // Or set an error state
        return;
      }

      try {
        const suggestionRef = doc(db, 'suggestions', id);
        const suggestionSnap = await getDoc(suggestionRef);

        if (suggestionSnap.exists()) {
          const data = suggestionSnap.data();
          setSuggestionDetails({ id: suggestionSnap.id, ...data });
          // You might need to fetch user's upvote status here if not stored in suggestion document
          // For now, assuming upvotedBy array exists and contains user ID
          // setIsUpvoted(data.upvotedBy?.includes(currentUser.uid) || false); // Requires user state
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

  const getStatusColor = (status) => {
    switch (status) {
      case 'Approved':
        return 'bg-green-100 text-green-800';
      case 'Rejected':
        return 'bg-red-100 text-red-800';
      case 'Pending Review':
        return 'bg-yellow-100 text-yellow-800';
      case 'In Progress':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleUpvote = () => {
    // TODO: Implement actual Firestore update for upvoting
    // This is a simplified local state update for demonstration
    setSuggestionDetails(prev => {
      if (!prev) return null;
      const currentVotes = prev.voteCount || 0;
      const newVotes = isUpvoted ? currentVotes - 1 : currentVotes + 1;
      return { ...prev, voteCount: newVotes };
    });
    setIsUpvoted(!isUpvoted);
  };

  const handleCommentSubmit = (e) => {
    e.preventDefault();
    if (comment.trim()) {
      const newComment = {
        id: Date.now(),
        author: 'You',
        avatar: 'https://randomuser.me/api/portraits/men/1.jpg',
        date: 'Just now',
        text: comment
      };
      setSuggestionDetails(prev => {
        if (!prev) return null;
        const currentComments = Array.isArray(prev.comments) ? prev.comments : [];
        return {
          ...prev,
          comments: [...currentComments, newComment]
        };
      });
      setComment('');
      setShowCommentForm(false);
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
            <div className="p-6 bg-white rounded-xl shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold text-gray-800">
                  {suggestionDetails.title}
                </h1>
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(suggestionDetails.status)}`}>
                  {suggestionDetails.status}
                </span>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-4">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h2 className="mb-3 text-sm font-semibold text-gray-500 uppercase tracking-wider">Details</h2>
                    <div className="space-y-3">
                      <div>
                        <p className="text-sm text-gray-500">Category</p>
                        <p className="flex items-center mt-1 font-medium">
                          <svg className="w-5 h-5 mr-2 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                          </svg>
                          {suggestionDetails.category}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Submitted By</p>
                        <p className="mt-1 font-medium">
                          <svg className="w-5 h-5 mr-2 inline text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                          {/* Assuming matricNumber is available in Firestore data */}
                          {suggestionDetails.matricNumber || 'N/A'}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Date Submitted</p>
                        <p className="mt-1 font-medium">
                          <svg className="w-5 h-5 mr-2 inline text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          {/* Assuming createdAt is a Firestore Timestamp */}
                          {suggestionDetails.createdAt?.toDate().toLocaleDateString() || 'N/A'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h2 className="mb-3 text-sm font-semibold text-gray-500 uppercase tracking-wider">Support</h2>
                    <div className="flex items-center space-x-4">
                      <button 
                        onClick={handleUpvote}
                        className={`inline-flex items-center px-4 py-2 rounded-lg ${isUpvoted ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'} hover:bg-green-200 transition-colors`}
                      >
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 15l7-7 7 7" />
                        </svg>
                        Upvote ({suggestionDetails.voteCount || 0}) {/* Use voteCount from suggestionDetails */}
                      </button>
                      <button 
                        onClick={() => setShowCommentForm(!showCommentForm)}
                        className="inline-flex items-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                      >
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                        </svg>
                        Comment
                      </button>
                    </div>
                  </div>

                  {(suggestionDetails.attachmentUrl || suggestionDetails.attachmentURL) && (
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <h2 className="mb-3 text-sm font-semibold text-gray-500 uppercase tracking-wider">Attachment</h2>
                      <a
                        href={suggestionDetails.attachmentUrl || suggestionDetails.attachmentURL}
                        className="inline-flex items-center text-green-600 hover:text-green-800"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                        </svg>
                        View Attachment
                      </a>
                    </div>
                  )}
                </div>

                <div className="p-4 bg-gray-50 rounded-lg">
                  <h2 className="mb-3 text-sm font-semibold text-gray-500 uppercase tracking-wider">Description</h2>
                  <p className="text-gray-700 whitespace-pre-line">{suggestionDetails.description}</p>
                </div>
              </div>

              {/* Conditionally render Feedback History if it exists and has items */}
              {suggestionDetails.feedbackHistory && Array.isArray(suggestionDetails.feedbackHistory) && suggestionDetails.feedbackHistory.length > 0 && (
                <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                  <h2 className="mb-3 text-sm font-semibold text-gray-500 uppercase tracking-wider">Status History</h2>
                  <div className="flow-root">
                    <ul className="-mb-8">
                      {suggestionDetails.feedbackHistory.map((feedback, index) => (
                        <li key={index}>
                          <div className="relative pb-8">
                            {index !== suggestionDetails.feedbackHistory.length - 1 ? (
                              <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200" aria-hidden="true"></span>
                            ) : null}
                            <div className="relative flex space-x-3">
                              <div>
                                <span className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center ring-8 ring-white">
                                  <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                                  </svg>
                                </span>
                              </div>
                              <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                                <div>
                                  <p className="text-sm text-gray-700">{feedback.action}</p>
                                </div>
                                <div className="text-right text-sm whitespace-nowrap text-gray-500">
                                  {/* Assuming feedback.date is a string or can be directly displayed */}
                                  <time dateTime={feedback.date}>{feedback.date}</time>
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

              <div className="mt-6">
                <h2 className="mb-4 text-lg font-semibold text-gray-800">Comments ({suggestionDetails.comments?.length || 0})</h2> {/* Use optional chaining and default to 0 */}
                
                {showCommentForm && (
                  <form onSubmit={handleCommentSubmit} className="mb-6">
                    <div className="mb-4">
                      <label htmlFor="comment" className="sr-only">Add your comment</label>
                      <textarea
                        id="comment"
                        rows="3"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
                        placeholder="Add your comment..."
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                      ></textarea>
                    </div>
                    <div className="flex justify-end space-x-3">
                      <button
                        type="button"
                        onClick={() => setShowCommentForm(false)}
                        className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700"
                      >
                        Post Comment
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-4">
                  {/* Conditionally render comments if they exist and are an array */}
                  {suggestionDetails.comments && Array.isArray(suggestionDetails.comments) && suggestionDetails.comments.map(comment => (
                    <div key={comment.id} className="flex space-x-3">
                      <div className="flex-shrink-0">
                        <img className="h-10 w-10 rounded-full" src={comment.avatar} alt={comment.author} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-900">{comment.author}</p>
                            <p className="text-sm text-gray-500">{comment.date}</p>
                          </div>
                          <p className="mt-1 text-sm text-gray-700">{comment.text}</p>
                        </div>
                      </div>
                    </div>
                  ))}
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

export default Suggestion;
