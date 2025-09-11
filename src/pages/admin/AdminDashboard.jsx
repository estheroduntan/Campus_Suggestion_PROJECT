import React, { useState, useEffect } from 'react';
import Nav from '../../components/admin/Nav';
import Sidebar from '../../components/admin/SideBar';
import Footer from '../../components/Footer';
import CategoryFeedbackStats from '../../components/admin/CategoryFeedbackStats';
import { Link, useNavigate } from 'react-router-dom';
import { db, auth } from '../../firebase/firebaseConfig';
import {
  collection,
  query,
  where,
  getDocs,
  orderBy,
  limit,
  Timestamp,
  getCountFromServer
} from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { Line, Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Register Chart.js components
ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

function AdminDashboard() {
    const navigate = useNavigate();
    const [isMobile, setIsMobile] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    // User state
    const [adminName, setAdminName] = useState('Admin');
    const [loading, setLoading] = useState(true);

    // Dashboard data states
    const [metrics, setMetrics] = useState([
        { label: 'Total Suggestions', count: 0, icon: '📥', bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-100' },
        { label: 'Approved', count: 0, icon: '✅', bg: 'bg-green-50', text: 'text-green-600', border: 'border-green-100' },
        { label: 'Pending Review', count: 0, icon: '🕒', bg: 'bg-yellow-50', text: 'text-yellow-600', border: 'border-yellow-100' },
        { label: 'Rejected', count: 0, icon: '❌', bg: 'bg-red-50', text: 'text-red-600', border: 'border-red-100' },
    ]);
    const [recentActivities, setRecentActivities] = useState([]);
    const [timeRange, setTimeRange] = useState('7days');
    const [chartData, setChartData] = useState(null);
    const [pieData, setPieData] = useState(null);
    const [systemStatus, setSystemStatus] = useState([
        { label: 'Suggestions Database', status: 'Checking...', statusColor: 'text-gray-600', bg: 'bg-gray-50' },
        { label: 'User Authentication', status: 'Checking...', statusColor: 'text-gray-600', bg: 'bg-gray-50' },
        { label: 'Storage', status: 'Checking...', statusColor: 'text-gray-600', bg: 'bg-gray-50' },
    ]);

    // Check authentication and admin status
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user) {
                // User is signed in
                setAdminName(user.displayName || 'Admin');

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

    // Fetch suggestion metrics
    useEffect(() => {
        const fetchMetrics = async () => {
            try {
                // Get total suggestions count
                const suggestionsRef = collection(db, 'suggestions');
                const totalSnapshot = await getCountFromServer(suggestionsRef);
                const totalCount = totalSnapshot.data().count;

                // Get approved suggestions count
                const approvedQuery = query(suggestionsRef, where('status', '==', 'Approved'));
                const approvedSnapshot = await getCountFromServer(approvedQuery);
                const approvedCount = approvedSnapshot.data().count;

                // Get pending suggestions count
                const pendingQuery = query(suggestionsRef, where('status', '==', 'Pending'));
                const pendingSnapshot = await getCountFromServer(pendingQuery);
                const pendingCount = pendingSnapshot.data().count;

                // Get rejected suggestions count
                const rejectedQuery = query(suggestionsRef, where('status', '==', 'Rejected'));
                const rejectedSnapshot = await getCountFromServer(rejectedQuery);
                const rejectedCount = rejectedSnapshot.data().count;

                // Update metrics state
                setMetrics([
                    { label: 'Total Suggestions', count: totalCount, icon: '📥', bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-100' },
                    { label: 'Approved', count: approvedCount, icon: '✅', bg: 'bg-green-50', text: 'text-green-600', border: 'border-green-100' },
                    { label: 'Pending Review', count: pendingCount, icon: '🕒', bg: 'bg-yellow-50', text: 'text-yellow-600', border: 'border-yellow-100' },
                    { label: 'Rejected', count: rejectedCount, icon: '❌', bg: 'bg-red-50', text: 'text-red-600', border: 'border-red-100' },
                ]);

                // Update system status
                setSystemStatus(prev => [
                    { ...prev[0], status: 'Online', statusColor: 'text-green-600', bg: 'bg-green-50' },
                    { ...prev[1], status: 'Online', statusColor: 'text-green-600', bg: 'bg-green-50' },
                    { ...prev[2], status: `${Math.round((totalCount / 1000) * 100)}% used`, statusColor: 'text-blue-600', bg: 'bg-blue-50' },
                ]);

                setLoading(false);
            } catch (error) {
                console.error('Error fetching metrics:', error);
                toast.error('Failed to load dashboard metrics');
                setLoading(false);
            }
        };

        fetchMetrics();
    }, []);

    // Fetch recent activities
    useEffect(() => {
        const fetchRecentActivities = async () => {
            try {
                // Get recent suggestions (created or updated)
                const suggestionsRef = collection(db, 'suggestions');
                const recentSuggestionsQuery = query(
                    suggestionsRef,
                    orderBy('createdAt', 'desc'),
                    limit(10)
                );

                const snapshot = await getDocs(recentSuggestionsQuery);
                const activities = snapshot.docs.map(doc => {
                    const data = doc.data();
                    const createdAt = data.createdAt?.toDate() || new Date();
                    const timeAgo = getTimeAgo(createdAt);

                    return {
                        id: doc.id,
                        type: data.status === 'Approved' ? 'approved' :
                              data.status === 'Rejected' ? 'rejected' : 'new',
                        user: data.matricNumber || 'Anonymous',
                        time: timeAgo,
                        title: data.title
                    };
                });

                setRecentActivities(activities);
            } catch (error) {
                console.error('Error fetching recent activities:', error);
                // Keep the default activities if there's an error
            }
        };

        fetchRecentActivities();
    }, []);

    // Fetch chart data based on time range
    useEffect(() => {
        const fetchChartData = async () => {
            try {
                // Calculate date range based on selected time range
                const now = new Date();
                let startDate;

                switch(timeRange) {
                    case '7days':
                        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                        break;
                    case '30days':
                        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                        break;
                    case '90days':
                        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
                        break;
                    default:
                        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                }

                // Convert to Firestore timestamp
                const startTimestamp = Timestamp.fromDate(startDate);

                // Get suggestions within date range
                const suggestionsRef = collection(db, 'suggestions');
                const dateRangeQuery = query(
                    suggestionsRef,
                    where('createdAt', '>=', startTimestamp),
                    orderBy('createdAt', 'asc')
                );

                const snapshot = await getDocs(dateRangeQuery);

                // Group suggestions by date
                const suggestionsByDate = {};
                const statusCounts = {
                    'Approved': 0,
                    'Pending': 0,
                    'Rejected': 0,
                    'Implemented': 0
                };

                snapshot.docs.forEach(doc => {
                    const data = doc.data();
                    const date = data.createdAt?.toDate() || new Date();
                    const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD

                    // Count for line chart
                    if (!suggestionsByDate[dateStr]) {
                        suggestionsByDate[dateStr] = 0;
                    }
                    suggestionsByDate[dateStr]++;

                    // Count for pie chart
                    const status = data.status || 'Pending';
                    statusCounts[status] = (statusCounts[status] || 0) + 1;
                });

                // Create date labels for chart (fill in missing dates)
                const dateLabels = [];
                const dateCounts = [];

                let currentDate = new Date(startDate);
                while (currentDate <= now) {
                    const dateStr = currentDate.toISOString().split('T')[0];
                    dateLabels.push(formatDate(dateStr));
                    dateCounts.push(suggestionsByDate[dateStr] || 0);

                    // Move to next day
                    currentDate.setDate(currentDate.getDate() + 1);
                }

                // Create line chart data
                setChartData({
                    labels: dateLabels,
                    datasets: [
                        {
                            label: 'New Suggestions',
                            data: dateCounts,
                            borderColor: 'rgb(59, 130, 246)',
                            backgroundColor: 'rgba(59, 130, 246, 0.1)',
                            tension: 0.3,
                            fill: true
                        }
                    ]
                });

                // Create pie chart data
                setPieData({
                    labels: Object.keys(statusCounts),
                    datasets: [
                        {
                            data: Object.values(statusCounts),
                            backgroundColor: [
                                'rgba(34, 197, 94, 0.7)',  // Approved - green
                                'rgba(234, 179, 8, 0.7)',  // Pending - yellow
                                'rgba(239, 68, 68, 0.7)',  // Rejected - red
                                'rgba(79, 70, 229, 0.7)'   // Implemented - indigo
                            ],
                            borderColor: [
                                'rgb(34, 197, 94)',
                                'rgb(234, 179, 8)',
                                'rgb(239, 68, 68)',
                                'rgb(79, 70, 229)'
                            ],
                            borderWidth: 1
                        }
                    ]
                });

            } catch (error) {
                console.error('Error fetching chart data:', error);
                toast.error('Failed to load chart data');
            }
        };

        fetchChartData();
    }, [timeRange]);

    // Helper function to format date
    const formatDate = (dateStr) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    // Helper function to calculate time ago
    const getTimeAgo = (date) => {
        const seconds = Math.floor((new Date() - date) / 1000);

        let interval = Math.floor(seconds / 31536000);
        if (interval >= 1) {
            return interval === 1 ? '1 year ago' : `${interval} years ago`;
        }

        interval = Math.floor(seconds / 2592000);
        if (interval >= 1) {
            return interval === 1 ? '1 month ago' : `${interval} months ago`;
        }

        interval = Math.floor(seconds / 86400);
        if (interval >= 1) {
            return interval === 1 ? '1 day ago' : `${interval} days ago`;
        }

        interval = Math.floor(seconds / 3600);
        if (interval >= 1) {
            return interval === 1 ? '1 hour ago' : `${interval} hours ago`;
        }

        interval = Math.floor(seconds / 60);
        if (interval >= 1) {
            return interval === 1 ? '1 minute ago' : `${interval} minutes ago`;
        }

        return seconds < 10 ? 'just now' : `${seconds} seconds ago`;
    };

    // Handle time range change
    const handleTimeRangeChange = (e) => {
        setTimeRange(e.target.value);
    };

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
                }`}>
                    <div className="p-4 md:p-6 space-y-6">
                        {/* Greeting */}
                        <div className="p-4 md:p-6 bg-white rounded-xl border border-gray-100 shadow-xs">
                            <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                                <div>
                                    <h1 className="text-xl md:text-2xl font-bold text-gray-800">
                                        {loading ? 'Loading...' : `Welcome back, ${adminName}`}
                                    </h1>
                                    <p className="text-gray-600 mt-1">Here's what's happening with your platform today</p>
                                </div>
                                <div className="mt-3 md:mt-0">
                                    <Link to="/admin/generate-report" className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors flex items-center">
                                        <span className="mr-2">📊</span> Generate Report
                                    </Link>
                                </div>
                            </div>
                        </div>

                        {/* Metric Cards */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {metrics.map((metric, index) => (
                                <div key={index} className={`p-4 md:p-5 rounded-xl border ${metric.border} ${metric.bg} shadow-xs transition-all hover:shadow-sm`}>
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-gray-500">{metric.label}</p>
                                            <p className="mt-1 text-2xl font-semibold text-gray-900">{metric.count}</p>
                                        </div>
                                        <span className={`text-2xl p-3 rounded-lg ${metric.bg} ${metric.text}`}>
                                            {metric.icon}
                                        </span>
                                    </div>
                                    <div className="mt-3">
                                        <div className="h-1 w-full bg-gray-200 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full ${metric.text.replace('text-', 'bg-')}`}
                                                style={{ width: `${Math.min(100, (metric.count / 237) * 100)}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Analytics Charts */}
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                            <div className="p-4 md:p-6 bg-white rounded-xl border border-gray-100 shadow-xs">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4">
                                    <h2 className="text-lg font-semibold text-gray-800 flex items-center">
                                        <span className="mr-2">📈</span> Suggestions Over Time
                                    </h2>
                                    <select
                                        className="mt-2 sm:mt-0 px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                                        value={timeRange}
                                        onChange={handleTimeRangeChange}
                                    >
                                        <option value="7days">Last 7 days</option>
                                        <option value="30days">Last 30 days</option>
                                        <option value="90days">Last 90 days</option>
                                    </select>
                                </div>
                                <div className="h-64 p-4 rounded-lg bg-gray-50 border border-gray-100">
                                    {loading || !chartData ? (
                                        <div className="flex items-center justify-center h-full">
                                            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-green-500"></div>
                                        </div>
                                    ) : chartData.datasets[0].data.every(val => val === 0) ? (
                                        <div className="flex items-center justify-center h-full">
                                            <p className="text-gray-500">No data available for this time period</p>
                                        </div>
                                    ) : (
                                        <Line
                                            data={chartData}
                                            options={{
                                                responsive: true,
                                                maintainAspectRatio: false,
                                                plugins: {
                                                    legend: {
                                                        display: false
                                                    },
                                                    tooltip: {
                                                        mode: 'index',
                                                        intersect: false,
                                                    }
                                                },
                                                scales: {
                                                    y: {
                                                        beginAtZero: true,
                                                        ticks: {
                                                            precision: 0
                                                        }
                                                    }
                                                }
                                            }}
                                        />
                                    )}
                                </div>
                            </div>

                            <div className="p-4 md:p-6 bg-white rounded-xl border border-gray-100 shadow-xs">
                                <h2 className="mb-4 text-lg font-semibold text-gray-800 flex items-center">
                                    <span className="mr-2">📊</span> Status Breakdown
                                </h2>
                                <div className="h-64 p-4 rounded-lg bg-gray-50 border border-gray-100">
                                    {loading || !pieData ? (
                                        <div className="flex items-center justify-center h-full">
                                            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-green-500"></div>
                                        </div>
                                    ) : pieData.datasets[0].data.every(val => val === 0) ? (
                                        <div className="flex items-center justify-center h-full">
                                            <p className="text-gray-500">No data available</p>
                                        </div>
                                    ) : (
                                        <Pie
                                            data={pieData}
                                            options={{
                                                responsive: true,
                                                maintainAspectRatio: false,
                                                plugins: {
                                                    legend: {
                                                        position: 'bottom'
                                                    }
                                                }
                                            }}
                                        />
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* AI Categorization Feedback */}
                        <div className="mb-6">
                            <CategoryFeedbackStats />
                        </div>

                        {/* Recent Activities and Quick Actions */}
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                            <div className="lg:col-span-2 p-4 md:p-6 bg-white rounded-xl border border-gray-100 shadow-xs">
                                <h2 className="mb-4 text-lg font-semibold text-gray-800 flex items-center">
                                    <span className="mr-2">🔔</span> Recent Activities
                                </h2>
                                {loading ? (
                                    <div className="flex items-center justify-center h-48">
                                        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-green-500"></div>
                                    </div>
                                ) : recentActivities.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center h-48 text-gray-500">
                                        <span className="text-3xl mb-2">📭</span>
                                        <p>No recent activities</p>
                                    </div>
                                ) : (
                                    <ul className="space-y-3">
                                        {recentActivities.map((activity, index) => (
                                            <li key={activity.id || index} className="flex items-start p-3 rounded-lg hover:bg-gray-50 transition-colors">
                                                <span className={`mt-1 mr-3 text-xl ${
                                                    activity.type === 'approved' ? 'text-green-500' :
                                                    activity.type === 'new' ? 'text-blue-500' :
                                                    activity.type === 'rejected' ? 'text-red-500' :
                                                    'text-gray-500'
                                                }`}>
                                                    {activity.type === 'approved' && '✅'}
                                                    {activity.type === 'new' && '🆕'}
                                                    {activity.type === 'rejected' && '❌'}
                                                    {activity.type === 'updated' && '✏️'}
                                                </span>
                                                <div className="flex-1">
                                                    <p className="text-sm font-medium text-gray-800">
                                                        {activity.type === 'approved' && `Suggestion by ${activity.user} approved`}
                                                        {activity.type === 'new' && `New suggestion "${activity.title}" submitted by ${activity.user}`}
                                                        {activity.type === 'rejected' && `Suggestion by ${activity.user} rejected`}
                                                        {activity.type === 'updated' && `${activity.user} updated suggestion categories`}
                                                    </p>
                                                    <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
                                                </div>
                                                <Link to={`/admin/view-suggestion/${activity.id}`} className="text-gray-400 hover:text-gray-600">
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                    </svg>
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                {/* <Link to="/admin/all-activities" className="mt-4 w-full py-2 text-sm font-medium text-gray-600 hover:text-gray-800 transition-colors flex items-center justify-center">
                                    View All Activities
                                    <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                                    </svg>
                                </Link>*/}
                            </div>

                            {/* Quick Actions and System Status */}
                            <div className="space-y-6">
                                <div className="p-4 md:p-6 bg-white rounded-xl border border-gray-100 shadow-xs">
                                    <h3 className="mb-4 text-lg font-semibold text-gray-800 flex items-center">
                                        <span className="mr-2">⚡</span> Quick Actions
                                    </h3>
                                    <div className="space-y-2">
                                        <Link to="/admin/pending-suggestion" className="flex items-center w-full px-4 py-3 text-sm font-medium text-left text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                                            <span className="mr-3 p-2 rounded-lg bg-blue-50 text-blue-600">📋</span>
                                            <span>Review Pending Suggestions</span>
                                        </Link>
                                        <Link to="/admin/generate-report" className="flex items-center w-full px-4 py-3 text-sm font-medium text-left text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                                            <span className="mr-3 p-2 rounded-lg bg-green-50 text-green-600">📊</span>
                                            <span>Generate Monthly Report</span>
                                        </Link>
                                        <Link to="/admin/announcement" className="flex items-center w-full px-4 py-3 text-sm font-medium text-left text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                                            <span className="mr-3 p-2 rounded-lg bg-purple-50 text-purple-600">📧</span>
                                            <span>Send Announcement</span>
                                        </Link>
                                    </div>
                                </div>

                                <div className="p-4 md:p-6 bg-white rounded-xl border border-gray-100 shadow-xs">
                                    <h3 className="mb-4 text-lg font-semibold text-gray-800 flex items-center">
                                        <span className="mr-2">🖥️</span> System Status
                                    </h3>
                                    <div className="space-y-3">
                                        {loading ? (
                                            <div className="flex items-center justify-center h-24">
                                                <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-green-500"></div>
                                            </div>
                                        ) : (
                                            systemStatus.map((status, index) => (
                                                <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-gray-50">
                                                    <span className="text-sm font-medium text-gray-700">{status.label}</span>
                                                    <span className={`px-3 py-1 text-xs font-medium rounded-full ${status.bg} ${status.statusColor}`}>
                                                        {status.status}
                                                    </span>
                                                </div>
                                            ))
                                        )}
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

export default AdminDashboard;