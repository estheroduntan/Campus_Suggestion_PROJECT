import React, { useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase/firebaseConfig';
import { FaRobot, FaExclamationTriangle, FaCheckCircle, FaTimesCircle } from 'react-icons/fa';

/**
 * Component to display AI categorization feedback statistics
 * Shows which categories need improvement based on admin feedback
 */
const CategoryFeedbackStats = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);
  const [problemCategories, setProblemCategories] = useState([]);
  const [goodCategories, setGoodCategories] = useState([]);

  // Fetch AI categorization stats from Firestore
  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      setError(null);

      try {
        const aiStatsRef = doc(db, 'aiStats', 'categorization');
        const aiStatsDoc = await getDoc(aiStatsRef);

        if (aiStatsDoc.exists()) {
          const data = aiStatsDoc.data();
          setStats(data);

          // Process categories to identify those needing improvement
          const categories = data.categories || {};
          const problemCats = [];
          const goodCats = [];

          Object.entries(categories).forEach(([categoryName, categoryStats]) => {
            const total = categoryStats.total || 0;
            const correct = categoryStats.correct || 0;
            const incorrect = categoryStats.incorrect || 0;

            // Consider categories with any feedback
            if (total > 0) {
              const accuracy = (correct / total) * 100;

              if (accuracy < 70) {
                // Categories with less than 70% accuracy need improvement
                problemCats.push({
                  name: categoryName,
                  accuracy: accuracy.toFixed(1),
                  total,
                  correct,
                  incorrect
                });
              } else if (accuracy >= 70) {
                // Categories with 70% or higher accuracy are doing well
                goodCats.push({
                  name: categoryName,
                  accuracy: accuracy.toFixed(1),
                  total,
                  correct,
                  incorrect
                });
              }
            }
          });

          // Sort problem categories by accuracy (ascending)
          problemCats.sort((a, b) => parseFloat(a.accuracy) - parseFloat(b.accuracy));
          setProblemCategories(problemCats);

          // Sort good categories by accuracy (descending)
          goodCats.sort((a, b) => parseFloat(b.accuracy) - parseFloat(a.accuracy));
          setGoodCategories(goodCats);
        } else {
          // No stats document exists yet
          setStats(null);
          setProblemCategories([]);
          setGoodCategories([]);
        }
      } catch (error) {
        console.error('Error fetching AI stats:', error);
        setError('Failed to load AI categorization statistics');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="p-4 bg-white rounded-lg shadow-sm animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-3/4 mb-4"></div>
        <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
        <div className="h-4 bg-gray-200 rounded w-5/6 mb-2"></div>
        <div className="h-4 bg-gray-200 rounded w-4/6"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 rounded-lg">
        <h3 className="text-lg font-medium text-red-800 flex items-center">
          <FaExclamationTriangle className="mr-2" />
          Error Loading Statistics
        </h3>
        <p className="mt-1 text-sm text-red-700">{error}</p>
      </div>
    );
  }

  // If no stats exist yet
  if (!stats || !stats.totalFeedback) {
    return (
      <div className="p-6 bg-white rounded-lg shadow-sm">
        <h3 className="text-lg font-medium text-gray-800 flex items-center">
          <FaRobot className="mr-2 text-blue-500" />
          AI Categorization Feedback
        </h3>
        <div className="mt-4 p-4 bg-blue-50 rounded-lg">
          <p className="text-blue-700">
            No feedback has been collected yet to identify categories needing improvement.
          </p>
          <p className="mt-2 text-sm text-blue-600">
            Start providing feedback on AI-categorized suggestions to help improve the system.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow-sm">
      <h3 className="text-lg font-medium text-gray-800 flex items-center">
        <FaRobot className="mr-2 text-blue-500" />
        AI Categorization Feedback
      </h3>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Problem Categories Section */}
        <div>
          <h4 className="text-md font-medium text-gray-700 mb-3">
            Categories Needing Improvement
          </h4>

          {problemCategories.length > 0 ? (
            <div className="space-y-3">
              {problemCategories.map((category) => (
                <div key={category.name} className="p-3 bg-red-50 rounded-lg border border-red-100">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-red-800">{category.name}</span>
                    <span className="text-sm bg-red-100 text-red-800 px-2 py-0.5 rounded-full">
                      {category.accuracy}% accuracy
                    </span>
                  </div>
                  <div className="mt-2 flex items-center text-sm text-red-700">
                    <FaTimesCircle className="mr-1" />
                    <span>{category.incorrect} incorrect</span>
                    <span className="mx-2">|</span>
                    <FaCheckCircle className="mr-1" />
                    <span>{category.correct} correct</span>
                    <span className="mx-2">|</span>
                    <span>{category.total} total reviews</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 bg-gray-50 rounded-lg text-gray-600">
              No problem categories identified yet.
            </div>
          )}

          {problemCategories.length === 0 && (
            <div className="mt-3 text-sm text-gray-600">
              This is good! It means all categories are performing well based on current feedback.
            </div>
          )}
        </div>

        {/* Well-Performing Categories Section */}
        <div>
          <h4 className="text-md font-medium text-gray-700 mb-3">
            Well-Performing Categories
          </h4>

          {goodCategories.length > 0 ? (
            <div className="space-y-3">
              {goodCategories.map((category) => (
                <div key={category.name} className="p-3 bg-green-50 rounded-lg border border-green-100">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-green-800">{category.name}</span>
                    <span className="text-sm bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
                      {category.accuracy}% accuracy
                    </span>
                  </div>
                  <div className="mt-2 flex items-center text-sm text-green-700">
                    <FaCheckCircle className="mr-1" />
                    <span>{category.correct} correct</span>
                    <span className="mx-2">|</span>
                    <FaTimesCircle className="mr-1" />
                    <span>{category.incorrect} incorrect</span>
                    <span className="mx-2">|</span>
                    <span>{category.total} total reviews</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 bg-gray-50 rounded-lg text-gray-600">
              No well-performing categories identified yet.
            </div>
          )}

          {goodCategories.length === 0 && (
            <div className="mt-3 text-sm text-gray-600">
              Continue providing feedback to help identify which categories are performing well.
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <h4 className="font-medium text-blue-800 mb-2">Give Regular Feedback</h4>
        <p className="text-sm text-blue-700">
          The more feedback you provide on AI categorizations, the better the system becomes at understanding your specific categories. Review AI-categorized suggestions regularly.
        </p>
      </div>

      <div className="mt-4 text-xs text-gray-500">
        Last updated: {stats.lastUpdated?.toDate ? stats.lastUpdated.toDate().toLocaleString() : 'Unknown'} •
        Total feedback collected: {stats.totalFeedback || 0}
      </div>
    </div>
  );
};

export default CategoryFeedbackStats;
