import React, { useState, useEffect } from 'react';
import Nav from '../../components/admin/Nav';
import Sidebar from '../../components/admin/SideBar';
import Footer from '../../components/Footer';
import {
  FaBullhorn,
  FaPaperclip,
  FaTimes,
  FaCalendarAlt,
  FaUserTie,
  FaCheck,
  FaEdit,
  FaTrash,
  FaExclamationTriangle
} from 'react-icons/fa';
import { IoMdSend } from 'react-icons/io';
import { db, auth, storage } from '../../firebase/firebaseConfig'; // Import Firebase services
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  query,
  orderBy
} from 'firebase/firestore'; // Import Firestore functions
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage'; // Import Storage functions
import { onAuthStateChanged } from 'firebase/auth'; // Import Auth function
import { ToastContainer, toast } from 'react-toastify'; // Import Toast notifications
import 'react-toastify/dist/ReactToastify.css'; // Import Toast styles

function Announcement() {
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [announcements, setAnnouncements] = useState([]);
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    attachment: null,
    priority: 'normal'
  });
  const [attachmentPreview, setAttachmentPreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleteConfirmation, setDeleteConfirmation] = useState({ show: false, id: null, attachmentUrl: null });

  // Get current user
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  // Fetch announcements from Firestore
  useEffect(() => {
    const fetchAnnouncements = async () => {
      setLoading(true);
      try {
        const announcementsRef = collection(db, 'announcements');
        const q = query(announcementsRef, orderBy('createdAt', 'desc'));
        const snapshot = await getDocs(q);

        const fetchedAnnouncements = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          date: doc.data().createdAt?.toDate().toISOString() || new Date().toISOString()
        }));

        setAnnouncements(fetchedAnnouncements);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching announcements:", error);
        toast.error("Failed to load announcements. Please try again.");
        setLoading(false);
      }
    };

    fetchAnnouncements();
  }, []);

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

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error("File size exceeds 5MB limit");
        return;
      }

      setFormData(prev => ({
        ...prev,
        attachment: file
      }));

      // Create preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setAttachmentPreview(reader.result);
        };
        reader.readAsDataURL(file);
      } else {
        setAttachmentPreview(null);
      }
    }
  };

  const removeAttachment = () => {
    setFormData(prev => ({
      ...prev,
      attachment: null
    }));
    setAttachmentPreview(null);
  };

  // Upload file to Firebase Storage
  const uploadFile = async (file) => {
    if (!file) return null;

    try {
      const fileExtension = file.name.split('.').pop();
      const fileName = `announcements/${Date.now()}_${Math.random().toString(36).substring(2, 15)}.${fileExtension}`;
      const storageRef = ref(storage, fileName);

      // Upload file with progress tracking
      const uploadTask = uploadBytes(storageRef, file);

      // Wait for upload to complete
      const snapshot = await uploadTask;

      // Get download URL
      const downloadURL = await getDownloadURL(snapshot.ref);

      return {
        url: downloadURL,
        path: fileName,
        name: file.name,
        type: file.type
      };
    } catch (error) {
      console.error("Error uploading file:", error);
      throw error;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      let attachmentData = null;

      // Upload attachment if exists
      if (formData.attachment && formData.attachment instanceof File) {
        try {
          attachmentData = await uploadFile(formData.attachment);
        // eslint-disable-next-line no-unused-vars
        } catch (error) {
          toast.error("Failed to upload attachment. Please try again.");
          setIsSubmitting(false);
          return;
        }
      }

      // Prepare announcement data
      const announcementData = {
        title: formData.title,
        message: formData.message,
        priority: formData.priority,
        author: currentUser?.displayName || 'Admin User',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      // Add attachment data if exists
      if (attachmentData) {
        announcementData.attachment = {
          name: attachmentData.name,
          url: attachmentData.url,
          path: attachmentData.path,
          type: attachmentData.type
        };
      }

      if (editingId) {
        // Update existing announcement
        const announcementRef = doc(db, 'announcements', editingId);
        await updateDoc(announcementRef, announcementData);

        // Update local state
        setAnnouncements(prev =>
          prev.map(item =>
            item.id === editingId
              ? {
                  ...item,
                  ...announcementData,
                  date: new Date().toISOString()
                }
              : item
          )
        );

        toast.success("Announcement updated successfully!");
      } else {
        // Add new announcement
        const announcementsRef = collection(db, 'announcements');
        const docRef = await addDoc(announcementsRef, announcementData);

        // Add to local state
        setAnnouncements(prev => [
          {
            id: docRef.id,
            ...announcementData,
            date: new Date().toISOString()
          },
          ...prev
        ]);

        toast.success("Announcement posted successfully!");
      }

      // Reset form
      setFormData({
        title: '',
        message: '',
        attachment: null,
        priority: 'normal'
      });
      setAttachmentPreview(null);
      setEditingId(null);
      setShowForm(false);
    } catch (error) {
      console.error("Error saving announcement:", error);
      toast.error("Failed to save announcement. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (announcement) => {
    setFormData({
      title: announcement.title,
      message: announcement.message,
      priority: announcement.priority,
      attachment: announcement.attachment ? { name: announcement.attachment.name } : null
    });
    setEditingId(announcement.id);
    setShowForm(true);

    // Scroll to the form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Show delete confirmation dialog
  const handleShowDeleteConfirmation = (announcement) => {
    setDeleteConfirmation({
      show: true,
      id: announcement.id,
      attachmentUrl: announcement.attachment?.path || null
    });
  };

  // Cancel delete
  const handleCancelDelete = () => {
    setDeleteConfirmation({ show: false, id: null, attachmentUrl: null });
  };

  // Delete announcement from Firestore
  const handleDelete = async () => {
    try {
      const { id, attachmentUrl } = deleteConfirmation;

      // Delete document from Firestore
      const announcementRef = doc(db, 'announcements', id);
      await deleteDoc(announcementRef);

      // Delete attachment from Storage if exists
      if (attachmentUrl) {
        const storageRef = ref(storage, attachmentUrl);
        try {
          await deleteObject(storageRef);
        } catch (storageError) {
          console.error("Error deleting file:", storageError);
          // Continue even if file deletion fails
        }
      }

      // Update local state
      setAnnouncements(prev => prev.filter(item => item.id !== id));

      // Reset delete confirmation
      setDeleteConfirmation({ show: false, id: null, attachmentUrl: null });

      toast.success("Announcement deleted successfully!");
    } catch (error) {
      console.error("Error deleting announcement:", error);
      toast.error("Failed to delete announcement. Please try again.");
      setDeleteConfirmation({ show: false, id: null, attachmentUrl: null });
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'normal': return 'bg-green-100 text-green-800';
      case 'low': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString) => {
    const options = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      {/* Toast Container for notifications */}
      <ToastContainer position="top-right" autoClose={3000} hideProgressBar={false} />

      {/* Delete Confirmation Dialog */}
      {deleteConfirmation.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="p-6 bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="flex items-center mb-4 text-red-600">
              <FaExclamationTriangle className="mr-2 text-xl" />
              <h3 className="text-lg font-medium">Confirm Delete</h3>
            </div>
            <p className="mb-6 text-gray-600">
              Are you sure you want to delete this announcement? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={handleCancelDelete}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
              >
                Delete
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
          } p-4 md:p-6`}>
          <div className="p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <FaBullhorn className="text-green-600" /> Announcements
              </h1>
              <button
                onClick={() => setShowForm(true)}
                className="px-4 py-2 text-white bg-green-600 rounded-md hover:bg-green-700 flex items-center gap-2"
              >
                <IoMdSend /> New Announcement
              </button>
            </div>

            {/* Announcement Form */}
            {showForm && (
              <div className="mb-8 p-4 border border-green-200 rounded-lg bg-green-50">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-800">
                    {editingId ? 'Edit Announcement' : 'Create New Announcement'}
                  </h2>
                  <button
                    onClick={() => {
                      setShowForm(false);
                      setEditingId(null);
                      setFormData({
                        title: '',
                        message: '',
                        attachment: null,
                        priority: 'normal'
                      });
                      setAttachmentPreview(null);
                    }}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <FaTimes />
                  </button>
                </div>

                <form onSubmit={handleSubmit}>
                  <div className="mb-4">
                    <label htmlFor="title" className="block mb-2 font-medium text-gray-700">
                      Title *
                    </label>
                    <input
                      type="text"
                      id="title"
                      name="title"
                      value={formData.title}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      required
                    />
                  </div>

                  <div className="mb-4">
                    <label htmlFor="message" className="block mb-2 font-medium text-gray-700">
                      Message *
                    </label>
                    <textarea
                      id="message"
                      name="message"
                      rows="5"
                      value={formData.message}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      required
                    ></textarea>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label htmlFor="priority" className="block mb-2 font-medium text-gray-700">
                        Priority
                      </label>
                      <select
                        id="priority"
                        name="priority"
                        value={formData.priority}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      >
                        <option value="high">High</option>
                        <option value="normal">Normal</option>
                        <option value="low">Low</option>
                      </select>
                    </div>

                    <div>
                      <label className="block mb-2 font-medium text-gray-700">
                        Attachment
                      </label>
                      {formData.attachment ? (
                        <div className="flex items-center justify-between p-2 bg-white border border-gray-300 rounded-md">
                          <div className="flex items-center">
                            <FaPaperclip className="text-gray-500 mr-2" />
                            <span className="text-sm truncate max-w-xs">
                              {formData.attachment.name}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={removeAttachment}
                            className="text-gray-500 hover:text-red-500"
                          >
                            <FaTimes />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center w-full">
                          <label className="flex flex-col items-center justify-center w-full p-4 border-2 border-gray-300 border-dashed rounded-md cursor-pointer bg-gray-50 hover:bg-gray-100">
                            <div className="flex flex-col items-center justify-center">
                              <FaPaperclip className="w-8 h-8 mb-2 text-gray-500" />
                              <p className="text-sm text-gray-500">
                                <span className="font-semibold">Click to upload</span> or drag and drop
                              </p>
                              <p className="text-xs text-gray-500">
                                PDF, DOC, JPG, PNG (MAX. 5MB)
                              </p>
                            </div>
                            <input
                              id="attachment"
                              name="attachment"
                              type="file"
                              className="hidden"
                              onChange={handleFileChange}
                              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  </div>

                  {attachmentPreview && (
                    <div className="mb-4">
                      <img
                        src={attachmentPreview}
                        alt="Preview"
                        className="max-w-full h-auto max-h-48 rounded-md border border-gray-300"
                      />
                    </div>
                  )}

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowForm(false);
                        setEditingId(null);
                        setFormData({
                          title: '',
                          message: '',
                          attachment: null,
                          priority: 'normal'
                        });
                        setAttachmentPreview(null);
                      }}
                      className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className={`px-4 py-2 text-white rounded-md flex items-center gap-2 ${
                        isSubmitting ? 'bg-green-400' : 'bg-green-600 hover:bg-green-700'
                      }`}
                    >
                      {isSubmitting ? (
                        <>
                          <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          {editingId ? 'Updating...' : 'Posting...'}
                        </>
                      ) : (
                        <>
                          <IoMdSend />
                          {editingId ? 'Update Announcement' : 'Post Announcement'}
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Announcements List */}
            <div className="space-y-4">
              {loading ? (
                <div className="flex justify-center items-center h-64">
                  <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
                </div>
              ) : announcements.length > 0 ? (
                announcements.map(announcement => (
                  <div key={announcement.id} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="text-lg font-semibold text-gray-800">
                            {announcement.title}
                          </h3>
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPriorityColor(announcement.priority)}`}>
                            {announcement.priority.charAt(0).toUpperCase() + announcement.priority.slice(1)}
                          </span>
                        </div>

                        <p className="text-gray-600 mb-3 whitespace-pre-line">
                          {announcement.message}
                        </p>

                        {announcement.attachment && (
                          <div className="mb-3">
                            <a
                              href={announcement.attachment.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center px-3 py-1 text-sm text-green-600 bg-green-50 rounded-md hover:underline"
                            >
                              <FaPaperclip className="mr-2" />
                              {announcement.attachment.name}
                            </a>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between text-sm text-gray-500">
                          <div className="flex items-center gap-4">
                            <span className="flex items-center">
                              <FaUserTie className="mr-1" />
                              {announcement.author}
                            </span>
                            <span className="flex items-center">
                              <FaCalendarAlt className="mr-1" />
                              {formatDate(announcement.date)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 mt-2 sm:mt-0">
                            <button
                              onClick={() => handleEdit(announcement)}
                              className="text-green-600 hover:text-green-800 flex items-center gap-1"
                            >
                              <FaEdit size={14} /> Edit
                            </button>
                            <button
                              onClick={() => handleShowDeleteConfirmation(announcement)}
                              className="text-red-600 hover:text-red-800 flex items-center gap-1"
                            >
                              <FaTrash size={14} /> Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-gray-500 rounded-lg bg-gray-50">
                  <FaBullhorn className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No announcements yet</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Create your first announcement to notify students
                  </p>
                  <button
                    onClick={() => setShowForm(true)}
                    className="mt-4 px-4 py-2 text-sm text-white bg-green-600 rounded-md hover:bg-green-700"
                  >
                    Create Announcement
                  </button>
                </div>
              )}
            </div>
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
}

export default Announcement;