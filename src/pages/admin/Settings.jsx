import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Nav from '../../components/admin/Nav';
import Sidebar from '../../components/admin/SideBar';
import Footer from '../../components/Footer';
import { db, auth } from '../../firebase/firebaseConfig';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

function Settings() {
  const navigate = useNavigate();

  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [aiCategorizationEnabled, setAiCategorizationEnabled] = useState(true);
  const [autoApprovalThreshold, setAutoApprovalThreshold] = useState(50);
  const [emailNotificationsEnabled, setEmailNotificationsEnabled] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);

  // Check authentication
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        // User is signed in
        setCurrentUser(user);
      } else {
        // User is signed out, redirect to login
        navigate('/admin/login');
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  // Load settings from Firestore
  useEffect(() => {
    if (!currentUser) return;

    const fetchSettings = async () => {
      try {
        setLoading(true);
        const settingsRef = doc(db, 'settings', 'appConfig');
        const settingsSnap = await getDoc(settingsRef);

        if (settingsSnap.exists()) {
          const data = settingsSnap.data();
          setAiCategorizationEnabled(data.aiCategorizationEnabled ?? true);
          setAutoApprovalThreshold(data.autoApprovalThreshold ?? 50);
          setEmailNotificationsEnabled(data.emailNotificationsEnabled ?? true);
        } else {
          // If settings don't exist yet, create them with default values
          await setDoc(settingsRef, {
            aiCategorizationEnabled: true,
            autoApprovalThreshold: 50,
            emailNotificationsEnabled: true,
            updatedAt: new Date(),
            updatedBy: currentUser.uid
          });
        }
      } catch (error) {
        console.error('Error loading settings:', error);
        toast.error('Failed to load settings');
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, [currentUser]);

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

  const handleSaveConfiguration = async () => {
    if (!currentUser) return;

    setIsSaving(true);
    try {
      const settingsRef = doc(db, 'settings', 'appConfig');
      await setDoc(settingsRef, {
        aiCategorizationEnabled,
        autoApprovalThreshold,
        emailNotificationsEnabled,
        updatedAt: new Date(),
        updatedBy: currentUser.uid
      }, { merge: true });

      toast.success('Settings saved successfully!');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      {/* Toast notifications */}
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
          <div className="p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
            <div className="mb-8">
              <div className="flex items-center mb-6">
                <div className="p-2 mr-3 rounded-lg bg-green-50">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <h1 className="text-2xl font-bold text-gray-800">System Settings</h1>
              </div>

              <div className="space-y-6">
                {/* AI Categorization */}
                <div className="p-4 border border-gray-100 rounded-lg bg-gray-50">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                    <div className="mb-3 md:mb-0">
                      <h2 className="flex items-center text-lg font-semibold text-gray-800">
                        <span className="mr-2">🤖</span> AI Categorization
                      </h2>
                      <p className="text-sm text-gray-500">Enable AI-powered automatic content categorization</p>

                      <div className="mt-2 text-sm text-gray-600">
                        <p className="mb-1">When enabled:</p>
                        <ul className="list-disc pl-5 space-y-1">
                          <li>Users won't need to select a category when submitting suggestions</li>
                          <li>The system will automatically analyze suggestion content and assign the most relevant category</li>
                          <li><strong>Important:</strong> The AI will only select from categories that you have added to the system</li>
                          <li>For best results, make sure to add all relevant categories in the Categories section</li>
                          <li>The AI uses keyword matching to find the most appropriate category for each suggestion</li>
                        </ul>
                      </div>
                    </div>
                    <div className="relative w-full md:w-40">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={aiCategorizationEnabled}
                          onChange={() => setAiCategorizationEnabled(!aiCategorizationEnabled)}
                          disabled={loading || isSaving}
                        />
                        <div className={`w-11 h-6 ${loading ? 'bg-gray-300' : 'bg-gray-200'} peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600`}></div>
                        <span className="ml-3 text-sm font-medium text-gray-700">
                          {loading ? 'Loading...' : (aiCategorizationEnabled ? 'Enabled' : 'Disabled')}
                        </span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Auto-Approval Threshold */}
                <div className="p-4 border border-gray-100 rounded-lg bg-gray-50">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                    <div className="mb-3 md:mb-0">
                      <h2 className="flex items-center text-lg font-semibold text-gray-800">
                        <span className="mr-2">🗳️</span> Auto-Approval Threshold
                      </h2>
                      <p className="text-sm text-gray-500">Set the minimum votes required for automatic approval</p>
                    </div>
                    <div className="relative w-full md:w-40">
                      <div className="flex items-center">
                        <input
                          type="range"
                          min="0"
                          max="100"
                          step="5"
                          className="w-full h-2 mr-4 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                          value={autoApprovalThreshold}
                          onChange={(e) => setAutoApprovalThreshold(parseInt(e.target.value, 10))}
                        />
                        <div className="flex items-center justify-center w-16 px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg">
                          {autoApprovalThreshold}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Email Notifications */}
                {/*<div className="p-4 border border-gray-100 rounded-lg bg-gray-50">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                    <div className="mb-3 md:mb-0">
                      <h2 className="flex items-center text-lg font-semibold text-gray-800">
                        <span className="mr-2">📧</span> Email Notifications
                      </h2>
                      <p className="text-sm text-gray-500">Receive email alerts for important system events</p>
                    </div>
                    <div className="relative w-full md:w-40">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={emailNotificationsEnabled}
                          onChange={() => setEmailNotificationsEnabled(!emailNotificationsEnabled)}
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
                        <span className="ml-3 text-sm font-medium text-gray-700">
                          {emailNotificationsEnabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </label>
                    </div>
                  </div>
                </div>*/}
              </div>

              <div className="flex justify-end mt-8 space-x-3">
                <button
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveConfiguration}
                  disabled={isSaving}
                  className={`inline-flex items-center px-4 py-2 text-sm font-medium text-white rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 ${
                    isSaving ? 'bg-green-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700'
                  }`}
                >
                  {isSaving ? (
                    <>
                      <svg className="w-4 h-4 mr-2 -ml-1 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Saving...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 mr-2 -ml-1" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
}

export default Settings;