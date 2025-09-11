import { db } from '../firebase/firebaseConfig';
import { 
  collection, 
  getDocs, 
  doc, 
  updateDoc, 
  query, 
  where,
  writeBatch
} from 'firebase/firestore';
import { toast } from 'react-toastify';

/**
 * Utility functions for managing categories and their suggestion counts
 */

/**
 * Recalculate and update suggestion counts for all categories
 * This function should be called periodically or when data inconsistencies are detected
 */
export const recalculateCategoryCounts = async () => {
  try {
    console.log('Starting category count recalculation...');
    
    // Get all categories
    const categoriesRef = collection(db, 'categories');
    const categoriesSnapshot = await getDocs(categoriesRef);
    
    // Get all suggestions
    const suggestionsRef = collection(db, 'suggestions');
    const suggestionsSnapshot = await getDocs(suggestionsRef);
    
    // Count suggestions per category
    const categoryCounts = {};
    
    // Initialize all categories with 0 count
    categoriesSnapshot.docs.forEach(doc => {
      const categoryData = doc.data();
      categoryCounts[categoryData.name] = 0;
    });
    
    // Count suggestions for each category
    suggestionsSnapshot.docs.forEach(doc => {
      const suggestionData = doc.data();
      let categoryName = 'Uncategorized';
      
      // Handle both string and object category formats
      if (typeof suggestionData.category === 'string') {
        categoryName = suggestionData.category;
      } else if (typeof suggestionData.category === 'object' && suggestionData.category !== null) {
        categoryName = suggestionData.category.category || suggestionData.category.name || 'Uncategorized';
      }
      
      // Only count if category exists in our categories collection
      if (categoryCounts.hasOwnProperty(categoryName)) {
        categoryCounts[categoryName]++;
      }
    });
    
    // Update category documents with new counts
    const batch = writeBatch(db);
    
    categoriesSnapshot.docs.forEach(doc => {
      const categoryData = doc.data();
      const newCount = categoryCounts[categoryData.name] || 0;
      
      batch.update(doc.ref, {
        suggestionCount: newCount,
        lastCountUpdate: new Date()
      });
    });
    
    await batch.commit();
    
    console.log('Category counts updated successfully:', categoryCounts);
    return categoryCounts;
    
  } catch (error) {
    console.error('Error recalculating category counts:', error);
    throw error;
  }
};

/**
 * Update suggestion count for a specific category
 * @param {string} categoryName - Name of the category to update
 * @param {number} increment - Number to add (can be negative to subtract)
 */
export const updateCategoryCount = async (categoryName, increment = 1) => {
  try {
    // Find the category document
    const categoriesRef = collection(db, 'categories');
    const q = query(categoriesRef, where('name', '==', categoryName));
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      console.warn(`Category "${categoryName}" not found`);
      return;
    }
    
    // Update the first matching category (there should only be one)
    const categoryDoc = querySnapshot.docs[0];
    const currentData = categoryDoc.data();
    const currentCount = currentData.suggestionCount || 0;
    const newCount = Math.max(0, currentCount + increment); // Ensure count doesn't go below 0
    
    await updateDoc(categoryDoc.ref, {
      suggestionCount: newCount,
      lastCountUpdate: new Date()
    });
    
    console.log(`Updated category "${categoryName}" count: ${currentCount} -> ${newCount}`);
    
  } catch (error) {
    console.error(`Error updating category count for "${categoryName}":`, error);
    throw error;
  }
};

/**
 * Get all categories with their current suggestion counts
 * @returns {Promise<Array>} Array of category objects with counts
 */
export const getCategoriesWithCounts = async () => {
  try {
    const categoriesRef = collection(db, 'categories');
    const snapshot = await getDocs(categoriesRef);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
  } catch (error) {
    console.error('Error fetching categories with counts:', error);
    throw error;
  }
};

/**
 * Normalize category data to ensure consistency
 * This helps fix issues where categories are stored in different formats
 * @param {string|object} category - Category data to normalize
 * @returns {string} Normalized category name
 */
export const normalizeCategoryName = (category) => {
  if (typeof category === 'string') {
    return category;
  } else if (typeof category === 'object' && category !== null) {
    return category.category || category.name || 'Uncategorized';
  }
  return 'Uncategorized';
};

/**
 * Fix category data inconsistencies in suggestions
 * This function normalizes all suggestion categories to use consistent string format
 * and migrates old AI confidence field names
 */
export const fixCategoryDataConsistency = async () => {
  try {
    console.log('Starting category data consistency fix...');

    const suggestionsRef = collection(db, 'suggestions');
    const snapshot = await getDocs(suggestionsRef);

    const batch = writeBatch(db);
    let updatedCount = 0;

    snapshot.docs.forEach(doc => {
      const data = doc.data();
      const currentCategory = data.category;
      const updates = {};
      let needsUpdate = false;

      // Check if category needs normalization
      if (typeof currentCategory === 'object' && currentCategory !== null) {
        const normalizedCategory = normalizeCategoryName(currentCategory);
        updates.category = normalizedCategory;
        updates.categoryNormalized = true;
        updates.categoryNormalizedAt = new Date();
        needsUpdate = true;
      }

      // Migrate old AI confidence field name
      if (data.aiCategoryConfidence !== undefined && data.aiConfidence === undefined) {
        updates.aiConfidence = data.aiCategoryConfidence;
        updates.aiCategorized = data.aiCategoryConfidence > 0;
        needsUpdate = true;
      }

      if (needsUpdate) {
        batch.update(doc.ref, updates);
        updatedCount++;
      }
    });

    if (updatedCount > 0) {
      await batch.commit();
      console.log(`Fixed category data for ${updatedCount} suggestions`);
    } else {
      console.log('No category data inconsistencies found');
    }

    return updatedCount;

  } catch (error) {
    console.error('Error fixing category data consistency:', error);
    throw error;
  }
};
