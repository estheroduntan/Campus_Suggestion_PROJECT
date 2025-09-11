// src/utils/reportDataFetcher.js
import { db } from '../firebase/firebaseConfig';
import {
  collection,
  query,
  where,
  getDocs,
  orderBy,
  Timestamp,
  getDoc,
  doc
} from 'firebase/firestore';

/**
 * Fetch suggestions data for reports
 * @param {Date} startDate - Start date for filtering
 * @param {Date} endDate - End date for filtering
 * @returns {Promise<Array>} Array of suggestion objects
 */
export const fetchSuggestionsData = async (startDate, endDate) => {
  try {
    // Convert dates to Firestore timestamps
    const startTimestamp = Timestamp.fromDate(startDate);
    const endTimestamp = Timestamp.fromDate(endDate);
    
    // Create a query to fetch suggestions within the date range
    const suggestionsRef = collection(db, 'suggestions');
    let q;
    
    try {
      q = query(
        suggestionsRef,
        where('createdAt', '>=', startTimestamp),
        where('createdAt', '<=', endTimestamp),
        orderBy('createdAt', 'desc')
      );
    } catch (error) {
      console.error('Error creating query with date filters:', error);
      // Fallback to a simpler query without date filtering
      q = query(suggestionsRef, orderBy('createdAt', 'desc'));
    }
    
    const snapshot = await getDocs(q);
    const suggestions = [];
    
    // Process each suggestion document
    for (const docSnapshot of snapshot.docs) {
      const suggestionData = docSnapshot.data();
      
      // Format date
      const createdAt = suggestionData.createdAt?.toDate() || new Date();
      const formattedDate = createdAt.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
      
      // Get user info
      let submittedBy = suggestionData.submittedBy || 'Anonymous';
      let matricNo = suggestionData.matricNumber || 'N/A';
      
      // Add to suggestions array
      suggestions.push({
        id: docSnapshot.id,
        title: suggestionData.title || 'No Title',
        category: suggestionData.category || 'Uncategorized',
        submittedBy: submittedBy,
        matricNo: matricNo,
        date: formattedDate,
        votes: suggestionData.voteCount || 0,
        status: suggestionData.status || 'Pending',
        message: suggestionData.description || suggestionData.message || '',
        createdAt: createdAt,
        aiCategorized: suggestionData.aiCategorized || false,
        aiConfidence: suggestionData.aiConfidence || suggestionData.aiCategoryConfidence || null,
        manuallyRecategorized: suggestionData.manuallyRecategorized || false
      });
    }
    
    return suggestions;
  } catch (error) {
    console.error('Error fetching suggestions data:', error);
    throw error;
  }
};

/**
 * Fetch user activities data for reports
 * @param {Date} startDate - Start date for filtering
 * @param {Date} endDate - End date for filtering
 * @returns {Promise<Array>} Array of activity objects
 */
export const fetchActivitiesData = async (startDate, endDate) => {
  try {
    // Convert dates to Firestore timestamps
    const startTimestamp = Timestamp.fromDate(startDate);
    const endTimestamp = Timestamp.fromDate(endDate);
    
    // Create a query to fetch activities within the date range
    const activitiesRef = collection(db, 'activities');
    let q;
    
    try {
      q = query(
        activitiesRef,
        where('timestamp', '>=', startTimestamp),
        where('timestamp', '<=', endTimestamp),
        orderBy('timestamp', 'desc')
      );
    } catch (error) {
      console.error('Error creating query with date filters:', error);
      // Fallback to a simpler query without date filtering
      q = query(activitiesRef, orderBy('timestamp', 'desc'));
    }
    
    const snapshot = await getDocs(q);
    const activities = [];
    
    // Process each activity document
    for (const docSnapshot of snapshot.docs) {
      const activityData = docSnapshot.data();
      
      // Format date
      const timestamp = activityData.timestamp?.toDate() || new Date();
      const formattedDate = timestamp.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      
      // Add to activities array
      activities.push({
        id: docSnapshot.id,
        user: activityData.userId || 'Anonymous',
        action: activityData.action || 'Unknown',
        target: activityData.target || 'N/A',
        date: formattedDate,
        details: activityData.details || '',
        timestamp: timestamp
      });
    }
    
    return activities;
  } catch (error) {
    console.error('Error fetching activities data:', error);
    throw error;
  }
};

/**
 * Fetch voting data for reports
 * @param {Date} startDate - Start date for filtering
 * @param {Date} endDate - End date for filtering
 * @returns {Promise<Array>} Array of voting data objects
 */
export const fetchVotingData = async (startDate, endDate) => {
  try {
    // First, fetch all suggestions
    const suggestions = await fetchSuggestionsData(startDate, endDate);
    
    // Create voting data from suggestions
    const votingData = suggestions.map(suggestion => ({
      suggestionId: suggestion.id,
      title: suggestion.title,
      totalVotes: suggestion.votes,
      upvotes: suggestion.votes, // Assuming all votes are upvotes for now
      downvotes: 0, // We don't have downvote data in the current schema
      category: suggestion.category,
      status: suggestion.status,
      createdAt: suggestion.createdAt
    }));
    
    return votingData;
  } catch (error) {
    console.error('Error fetching voting data:', error);
    throw error;
  }
};

/**
 * Fetch categories data for reports
 * @returns {Promise<Array>} Array of category objects
 */
export const fetchCategoriesData = async () => {
  try {
    // Fetch categories
    const categoriesRef = collection(db, 'categories');
    const snapshot = await getDocs(categoriesRef);
    const categories = [];
    
    // Process each category document
    for (const docSnapshot of snapshot.docs) {
      const categoryData = docSnapshot.data();
      
      // Add to categories array
      categories.push({
        id: docSnapshot.id,
        name: categoryData.name || 'Unnamed',
        description: categoryData.description || '',
        suggestionCount: categoryData.suggestionCount || 0,
        emoji: categoryData.emoji || '📝'
      });
    }
    
    // Try to fetch AI stats for categories
    try {
      const aiStatsRef = doc(db, 'aiStats', 'categorization');
      const aiStatsDoc = await getDoc(aiStatsRef);
      
      if (aiStatsDoc.exists()) {
        const aiStatsData = aiStatsDoc.data();
        const categoryStats = aiStatsData.categories || {};
        
        // Add AI accuracy to categories
        categories.forEach(category => {
          const stats = categoryStats[category.name];
          if (stats && stats.total > 0) {
            const accuracy = (stats.correct / stats.total) * 100;
            category.aiAccuracy = Math.round(accuracy);
          }
        });
      }
    } catch (error) {
      console.error('Error fetching AI stats:', error);
      // Continue without AI stats
    }
    
    return categories;
  } catch (error) {
    console.error('Error fetching categories data:', error);
    throw error;
  }
};

/**
 * Fetch data based on report type
 * @param {string} reportType - Type of report
 * @param {Date} startDate - Start date for filtering
 * @param {Date} endDate - End date for filtering
 * @returns {Promise<Array>} Array of data objects
 */
export const fetchReportData = async (reportType, startDate, endDate) => {
  switch (reportType) {
    case 'suggestions':
      return fetchSuggestionsData(startDate, endDate);
    
    case 'activities':
      return fetchActivitiesData(startDate, endDate);
    
    case 'votes':
      return fetchVotingData(startDate, endDate);
    
    case 'categories':
      return fetchCategoriesData();
    
    default:
      throw new Error(`Unknown report type: ${reportType}`);
  }
};

export default {
  fetchSuggestionsData,
  fetchActivitiesData,
  fetchVotingData,
  fetchCategoriesData,
  fetchReportData
};
