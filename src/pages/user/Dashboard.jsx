import React, { useState, useEffect, useMemo } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, Title, LineElement, CategoryScale, LinearScale, PointElement } from 'chart.js'; // Import Chart.js components
import { Doughnut, Line } from 'react-chartjs-2'; // Import Doughnut and Line chart components
import Nav from '../../components/user/Nav';
import Sidebar from '../../components/user/SideBar';
import Footer from '../../components/Footer';
import { Link } from 'react-router-dom';
import { db, auth } from '../../firebase/firebaseConfig'; // Import auth
import { collection, query, orderBy, onSnapshot, doc, getDoc, increment, arrayUnion, arrayRemove, writeBatch } from 'firebase/firestore'; // Import Firestore functions (add arrayRemove, writeBatch)
import { onAuthStateChanged } from 'firebase/auth'; // Import onAuthStateChanged

// Add custom CSS for chart responsiveness
import './dashboard.css';

// Register Chart.js components
ChartJS.register(ArcElement, Tooltip, Legend, Title, LineElement, CategoryScale, LinearScale, PointElement);

function SuggestionCard({ suggestion, user, handleVote }) {
  // Ensure suggestion.createdAt is a Date object or Firestore Timestamp
  const createdAtDate = suggestion.createdAt?.toDate ? suggestion.createdAt.toDate() : (suggestion.createdAt instanceof Date ? suggestion.createdAt : new Date());
  const upvotedBy = suggestion.upvotedBy || []; // Ensure upvotedBy is an array
  const hasVoted = user ? upvotedBy.includes(user.uid) : false; // Check if current user has voted

  return (
    <div className="overflow-hidden transition-all duration-200 bg-white border border-gray-200 rounded-xl shadow-xs hover:shadow-sm hover:border-green-200">
      <div className="p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="px-3 py-1 text-xs font-semibold tracking-wider text-green-600 uppercase bg-green-50 rounded-full">
            {typeof suggestion.category === 'object' ? (suggestion.category.category || 'Uncategorized') : (suggestion.category || 'Uncategorized')}
          </span>
          <div className="flex items-center space-x-2">
            <span className="flex items-center text-sm font-medium text-gray-600">
              <svg className="w-4 h-4 mr-1 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z" />
              </svg>
              {suggestion.voteCount || 0}
            </span>
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
              suggestion.status === 'Pending' ? 'bg-yellow-50 text-yellow-700' :
              suggestion.status === 'Approved' ? 'bg-green-50 text-green-700' :
              suggestion.status === 'Rejected' ? 'bg-red-50 text-red-700' :
              'bg-gray-50 text-gray-700'
            }`}>
              {suggestion.status || 'Unknown'}
            </span>
          </div>
        </div>

        <h3 className="mb-2 text-lg font-semibold text-gray-800 leading-snug">"{suggestion.title}"</h3>

        <div className="flex items-center justify-between mt-4 text-sm text-gray-500">
          <span className="flex items-center">
            <svg className="w-4 h-4 mr-1 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            {createdAtDate.toLocaleDateString()}
          </span>
          {/* TODO: Fetch actual comment count */}
          <span className="flex items-center">
            <svg className="w-4 h-4 mr-1 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
            {/* {suggestion.comments || 0} comments */} - comments
          </span>
        </div>

        <div className="flex flex-col mt-4 space-y-2 sm:space-x-3">
          <div className='flex flex-col gap-2 md:flex-row md:justify-center'>
            <button
              onClick={() => handleVote(suggestion.id, user?.uid, hasVoted)} // Pass hasVoted instead of upvotedBy array
              disabled={!user} // Only disable if no user is logged in
              className={`flex items-center justify-center w-full px-3 py-1.5 text-sm font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors ${
                !user
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed' // Style for logged out
                  : hasVoted
                  ? 'text-white bg-amber-600 hover:bg-amber-700 focus:ring-amber-500' // Style for unvoting (e.g., red)
                  : 'text-white bg-green-600 hover:bg-green-700 focus:ring-green-500' // Style for upvoting
              }`}
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
              </svg>
              {hasVoted ? 'Unvote' : 'Upvote'} {/* Change text based on vote status */}
            </button>
            <Link
              to={`/suggestion-comments/${suggestion.id}`}
              className="flex items-center w-full px-3 py-1.5 text-sm font-medium text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors"
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
              Comment
            </Link>
          </div>
          {/* TODO: Link to actual suggestion detail page */}
          <Link to={`/suggestion/${suggestion.id}`} className="flex items-center px-3 py-1.5 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 transition-colors">
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0zM16.5 9a9 9 0 10-9 9 9 9 0 009-9z" />
            </svg>
            View
          </Link>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ title, value, icon, color }) {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    purple: 'bg-purple-50 text-purple-600',
  };

  return (
    <div className="p-5 transition-all duration-200 bg-white border border-gray-200 rounded-xl shadow-xs hover:shadow-sm">
      <div className="flex items-center">
        <div className={`flex items-center justify-center w-12 h-12 rounded-lg ${colorClasses[color]}`}>
          <span className="text-xl">{icon}</span>
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-semibold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  );
}

function Dashboard({ unviewedCount }) {
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [sortOption, setSortOption] = useState('createdAtDesc'); // Use Firestore field names for sorting
  const [suggestions, setSuggestions] = useState([]); // State to hold fetched suggestions
  const [studentInfo, setStudentInfo] = useState({ name: 'Loading...', matricNo: 'Loading...' }); // State for dynamic matric number
  const [user, setUser] = useState(null); // State to hold the authenticated user
  const [loadingSuggestions, setLoadingSuggestions] = useState(true); // Loading state
  const [categories, setCategories] = useState(['All']); // State for categories, initialize with 'All'
// Effect to get the authenticated user
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // Effect to fetch categories from Firestore
  useEffect(() => {
    const categoriesCollectionRef = collection(db, 'categories');
    const q = query(categoriesCollectionRef, orderBy('name')); // Assuming categories have a 'name' field

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedCategories = snapshot.docs.map(doc => doc.data().name);
      setCategories(['All', ...fetchedCategories]); // Add 'All' option
    }, (error) => {
      console.error("Error fetching categories:", error);
      setCategories(['All']); // Fallback if fetch fails
    });

    return () => unsubscribe();
  }, []);


  // Effect to fetch user data from Firestore
  useEffect(() => {
    const fetchUserData = async () => {
      if (user) {
        try {
          const userDocRef = doc(db, 'users', user.uid);
          const userDocSnap = await getDoc(userDocRef);
          if (userDocSnap.exists()) {
            const userData = userDocSnap.data();
            setStudentInfo({
              name: userData.fullName || 'N/A',
              matricNo: userData.matricNumber || 'N/A',
            });
          } else {
            console.log("No such user document!");
            setStudentInfo({ name: 'User Data Not Found', matricNo: 'N/A' });
          }
        } catch (error) {
          console.error("Error fetching user data:", error);
          setStudentInfo({ name: 'Error Loading User Data', matricNumber: 'Error' });
        }
      } else {
        // Reset matric number if user logs out
        setStudentInfo({ name: 'Loading...', matricNo: 'Loading...' });
      }
    };

    fetchUserData();
  }, [user]); // Re-run when the user state changes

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
    if (!user) {
      // Don't fetch suggestions if user is not logged in
      setSuggestions([]);
      setLoadingSuggestions(false);
      return;
    }

    setLoadingSuggestions(true);
    // Create a query to fetch ALL suggestions
    const suggestionsCollectionRef = collection(db, 'suggestions');
    let suggestionsQuery;

    // Base query for all suggestions
    let baseQuery = query(suggestionsCollectionRef); // Removed the where clause

    // Apply sorting based on sortOption
    switch (sortOption) {
      case 'createdAtDesc':
        suggestionsQuery = query(baseQuery, orderBy('createdAt', 'desc'));
        break;
      case 'createdAtAsc':
        suggestionsQuery = query(baseQuery, orderBy('createdAt', 'asc'));
        break;
      case 'voteCountDesc':
        // Note: To order by voteCount, you might need a composite index
        // that includes userId and voteCount.
        suggestionsQuery = query(baseQuery, orderBy('voteCount', 'desc'));
        break;
      // Add more sorting options if needed
      default:
        suggestionsQuery = query(baseQuery, orderBy('createdAt', 'desc'));
    }


    // Set up a real-time listener
    const unsubscribe = onSnapshot(suggestionsQuery, (snapshot) => {
      const fetchedSuggestions = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setSuggestions(fetchedSuggestions);
      setLoadingSuggestions(false);
    }, (error) => {
      console.error("Error fetching suggestions:", error); // More general error message
      setLoadingSuggestions(false);
      // In a real app, you might want to set an error state here
      // setErrorFetchingSuggestions(true);
    });

    // Clean up the listener on component unmount
    return () => unsubscribe();
  }, [sortOption, user]); // Re-run effect when sortOption or user changes


  // Calculate summary data based on ALL suggestions
  const summaryData = useMemo(() => {
    // Filter suggestions based on the logged-in user for personal stats
    const userSuggestions = user ? suggestions.filter(s => s.userId === user.uid) : [];

    // Calculate total upvotes for the logged-in user's suggestions
    const totalUpvotesReceived = userSuggestions.reduce((sum, suggestion) => sum + (suggestion.voteCount || 0), 0);
    const totalComments = "-"; // Placeholder - requires efficient comment counting

    return {
      // Personal Stats
      totalSubmitted: userSuggestions.length,
      approvedAI: userSuggestions.filter(s => s.status === 'Approved').length,
      pendingReview: userSuggestions.filter(s => s.status === 'Pending').length,
      implemented: userSuggestions.filter(s => s.status === 'Implemented').length,
      rejected: userSuggestions.filter(s => s.status === 'Rejected').length,
      // Global Stats (or could be separated)
      upvotesReceived: totalUpvotesReceived, // This is total upvotes on the logged-in user's suggestions
      comments: totalComments, // Placeholder
    };
  }, [suggestions, user]); // Recalculate when suggestions or user change

  // Status chart data based on ALL suggestions
  const statusChartData = useMemo(() => {
    const statuses = {
      Pending: 0,
      Approved: 0,
      Rejected: 0,
      Implemented: 0,
      // Add other statuses if they exist
    };
    suggestions.forEach(s => {
      // Convert status to title case for consistent comparison
      const normalizedStatus = s.status
        ? s.status.charAt(0).toUpperCase() + s.status.slice(1).toLowerCase()
        : 'Unknown';
        
      if (statuses[normalizedStatus] !== undefined) {
        statuses[normalizedStatus]++;
      } else {
        console.warn(`Unknown suggestion status found: ${s.status}`);
      }
    });

    return {
      labels: Object.keys(statuses),
      datasets: [
        {
          label: '# of Suggestions',
          data: Object.values(statuses),
          backgroundColor: [
            'rgba(251, 191, 36, 0.6)', // Yellow (Pending) - Adjusted alpha
            'rgba(16, 185, 129, 0.6)', // Green (Approved) - Adjusted alpha
            'rgba(239, 68, 68, 0.6)',  // Red (Rejected) - Adjusted alpha
            'rgba(168, 85, 247, 0.6)', // Purple (Implemented) - Adjusted alpha
            // Add more colors if needed
          ],
          borderColor: [
            'rgba(251, 191, 36, 1)',
            'rgba(16, 185, 129, 1)',
            'rgba(239, 68, 68, 1)',
            'rgba(168, 85, 247, 1)',
            // Add more border colors if needed
          ],
          borderWidth: 1,
        },
      ],
    };
  }, [suggestions]); // Recalculate when suggestions change

  // Get current screen width for responsive adjustments
  const [screenWidth, setScreenWidth] = useState(window.innerWidth);

  // Update screen width on resize
  useEffect(() => {
    const handleScreenResize = () => {
      setScreenWidth(window.innerWidth);
    };

    window.addEventListener('resize', handleScreenResize);
    return () => window.removeEventListener('resize', handleScreenResize);
  }, []);

  const statusChartOptions = {
    responsive: true,
    maintainAspectRatio: true, // Changed to true for better responsiveness
    aspectRatio: screenWidth < 768 ? 1 : 2, // Adjust aspect ratio based on screen size
    plugins: {
      legend: {
        position: screenWidth < 768 ? 'bottom' : 'top', // Move legend to bottom on mobile
        labels: {
          boxWidth: screenWidth < 768 ? 12 : 20, // Smaller box for mobile
          font: {
            size: screenWidth < 768 ? 10 : 12 // Smaller font for mobile
          },
          padding: screenWidth < 768 ? 10 : 20 // Less padding for mobile
        }
      },
      title: {
        display: false, // Title is already above the chart
      },
      tooltip: {
        callbacks: {
          label: function(context) {
            let label = context.label || '';
            if (label) {
              label += ': ';
            }
            if (context.parsed !== null) {
              label += context.parsed;
            }
            // Calculate percentage
            const total = context.dataset.data.reduce((acc, value) => acc + value, 0);
            const percentage = total > 0 ? ((context.parsed / total) * 100).toFixed(1) + '%' : '0%';
            label += ` (${percentage})`;
            return label;
          }
        }
      }
    },
  };

  // Suggestions Created Over Time Chart Data
  const suggestionsOverTimeData = useMemo(() => {
    const dailyCounts = suggestions.reduce((acc, suggestion) => {
      // Ensure createdAt is a valid date
      const createdAt = suggestion.createdAt?.toDate ? suggestion.createdAt.toDate() : (suggestion.createdAt instanceof Date ? suggestion.createdAt : null);

      if (createdAt) {
        const date = createdAt.toISOString().split('T')[0]; // Get date in YYYY-MM-DD format
        acc[date] = (acc[date] || 0) + 1;
      }
      return acc;
    }, {});

    // Sort dates and prepare labels and data
    const sortedDates = Object.keys(dailyCounts).sort();
    const labels = sortedDates;
    const data = sortedDates.map(date => dailyCounts[date]);

    // Ensure at least one data point if empty, otherwise chart might error
    if (labels.length === 0) {
        const today = new Date().toISOString().split('T')[0];
        return {
            labels: [today],
            datasets: [{ label: 'Suggestions Created', data: [0], fill: false, borderColor: 'rgb(75, 192, 192)', tension: 0.1 }]
        };
    }

    return {
      labels: labels,
      datasets: [
        {
          label: 'Suggestions Created',
          data: data,
          fill: false,
          borderColor: 'rgb(75, 192, 192)',
          tension: 0.1,
        },
      ],
    };
  }, [suggestions]); // Recalculate when suggestions change

  const suggestionsOverTimeOptions = {
    responsive: true,
    maintainAspectRatio: true,
    aspectRatio: screenWidth < 768 ? 1 : 2, // Adjust aspect ratio based on screen size
    plugins: {
      legend: {
        position: screenWidth < 768 ? 'bottom' : 'top',
        labels: {
          boxWidth: screenWidth < 768 ? 12 : 20,
          font: {
            size: screenWidth < 768 ? 10 : 12
          },
          padding: screenWidth < 768 ? 10 : 20
        }
      },
      title: {
        display: false, // Title will be above the chart
      },
    },
    scales: {
      x: {
        title: {
          display: screenWidth >= 640, // Only show title on larger screens
          text: 'Date',
          font: {
            size: screenWidth < 768 ? 10 : 12
          }
        },
        ticks: {
          maxRotation: screenWidth < 768 ? 90 : 0, // Rotate labels on small screens
          minRotation: screenWidth < 768 ? 45 : 0,
          font: {
            size: screenWidth < 768 ? 8 : 10
          },
          // Limit the number of ticks on small screens
          callback: function(value, index) {
            // On small screens, show fewer labels
            if (screenWidth < 768) {
              return index % 3 === 0 ? this.getLabelForValue(value) : '';
            }
            return this.getLabelForValue(value);
          }
        }
      },
      y: {
        title: {
          display: screenWidth >= 640, // Only show title on larger screens
          text: 'Number of Suggestions',
          font: {
            size: screenWidth < 768 ? 10 : 12
          }
        },
        beginAtZero: true,
        // Ensure y-axis shows whole numbers
        ticks: {
          stepSize: 1,
          font: {
            size: screenWidth < 768 ? 8 : 10
          }
        },
      },
    },
  };

  // Placeholder for Upvotes Over Time Chart Data/Options
  // const upvotesChartData = { labels: [], datasets: [] }; // Commented out - Requires vote timestamp data
  // const upvotesChartOptions = { // Commented out
  //    responsive: true,
  //    maintainAspectRatio: false,
  //    plugins: { legend: { position: 'top' }, title: { display: false } },
     // Add other placeholder options if needed
  // }; // Also comment out the closing brace

  // --- Handlers ---
  const handleFilterChange = (event) => {
    setSelectedFilter(event.target.value);
  };

  const handleSearchChange = (event) => {
    setSearchKeyword(event.target.value);
  };

  const handleVote = async (suggestionId, userId, hasVoted) => {
    if (!userId) {
      console.error("User must be logged in to vote.");
      // Optionally show a message to the user
      return;
    }

    const suggestionRef = doc(db, 'suggestions', suggestionId);
    const batch = writeBatch(db); // Use batch for atomic update

    try {
      if (hasVoted) {
        // Unvote: Decrement voteCount and remove user from upvotedBy
        batch.update(suggestionRef, {
          voteCount: increment(-1),
          upvotedBy: arrayRemove(userId)
        });
      } else {
        // Upvote: Increment voteCount and add user to upvotedBy
        batch.update(suggestionRef, {
          voteCount: increment(1),
          upvotedBy: arrayUnion(userId)
        });
      }
      await batch.commit(); // Commit the batch update
      console.log("Vote updated successfully!");
    } catch (error) {
      console.error("Error updating vote:", error);
      // Optionally show an error message to the user
    }
  };

  // --- Filtering and Searching Logic ---
  const filteredSuggestions = useMemo(() => {
    return suggestions.filter(suggestion => {
      // Handle category matching for both string and object formats
      let matchesFilter = selectedFilter === 'All';
      if (!matchesFilter) {
        if (typeof suggestion.category === 'object' && suggestion.category !== null) {
          matchesFilter = suggestion.category.category === selectedFilter;
        } else {
          matchesFilter = suggestion.category === selectedFilter;
        }
      }

      const matchesSearch = !searchKeyword || suggestion.title.toLowerCase().includes(searchKeyword.toLowerCase());
      // Add more search criteria if needed (e.g., search description)
      // const matchesSearch = !searchKeyword ||
      //   suggestion.title.toLowerCase().includes(searchKeyword.toLowerCase()) ||
      //   (suggestion.description && suggestion.description.toLowerCase().includes(searchKeyword.toLowerCase()));

      return matchesFilter && matchesSearch;
    });
  }, [suggestions, selectedFilter, searchKeyword]);


  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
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
          }`}>
          <div className="p-4 md:p-6">
            {/* Welcome Banner and Summary Cards */}
            <div className="grid grid-cols-1 gap-6 mb-8 lg:grid-cols-3">
              <div className="p-6 rounded-xl bg-gradient-to-r from-green-600 to-green-700 shadow-sm lg:col-span-2">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                  <div>
                    <h1 className="text-2xl font-bold text-white">Welcome back, {studentInfo.name}</h1>
                    <p className="text-green-100">Matric No: {studentInfo.matricNumber}</p>
                  </div>
                  <Link to="/profile" className="px-4 py-2 mt-4 text-sm font-medium text-green-700 bg-white rounded-lg shadow-sm md:mt-0 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-white transition-colors">
                    View Profile
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 lg:grid-cols-1 lg:gap-5">
                <SummaryCard
                  title="Total Submitted"
                  value={summaryData.totalSubmitted}
                  icon="📝"
                  color="green"
                />
                <SummaryCard
                  title="Approved"
                  value={summaryData.approvedAI}
                  icon="✅"
                  color="green"
                />
              </div>
            </div>

            {/* Second Row of Summary Cards */}
            <div className="grid grid-cols-2 gap-4 mb-8 lg:grid-cols-4">
              <SummaryCard
                title="Pending Review"
                value={summaryData.pendingReview}
                icon="⏳"
                color="yellow"
              />
              <SummaryCard
                title="Implemented"
                value={summaryData.implemented}
                icon="✨"
                color="purple"
              />
              {/* TODO: Calculate actual comments received */}
              <SummaryCard
                title="Upvotes Received"
                value={summaryData.upvotesReceived} // Display calculated upvotes
                icon="👍"
                color="blue"
              />
              <SummaryCard
                title="Comments"
                value={summaryData.comments} // Display placeholder or calculated comments
                icon="💬"
                color="blue"
              />
            </div>

            {/* Suggestions Created Over Time Chart */}
            <div className="p-6 mb-8 bg-white border border-gray-200 rounded-xl shadow-xs chart-wrapper">
              <h2 className="text-lg md:text-xl lg:text-2xl font-bold text-gray-800 mb-4 chart-title">Suggestions Created Over Time</h2>
              <div className="w-full h-[250px] sm:h-[300px] md:h-[350px] lg:h-[400px] chart-container">
                {loadingSuggestions ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-green-500"></div>
                  </div>
                ) : suggestions.length === 0 ? (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-gray-500">No suggestions data available</p>
                  </div>
                ) : (
                  <Line
                    data={suggestionsOverTimeData}
                    options={suggestionsOverTimeOptions}
                    className="responsive-chart"
                  />
                )}
              </div>
            </div>

            {/* Suggestions Status Breakdown Chart */}
            <div className="p-6 mb-8 bg-white border border-gray-200 rounded-xl shadow-xs chart-wrapper">
              <h2 className="text-lg md:text-xl lg:text-2xl font-bold text-gray-800 mb-4 chart-title">Suggestions Status Breakdown</h2>
              <div className="w-full h-[250px] sm:h-[300px] md:h-[350px] doughnut-container">
                {loadingSuggestions ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-green-500"></div>
                  </div>
                ) : suggestions.length === 0 ? (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-gray-500">No suggestions data available</p>
                  </div>
                ) : (
                  <Doughnut
                    data={statusChartData}
                    options={statusChartOptions}
                    className="responsive-chart"
                  />
                )}
              </div>
            </div>

            {/* Browse Suggestions Section */}
            <div className="p-6 mb-8 bg-white border border-gray-200 rounded-xl shadow-xs">
              <div className="flex items-center mb-6">
                <svg className="w-6 h-6 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <h2 className="text-2xl font-bold text-gray-800">Browse Suggestions</h2>
              </div>

              <div className="grid grid-cols-1 gap-6 mb-6 md:grid-cols-2">
                {/* Search Input */}
                <div>
                  <label htmlFor="searchKeyword" className="block mb-2 text-sm font-medium text-gray-700">
                    Search Suggestions
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </div>
                    <input
                      type="text"
                      id="searchKeyword"
                      className="w-full py-2 pl-10 pr-4 text-sm text-gray-700 placeholder-gray-400 border border-gray-300 rounded-lg bg-gray-50 focus:ring-green-500 focus:border-green-500"
                      placeholder="Search by keyword..."
                      value={searchKeyword}
                      onChange={handleSearchChange}
                    />
                    {searchKeyword && (
                      <button
                        onClick={() => setSearchKeyword('')}
                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>

                {/* Filter by Category */}
                <div>
                  <label htmlFor="categoryFilter" className="block mb-2 text-sm font-medium text-gray-700">
                    Filter by Category
                  </label>
                  <select
                    id="categoryFilter"
                    className="w-full px-3 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg bg-gray-50 focus:ring-green-500 focus:border-green-500"
                    value={selectedFilter}
                    onChange={handleFilterChange}
                  >
                    {categories.map((category, index) => ( // Use fetched categories with index in key
                      <option key={`${category}-${index}`} value={category}>{category}</option>
                    ))}
                  </select>
                </div>

                {/* Sort By */}
                <div>
                  <label htmlFor="sortOption" className="block mb-2 text-sm font-medium text-gray-700">
                    Sort By
                  </label>
                  <select
                    id="sortOption"
                    className="w-full px-3 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg bg-gray-50 focus:ring-green-500 focus:border-green-500"
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value)}
                  >
                    <option value="createdAtDesc">Newest First</option>
                    <option value="createdAtAsc">Oldest First</option>
                    <option value="voteCountDesc">Most Upvotes</option>
                    {/* Add more sorting options if needed */}
                  </select>
                </div>
              </div>

              {/* Suggestions List */}
              {loadingSuggestions ? (
                <div className="text-center text-gray-500">Loading suggestions...</div>
              ) : filteredSuggestions.length === 0 ? (
                <div className="text-center text-gray-500">No suggestions found matching your criteria.</div>
              ) : (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-1 lg:grid-cols-2">
                  {filteredSuggestions.map((suggestion) => (
                    <SuggestionCard key={suggestion.id} suggestion={suggestion} user={user} handleVote={handleVote} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
      <Footer />
    </div>
  );
}

export default Dashboard;
