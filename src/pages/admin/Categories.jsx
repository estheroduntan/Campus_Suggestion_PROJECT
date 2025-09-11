import React, { useState, useEffect } from 'react';
import Nav from '../../components/admin/Nav';
import Sidebar from '../../components/admin/SideBar';
import Footer from '../../components/Footer';
import { db } from '../../firebase/firebaseConfig'; // Import db from firebaseConfig
import { collection, getDocs, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore'; // Import Firestore functions
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { recalculateCategoryCounts, fixCategoryDataConsistency } from '../../utils/categoryUtils';

// Emoji mapping for each category type (for backward compatibility)
const categoryEmojis = {
  // Academic Categories
  'Academics': '📚',
  'Academics & Curriculum': '📚',
  'Library & Learning Resources': '📖',
  'Faculty & Teaching': '👨‍🏫',
  'Research Opportunities': '🔬',

  // Campus Life Categories
  'Student Housing & Accommodation': '🏠',
  'Hostel & Accommodation': '🏠',
  'Campus Dining & Food Services': '🍔',
  'Cafeteria & Food': '🍔',
  'Student Activities & Events': '🎭',
  'Sports & Recreation': '⚽',

  // Support Services Categories
  'Health & Wellness': '❤️',
  'Welfare': '❤️',
  'Career Services & Internships': '💼',
  'Financial Aid & Scholarships': '💰',
  'International Student Services': '🌍',

  // Infrastructure Categories
  'Campus Facilities & Maintenance': '🏢',
  'Technology & IT Services': '💻',
  'IT & Technology': '💻',
  'Transportation & Parking': '🚌',
  'Transport': '🚌',
  'Accessibility & Inclusion': '♿',

  // Administrative Categories
  'Registration & Enrollment': '📝',
  'Campus Safety & Security': '🛡️',
  'Security': '🛡️',
  'Sustainability & Environment': '🌱',
  'Administrative Policies': '📋',

  // Miscellaneous
  'Community Engagement': '🤝',
  'Alumni Relations': '👨‍🎓',
  'Other': '🗂️',
  'Others': '🗂️',

  // Default emoji for new/unmapped categories
  'default': '🗂️'
};

// Common emojis for categories
const commonEmojis = [
  // Academic Categories
  '📚', '📖', '👨‍🏫', '🔬',
  // Campus Life Categories
  '🏠', '🍔', '🎭', '⚽',
  // Support Services Categories
  '❤️', '💼', '💰', '🌍',
  // Infrastructure Categories
  '🏢', '💻', '🚌', '♿',
  // Administrative Categories
  '📝', '🛡️', '🌱', '📋',
  // Miscellaneous
  '🤝', '👨‍🎓', '🗂️',
  // Additional useful emojis
  '🎓', '🏫', '🎨', '🎮', '🏆', '🔧',
  '📱', '🌐', '📊', '📈', '🔔', '📢', '🎤', '🎵', '🎬', '📷',
  '🔍', '🔑', '🚪', '🛒', '🍽️', '🏥', '🚑', '🧠', '👥',
  '📅', '🧩', '🔋', '📞', '🧪', '🎯', '🏛️', '🚲', '🧹', '🌳'
];

function Categories() {
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true); // Add loading state
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [isEditingCategory, setIsEditingCategory] = useState(false);
  const [editCategory, setEditCategory] = useState({ id: '', name: '', description: '', emoji: '🗂️' });
  const [newCategory, setNewCategory] = useState({ name: '', description: '', emoji: '🗂️' });
  const [deleteConfirmation, setDeleteConfirmation] = useState({ show: false, id: null });
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [currentEmojiTarget, setCurrentEmojiTarget] = useState(null); // 'new' or 'edit'
  const [viewCategory, setViewCategory] = useState(null); // For viewing category details
  const [showViewModal, setShowViewModal] = useState(false);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [isFixingData, setIsFixingData] = useState(false);
  const categoriesPerPage = 12; // Increased from 6 to 12 to show more categories per page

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
    // If the category has an emoji property, use it
    if (category.emoji) {
      return category.emoji;
    }
    // Otherwise fall back to the mapping (for backward compatibility)
    return categoryEmojis[category.name] || categoryEmojis['default'];
  };

  // Open emoji picker
  const openEmojiPicker = (target) => {
    setCurrentEmojiTarget(target);
    setShowEmojiPicker(true);
  };

  // Close emoji picker
  const closeEmojiPicker = () => {
    setShowEmojiPicker(false);
    setCurrentEmojiTarget(null);
  };

  // Handle emoji selection
  const handleEmojiSelect = (emoji) => {
    if (currentEmojiTarget === 'new') {
      setNewCategory({...newCategory, emoji});
    } else if (currentEmojiTarget === 'edit') {
      setEditCategory({...editCategory, emoji});
    }
    closeEmojiPicker();
  };

  // Fetch categories from Firestore
  useEffect(() => {
    const fetchCategories = async () => {
      setLoading(true); // Set loading to true before fetching
      try {
        const categoriesCollectionRef = collection(db, 'categories'); // Reference to the 'categories' collection
        const snapshot = await getDocs(categoriesCollectionRef); // Get all documents
        const fetchedCategories = snapshot.docs.map(doc => ({ // Map documents to category objects
          id: doc.id,
          ...doc.data()
        }));
        setCategories(fetchedCategories);
        setLoading(false); // Set loading to false after fetching
      } catch (error) {
        console.error("Error fetching categories:", error);
        setLoading(false); // Set loading to false on error
        // Optionally display an error message to the user
      }
    };

    fetchCategories();
  }, []); // Empty dependency array means this runs once on mount

  const filteredCategories = categories.filter(category =>
    category.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    category.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredCategories.length / categoriesPerPage);
  const indexOfLastCategory = currentPage * categoriesPerPage;
  const indexOfFirstCategory = indexOfLastCategory - categoriesPerPage;
  const currentCategories = filteredCategories.slice(indexOfFirstCategory, indexOfLastCategory);

  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  const handleSearch = (event) => {
    setSearchQuery(event.target.value);
    setCurrentPage(1);
  };

  // Add new category to Firestore
  const handleAddCategory = async () => {
    if (!newCategory.name || !newCategory.description) return; // Prevent adding empty categories

    try {
      const categoriesCollectionRef = collection(db, 'categories');
      const docRef = await addDoc(categoriesCollectionRef, {
        name: newCategory.name,
        description: newCategory.description,
        emoji: newCategory.emoji, // Save the emoji
        suggestionCount: 0 // Initialize suggestion count to 0
      });
      // Add the new category to the local state with the Firestore generated ID
      setCategories([...categories, { id: docRef.id, ...newCategory, suggestionCount: 0 }]);
      setNewCategory({ name: '', description: '', emoji: '🗂️' }); // Clear the form
      setIsAddingCategory(false); // Close the add category form

      // Show success toast
      toast.success('Category added successfully!');
    } catch (error) {
      console.error("Error adding category:", error);
      toast.error('Failed to add category. Please try again.');
    }
  };

  // Start editing a category
  const handleStartEdit = (category) => {
    setEditCategory({
      id: category.id,
      name: category.name,
      description: category.description,
      emoji: category.emoji || getCategoryEmoji(category) // Use existing emoji or get from mapping
    });
    setIsEditingCategory(true);
    setIsAddingCategory(false); // Close add form if open
  };

  // Cancel editing
  const handleCancelEdit = () => {
    setIsEditingCategory(false);
    setEditCategory({ id: '', name: '', description: '', emoji: '🗂️' });
  };

  // Update category in Firestore
  const handleUpdateCategory = async () => {
    if (!editCategory.name || !editCategory.description) return;

    try {
      const categoryDocRef = doc(db, 'categories', editCategory.id);
      await updateDoc(categoryDocRef, {
        name: editCategory.name,
        description: editCategory.description,
        emoji: editCategory.emoji // Update the emoji
      });

      // Update the category in the local state
      setCategories(categories.map(category =>
        category.id === editCategory.id
          ? { ...category, name: editCategory.name, description: editCategory.description, emoji: editCategory.emoji }
          : category
      ));

      // Reset edit state
      setIsEditingCategory(false);
      setEditCategory({ id: '', name: '', description: '', emoji: '🗂️' });

      // Show success toast
      toast.success('Category updated successfully!');
    } catch (error) {
      console.error("Error updating category:", error);
      toast.error('Failed to update category. Please try again.');
    }
  };

  // Show delete confirmation
  const handleShowDeleteConfirmation = (id) => {
    setDeleteConfirmation({ show: true, id });
  };

  // Cancel delete
  const handleCancelDelete = () => {
    setDeleteConfirmation({ show: false, id: null });
  };

  // Handle view category
  const handleViewCategory = (category) => {
    setViewCategory(category);
    setShowViewModal(true);
  };

  // Close view modal
  const handleCloseViewModal = () => {
    setShowViewModal(false);
    setViewCategory(null);
  };

  // Delete category from Firestore
  const handleDeleteCategory = async () => {
    try {
      const categoryDocRef = doc(db, 'categories', deleteConfirmation.id);
      await deleteDoc(categoryDocRef); // Delete the document

      // Remove the category from the local state
      setCategories(categories.filter(category => category.id !== deleteConfirmation.id));

      // Reset delete confirmation
      setDeleteConfirmation({ show: false, id: null });

      // Show success toast
      toast.success('Category deleted successfully!');
    } catch (error) {
      console.error("Error deleting category:", error);
      toast.error('Failed to delete category. Please try again.');
    }
  };

  // Handle recalculating category counts
  const handleRecalculateCounts = async () => {
    setIsRecalculating(true);
    try {
      const updatedCounts = await recalculateCategoryCounts();

      // Update local state with new counts
      setCategories(prevCategories =>
        prevCategories.map(category => ({
          ...category,
          suggestionCount: updatedCounts[category.name] || 0
        }))
      );

      toast.success('Category counts updated successfully!');
    } catch (error) {
      console.error('Error recalculating counts:', error);
      toast.error('Failed to update category counts. Please try again.');
    } finally {
      setIsRecalculating(false);
    }
  };

  // Handle fixing category data consistency
  const handleFixDataConsistency = async () => {
    setIsFixingData(true);
    try {
      const updatedCount = await fixCategoryDataConsistency();

      if (updatedCount > 0) {
        toast.success(`Fixed category data for ${updatedCount} suggestions!`);
        // Refresh categories to get updated counts
        await handleRecalculateCounts();
      } else {
        toast.info('No category data inconsistencies found.');
      }
    } catch (error) {
      console.error('Error fixing data consistency:', error);
      toast.error('Failed to fix category data consistency. Please try again.');
    } finally {
      setIsFixingData(false);
    }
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
          } p-6`}>
          <div className="p-6 bg-white rounded-lg shadow-sm">
            <div className="mb-8">
              <h1 className="flex items-center text-2xl font-bold text-gray-800">
                <span className="mr-2">🗂️</span> Manage Categories
              </h1>
              <p className="text-gray-600">Organize and manage suggestion categories for better classification</p>
            </div>

            <div className="flex flex-col gap-2 mb-6 space-y-4 md:flex-col sm:flex-row sm:justify-between sm:items-center sm:space-y-0 lg:flex-row">
              <div className="relative w-full sm:w-96">
                <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  className="block w-full py-2 pl-10 pr-3 text-gray-900 placeholder-gray-500 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
                  placeholder="Search categories..."
                  value={searchQuery}
                  onChange={handleSearch}
                />
              </div>

              <div className="flex flex-col space-y-2 sm:flex-row sm:items-center sm:space-y-0 sm:space-x-4">
                <span className="text-sm text-gray-600">
                  <span className="font-medium">{categories.length}</span> total categories
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setIsAddingCategory(true)}
                    className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md shadow-sm hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 mr-2">
                      <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25ZM12.75 9a.75.75 0 0 0-1.5 0v2.25H9a.75.75 0 0 0 0 1.5h2.25V15a.75.75 0 0 0 1.5 0v-2.25H15a.75.75 0 0 0 0-1.5h-2.25V9Z" clipRule="evenodd" />
                    </svg>
                    Add New Category
                  </button>
                  <button
                    onClick={handleRecalculateCounts}
                    disabled={isRecalculating}
                    className="inline-flex items-center px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isRecalculating ? (
                      <svg className="w-4 h-4 mr-2 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                    )}
                    {isRecalculating ? 'Updating...' : 'Update Counts'}
                  </button>
                  <button
                    onClick={handleFixDataConsistency}
                    disabled={isFixingData}
                    className="inline-flex items-center px-3 py-2 text-sm font-medium text-white bg-purple-600 rounded-md shadow-sm hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isFixingData ? (
                      <svg className="w-4 h-4 mr-2 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    )}
                    {isFixingData ? 'Fixing...' : 'Fix Data'}
                  </button>
                </div>
              </div>
            </div>

            {/* Add Category Form */}
            {isAddingCategory && (
              <div className="p-4 mb-6 rounded-lg bg-green-50">
                <h3 className="mb-3 text-lg font-medium text-gray-900">Add New Category</h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="categoryName" className="block text-sm font-medium text-gray-700">
                      Category Name
                    </label>
                    <input
                      type="text"
                      id="categoryName"
                      className="block w-full px-3 py-2 mt-1 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
                      value={newCategory.name}
                      onChange={(e) => setNewCategory({...newCategory, name: e.target.value})}
                    />
                  </div>
                  <div>
                    <label htmlFor="categoryDescription" className="block text-sm font-medium text-gray-700">
                      Description
                    </label>
                    <input
                      type="text"
                      id="categoryDescription"
                      className="block w-full px-3 py-2 mt-1 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
                      value={newCategory.description}
                      onChange={(e) => setNewCategory({...newCategory, description: e.target.value})}
                    />
                  </div>
                  <div>
                    <label htmlFor="categoryEmoji" className="block text-sm font-medium text-gray-700">
                      Category Emoji
                    </label>
                    <div className="flex mt-1">
                      <div className="flex-shrink-0 inline-flex items-center justify-center w-10 h-10 mr-2 text-2xl bg-gray-100 rounded-md">
                        {newCategory.emoji}
                      </div>
                      <button
                        type="button"
                        onClick={() => openEmojiPicker('new')}
                        className="px-3 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                      >
                        Choose Emoji
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end mt-4 space-x-3">
                  <button
                    onClick={() => setIsAddingCategory(false)}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddCategory}
                    disabled={!newCategory.name || !newCategory.description}
                    className="px-4 py-2 text-sm font-medium text-white bg-green-600 border border-transparent rounded-md shadow-sm hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Save Category
                  </button>
                </div>
              </div>
            )}

            {/* Edit Category Form */}
            {isEditingCategory && (
              <div className="p-4 mb-6 rounded-lg bg-blue-50">
                <h3 className="mb-3 text-lg font-medium text-gray-900">Edit Category</h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="editCategoryName" className="block text-sm font-medium text-gray-700">
                      Category Name
                    </label>
                    <input
                      type="text"
                      id="editCategoryName"
                      className="block w-full px-3 py-2 mt-1 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                      value={editCategory.name}
                      onChange={(e) => setEditCategory({...editCategory, name: e.target.value})}
                    />
                  </div>
                  <div>
                    <label htmlFor="editCategoryDescription" className="block text-sm font-medium text-gray-700">
                      Description
                    </label>
                    <input
                      type="text"
                      id="editCategoryDescription"
                      className="block w-full px-3 py-2 mt-1 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                      value={editCategory.description}
                      onChange={(e) => setEditCategory({...editCategory, description: e.target.value})}
                    />
                  </div>
                  <div>
                    <label htmlFor="editCategoryEmoji" className="block text-sm font-medium text-gray-700">
                      Category Emoji
                    </label>
                    <div className="flex mt-1">
                      <div className="flex-shrink-0 inline-flex items-center justify-center w-10 h-10 mr-2 text-2xl bg-gray-100 rounded-md">
                        {editCategory.emoji}
                      </div>
                      <button
                        type="button"
                        onClick={() => openEmojiPicker('edit')}
                        className="px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                      >
                        Choose Emoji
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end mt-4 space-x-3">
                  <button
                    onClick={handleCancelEdit}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleUpdateCategory}
                    disabled={!editCategory.name || !editCategory.description}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Update Category
                  </button>
                </div>
              </div>
            )}

            {/* Emoji Picker Dialog */}
            {showEmojiPicker && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                <div className="p-6 bg-white rounded-lg shadow-xl max-w-md w-full">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-medium text-gray-900">Select Emoji</h3>
                    <button
                      onClick={closeEmojiPicker}
                      className="text-gray-400 hover:text-gray-500"
                    >
                      <span className="text-xl">×</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-8 gap-2 max-h-60 overflow-y-auto">
                    {commonEmojis.map((emoji, index) => (
                      <button
                        key={index}
                        onClick={() => handleEmojiSelect(emoji)}
                        className="text-2xl p-2 hover:bg-gray-100 rounded-md transition-colors"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* View Category Modal */}
            {showViewModal && viewCategory && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                <div className="p-6 bg-white rounded-lg shadow-xl max-w-md w-full">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-medium text-gray-900 flex items-center">
                      <span className="text-2xl mr-2">{viewCategory.emoji || getCategoryEmoji(viewCategory)}</span>
                      {viewCategory.name}
                    </h3>
                    <button
                      onClick={handleCloseViewModal}
                      className="text-gray-400 hover:text-gray-500"
                    >
                      <span className="text-xl">×</span>
                    </button>
                  </div>

                  <div className="mb-6">
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-500 mb-1">Description</h4>
                      <p className="text-gray-800">{viewCategory.description}</p>
                    </div>

                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-500 mb-1">Suggestions Count</h4>
                      <p className="text-gray-800 flex items-center">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 mr-2">
                          {viewCategory.suggestionCount || 0}
                        </span>
                        suggestions using this category
                      </p>
                    </div>

                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-500 mb-1">Category ID</h4>
                      <p className="text-gray-800 text-sm font-mono bg-gray-100 p-2 rounded">{viewCategory.id}</p>
                    </div>
                  </div>

                  <div className="flex justify-end space-x-3">
                    <button
                      onClick={handleCloseViewModal}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                    >
                      Close
                    </button>
                    <button
                      onClick={() => {
                        handleCloseViewModal();
                        handleStartEdit(viewCategory);
                      }}
                      className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                    >
                      Edit Category
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Delete Confirmation Dialog */}
            {deleteConfirmation.show && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                <div className="p-6 bg-white rounded-lg shadow-xl max-w-md w-full">
                  <h3 className="mb-4 text-lg font-medium text-gray-900">Confirm Delete</h3>
                  <p className="mb-6 text-gray-600">
                    Are you sure you want to delete this category? This action cannot be undone.
                  </p>
                  <div className="flex justify-end space-x-3">
                    <button
                      onClick={handleCancelDelete}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleDeleteCategory}
                      className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Categories Grid */}
            {loading ? ( // Show loading spinner while fetching
              <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
              </div>
            ) : filteredCategories.length > 0 ? (
              <>
               <div className="grid grid-cols-1 gap-4 sm:grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
                {currentCategories.map(category => (
                    <div key={category.id} className="overflow-hidden transition-all duration-200 bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md">
                    <div className="p-3 sm:p-4">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                        <h3 className="text-base sm:text-lg font-semibold text-gray-900 flex items-center">
                            <span className="inline-flex items-center justify-center w-7 h-7 mr-1 text-lg">
                            {getCategoryEmoji(category)}
                            </span>
                            <span className="truncate max-w-[150px]">{category.name}</span>
                        </h3>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            {category.suggestionCount} suggestions
                        </span>
                        </div>
                        <p className="mt-1 text-xs sm:text-sm text-gray-600 line-clamp-2">{category.description}</p>
                        <div className="flex mt-3 space-x-2 flex-wrap gap-y-2">
                        <button
                            onClick={() => handleViewCategory(category)}
                            className="inline-flex items-center px-2 py-1 text-xs sm:text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="mr-1 size-4">
                              <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
                              <path fillRule="evenodd" d="M1.323 11.447C2.811 6.976 7.028 3.75 12.001 3.75c4.97 0 9.185 3.223 10.675 7.69.12.362.12.752 0 1.113-1.487 4.471-5.705 7.697-10.677 7.697-4.97 0-9.186-3.223-10.675-7.69a1.762 1.762 0 0 1 0-1.113ZM17.25 12a5.25 5.25 0 1 1-10.5 0 5.25 5.25 0 0 1 10.5 0Z" clipRule="evenodd" />
                            </svg>
                            View
                        </button>
                        <button
                            onClick={() => handleStartEdit(category)}
                            className="inline-flex items-center px-2 py-1 text-xs sm:text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-1"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="mr-1 size-4">
                            <path d="M21.731 2.269a2.625 2.625 0 0 0-3.712 0l-1.157 1.157 3.712 3.712 1.157-1.157a2.625 2.625 0 0 0 0-3.712ZM19.513 8.199l-3.712-3.712-8.4 8.4a5.25 5.25 0 0 0-1.32 2.214l-.8 2.685a.75.75 0 0 0 .933.933l2.685-.8a5.25 5.25 0 0 0 2.214-1.32l8.4-8.4Z" />
                            <path d="M5.25 5.25a3 3 0 0 0-3 3v10.5a3 3 0 0 0 3 3h10.5a3 3 0 0 0 3-3V13.5a.75.75 0 0 0-1.5 0v5.25a1.5 1.5 0 0 1-1.5 1.5H5.25a1.5 1.5 0 0 1-1.5-1.5V8.25a1.5 1.5 0 0 1 1.5-1.5h5.25a.75.75 0 0 0 0-1.5H5.25Z" />
                            </svg>
                            Edit
                        </button>
                        <button
                            onClick={() => handleShowDeleteConfirmation(category.id)}
                            className="inline-flex items-center px-2 py-1 text-xs sm:text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-1"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="mr-1 size-4">
                            <path fillRule="evenodd" d="M16.5 4.478v.227a48.816 48.816 0 0 1 3.878.512.75.75 0 1 1-.256 1.478l-.209-.035-1.005 13.07a3 3 0 0 1-2.991 2.77H8.084a3 3 0 0 1-2.991-2.77L4.087 6.66l-.209.035a.75.75 0 0 1-.256-1.478A48.567 48.567 0 0 1 7.5 4.705v-.227c0-1.564 1.213-2.9 2.816-2.951a52.662 52.662 0 0 1 3.369 0c1.603.051 2.815 1.387 2.815 2.951Zm-6.136-1.452a51.196 51.196 0 0 1 3.273 0C14.39 3.05 15 3.684 15 4.478v.113a49.488 49.488 0 0 0-6 0v-.113c0-.794.609-1.428 1.364-1.452Zm-.355 5.945a.75.75 0 1 0-1.5.058l.347 9a.75.75 0 1 0 1.499-.058l-.346-9Zm5.48.058a.75.75 0 1 0-1.498-.058l-.347 9a.75.75 0 0 0 1.5.058l.345-9Z" clipRule="evenodd" />
                            </svg>
                            Delete
                        </button>
                        </div>
                    </div>
                    </div>
                ))}
                </div>

                {/* Pagination */}
                <div className="flex flex-col sm:flex-row items-center justify-between mt-6 gap-4">
                  <p className="text-sm text-gray-700 order-2 sm:order-1">
                    Showing <span className="font-medium">{indexOfFirstCategory + 1}</span> to{' '}
                    <span className="font-medium">{Math.min(indexOfLastCategory, filteredCategories.length)}</span> of{' '}
                    <span className="font-medium">{filteredCategories.length}</span> categories
                  </p>
                  <nav className="flex space-x-1 order-1 sm:order-2" aria-label="Pagination">
                    <button
                      onClick={() => paginate(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center px-2 py-1 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className="sr-only">Previous</span>
                      &larr;
                    </button>

                    {/* Show limited page numbers with ellipsis for better mobile experience */}
                    {(() => {
                      const pageNumbers = [];
                      const maxVisiblePages = 5;

                      if (totalPages <= maxVisiblePages) {
                        // Show all pages if there are few
                        for (let i = 1; i <= totalPages; i++) {
                          pageNumbers.push(i);
                        }
                      } else {
                        // Always show first page
                        pageNumbers.push(1);

                        // Calculate range around current page
                        const leftBound = Math.max(2, currentPage - 1);
                        const rightBound = Math.min(totalPages - 1, currentPage + 1);

                        // Add ellipsis if needed
                        if (leftBound > 2) {
                          pageNumbers.push('...');
                        }

                        // Add pages around current page
                        for (let i = leftBound; i <= rightBound; i++) {
                          pageNumbers.push(i);
                        }

                        // Add ellipsis if needed
                        if (rightBound < totalPages - 1) {
                          pageNumbers.push('...');
                        }

                        // Always show last page
                        if (totalPages > 1) {
                          pageNumbers.push(totalPages);
                        }
                      }

                      return pageNumbers.map((number, index) => {
                        if (number === '...') {
                          return (
                            <span key={`ellipsis-${index}`} className="relative inline-flex items-center px-2 py-1 text-sm font-medium text-gray-700">
                              ...
                            </span>
                          );
                        }

                        return (
                          <button
                            key={number}
                            onClick={() => paginate(number)}
                            className={`relative inline-flex items-center px-3 py-1 text-sm font-medium ${
                              currentPage === number
                                ? 'bg-green-100 text-green-700 border border-green-300'
                                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                            } rounded-md`}
                          >
                            {number}
                          </button>
                        );
                      });
                    })()}

                    <button
                      onClick={() => paginate(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="relative inline-flex items-center px-2 py-1 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className="sr-only">Next</span>
                      &rarr;
                    </button>
                  </nav>
                </div>
              </>
            ) : (
              <div className="p-8 text-center rounded-lg bg-gray-50">
                <svg className="w-12 h-12 mx-auto text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">No categories found</h3>
                <p className="mt-1 text-sm text-gray-500">
                  {searchQuery
                    ? "No categories match your search criteria."
                    : "No categories have been created yet."}
                </p>
                <button
                  onClick={() => setIsAddingCategory(true)}
                  className="inline-flex items-center px-4 py-2 mt-4 text-sm font-medium text-white bg-green-600 rounded-md shadow-sm hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                >
                  ➕ Create New Category
                </button>
              </div>
            )}
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
}

export default Categories;