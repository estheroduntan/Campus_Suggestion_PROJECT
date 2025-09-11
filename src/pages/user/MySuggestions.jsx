import React, { useState, useEffect, useMemo } from 'react';
import Nav from '../../components/user/Nav';
import Sidebar from '../../components/user/SideBar';
import Footer from '../../components/Footer';
import { Link } from 'react-router-dom';
import { auth, db } from '../../firebase/firebaseConfig'; // Import auth and db
import { collection, query, where, onSnapshot, doc, getDoc, getDocs } from 'firebase/firestore'; // Import firestore functions and onSnapshot, doc, getDoc, getDocs

function MySuggestionCard({ suggestion }) {
  return (
    <div className="overflow-hidden transition-all duration-200 bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md hover:border-green-200">
      <div className="p-5">
        {/* Header section with category, title, and status */}
        <div className="flex flex-col space-y-3 sm:flex-row sm:justify-between sm:items-start sm:space-y-0">
          <div className="flex-1">
            <div className="flex items-center space-x-2">
              <span className="inline-flex px-3 py-1 text-xs font-semibold leading-5 text-green-800 bg-green-100 rounded-full">
                {typeof suggestion.category === 'object' && suggestion.category !== null
                  ? suggestion.category.category || 'Uncategorized'
                  : suggestion.category || 'Uncategorized'}
              </span>
              {suggestion.priority === 'High' && (
                <span className="inline-flex px-2 py-1 text-xs font-semibold leading-5 text-red-800 bg-red-100 rounded-full">
                  ⚠️ High Priority
                </span>
              )}
            </div>
            <h3 className="mt-2 text-lg font-medium text-gray-900 line-clamp-2">
              "{suggestion.title}"
            </h3>
          </div>
          <div className="flex flex-col items-end space-y-2 sm:space-y-0 sm:items-start sm:pl-4">
            <div className="flex items-center space-x-2">
              <span
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
                title={`${suggestion.voteCount || 0} votes`}
              >
                <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z" />
                </svg>
                {suggestion.voteCount || 0}
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  suggestion.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                  suggestion.status === 'Approved' ? 'bg-green-100 text-green-800' :
                  suggestion.status === 'Rejected' ? 'bg-red-100 text-red-800' :
                  'bg-gray-100 text-gray-800'
                }`}
                title={`Status: ${suggestion.status}`}
              >
                {suggestion.status}
              </span>
            </div>
            {suggestion.updated && (
              <span className="mt-1 text-xs text-gray-500">
                Updated {suggestion.updated}
              </span>
            )}
          </div>
        </div>

        {/* Feedback section */}
        {suggestion.feedback && (
          <div className="p-3 mt-4 border-l-4 border-green-500 rounded-md bg-gray-50">
            <div className="flex">
              <svg className="flex-shrink-0 w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="ml-3">
                <h4 className="text-sm font-medium text-gray-900">Admin Response</h4>
                <p className="mt-1 text-sm text-gray-600">"{suggestion.feedback}"</p>
                {suggestion.adminName && (
                  <p className="mt-1 text-xs text-gray-500">
                    — {suggestion.adminName}, {suggestion.adminRole}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Attachments preview */}
        {suggestion.attachments && suggestion.attachments.length > 0 && (
          <div className="mt-3">
            <h4 className="mb-1 text-xs font-medium text-gray-500">Attachments:</h4>
            <div className="flex flex-wrap gap-2">
              {suggestion.attachments.map((file, index) => (
                <a
                  key={index}
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-800 hover:bg-gray-200"
                >
                  <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  {file.name}
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Footer with actions */}
        <div className="flex items-center justify-between pt-3 mt-4 border-t border-gray-100">
          <div className="flex items-center text-sm text-gray-500">
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>Submitted {suggestion.displayDate}</span>
          </div>
          <div className="flex space-x-2">
          <Link
            to={`/view-my-suggestion/${suggestion.id}`} // Use suggestion.id for the link
            className="text-sm font-medium text-green-600 hover:text-green-500 hover:underline"
          >
            View Details
          </Link>
            {suggestion.status === 'Pending' && (
              <Link
                to={`/edit-suggestion/${suggestion.id}`} // Link to edit page with suggestion ID
                className="text-sm font-medium text-gray-600 hover:text-gray-500 hover:underline"
              >
                Edit
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function MySuggestions() {
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [filterStatus, setFilterStatus] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [suggestions, setSuggestions] = useState([]); // State to store fetched suggestions
  const [loading, setLoading] = useState(true); // State for loading indicator
  const [error, setError] = useState(null); // State for error handling
  const [currentUser, setCurrentUser] = useState(null); // State to store authenticated user
  const [userMatricNumber, setUserMatricNumber] = useState('Loading...'); // State for user's matric number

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

  // Effect to listen for Firebase auth state changes
  useEffect(() => {
    const unsubscribeAuth = auth.onAuthStateChanged((user) => {
      setCurrentUser(user);
      setLoading(false); // Set loading to false once auth state is determined
    });

    // Cleanup auth subscription on component unmount
    return () => unsubscribeAuth();
  }, []); // Empty dependency array means this effect runs once on mount

  // Effect to fetch suggestions when currentUser changes
  useEffect(() => {
    const fetchUserDataAndSuggestions = async () => {
      if (currentUser) {
        console.log("Logged-in user UID:", currentUser.uid); // Log user UID
        setLoading(true); // Set loading to true when fetching starts
        setError(null); // Clear previous errors

        try {
          // Fetch user data (including matric number)
          const userDocRef = doc(db, 'users', currentUser.uid);
          const userDocSnap = await getDoc(userDocRef);

          if (userDocSnap.exists()) {
            const userData = userDocSnap.data();
            setUserMatricNumber(userData.matricNumber || 'N/A');
          } else {
            console.log("No user document found for UID:", currentUser.uid);
            setUserMatricNumber('N/A');
          }

          // Fetch user's suggestions
          console.log("Attempting to fetch suggestions for user ID:", currentUser.uid);

          // First, let's check if there are any suggestions in the collection at all
          const allSuggestionsQuery = query(collection(db, 'suggestions'));
          const allSuggestionsSnapshot = await getDocs(allSuggestionsQuery);
          console.log("Total suggestions in database:", allSuggestionsSnapshot.size);

          if (allSuggestionsSnapshot.size > 0) {
            console.log("Sample suggestion data:", allSuggestionsSnapshot.docs[0].data());
          }

          // Now query for this specific user's suggestions
          // Important: We're using a more reliable query that doesn't depend on the createdAt field
          // This ensures we get all suggestions even if they don't have a createdAt timestamp
          const q = query(collection(db, 'suggestions'), where('userId', '==', currentUser.uid));
          console.log("Query created with userId filter:", currentUser.uid);

          const unsubscribeSnapshot = onSnapshot(q, (querySnapshot) => {
            console.log("Number of documents received for this user:", querySnapshot.docs.length);

            if (querySnapshot.docs.length === 0) {
              console.log("No suggestions found for this user. This could be because:");
              console.log("1. The user hasn't submitted any suggestions");
              console.log("2. The userId field in the suggestions doesn't match the current user's ID");
              console.log("3. There might be permission issues with Firestore rules");
            }

            const fetchedSuggestions = querySnapshot.docs.map(doc => {
              const data = doc.data();
              console.log("Processing suggestion document:", doc.id, data);

              // Handle category if it's an object
              let categoryDisplay = 'Uncategorized';
              if (data.category) {
                if (typeof data.category === 'object' && data.category !== null) {
                  categoryDisplay = data.category.category || 'Uncategorized';
                } else {
                  categoryDisplay = data.category;
                }
              }

              // Handle createdAt timestamp
              let displayDate = 'N/A';
              let dateObj = new Date();

              if (data.createdAt) {
                try {
                  // Try to convert Firestore timestamp to Date
                  if (data.createdAt.toDate) {
                    dateObj = data.createdAt.toDate();
                    displayDate = dateObj.toLocaleDateString();
                  }
                } catch (e) {
                  console.error("Error converting timestamp:", e);
                }
              } else if (data.date) {
                // Fallback to date field if available
                displayDate = data.date;
              }

              return {
                id: doc.id,
                ...data,
                // Ensure category is properly formatted
                category: categoryDisplay,
                // Convert Firebase timestamp to Date object for sorting
                date: dateObj,
                // Calculate displayDate based on the fetched date
                displayDate: displayDate,
                // Ensure voteCount exists
                voteCount: data.voteCount || 0,
                // Ensure status exists
                status: data.status || 'Pending'
              };
            });

            // Sort suggestions by date (newest first) since we removed the orderBy from the query
            fetchedSuggestions.sort((a, b) => b.date - a.date);

            console.log("Processed suggestions for display:", fetchedSuggestions);
            setSuggestions(fetchedSuggestions);
            setLoading(false); // Set loading to false after data is fetched
          }, (err) => {
            setError('Failed to fetch suggestions.');
            setLoading(false); // Set loading to false on error
            console.error("Error fetching suggestions:", err);
          });

          // Cleanup snapshot subscription on component unmount or user change
          return () => unsubscribeSnapshot();

        } catch (error) {
          console.error("Error fetching user data or suggestions:", error);
          setError('Failed to load data.');
          setLoading(false);
          setUserMatricNumber('Error');
          setSuggestions([]); // Clear suggestions on error
        }
      } else {
        setSuggestions([]); // Clear suggestions if no user is logged in
        setLoading(false); // Set loading to false if no user
        setUserMatricNumber('N/A'); // Reset matric number
        // Handle case where user is not logged in, maybe redirect to login
      }
    };

    fetchUserDataAndSuggestions();
  }, [currentUser]); // Dependency array includes currentUser

  const statusOptions = ['All', 'Pending', 'Approved', 'Rejected'];

  const handleFilterChange = (event) => {
    setFilterStatus(event.target.value);
  };

  const handleSortChange = (event) => {
    setSortBy(event.target.value);
  };

  const filteredSuggestions = useMemo(() => {
    const filtered = suggestions.filter((suggestion) => { // Use fetched suggestions
      return filterStatus === 'All' || suggestion.status === filterStatus;
    });

    // Apply sorting
    return [...filtered].sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt);
      if (sortBy === 'oldest') return new Date(a.date || a.createdAt) - new Date(b.date || b.createdAt);
      if (sortBy === 'votes') return (b.voteCount || 0) - (a.voteCount || 0);
      return 0;
    });
  }, [suggestions, filterStatus, sortBy]); // Add suggestions to dependency array

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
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
            isMobile
              ? 'ml-0'
              : sidebarCollapsed
                ? 'ml-20'
                : 'ml-64'
            }`}>
          <div className="p-6">
            <div className="max-w-5xl p-6 mx-auto bg-white rounded-lg shadow-sm">
              <div className="mb-8">
                {/* Header with stats and actions */}
                <div className="flex flex-col justify-between pb-6 border-b border-gray-200 lg:flex-row lg:items-center">
                  <div className="mb-4 lg:mb-0">
                    <h1 className="text-2xl font-bold text-gray-900 md:text-3xl">My Suggestions</h1>
                    <p className="mt-1 text-gray-600">Track your submitted suggestions and admin responses</p>

                    <div className="flex flex-wrap gap-4 mt-3">
                      <div className="flex items-center">
                        <span className="inline-block w-3 h-3 mr-2 bg-green-500 rounded-full"></span>
                        <span className="text-sm text-gray-700">
                          <span className="font-medium">{suggestions.filter(s => s.status === 'Approved').length}</span> Approved
                        </span>
                      </div>
                      <div className="flex items-center">
                        <span className="inline-block w-3 h-3 mr-2 bg-yellow-500 rounded-full"></span>
                        <span className="text-sm text-gray-700">
                          <span className="font-medium">{suggestions.filter(s => s.status === 'Pending').length}</span> Pending
                        </span>
                      </div>
                      <div className="flex items-center">
                        <span className="inline-block w-3 h-3 mr-2 bg-red-500 rounded-full"></span>
                        <span className="text-sm text-gray-700">
                          <span className="font-medium">{suggestions.filter(s => s.status === 'Rejected').length}</span> Rejected
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col space-y-3 sm:flex-row sm:space-y-0 sm:space-x-3">
                    <div className="w-full sm:w-48">
                      <label htmlFor="sortBy" className="block text-sm font-medium text-gray-700">
                        Sort by
                      </label>
                      <select
                        id="sortBy"
                        className="block w-full px-3 py-2 mt-1 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
                        value={sortBy}
                        onChange={handleSortChange}
                      >
                        <option value="newest">Newest First</option>
                        <option value="oldest">Oldest First</option>
                        <option value="votes">Most Votes</option>
                      </select>
                    </div>

                    <div className="w-full sm:w-48">
                      <label htmlFor="filterStatus" className="block text-sm font-medium text-gray-700">
                        Filter by status
                      </label>
                      <select
                        id="filterStatus"
                        className="block w-full px-3 py-2 mt-1 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
                        value={filterStatus}
                        onChange={handleFilterChange}
                      >
                        {statusOptions.map((status) => (
                          <option key={status} value={status}>
                            {status === 'All' ? 'All Statuses' : status}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* User info bar */}
                <div className="flex flex-wrap items-center justify-between px-4 py-3 mb-6 rounded-lg bg-green-50">
                  <div className="flex items-center">
                    <svg className="w-5 h-5 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    <span className="text-sm font-medium text-gray-700">
                      Matric Number: <span className="font-semibold text-green-700">{userMatricNumber}</span> {/* Use dynamic matric number */}
                    </span>
                  </div>
                  <div className="mt-2 text-sm text-gray-600 sm:mt-0">
                    <span className="font-medium text-gray-700">{suggestions.length}</span> total suggestions {/* Use fetched suggestions */}
                    {filterStatus !== 'All' && (
                      <span className="ml-2">
                        (<span className="font-medium">{filteredSuggestions.length}</span> {filterStatus.toLowerCase()})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Loading, Error, or Suggestions List */}
              {loading ? (
                <div className="p-8 text-center">Loading suggestions...</div>
              ) : error ? (
                <div className="p-8 text-center text-red-600">{error}</div>
              ) : filteredSuggestions.length > 0 ? (
                <div className="space-y-4">
                  {filteredSuggestions.map((suggestion) => (
                    <MySuggestionCard key={suggestion.id} suggestion={suggestion} />
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center rounded-lg bg-gray-50">
                  <svg className="w-12 h-12 mx-auto text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No suggestions found</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {filterStatus === 'All'
                      ? "You haven't submitted any suggestions yet."
                      : `You don't have any ${filterStatus.toLowerCase()} suggestions.`}
                  </p>
                </div>
              )}
            </div>
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
}

export default MySuggestions;