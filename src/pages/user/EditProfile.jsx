import React, { useState, useEffect } from 'react';
import Nav from '../../components/user/Nav';
import Sidebar from '../../components/user/SideBar';
import { Link, useNavigate } from 'react-router-dom';
import Footer from '../../components/Footer';
import { auth, db } from '../../firebase/firebaseConfig'; // Import auth and db
import { doc, getDoc, updateDoc } from 'firebase/firestore'; // Import doc, getDoc, and updateDoc
import { onAuthStateChanged } from 'firebase/auth'; // Import onAuthStateChanged
import { uploadProfilePicture } from '../../utils/cloudinary';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

function EditProfile() {
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profileData, setProfileData] = useState(null); // Keep for initial loading state check if needed
  const [isLoading, setIsLoading] = useState(true);
  const [fullName, setFullName] = useState('');
  const [matricNumber, setMatricNumber] = useState(''); // Add state for matric number
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [level, setLevel] = useState('');
  const [faculty, setFaculty] = useState('');
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [user, setUser] = useState(null); // State to hold the authenticated user
  const navigate = useNavigate();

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

  // Effect to fetch user data from Firestore and populate form
  useEffect(() => {
    const fetchProfile = async () => {
      if (user) {
        setIsLoading(true);
        try {
          const userDocRef = doc(db, 'users', user.uid);
          const userDocSnap = await getDoc(userDocRef);
          if (userDocSnap.exists()) {
            const userData = userDocSnap.data();
            // Populate form fields with fetched data
            setFullName(userData.fullName || '');
            setMatricNumber(userData.matricNumber || ''); // Populate matric number state
            setEmail(userData.email || '');
            setDepartment(userData.department || '');
            setLevel(userData.level || '');
            setFaculty(userData.faculty || '');
            // Set profileData state as well if needed for rendering logic
            setProfileData(userData);
          } else {
            console.log("No such user document!");
            // Handle case where user document doesn't exist
            setProfileData(null);
          }
        } catch (error) {
          console.error('Error fetching profile:', error);
          // Handle error fetching profile
          setProfileData(null);
        } finally {
          setIsLoading(false);
        }
      } else {
        // Reset states if user logs out
        setFullName('');
        setMatricNumber(''); // Reset matric number state
        setEmail('');
        setDepartment('');
        setLevel('');
        setFaculty('');
        setProfileData(null);
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, [user]); // Re-run when the user state changes


  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      console.error("No authenticated user to update profile.");
      // Optionally show an error message
      return;
    }

    setIsSubmitting(true);
    try {
      let profileImageUrl = profileData.profileImage; // Corrected field name
      if (profilePicture) {
        profileImageUrl = await uploadProfilePicture(profilePicture);
      }

      const userDocRef = doc(db, 'users', user.uid);
      const updatedData = {
        fullName,
        matricNumber, // Include matric number in updated data
        // email: email, // Email is typically not managed by Firebase Auth, not updated directly in Firestore document
        department,
        level,
        faculty,
        profileImage: profileImageUrl, // Corrected field name
        // Include other fields if you add them to the form
      };

      await updateDoc(userDocRef, updatedData);

      toast.success('Profile updated successfully!');
      navigate('/profile'); // Redirect back to the profile page
    } catch (error) {
      console.error('Error updating profile:', error.message);
      toast.error(`Error updating profile: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-50">
        <div className="w-16 h-16 border-4 border-green-400 rounded-full border-t-transparent animate-spin"></div>
      </div>
    );
  }

  // Check if profileData is null after loading to show error/not found state
  if (!profileData && !isLoading) {
     return (
      <div className="flex justify-center items-center min-h-screen bg-gray-50">
        <div className="text-center text-gray-500">
          Failed to load profile information or user document not found.
        </div>
      </div>
    );
  }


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
          } p-6`}>
          <div className="p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center">
                <div className="p-2 mr-3 rounded-lg bg-yellow-50">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </div>
                <h1 className="text-2xl font-bold text-gray-800">Edit Profile</h1>
              </div>
              <Link
                to="/profile"
                className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18" />
                </svg>
                Back to Profile
              </Link>
            </div>

            {/* Render form only if profileData is available */}
            {profileData && (
              <form onSubmit={handleSubmit} className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-2">
                <div className="col-span-full">
                  <label htmlFor="profilePicture" className="block text-sm font-medium text-gray-700">
                    Profile Picture
                  </label>
                  <div className="mt-1 flex items-center">
                    <span className="inline-block h-12 w-12 rounded-full overflow-hidden bg-gray-100">
                      {profilePicturePreview ? (
                        <img className="h-full w-full object-cover" src={profilePicturePreview} alt="Profile Preview" />
                      ) : profileData.profileImage ? (
                        <img className="h-full w-full object-cover" src={profileData.profileImage} alt="Profile" />
                      ) : (
                        <svg className="h-full w-full text-gray-300" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M24 20.993V24H0v-2.997A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                      )}
                    </span>
                    <input
                      type="file"
                      id="profilePicture"
                      className="ml-5"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          setProfilePicture(file);
                          setProfilePicturePreview(URL.createObjectURL(file));
                        }
                      }}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="fullName" className="block text-sm font-medium text-gray-700">
                    Full Name
                  </label>
                  <input
                    type="text"
                    id="fullName"
                    className="mt-1 block w-full py-2 px-3 border border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 sm:text-sm"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
                 {/* Matric Number Input */}
                <div>
                  <label htmlFor="matricNumber" className="block text-sm font-medium text-gray-700">
                    Matric Number
                  </label>
                  <input
                    type="text"
                    id="matricNumber"
                    className="mt-1 block w-full py-2 px-3 border border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 sm:text-sm"
                    value={matricNumber}
                    onChange={(e) => setMatricNumber(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                    Email Address
                  </label>
                   {/* Email is typically not editable directly in profile data */}
                  <input
                    type="email"
                    id="email"
                    className="mt-1 block w-full py-2 px-3 border border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 sm:text-sm bg-gray-100 cursor-not-allowed"
                    value={email}
                    disabled // Disable email field
                  />
                </div>
                <div>
                  <label htmlFor="department" className="block text-sm font-medium text-gray-700">
                    Department
                  </label>
                  <input
                    type="text"
                    id="department"
                    className="mt-1 block w-full py-2 px-3 border border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 sm:text-sm"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="level" className="block text-sm font-medium text-gray-700">
                    Level
                  </label>
                  <input
                    type="text"
                    id="level"
                    className="mt-1 block w-full py-2 px-3 border border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 sm:text-sm"
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="faculty" className="block text-sm font-medium text-gray-700">
                    Faculty
                  </label>
                  <input
                    type="text"
                    id="faculty"
                    className="mt-1 block w-full py-2 px-3 border border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 sm:text-sm"
                    value={faculty}
                    onChange={(e) => setFaculty(e.target.value)}
                  />
                </div>
                {/* You can add more editable fields here */}

                <div className="col-span-full flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-green-600 border border-transparent rounded-md shadow-sm hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Saving...
                      </>
                    ) : (
                      <>
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l3 3m-3-3H17" />
                        </svg>
                        Save Changes
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
}

export default EditProfile;
