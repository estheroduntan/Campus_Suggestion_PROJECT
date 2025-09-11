import React, { useState, useEffect } from 'react';
import Nav from '../../components/admin/Nav';
import Sidebar from '../../components/admin/SideBar';
import Footer from '../../components/Footer';
import { db, auth } from '../../firebase/firebaseConfig';
import { collection, doc, getDoc, getDocs, query, where, orderBy, limit } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {
  FaRobot,
  FaChartBar,
  FaThumbsUp,
  FaThumbsDown,
  FaSpinner,
  FaHistory,
  FaTag,
  FaSearch,
  FaFilter,
  FaExclamationTriangle
} from 'react-icons/fa';

function AICategorization() {
  const navigate = useNavigate();
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  
  // Authentication state
  const [currentUser, setCurrentUser] = useState(null);
  
  // Data states
  const [loading, setLoading] = useState(true);
  const [aiStats, setAiStats] = useState(null);
  const [recentFeedback, setRecentFeedback] = useState([]);
  const [problemCategories, setProblemCategories] = useState([]);
  const [totalSuggestions, setTotalSuggestions] = useState(0);
  const [aiCategorizedCount, setAiCategorizedCount] = useState(0);
  
  // Check authentication
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
      } else {
        navigate('/admin/login');
      }
    });
    
    return () => unsubscribe();
  }, [navigate]);
  
  // Handle window resize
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
  
  // Fetch AI categorization stats
  useEffect(() => {
    if (!currentUser) return;
    
    const fetchAiStats = async () => {
      setLoading(true);
      
      try {
        // Get AI stats
        const aiStatsRef = doc(db, 'aiStats', 'categorization');
        const aiStatsDoc = await getDoc(aiStatsRef);
        
        if (aiStatsDoc.exists()) {
          const data = aiStatsDoc.data();
          setAiStats(data);
          
          // Calculate problem categories (high error rate)
          const categories = data.categories || {};
          const problems = Object.entries(categories)
            .map(([name, stats]) => ({
              name,
              correct: stats.correct || 0,
              incorrect: stats.incorrect || 0,
              total: stats.total || 0,
              accuracy: stats.total > 0 ? (stats.correct / stats.total) * 100 : 0
            }))
            .filter(cat => cat.total >= 5) // Only consider categories with enough samples
            .sort((a, b) => a.accuracy - b.accuracy) // Sort by accuracy (ascending)
            .slice(0, 5); // Get top 5 problem categories
          
          setProblemCategories(problems);
        } else {
          setAiStats({
            categories: {},
            totalFeedback: 0,
            lastUpdated: new Date()
          });
          setProblemCategories([]);
        }
        
        // Get recent feedback
        const suggestionsRef = collection(db, 'suggestions');
        const q = query(
          suggestionsRef,
          where('aiCategorized', '==', true),
          where('aiFeedback', '!=', null),
          orderBy('aiFeedback', 'desc'),
          limit(10)
        );
        
        try {
          const snapshot = await getDocs(q);
          const feedbackItems = [];
          
          for (const docSnapshot of snapshot.docs) {
            const suggestionData = docSnapshot.data();
            
            if (suggestionData.aiFeedback && suggestionData.aiFeedback.length > 0) {
              // Get the most recent feedback
              const latestFeedback = suggestionData.aiFeedback[suggestionData.aiFeedback.length - 1];
              
              feedbackItems.push({
                id: docSnapshot.id,
                title: suggestionData.title || 'No Title',
                category: suggestionData.category || 'Uncategorized',
                feedback: latestFeedback,
                timestamp: latestFeedback.timestamp?.toDate() || new Date()
              });
            }
          }
          
          // Sort by timestamp (newest first)
          feedbackItems.sort((a, b) => b.timestamp - a.timestamp);
          setRecentFeedback(feedbackItems);
        } catch (error) {
          console.error('Error fetching feedback:', error);
          setRecentFeedback([]);
        }
        
        // Get total suggestions count
        const totalQuery = query(suggestionsRef);
        const totalSnapshot = await getDocs(totalQuery);
        setTotalSuggestions(totalSnapshot.size);
        
        // Get AI categorized count
        const aiQuery = query(suggestionsRef, where('aiCategorized', '==', true));
        const aiSnapshot = await getDocs(aiQuery);
        setAiCategorizedCount(aiSnapshot.size);
        
      } catch (error) {
        console.error('Error fetching AI stats:', error);
        toast.error('Failed to load AI categorization statistics');
      } finally {
        setLoading(false);
      }
    };
    
    fetchAiStats();
  }, [currentUser]);
  
  // Calculate overall accuracy
  const calculateOverallAccuracy = () => {
    if (!aiStats || !aiStats.categories) return 0;
    
    let totalCorrect = 0;
    let totalFeedback = 0;
    
    Object.values(aiStats.categories).forEach(category => {
      totalCorrect += category.correct || 0;
      totalFeedback += category.total || 0;
    });
    
    return totalFeedback > 0 ? (totalCorrect / totalFeedback) * 100 : 0;
  };
  
  // Format date
  const formatDate = (date) => {
    if (!date) return 'Unknown';
    
    return date.toLocaleDateString('en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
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
          {/* Page Header */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-800 flex items-center">
              <FaRobot className="mr-2 text-blue-500" />
              AI Categorization Dashboard
            </h1>
            <p className="text-gray-600 mt-1">
              Monitor and improve the AI categorization system
            </p>
          </div>
          
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <FaSpinner className="animate-spin text-blue-500 text-4xl" />
            </div>
          ) : (
            <div className="space-y-6">
              {/* Stats Overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Overall Accuracy</p>
                      <p className="text-2xl font-bold text-gray-800">
                        {calculateOverallAccuracy().toFixed(1)}%
                      </p>
                    </div>
                    <div className={`p-3 rounded-full ${
                      calculateOverallAccuracy() >= 80 ? 'bg-green-100 text-green-600' :
                      calculateOverallAccuracy() >= 60 ? 'bg-yellow-100 text-yellow-600' :
                      'bg-red-100 text-red-600'
                    }`}>
                      <FaChartBar className="text-xl" />
                    </div>
                  </div>
                  <div className="mt-2 text-xs text-gray-500">
                    Based on {aiStats?.totalFeedback || 0} feedback entries
                  </div>
                </div>
                
                <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">AI Categorized</p>
                      <p className="text-2xl font-bold text-gray-800">
                        {aiCategorizedCount}
                      </p>
                    </div>
                    <div className="p-3 rounded-full bg-blue-100 text-blue-600">
                      <FaRobot className="text-xl" />
                    </div>
                  </div>
                  <div className="mt-2 text-xs text-gray-500">
                    {totalSuggestions > 0 
                      ? `${((aiCategorizedCount / totalSuggestions) * 100).toFixed(1)}% of all suggestions`
                      : 'No suggestions in the system'}
                  </div>
                </div>
                
                <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Last Updated</p>
                      <p className="text-lg font-bold text-gray-800">
                        {aiStats?.lastUpdated 
                          ? formatDate(aiStats.lastUpdated.toDate ? aiStats.lastUpdated.toDate() : aiStats.lastUpdated)
                          : 'Never'}
                      </p>
                    </div>
                    <div className="p-3 rounded-full bg-purple-100 text-purple-600">
                      <FaHistory className="text-xl" />
                    </div>
                  </div>
                  <div className="mt-2 text-xs text-gray-500">
                    Last time feedback was provided
                  </div>
                </div>
              </div>
              
              {/* Problem Categories */}
              <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                  <FaExclamationTriangle className="mr-2 text-yellow-500" />
                  Categories Needing Improvement
                </h2>
                
                {problemCategories.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Category
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Accuracy
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Correct
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Incorrect
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Total
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {problemCategories.map((category) => (
                          <tr key={category.name} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <FaTag className="mr-2 text-blue-500" />
                                <span className="font-medium">{category.name}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                category.accuracy >= 80 ? 'bg-green-100 text-green-800' :
                                category.accuracy >= 60 ? 'bg-yellow-100 text-yellow-800' :
                                'bg-red-100 text-red-800'
                              }`}>
                                {category.accuracy.toFixed(1)}%
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              <div className="flex items-center">
                                <FaThumbsUp className="mr-1 text-green-500" />
                                {category.correct}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              <div className="flex items-center">
                                <FaThumbsDown className="mr-1 text-red-500" />
                                {category.incorrect}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {category.total}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <p>No problem categories identified yet.</p>
                    <p className="text-sm mt-2">
                      This section will populate once more feedback is collected.
                    </p>
                  </div>
                )}
              </div>
              
              {/* Recent Feedback */}
              <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                  <FaHistory className="mr-2 text-blue-500" />
                  Recent Categorization Feedback
                </h2>
                
                {recentFeedback.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Suggestion
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Category
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Feedback
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Date
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {recentFeedback.map((item) => (
                          <tr key={item.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900 truncate max-w-xs">
                                {item.title}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-500">
                                {item.category}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                item.feedback.isCorrect 
                                  ? 'bg-green-100 text-green-800' 
                                  : 'bg-red-100 text-red-800'
                              }`}>
                                {item.feedback.isCorrect 
                                  ? <FaThumbsUp className="mr-1" /> 
                                  : <FaThumbsDown className="mr-1" />
                                }
                                {item.feedback.isCorrect ? 'Correct' : 'Incorrect'}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {formatDate(item.timestamp)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              <button
                                onClick={() => navigate(`/admin/view-suggestion/${item.id}`)}
                                className="text-blue-600 hover:text-blue-900"
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <p>No feedback has been provided yet.</p>
                    <p className="text-sm mt-2">
                      Feedback will appear here as admins review AI-categorized suggestions.
                    </p>
                  </div>
                )}
              </div>
              
              {/* Tips for Improvement */}
              <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                  <FaRobot className="mr-2 text-purple-500" />
                  Tips for Improving AI Categorization
                </h2>
                
                <div className="space-y-4">
                  <div className="p-4 bg-blue-50 rounded-md">
                    <h3 className="font-medium text-blue-800 mb-2">Add More Categories</h3>
                    <p className="text-blue-700 text-sm">
                      The AI system can only categorize suggestions into categories that exist in the system.
                      Make sure you have created all relevant categories.
                    </p>
                  </div>
                  
                  <div className="p-4 bg-green-50 rounded-md">
                    <h3 className="font-medium text-green-800 mb-2">Provide Detailed Category Descriptions</h3>
                    <p className="text-green-700 text-sm">
                      When creating categories, add detailed descriptions that include relevant keywords.
                      The AI uses these descriptions to better understand each category.
                    </p>
                  </div>
                  
                  <div className="p-4 bg-purple-50 rounded-md">
                    <h3 className="font-medium text-purple-800 mb-2">Give Regular Feedback</h3>
                    <p className="text-purple-700 text-sm">
                      The more feedback you provide on AI categorizations, the better the system becomes at
                      understanding your specific categories. Review AI-categorized suggestions regularly.
                    </p>
                  </div>
                  
                  <div className="p-4 bg-yellow-50 rounded-md">
                    <h3 className="font-medium text-yellow-800 mb-2">Focus on Problem Categories</h3>
                    <p className="text-yellow-700 text-sm">
                      Pay special attention to categories with low accuracy rates. Consider renaming them
                      or improving their descriptions to make them more distinct.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          <Footer />
        </main>
      </div>
    </div>
  );
}

export default AICategorization;
