// src/App.jsx
import React from 'react';
import { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import './App.css';
import { useFirebase } from './firebase/FirebaseContext';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, doc, onSnapshot } from 'firebase/firestore';
const App = () => {
  const { auth, db } = useFirebase();
  const [currentUser, setCurrentUser] = useState(null);
  const [viewedAnnouncements, setViewedAnnouncements] = useState([]);
  const [unviewedCount, setUnviewedCount] = useState(0);
  const [allAnnouncements, setAllAnnouncements] = useState([]);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(true);
  const [firebaseInitialized, setFirebaseInitialized] = useState(false);

  // Check if Firebase services are available
  useEffect(() => {
    console.log("Checking Firebase initialization...", { auth, db });
    if (auth && db) {
      console.log("Firebase initialized successfully!");
      setFirebaseInitialized(true);
    } else {
      console.log("Firebase not initialized yet");
    }
  }, [auth, db]);

  // Get current user
  useEffect(() => {
    if (!firebaseInitialized) {
      console.log("Firebase not initialized - skipping auth state change listener");
      return;
    }
    
    console.log("Setting up auth state listener...");
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      console.log("Auth state changed:", user);
      setCurrentUser(user);

    });
    return () => unsubscribe();
  }, [firebaseInitialized]);

  // Fetch user's viewed announcements when user logs in
  useEffect(() => {
    if (!firebaseInitialized || !currentUser) {
      console.log("Skipping viewed announcements fetch - Firebase not initialized or no user");
      setViewedAnnouncements([]);
      return;
    }
    
    console.log("Fetching viewed announcements for user:", currentUser.uid);
    const userDocRef = doc(db, 'users', currentUser.uid);
    const unsubscribe = onSnapshot(userDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const userData = docSnap.data();
        console.log("Received user data:", userData);
        setViewedAnnouncements(userData.viewedAnnouncements || []);
      } else {
        console.log("User document does not exist");
        setViewedAnnouncements([]);
      }
    });
    return () => unsubscribe();
  }, [firebaseInitialized, currentUser]);

  // Fetch all announcements and set up real-time listener
  useEffect(() => {
    if (!firebaseInitialized) {
      console.log("Skipping announcements fetch - Firebase not initialized");
      return;
    }
    
    console.log("Fetching announcements...");
    setLoadingAnnouncements(true);
    const announcementsRef = collection(db, 'announcements');
    const unsubscribe = onSnapshot(announcementsRef, (snapshot) => {
      const fetchedAnnouncements = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      console.log("Received announcements:", fetchedAnnouncements.length);
      setAllAnnouncements(fetchedAnnouncements);
      setLoadingAnnouncements(false);
    });

    return () => unsubscribe();
  }, [firebaseInitialized]);

  // Calculate unviewed count whenever announcements or viewedAnnouncements change
  useEffect(() => {
    const count = allAnnouncements.filter(announcement => !viewedAnnouncements.includes(announcement.id)).length;
    setUnviewedCount(count);
  }, [allAnnouncements, viewedAnnouncements])

  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<Home />} />
      <Route path="/faqs" element={<Faqs />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/privacy" element={<Privacy />} />

      {/* Auth Routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* User Routes */}
      <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['student', 'admin']}><UserDashboard unviewedCount={unviewedCount} /></ProtectedRoute>} />
      <Route path="/submit" element={<ProtectedRoute allowedRoles={['student', 'admin']}><Submit unviewedCount={unviewedCount} /></ProtectedRoute>} />
      <Route path="/my-suggestions" element={<ProtectedRoute allowedRoles={['student', 'admin']}><MySuggestions unviewedCount={unviewedCount} /></ProtectedRoute>} />
      <Route path="/suggestion" element={<ProtectedRoute allowedRoles={['student', 'admin']}><Suggestion unviewedCount={unviewedCount} /></ProtectedRoute>} />
      <Route path="/view-my-suggestion/:id" element={<ProtectedRoute allowedRoles={['student', 'admin']}><ViewMySuggestion unviewedCount={unviewedCount} /></ProtectedRoute>} />
      <Route path="/view-my-suggestions/:id" element={<ProtectedRoute allowedRoles={['student', 'admin']}><ViewMySuggestion unviewedCount={unviewedCount} /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute allowedRoles={['student', 'admin']}><Profile unviewedCount={unviewedCount} /></ProtectedRoute>} />
      <Route path="/edit-suggestion/:id" element={<ProtectedRoute allowedRoles={['student', 'admin']}><EditSuggestion unviewedCount={unviewedCount} /></ProtectedRoute>} />
      <Route path="/suggestion-comments" element={<ProtectedRoute allowedRoles={['student', 'admin']}><SuggestionComments unviewedCount={unviewedCount} /></ProtectedRoute>} />
      <Route path="/edit-profile" element={<ProtectedRoute allowedRoles={['student', 'admin']}><EditProfile unviewedCount={unviewedCount} /></ProtectedRoute>} />
      <Route path="/change-password" element={<ProtectedRoute allowedRoles={['student', 'admin']}><ChangePassword unviewedCount={unviewedCount} /></ProtectedRoute>} />
      <Route path="/announcement" element={<ProtectedRoute allowedRoles={['student', 'admin']}><AnnouncementUser currentUser={currentUser} viewedAnnouncements={viewedAnnouncements} setViewedAnnouncements={setViewedAnnouncements} announcements={allAnnouncements} loading={loadingAnnouncements} unviewedCount={unviewedCount} /></ProtectedRoute>} />
      <Route path="/suggestion-comments/:id" element={<ProtectedRoute allowedRoles={['student', 'admin']}><SuggestionComments unviewedCount={unviewedCount} /></ProtectedRoute>} />
      <Route path="/suggestion/:id" element={<ProtectedRoute allowedRoles={['student', 'admin']}><Suggestion unviewedCount={unviewedCount} /></ProtectedRoute>} />

      {/* Admin Routes */}
      <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/suggestions" element={<ProtectedRoute allowedRoles={['admin']}><AdminSuggestions /></ProtectedRoute>} />
      <Route path="/admin/view-suggestion/:id" element={<ProtectedRoute allowedRoles={['admin']}><AdminViewSuggestion /></ProtectedRoute>} />
      <Route path="/admin/categories" element={<ProtectedRoute allowedRoles={['admin']}><Categories /></ProtectedRoute>} />
      <Route path="/admin/settings" element={<ProtectedRoute allowedRoles={['admin']}><Settings /></ProtectedRoute>} />
      <Route path="/admin/all-activities" element={<ProtectedRoute allowedRoles={['admin']}><AllActivities /></ProtectedRoute>} />
      <Route path="/admin/announcement" element={<ProtectedRoute allowedRoles={['admin']}><Announcement /></ProtectedRoute>} />
      <Route path="/admin/pending-suggestion" element={<ProtectedRoute allowedRoles={['admin']}><PendingSuggestion /></ProtectedRoute>} />
      <Route path="/admin/generate-report" element={<ProtectedRoute allowedRoles={['admin']}><GenerateReport /></ProtectedRoute>} />
      <Route path="/admin/ai-categorization" element={<ProtectedRoute allowedRoles={['admin']}><AICategorization /></ProtectedRoute>} />
      <Route path="/admin/data-utilities" element={<ProtectedRoute allowedRoles={['admin']}><DataUtilities /></ProtectedRoute>} />

      {/* Fallback */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

// Import ProtectedRoute component
import ProtectedRoute from './components/ProtectedRoute';

// Home and Utility
import Home from './pages/Index.jsx';
import Faqs from './pages/Faqs.jsx';
import NotFound from './pages/utility/NotFound.jsx';
import Terms from './pages/utility/Terms.jsx';
import Privacy from './pages/utility/Privacy.jsx';

// Auth Pages
import Login from './pages/auth/Login.jsx';
import Signup from './pages/auth/Signup.jsx';
import ResetPassword from './pages/auth/ResetPassword.jsx';

// User Pages
import UserDashboard from './pages/user/Dashboard.jsx';
import Submit from './pages/user/Submit.jsx';
import MySuggestions from './pages/user/MySuggestions.jsx';
import Suggestion from './pages/user/Suggestion.jsx';
import Profile from './pages/user/Profile.jsx';
import ViewMySuggestion from './pages/user/ViewMySuggestion.jsx';
import EditSuggestion from './pages/user/EditSuggestion.jsx';
import SuggestionComments from './pages/user/SuggestionComments.jsx';
import EditProfile from './pages/user/EditProfile.jsx';
import ChangePassword from './pages/user/ChangePassword.jsx';
import AnnouncementUser from './pages/user/Announcement.jsx';


// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import AdminSuggestions from './pages/admin/Suggestions.jsx';
import AdminViewSuggestion from './pages/admin/ViewSuggestion.jsx';
import Categories from './pages/admin/Categories.jsx';
import Settings from './pages/admin/Settings.jsx';
import AllActivities from './pages/admin/AllActivities.jsx';
import Announcement from './pages/admin/Announcement.jsx';
import PendingSuggestion from './pages/admin/PendingSuggestion.jsx';
import GenerateReport from './pages/admin/GenerateReport.jsx';
import AICategorization from './pages/admin/AICategorization.jsx';
import DataUtilities from './pages/admin/DataUtilities.jsx';


export default App;
