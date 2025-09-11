import React, { useState, useEffect } from 'react';
import Nav from '../../components/admin/Nav';
import Sidebar from '../../components/admin/SideBar';
import Footer from '../../components/Footer';
import { 
  FaFilter, 
  FaCalendarAlt, 
  FaUser, 
  FaThumbsUp, 
  FaComment, 
  FaFileUpload,
  FaChevronDown,
  FaChevronUp,
  FaReply,
  FaTimes,
  FaCheck,
  FaFileAlt
} from 'react-icons/fa';

function AllActivities() {
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [filter, setFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');
  const [expandedActivity, setExpandedActivity] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile) setSidebarOpen(false);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    // Simulate API call
    setTimeout(() => {
      const mockActivities = [
        {
          id: 1,
          type: 'comment',
          user: 'John Doe',
          role: 'Student',
          avatar: 'https://randomuser.me/api/portraits/men/1.jpg',
          action: 'commented on suggestion',
          target: 'Library opening hours extension',
          date: '2023-06-15T10:30:00',
          details: 'This is a great suggestion! The library should definitely stay open later during exam periods.',
          suggestionId: 'SGG-1024'
        },
        {
          id: 2,
          type: 'upvote',
          user: 'Jane Smith',
          role: 'Lecturer',
          avatar: 'https://randomuser.me/api/portraits/women/2.jpg',
          action: 'upvoted suggestion',
          target: 'More bike racks near science building',
          date: '2023-06-14T15:45:00',
          suggestionId: 'SGG-1018'
        },
        {
          id: 3,
          type: 'suggestion',
          user: 'Alex Johnson',
          role: 'Student',
          avatar: 'https://randomuser.me/api/portraits/men/3.jpg',
          action: 'submitted new suggestion',
          target: 'Cafeteria menu updates for vegetarians',
          date: '2023-06-14T09:15:00',
          suggestionId: 'SGG-1025'
        },
        {
          id: 4,
          type: 'attachment',
          user: 'Admin Team',
          role: 'Administrator',
          avatar: 'https://randomuser.me/api/portraits/women/4.jpg',
          action: 'added attachment to suggestion',
          target: 'Study spaces renovation proposal',
          date: '2023-06-13T14:20:00',
          details: 'Floorplan.pdf - Proposed new study areas with seating arrangements',
          suggestionId: 'SGG-1015'
        },
        {
          id: 5,
          type: 'status',
          user: 'Admin Team',
          role: 'Administrator',
          avatar: 'https://randomuser.me/api/portraits/women/4.jpg',
          action: 'changed status of suggestion',
          target: 'Extend library hours',
          date: '2023-06-12T16:10:00',
          details: 'Status changed from "Pending" to "Approved"',
          suggestionId: 'SGG-1009'
        },
        {
          id: 6,
          type: 'reply',
          user: 'You',
          role: 'Admin',
          avatar: 'https://randomuser.me/api/portraits/men/5.jpg',
          action: 'replied to comment on',
          target: 'Campus WiFi improvements',
          date: '2023-06-11T11:25:00',
          details: 'The IT department is currently working on upgrading the network infrastructure across campus.',
          suggestionId: 'SGG-1012'
        }
      ];
      setActivities(mockActivities);
      setLoading(false);
    }, 800);

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const filteredActivities = activities
    .filter(activity => filter === 'all' || activity.type === filter)
    .sort((a, b) => sortOrder === 'newest' ? 
      new Date(b.date) - new Date(a.date) : 
      new Date(a.date) - new Date(b.date));

  const getActivityIcon = (type) => {
    switch (type) {
      case 'comment': return <FaComment className="text-blue-500" />;
      case 'upvote': return <FaThumbsUp className="text-green-500" />;
      case 'suggestion': return <FaFileUpload className="text-purple-500" />;
      case 'attachment': return <FaFileAlt className="text-yellow-500" />;
      case 'status': return <FaCheck className="text-indigo-500" />;
      case 'reply': return <FaReply className="text-teal-500" />;
      default: return <FaUser className="text-gray-500" />;
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getActivityTypeLabel = (type) => {
    switch (type) {
      case 'comment': return 'Comment';
      case 'upvote': return 'Upvote';
      case 'suggestion': return 'New Suggestion';
      case 'attachment': return 'Attachment';
      case 'status': return 'Status Update';
      case 'reply': return 'Admin Reply';
      default: return 'Activity';
    }
  };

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
          <div className="p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
              <h1 className="text-2xl font-bold text-gray-800 mb-4 md:mb-0">All Activities</h1>
              
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="relative">
                  <label htmlFor="filter" className="sr-only">Filter</label>
                  <div className="flex items-center">
                    <FaFilter className="text-gray-500 mr-2" />
                    <select
                      id="filter"
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                      className="pl-3 pr-8 py-2 text-sm text-gray-700 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="all">All Activities</option>
                      <option value="comment">Comments</option>
                      <option value="upvote">Upvotes</option>
                      <option value="suggestion">Suggestions</option>
                      <option value="attachment">Attachments</option>
                      <option value="status">Status Updates</option>
                      <option value="reply">Admin Replies</option>
                    </select>
                  </div>
                </div>
                
                <button
                  onClick={() => setSortOrder(sortOrder === 'newest' ? 'oldest' : 'newest')}
                  className="flex items-center px-3 py-2 text-sm text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                >
                  <FaCalendarAlt className="mr-2 text-gray-500" />
                  {sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}
                </button>
              </div>
            </div>

            {loading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
              </div>
            ) : filteredActivities.length > 0 ? (
              <div className="space-y-4">
                {filteredActivities.map((activity) => (
                  <div 
                    key={activity.id} 
                    className={`p-4 border rounded-lg transition-all ${
                      expandedActivity === activity.id ? 
                        'border-blue-300 bg-blue-50' : 
                        'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-start">
                      <div className="flex-shrink-0 mr-3">
                        <img 
                          src={activity.avatar} 
                          alt={activity.user} 
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="flex items-center">
                              <p className="font-medium text-gray-900 mr-2">{activity.user}</p>
                              <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded-full">
                                {activity.role}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 mt-1">
                              <span className="inline-flex items-center">
                                {getActivityIcon(activity.type)}
                                <span className="ml-1 font-medium text-gray-700">
                                  {getActivityTypeLabel(activity.type)}:
                                </span>
                              </span> {activity.action} "{activity.target}"
                            </p>
                          </div>
                          <p className="text-xs text-gray-500 whitespace-nowrap ml-2">
                            {formatDate(activity.date)}
                          </p>
                        </div>
                        
                        {(activity.details || activity.suggestionId) && (
                          <div className={`mt-3 ${expandedActivity === activity.id ? 'block' : 'hidden'}`}>
                            {activity.details && (
                              <p className="text-sm text-gray-600 bg-white p-3 rounded border border-gray-200 mb-2">
                                {activity.details}
                              </p>
                            )}
                            <div className="flex justify-between items-center">
                              <span className="text-xs text-gray-500">
                                Suggestion ID: {activity.suggestionId}
                              </span>
                              {/* <button 
                                className="text-xs text-blue-600 hover:text-blue-800 hover:underline"
                                onClick={() => console.log('View suggestion', activity.suggestionId)}
                              >
                                View Suggestion
                              </button>*/}
                            </div>
                          </div>
                        )}
                      </div>
                      {(activity.details || activity.suggestionId) && (
                        <button
                          onClick={() => setExpandedActivity(expandedActivity === activity.id ? null : activity.id)}
                          className="ml-2 text-gray-400 hover:text-gray-600"
                        >
                          {expandedActivity === activity.id ? <FaChevronUp /> : <FaChevronDown />}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500 rounded-lg bg-gray-50">
                <FaTimes className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No activities found</h3>
                <p className="mt-1 text-sm text-gray-500">
                  {filter === 'all' ? 
                    'There are no activities to display' : 
                    `No ${getActivityTypeLabel(filter).toLowerCase()} activities found`}
                </p>
                {filter !== 'all' && (
                  <button
                    onClick={() => setFilter('all')}
                    className="mt-4 px-4 py-2 text-sm text-white bg-blue-600 rounded-md hover:bg-blue-700"
                  >
                    Show all activities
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

export default AllActivities;