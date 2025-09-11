import React, { useState, useEffect, useMemo } from 'react';
import Nav from '../../components/admin/Nav';
import Sidebar from '../../components/admin/SideBar';
import Footer from '../../components/Footer';
import { Link, useNavigate } from 'react-router-dom';
import { db, auth } from '../../firebase/firebaseConfig';
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  doc,
  updateDoc,
  Timestamp,
  getDoc,
  getDocs
} from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Emoji mapping for each category
const categoryEmojis = {
  'Academics': '📚',
  'Transport': '🚌',
  'Welfare': '❤️',
  'Hostel': '🏠',
  'Cafeteria': '🍔',
  'default': '💡'
};

function Suggestions() {
  const navigate = useNavigate();
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortByVotes, setSortByVotes] = useState('default'); // 'default', 'highest', 'lowest'
  const [suggestions, setSuggestions] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const suggestionsPerPage = 4;

  // Authentication state
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Confirmation dialog state
  const [statusConfirmation, setStatusConfirmation] = useState({
    show: false,
    suggestionId: null,
    newStatus: null,
    title: ''
  });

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

  // Get emoji for category
  const getCategoryEmoji = (category) => {
    // Handle both string and object formats
    const categoryName = typeof category === 'object' && category !== null
      ? category.category || 'default'
      : category || 'default';

    return categoryEmojis[categoryName] || categoryEmojis['default'];
  };

  // Check authentication
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        // User is signed in
        setCurrentUser(user);

        // In a real app, you would check if the user has admin privileges here
        // For example, by checking a custom claim or a role in Firestore
        // For now, we'll assume all authenticated users can access the admin dashboard
      } else {
        // User is signed out, redirect to login
        navigate('/login');
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  // Fetch suggestions from Firestore
  useEffect(() => {
    if (!currentUser) return; // Don't fetch if not authenticated

    setLoading(true);
    setError(null);

    try {
      // Create a query to fetch all suggestions
      const suggestionsRef = collection(db, 'suggestions');
      const q = query(suggestionsRef, orderBy('createdAt', 'desc'));

      // Set up real-time listener
      const unsubscribe = onSnapshot(q, async (snapshot) => {
        const fetchedSuggestions = [];

        // Process each suggestion document
        for (const docSnapshot of snapshot.docs) {
          const suggestionData = docSnapshot.data();

          // Get user info if not anonymous
          let submittedBy = 'Anonymous';
          if (suggestionData.userId && !suggestionData.isAnonymous) {
            try {
              const userDoc = await getDoc(doc(db, 'users', suggestionData.userId));
              if (userDoc.exists()) {
                const userData = userDoc.data();
                const fullName = userData.fullName || 'Unknown';
                const matricNumber = userData.matricNumber || 'N/A';
                submittedBy = `${fullName} (${matricNumber})`;
              }
            } catch (userError) {
              console.error('Error fetching user data:', userError);
              // Continue with default submittedBy value
            }
          } else if (suggestionData.matricNumber) {
            // If matricNumber is directly stored in the suggestion
            submittedBy = suggestionData.matricNumber;
          }

          // Format date
          const createdAt = suggestionData.createdAt?.toDate() || new Date();
          const formattedDate = createdAt.toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
          });

          // Add to suggestions array
          fetchedSuggestions.push({
            id: docSnapshot.id,
            title: suggestionData.title || 'No Title',
            category: suggestionData.category || 'Uncategorized',
            votes: suggestionData.voteCount || 0,
            submittedBy: submittedBy,
            date: formattedDate,
            status: suggestionData.status || 'Pending',
            message: suggestionData.description || suggestionData.message || '',
            createdAt: createdAt, // Keep original date for sorting if needed
            aiCategorized: suggestionData.aiCategorized || false, // Flag if this was categorized by AI
            aiConfidence: suggestionData.aiConfidence || suggestionData.aiCategoryConfidence || null // AI confidence score if available
          });
        }

        setSuggestions(fetchedSuggestions);
        setLoading(false);
      }, (error) => {
        console.error('Error fetching suggestions:', error);
        setError('Failed to load suggestions. Please try again.');
        setLoading(false);
        toast.error('Failed to load suggestions');
      });

      // Clean up listener on unmount
      return () => unsubscribe();
    } catch (error) {
      console.error('Error setting up suggestions listener:', error);
      setError('Failed to connect to the database. Please try again.');
      setLoading(false);
      toast.error('Failed to connect to the database');
    }
  }, [currentUser]);

  const [allCategories, setAllCategories] = useState([]);

  // Fetch all categories from the database
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const categoriesRef = collection(db, 'categories');
        const snapshot = await getDocs(categoriesRef);
        const fetchedCategories = snapshot.docs.map(doc => doc.data().name);
        setAllCategories(fetchedCategories);
      } catch (error) {
        console.error('Error fetching categories:', error);
      }
    };

    fetchCategories();
  }, []);

  const categoryOptions = useMemo(() => {
    // Use all categories from the database instead of just those in suggestions
    return ['All Categories', ...allCategories];
  }, [allCategories]);
  const statusOptions = ['All Statuses', 'Pending', 'Approved', 'Rejected'];

  // Reset all filters
  const resetFilters = () => {
    setFilterCategory('');
    setFilterStatus('');
    setSearchQuery('');
    setSortByVotes('default');
    setCurrentPage(1);
  };

  const filteredSuggestions = useMemo(() => {
    let filtered = suggestions.filter(suggestion => {
      // Handle category matching for both string and object formats
      let categoryMatch = !filterCategory || filterCategory === 'All Categories';
      if (!categoryMatch) {
        if (typeof suggestion.category === 'object' && suggestion.category !== null) {
          categoryMatch = suggestion.category.category === filterCategory;
        } else {
          categoryMatch = suggestion.category === filterCategory;
        }
      }

      const statusMatch = !filterStatus || filterStatus === 'All Statuses' || suggestion.status === filterStatus;
      const searchMatch = !searchQuery ||
        suggestion.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        suggestion.submittedBy.toLowerCase().includes(searchQuery.toLowerCase());
      return categoryMatch && statusMatch && searchMatch;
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
  }, [suggestions, filterCategory, filterStatus, searchQuery, sortByVotes]);

  const totalPages = Math.ceil(filteredSuggestions.length / suggestionsPerPage);
  const indexOfLastSuggestion = currentPage * suggestionsPerPage;
  const indexOfFirstSuggestion = indexOfLastSuggestion - suggestionsPerPage;
  const currentSuggestions = filteredSuggestions.slice(indexOfFirstSuggestion, indexOfLastSuggestion);

  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  const handleFilterCategoryChange = (event) => {
    setFilterCategory(event.target.value);
    setCurrentPage(1);
  };

  const handleFilterStatusChange = (event) => {
    setFilterStatus(event.target.value);
    setCurrentPage(1);
  };

  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
    setCurrentPage(1);
  };

  const handleSortByVotesChange = (event) => {
    setSortByVotes(event.target.value);
    setCurrentPage(1);
  };

  // Show status change confirmation dialog
  const showStatusConfirmation = (id, newStatus, title) => {
    setStatusConfirmation({
      show: true,
      suggestionId: id,
      newStatus: newStatus,
      title: title
    });
  };

  // Cancel status change
  const cancelStatusChange = () => {
    setStatusConfirmation({
      show: false,
      suggestionId: null,
      newStatus: null,
      title: ''
    });
  };

  // Update suggestion status in Firestore
  const handleStatusChange = async () => {
    const { suggestionId, newStatus } = statusConfirmation;

    if (!suggestionId || !newStatus) {
      cancelStatusChange();
      return;
    }

    try {
      // Update status in Firestore
      const suggestionRef = doc(db, 'suggestions', suggestionId);
      await updateDoc(suggestionRef, {
        status: newStatus,
        updatedAt: Timestamp.now(),
        updatedBy: currentUser?.uid || 'admin'
      });

      // Success message
      toast.success(`Suggestion ${newStatus.toLowerCase()} successfully`);

      // Close confirmation dialog
      cancelStatusChange();

      // Note: We don't need to update the local state manually
      // because the onSnapshot listener will automatically update the UI
    } catch (error) {
      console.error('Error updating suggestion status:', error);
      toast.error('Failed to update suggestion status');
      cancelStatusChange();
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
              Are you sure you want to {statusConfirmation.newStatus === 'Approved' ? 'approve' : 'reject'} the suggestion:
              <span className="font-medium block mt-2">"{statusConfirmation.title}"</span>
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={cancelStatusChange}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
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
              >
                Confirm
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
          } p-6`}>
          <div className="p-6 bg-white rounded-lg shadow-sm">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-gray-800">🔍 Suggestions Management</h1>
              <p className="text-gray-600">Review and manage student suggestions</p>
            </div>

            {/* Filters and Search */}
            <div className="mb-8">
              <div className="flex flex-col justify-between gap-4 mb-6 sm:flex-row sm:items-center">
                <h2 className="text-xl font-semibold text-gray-800">Filters</h2>
                <div className="flex items-center space-x-3">
                  <button
                    onClick={resetFilters}
                    className="px-3 py-1.5 text-sm font-medium text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors duration-200"
                  >
                    Reset Filters
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                {/* Search Input */}
                <div className="relative">
                  <label htmlFor="search" className="block mb-1 text-sm font-medium text-gray-700">
                    Search Suggestions
                  </label>
                  <div className="relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </div>
                    <input
                      type="text"
                      id="search"
                      className="block w-full py-2 pl-10 pr-3 text-gray-900 placeholder-gray-500 transition-all duration-200 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 sm:text-sm"
                      placeholder="Type to search..."
                      value={searchQuery}
                      onChange={handleSearchChange}
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>

                {/* Category Filter */}
                <div>
                  <label htmlFor="filterCategory" className="block mb-1 text-sm font-medium text-gray-700">
                    Category
                  </label>
                  <div className="relative">
                    <select
                      id="filterCategory"
                      className="block w-full px-3 py-2 text-gray-900 transition-all duration-200 bg-white border border-gray-300 rounded-md shadow-sm appearance-none focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 sm:text-sm"
                      value={filterCategory}
                      onChange={handleFilterCategoryChange}
                    >
                      <option value="">All Categories</option>
                      {categoryOptions.map((option, index) => (
                        <option key={`${option}-${index}`} value={option}>{option}</option>
                      ))}
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* Status Filter */}
                <div>
                  <label htmlFor="filterStatus" className="block mb-1 text-sm font-medium text-gray-700">
                    Status
                  </label>
                  <div className="relative">
                    <select
                      id="filterStatus"
                      className="block w-full px-3 py-2 text-gray-900 transition-all duration-200 bg-white border border-gray-300 rounded-md shadow-sm appearance-none focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 sm:text-sm"
                      value={filterStatus}
                      onChange={handleFilterStatusChange}
                    >
                      <option value="">All Statuses</option>
                      {statusOptions.map(option => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* Vote Sorting */}
                <div>
                  <label htmlFor="sortByVotes" className="block mb-1 text-sm font-medium text-gray-700">
                    Sort by Votes
                  </label>
                  <div className="relative">
                    <select
                      id="sortByVotes"
                      className="block w-full px-3 py-2 text-gray-900 transition-all duration-200 bg-white border border-gray-300 rounded-md shadow-sm appearance-none focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 sm:text-sm"
                      value={sortByVotes}
                      onChange={handleSortByVotesChange}
                    >
                      <option value="default">Default (Newest First)</option>
                      <option value="highest">Highest Votes First</option>
                      <option value="lowest">Lowest Votes First</option>
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>

              {/* Active Filters (if any) */}
              {(filterCategory || filterStatus || searchQuery || sortByVotes !== 'default') && (
                <div className="flex flex-wrap items-center gap-2 mt-4">
                  <span className="text-sm text-gray-500">Active filters:</span>
                  {filterCategory && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      Category: {filterCategory}
                      <button
                        onClick={() => setFilterCategory('')}
                        className="ml-1.5 inline-flex items-center justify-center w-4 h-4 text-blue-400 hover:text-blue-600"
                      >
                        &times;
                      </button>
                    </span>
                  )}
                  {filterStatus && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      Status: {filterStatus}
                      <button
                        onClick={() => setFilterStatus('')}
                        className="ml-1.5 inline-flex items-center justify-center w-4 h-4 text-green-400 hover:text-green-600"
                      >
                        &times;
                      </button>
                    </span>
                  )}
                  {searchQuery && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                      Search: "{searchQuery}"
                      <button
                        onClick={() => setSearchQuery('')}
                        className="ml-1.5 inline-flex items-center justify-center w-4 h-4 text-purple-400 hover:text-purple-600"
                      >
                        &times;
                      </button>
                    </span>
                  )}
                  {sortByVotes !== 'default' && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                      Sort: {sortByVotes === 'highest' ? 'Highest Votes' : 'Lowest Votes'}
                      <button
                        onClick={() => setSortByVotes('default')}
                        className="ml-1.5 inline-flex items-center justify-center w-4 h-4 text-orange-400 hover:text-orange-600"
                      >
                        &times;
                      </button>
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Results Summary */}
            {!loading && !error && (
              <div className="mb-6 p-4 bg-gray-50 rounded-lg border">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="flex items-center text-sm text-gray-600">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h2M9 5a2 2 0 012 2v10a2 2 0 01-2 2M9 5a2 2 0 012-2h2a2 2 0 012 2M15 5a2 2 0 012 2v10a2 2 0 01-2 2h-2" />
                    </svg>
                    <span className="font-medium">{filteredSuggestions.length}</span> suggestions found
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

            {/* Suggestions Grid */}
            {loading ? (
              <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
              </div>
            ) : error ? (
              <div className="p-8 text-center rounded-lg bg-red-50 text-red-600">
                <svg className="w-12 h-12 mx-auto text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <h3 className="mt-2 text-lg font-medium">{error}</h3>
                <p className="mt-1 text-sm">Please try refreshing the page or contact support if the problem persists.</p>
              </div>
            ) : filteredSuggestions.length > 0 ? (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
                  {currentSuggestions.map(suggestion => (
                    <div key={suggestion.id} className="overflow-hidden transition-all duration-200 bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md hover:border-blue-100">
                    <div className="p-5">
                      {/* Header with category and status */}
                      <div className="flex flex-col justify-between gap-3">
                        <div className="flex items-center">
                          <span className="mr-2 text-2xl">
                            {getCategoryEmoji(suggestion.category)}
                          </span>
                          <div className="flex-1">
                            <div className="flex items-center">
                              <span className="text-sm font-medium text-gray-700">
                                {typeof suggestion.category === 'object' && suggestion.category !== null
                                  ? suggestion.category.category || 'Uncategorized'
                                  : suggestion.category || 'Uncategorized'}
                              </span>
                            </div>
                            <div className="flex items-center mt-1 text-xs text-gray-500">
                              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                              </svg>
                              {suggestion.submittedBy}
                            </div>
                          </div>
                        </div>

                        {/* Status and AI badges below user info */}
                        <div className="flex flex-wrap gap-2 mt-2">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            suggestion.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                            suggestion.status === 'Approved' ? 'bg-green-100 text-green-800' :
                            suggestion.status === 'Rejected' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {suggestion.status}
                          </span>

                          {suggestion.aiCategorized && suggestion.aiConfidence !== null && suggestion.aiConfidence !== undefined && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                              </svg>
                              AI {suggestion.aiConfidence}%
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Suggestion title */}
                      <h3 className="mt-3 text-lg font-semibold leading-snug text-gray-800">
                        "{suggestion.title}"
                      </h3>

                      {/* Date and votes */}
                      <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
                        <span className="flex items-center text-xs text-gray-500">
                          <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          {suggestion.date}
                        </span>
                        <span className={`flex items-center text-sm font-medium ${
                          sortByVotes !== 'default' ? 'text-blue-700 bg-blue-50 px-2 py-1 rounded-md' : 'text-gray-700'
                        }`}>
                          <svg className="w-4 h-4 mr-1 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z" />
                          </svg>
                          {suggestion.votes} votes
                          {sortByVotes !== 'default' && (
                            <svg className="w-3 h-3 ml-1 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={sortByVotes === 'highest' ? "M5 15l7-7 7 7" : "M19 9l-7 7-7-7"} />
                            </svg>
                          )}
                        </span>
                      </div>

                      {/* Approve/Reject buttons */}
                      <div className="flex flex-wrap gap-2 mt-4">
                        {suggestion.status !== 'Approved' && (
                          <button
                            onClick={() => showStatusConfirmation(suggestion.id, 'Approved', suggestion.title)}
                            className="inline-flex items-center justify-center flex-1 px-3 py-1.5 text-xs sm:text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-1 transition-colors duration-200 sm:flex-none"
                          >
                            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                            </svg>
                            Approve
                          </button>
                        )}
                        {suggestion.status !== 'Rejected' && (
                          <button
                            onClick={() => showStatusConfirmation(suggestion.id, 'Rejected', suggestion.title)}
                            className="inline-flex items-center justify-center flex-1 px-3 py-1.5 text-xs sm:text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-1 transition-colors duration-200 sm:flex-none"
                          >
                            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                            Reject
                          </button>
                        )}
                        <Link
                          to={`/admin/view-suggestion/${suggestion.id}`}
                          className="inline-flex items-center justify-center flex-1 px-3 py-1.5 text-xs sm:text-sm font-medium text-white bg-teal-600 rounded-md hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-1 transition-colors duration-200 sm:flex-none"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-4 h-4 mr-1">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                          View Details
                        </Link>
                      </div>
                    </div>
                  </div>
                  ))}
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between mt-6">
                  <p className="text-sm text-gray-700">
                    Showing <span className="font-medium">{indexOfFirstSuggestion + 1}</span> to{' '}
                    <span className="font-medium">{Math.min(indexOfLastSuggestion, filteredSuggestions.length)}</span> of{' '}
                    <span className="font-medium">{filteredSuggestions.length}</span> suggestions
                  </p>
                  <nav className="flex space-x-2" aria-label="Pagination">
                    <button
                      onClick={() => paginate(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center px-2 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className="sr-only">Previous</span>
                      &larr; Previous
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(number => (
                      <button
                        key={number}
                        onClick={() => paginate(number)}
                        className={`relative inline-flex items-center px-4 py-2 text-sm font-medium ${
                          currentPage === number
                            ? 'bg-blue-100 text-blue-700 border border-blue-300'
                            : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                        } rounded-md`}
                      >
                        {number}
                      </button>
                    ))}
                    <button
                      onClick={() => paginate(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="relative inline-flex items-center px-2 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className="sr-only">Next</span>
                      Next &rarr;
                    </button>
                  </nav>
                </div>
              </>
            ) : (
              <div className="p-8 text-center rounded-lg bg-gray-50">
                <svg className="w-12 h-12 mx-auto text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">No suggestions found</h3>
                <p className="mt-1 text-sm text-gray-500">
                  {searchQuery
                    ? "No suggestions match your search criteria."
                    : "No suggestions have been submitted yet."}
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

export default Suggestions;