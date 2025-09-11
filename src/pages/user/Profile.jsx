import React, { useState, useEffect } from 'react';
import Nav from '../../components/user/Nav';
import Sidebar from '../../components/user/SideBar';
import { Link } from 'react-router-dom';
import Footer from '../../components/Footer';
import { auth, db } from '../../firebase/firebaseConfig'; // Import auth and db
import { doc, onSnapshot } from 'firebase/firestore'; // Import doc and onSnapshot
import { onAuthStateChanged } from 'firebase/auth'; // Import onAuthStateChanged
import defaultAvatar from '../../assets/images/avatar-placeholder.jpg'; // Default avatar

function Profile() {
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(null); // State to hold the authenticated user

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

  // Effect to get the authenticated user
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // Effect to fetch user data from Firestore in real-time
  useEffect(() => {
    let unsubscribeFirestore = () => {}; // Initialize unsubscribe function

    const fetchProfile = async () => {
      if (user) {
        setIsLoading(true);
        try {
          const userDocRef = doc(db, 'users', user.uid);
          
          // Set up a real-time listener
          unsubscribeFirestore = onSnapshot(userDocRef, (docSnap) => {
            if (docSnap.exists()) {
              const userData = docSnap.data();
              setProfileData({
                fullName: userData.fullName || 'N/A',
                matricNumber: userData.matricNumber || 'N/A',
                email: userData.email || 'N/A',
                // Add other profile fields you expect from Firestore here
                department: userData.department || 'N/A',
                profileImage: userData.profileImage || defaultAvatar, // Use a default or fetched image
                level: userData.level || 'N/A',
                faculty: userData.faculty || 'N/A',
                registrationDate: userData.registrationDate?.toDate().toLocaleDateString() || 'N/A', // Format date if it's a Timestamp
              });
              setIsLoading(false); // Set loading to false when data is received
            } else {
              console.log("No such user document!");
              setProfileData(null); // Or set to default empty state
              setIsLoading(false); // Set loading to false even if no document
            }
          }, (error) => {
            console.error('Error fetching profile:', error);
            setProfileData(null); // Or set to error state
            setIsLoading(false); // Set loading to false on error
          });

        } catch (error) {
          console.error('Error setting up profile listener:', error);
          setProfileData(null); // Or set to error state
          setIsLoading(false); // Set loading to false on error
        }
      } else {
        // Reset profile data if user logs out
        setProfileData(null);
        setIsLoading(false);
      }
    };

    fetchProfile();

    // Clean up the Firestore listener on component unmount or user change
    return () => unsubscribeFirestore();
  }, [user]); // Re-run when the user state changes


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
          } p-6`}>
          <div className="p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
            <div className="flex flex-col items-center justify-between mb-8 sm:flex-row">
              <div className="flex items-center mb-4 sm:mb-0">
                <div className="p-2 mr-3 rounded-lg bg-green-50">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <h1 className="text-2xl font-bold text-gray-800">My Profile</h1>
              </div>
              <div className="flex space-x-3">
                <Link
                  to="/edit-profile"
                  className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-green-600 border border-transparent rounded-md shadow-sm hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  Edit Profile
                </Link>
              </div>
            </div>

            {isLoading ? (
              <div className="flex justify-center py-12">
                <div className="w-8 h-8 border-4 border-green-400 rounded-full border-t-transparent animate-spin"></div>
              </div>
            ) : profileData ? (
              <div className="grid gap-8 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3"> {/* Adjusted grid columns */}
                <div className="sm:col-span-1"> {/* Profile image always full width on small screens */}
                  <div className="flex flex-col items-center p-6 border border-gray-200 rounded-lg">
                    {/* Use fetched profile image or a default */}
                    <img
                      src={profileData.profileImage || defaultAvatar}
                      alt="Profile"
                      className="object-cover w-32 h-32 mb-4 border-4 border-green-100 rounded-full"
                    />
                    <h2 className="text-xl font-semibold text-gray-800">{profileData.fullName}</h2>
                    <p className="text-gray-600">{profileData.matricNumber}</p>
                    <div className="w-full mt-4">
                      <Link
                        to="/change-password"
                        className="flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-green-600 border border-green-100 rounded-md bg-green-50 hover:bg-green-100 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                        Change Password
                      </Link>
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-1 md:col-span-2"> {/* Personal info takes more space on larger screens */}
                  <div className="p-6 border border-gray-200 rounded-lg">
                    <h3 className="pb-2 mb-6 text-lg font-semibold text-gray-800 border-b">Personal Information</h3>
                    <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2"> {/* Adjusted inner grid */}
                      <div>
                        <label className="block text-sm font-medium text-gray-500">Full Name</label>
                        <p className="mt-1 text-gray-800">{profileData.fullName}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-500">Matric Number</label>
                        <p className="mt-1 text-gray-800">{profileData.matricNumber}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-500">Email Address</label>
                        <p className="mt-1 text-gray-800">{profileData.email}</p>
                      </div>
                      {/* Display other fetched profile fields here */}
                      {profileData.department && (
                        <div>
                          <label className="block text-sm font-medium text-gray-500">Department</label>
                          <p className="mt-1 text-gray-800">{profileData.department}</p>
                        </div>
                      )}
                       {profileData.faculty && (
                        <div>
                          <label className="block text-sm font-medium text-gray-500">Faculty</label>
                          <p className="mt-1 text-gray-800">{profileData.faculty}</p>
                        </div>
                      )}
                       {profileData.level && (
                        <div>
                          <label className="block text-sm font-medium text-gray-500">Level</label>
                          <p className="mt-1 text-gray-800">{profileData.level}</p>
                        </div>
                      )}
                       {profileData.registrationDate && (
                        <div>
                          <label className="block text-sm font-medium text-gray-500">Registration Date</label>
                          <p className="mt-1 text-gray-800">{profileData.registrationDate}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center text-gray-500">
                Failed to load profile information. Please try again.
              </div>
            )}
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
}

export default Profile;
