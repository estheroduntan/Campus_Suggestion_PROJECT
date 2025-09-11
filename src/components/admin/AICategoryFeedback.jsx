import React, { useState, useEffect } from 'react';
import { doc, updateDoc, arrayUnion, getDoc, collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '../../firebase/firebaseConfig';
import { FaRobot, FaThumbsUp, FaThumbsDown, FaInfoCircle, FaEdit, FaSave, FaTimes } from 'react-icons/fa';
import { toast } from 'react-toastify';

/**
 * Component for providing feedback on AI categorization
 * This helps improve the AI categorization system over time
 */
const AICategoryFeedback = ({ suggestionId, category, aiCategorized = false }) => {
  const [showFeedback, setShowFeedback] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState(false);
  const [feedbackHistory, setFeedbackHistory] = useState([]);

  // New state variables for category editing
  const [isEditingCategory, setIsEditingCategory] = useState(false);
  const [availableCategories, setAvailableCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [loadingCategories, setLoadingCategories] = useState(false);

  // Fetch existing feedback for this suggestion
  useEffect(() => {
    const fetchFeedbackHistory = async () => {
      if (!suggestionId) return;

      try {
        const suggestionRef = doc(db, 'suggestions', suggestionId);
        const suggestionDoc = await getDoc(suggestionRef);

        if (suggestionDoc.exists()) {
          const data = suggestionDoc.data();
          if (data.aiFeedback && Array.isArray(data.aiFeedback)) {
            setFeedbackHistory(data.aiFeedback);
            // Check if feedback was already given
            setFeedbackGiven(data.aiFeedback.length > 0);
          }
        }
      } catch (error) {
        console.error('Error fetching feedback history:', error);
      }
    };

    fetchFeedbackHistory();
  }, [suggestionId]);

  // Fetch available categories from Firestore
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoadingCategories(true);
        const categoriesRef = collection(db, 'categories');
        const q = query(categoriesRef, orderBy('name'));
        const querySnapshot = await getDocs(q);

        const fetchedCategories = [];
        querySnapshot.forEach((doc) => {
          const categoryData = doc.data();
          fetchedCategories.push({
            id: doc.id,
            name: categoryData.name,
            description: categoryData.description || '',
            emoji: categoryData.emoji || '📝'
          });
        });

        if (fetchedCategories.length === 0) {
          // Fallback to default categories if none are found in Firestore
          fetchedCategories.push(
            { id: 'academics', name: 'Academics', emoji: '📚' },
            { id: 'facilities', name: 'Facilities', emoji: '🏢' },
            { id: 'welfare', name: 'Welfare', emoji: '❤️' },
            { id: 'campus-life', name: 'Campus Life', emoji: '🎭' },
            { id: 'cafeteria', name: 'Cafeteria', emoji: '🍔' },
            { id: 'others', name: 'Others', emoji: '📝' }
          );
        }

        setAvailableCategories(fetchedCategories);

        // Set the initial selected category to match the current one
        const categoryValue = typeof category === 'object' ? (category.category || 'Unknown') : category;
        setSelectedCategory(categoryValue);
      } catch (error) {
        console.error('Error fetching categories:', error);
        // Fallback to default categories
        setAvailableCategories([
          { id: 'academics', name: 'Academics', emoji: '📚' },
          { id: 'facilities', name: 'Facilities', emoji: '🏢' },
          { id: 'welfare', name: 'Welfare', emoji: '❤️' },
          { id: 'campus-life', name: 'Campus Life', emoji: '🎭' },
          { id: 'cafeteria', name: 'Cafeteria', emoji: '🍔' },
          { id: 'others', name: 'Others', emoji: '📝' }
        ]);
        setSelectedCategory(typeof category === 'object' ? (category.category || 'Unknown') : category);
      } finally {
        setLoadingCategories(false);
      }
    };

    // Only fetch categories if we're editing
    if (isEditingCategory) {
      fetchCategories();
    }
  }, [isEditingCategory, category]);

  // Only show for AI categorized suggestions
  if (!aiCategorized) {
    return null;
  }

  const handleFeedback = async (isCorrect) => {
    if (loading || feedbackGiven) return;

    setLoading(true);

    try {
      const suggestionRef = doc(db, 'suggestions', suggestionId);

      // Add feedback to the suggestion document
      const categoryValue = typeof category === 'object' ? (category.category || 'Unknown') : category;
      await updateDoc(suggestionRef, {
        aiFeedback: arrayUnion({
          timestamp: new Date(),
          category: categoryValue,
          isCorrect,
          adminId: 'admin' // In a real app, use the actual admin ID
        })
      });

      // Also update a global AI feedback collection to improve the system
      try {
        const aiStatsRef = doc(db, 'aiStats', 'categorization');
        const aiStatsDoc = await getDoc(aiStatsRef);

        if (aiStatsDoc.exists()) {
          const data = aiStatsDoc.data();
          const categoryStats = data.categories || {};

          // Get the category value, handling both string and object cases
          const categoryValue = typeof category === 'object' ? (category.category || 'Unknown') : category;

          // Update stats for this category
          const currentCategoryStats = categoryStats[categoryValue] || { correct: 0, incorrect: 0, total: 0 };

          await updateDoc(aiStatsRef, {
            [`categories.${categoryValue}.correct`]: isCorrect
              ? (currentCategoryStats.correct + 1)
              : currentCategoryStats.correct,
            [`categories.${categoryValue}.incorrect`]: !isCorrect
              ? (currentCategoryStats.incorrect + 1)
              : currentCategoryStats.incorrect,
            [`categories.${categoryValue}.total`]: currentCategoryStats.total + 1,
            totalFeedback: (data.totalFeedback || 0) + 1
          });
        } else {
          // Create the document if it doesn't exist
          const categoryValue = typeof category === 'object' ? (category.category || 'Unknown') : category;
          const newStats = {
            categories: {
              [categoryValue]: {
                correct: isCorrect ? 1 : 0,
                incorrect: isCorrect ? 0 : 1,
                total: 1
              }
            },
            totalFeedback: 1,
            lastUpdated: new Date()
          };

          // Use setDoc instead of updateDoc for creating a new document
          const { setDoc } = await import('firebase/firestore');
          await setDoc(aiStatsRef, newStats);
        }
      } catch (statsError) {
        console.error('Error updating AI stats:', statsError);
        // Continue even if stats update fails
      }

      setFeedbackGiven(true);
      toast.success('Thank you for your feedback!');

      // Add to local state
      // Reuse the categoryValue variable from above
      setFeedbackHistory([
        ...feedbackHistory,
        {
          timestamp: new Date(),
          category: categoryValue,
          isCorrect,
          adminId: 'admin'
        }
      ]);

      // If feedback is negative, show the category editing interface
      if (!isCorrect) {
        setIsEditingCategory(true);
      }

    } catch (error) {
      console.error('Error providing feedback:', error);
      toast.error('Failed to submit feedback');
    } finally {
      setLoading(false);
    }
  };

  // Handle category update
  const handleCategoryUpdate = async () => {
    if (!selectedCategory || loading) return;

    setLoading(true);

    try {
      const suggestionRef = doc(db, 'suggestions', suggestionId);

      // Update the category in the suggestion document
      await updateDoc(suggestionRef, {
        category: selectedCategory,
        updatedAt: new Date(),
        manuallyRecategorized: true, // Flag to indicate manual recategorization
        aiCorrectedBy: 'admin', // Store who corrected it
        aiCorrectionDate: new Date(), // When it was corrected
        history: arrayUnion({
          date: new Date(),
          action: `Category manually changed to "${selectedCategory}" by Admin`
        })
      });

      // Update AI stats to record this manual correction
      try {
        const aiStatsRef = doc(db, 'aiStats', 'categorization');
        const aiStatsDoc = await getDoc(aiStatsRef);

        if (aiStatsDoc.exists()) {
          const data = aiStatsDoc.data();
          const categoryStats = data.categories || {};

          // Get the original category value
          const originalCategory = typeof category === 'object' ? (category.category || 'Unknown') : category;

          // Update stats for the original category (mark as incorrect)
          const currentCategoryStats = categoryStats[originalCategory] || { correct: 0, incorrect: 0, total: 0 };

          // Update stats for the new category (create if doesn't exist)
          const newCategoryStats = categoryStats[selectedCategory] || { correct: 0, incorrect: 0, total: 0 };

          await updateDoc(aiStatsRef, {
            // Mark original category as incorrect
            [`categories.${originalCategory}.incorrect`]: currentCategoryStats.incorrect + 1,
            [`categories.${originalCategory}.total`]: currentCategoryStats.total + 1,

            // Add a manual correction to the new category
            [`categories.${selectedCategory}.correct`]: newCategoryStats.correct + 1,
            [`categories.${selectedCategory}.total`]: newCategoryStats.total + 1,

            // Update total feedback count and last updated timestamp
            totalFeedback: (data.totalFeedback || 0) + 1,
            lastUpdated: new Date(),

            // Track manual corrections
            manualCorrections: (data.manualCorrections || 0) + 1
          });
        } else {
          // Create the document if it doesn't exist
          const originalCategory = typeof category === 'object' ? (category.category || 'Unknown') : category;
          const newStats = {
            categories: {
              [originalCategory]: {
                correct: 0,
                incorrect: 1,
                total: 1
              },
              [selectedCategory]: {
                correct: 1,
                incorrect: 0,
                total: 1
              }
            },
            totalFeedback: 1,
            manualCorrections: 1,
            lastUpdated: new Date()
          };

          // Use setDoc instead of updateDoc for creating a new document
          const { setDoc } = await import('firebase/firestore');
          await setDoc(aiStatsRef, newStats);
        }
      } catch (statsError) {
        console.error('Error updating AI stats for manual correction:', statsError);
        // Continue even if stats update fails
      }

      toast.success('Category updated successfully!');
      setIsEditingCategory(false);

      // Add this manual change to the feedback history
      setFeedbackHistory([
        ...feedbackHistory,
        {
          timestamp: new Date(),
          category: selectedCategory,
          isCorrect: false,
          adminId: 'admin',
          manualChange: true
        }
      ]);

    } catch (error) {
      console.error('Error updating category:', error);
      toast.error('Failed to update category');
    } finally {
      setLoading(false);
    }
  };

  // Cancel category editing
  const handleCancelEdit = () => {
    setIsEditingCategory(false);
    // Reset to original category
    setSelectedCategory(typeof category === 'object' ? (category.category || 'Unknown') : category);
  };

  return (
    <div className="mt-2">
      <div className="flex items-center">
        <div className="flex items-center text-sm text-gray-500">
          <FaRobot className="mr-1 text-blue-500" />
          <span>AI categorized as <strong>{typeof category === 'object' ? (category.category || 'Unknown') : category}</strong></span>
          {typeof category === 'object' && category.confidence && (
            <span className="ml-1 text-xs text-blue-500">({category.confidence}% confidence)</span>
          )}
        </div>

        {!feedbackGiven ? (
          <div className="ml-auto flex items-center space-x-2">
            <span className="text-xs text-gray-500">Was this correct?</span>
            <button
              onClick={() => handleFeedback(true)}
              disabled={loading}
              className="p-1 text-green-600 hover:text-green-800 transition-colors"
              title="Yes, this categorization is correct"
            >
              <FaThumbsUp />
            </button>
            <button
              onClick={() => handleFeedback(false)}
              disabled={loading}
              className="p-1 text-red-600 hover:text-red-800 transition-colors"
              title="No, this categorization is incorrect"
            >
              <FaThumbsDown />
            </button>
          </div>
        ) : (
          <div className="ml-auto flex items-center">
            <span className="text-xs text-green-600">Feedback received</span>
            <button
              onClick={() => setShowFeedback(!showFeedback)}
              className="ml-2 text-gray-500 hover:text-gray-700"
              title="View feedback history"
            >
              <FaInfoCircle />
            </button>
            {!isEditingCategory && (
              <button
                onClick={() => setIsEditingCategory(true)}
                className="ml-2 text-blue-500 hover:text-blue-700"
                title="Edit category"
              >
                <FaEdit />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Category Editing Interface */}
      {isEditingCategory && (
        <div className="mt-3 p-3 bg-blue-50 rounded-md border border-blue-200">
          <h4 className="text-sm font-medium text-blue-800 mb-2 flex items-center">
            <FaEdit className="mr-1" /> Change Category
          </h4>

          {loadingCategories ? (
            <div className="text-center py-2">
              <div className="inline-block animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-blue-500"></div>
              <span className="ml-2 text-xs text-blue-600">Loading categories...</span>
            </div>
          ) : (
            <>
              <div className="mb-3">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-blue-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={loading}
                >
                  {availableCategories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.emoji} {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end space-x-2">
                <button
                  onClick={handleCancelEdit}
                  disabled={loading}
                  className="px-3 py-1 text-xs text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500"
                >
                  <FaTimes className="inline mr-1" /> Cancel
                </button>
                <button
                  onClick={handleCategoryUpdate}
                  disabled={loading || selectedCategory === (typeof category === 'object' ? (category.category || 'Unknown') : category)}
                  className="px-3 py-1 text-xs text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {loading ? (
                    <>
                      <div className="inline-block animate-spin rounded-full h-3 w-3 border-t-2 border-b-2 border-white mr-1"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <FaSave className="inline mr-1" /> Save
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Feedback History */}
      {showFeedback && feedbackHistory.length > 0 && (
        <div className="mt-2 p-2 bg-gray-50 rounded-md text-xs text-gray-600">
          <h4 className="font-medium mb-1">Feedback History</h4>
          <ul className="space-y-1">
            {feedbackHistory.map((feedback, index) => (
              <li key={index} className="flex items-center">
                <span className={feedback.isCorrect ? 'text-green-600' : 'text-red-600'}>
                  {feedback.isCorrect ? <FaThumbsUp className="inline mr-1" /> : <FaThumbsDown className="inline mr-1" />}
                </span>
                <span>
                  {feedback.manualChange
                    ? <span className="text-blue-600">Manually changed to "{feedback.category}"</span>
                    : <span>{feedback.isCorrect ? 'Correct' : 'Incorrect'} categorization as "{feedback.category}"</span>
                  }
                  {feedback.timestamp && typeof feedback.timestamp.toDate === 'function'
                    ? ` on ${feedback.timestamp.toDate().toLocaleDateString()}`
                    : feedback.timestamp instanceof Date
                      ? ` on ${feedback.timestamp.toLocaleDateString()}`
                      : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default AICategoryFeedback;
