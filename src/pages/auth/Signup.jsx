import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../../firebase/firebaseConfig'; // Import Firebase auth and db instances
import { createUserWithEmailAndPassword } from 'firebase/auth'; // Import Auth functions
import { doc, setDoc, getDoc } from 'firebase/firestore'; // Import Firestore functions
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth'; // Import Google Auth functions


function Signup() {
    const [formData, setFormData] = useState({
        fullName: '',
        matricNumber: '',
        email: '',
        password: '',
        confirmPassword: ''
    });
    const [errors, setErrors] = useState({});
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const validateForm = () => {
        const newErrors = {};
        
        if (!formData.fullName.trim()) {
            newErrors.fullName = 'Full name is required';
        }
        
        if (!formData.matricNumber.trim()) {
            newErrors.matricNumber = 'Matric number is required';
        }
        
        if (!formData.email.trim()) {
            newErrors.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = 'Please enter a valid email';
        }
        
        if (!formData.password) {
            newErrors.password = 'Password is required';
        } else if (formData.password.length < 8) {
            newErrors.password = 'Password must be at least 8 characters';
        }
        
        if (formData.password !== formData.confirmPassword) {
            newErrors.confirmPassword = 'Passwords do not match';
        }
        
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!validateForm()) return;
        
        setIsLoading(true);
        
        try {
            // 1. Create user with Firebase Auth
            const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
            const user = userCredential.user;

            // 2. Store additional user data in Firestore
            await setDoc(doc(db, "users", user.uid), {
                fullName: formData.fullName,
                matricNumber: formData.matricNumber,
                email: formData.email,
                role: 'student', // Assign default role
                registrationDate: new Date(),
                // Add other profile fields here if available in the form
            });

            console.log('User registered and data stored:', user.uid);
            // Redirect after successful registration
            navigate('/login', { state: { registrationSuccess: true } });

        } catch (error) {
            console.error('Firebase Auth Error:', error);
            let errorMessage = 'Registration failed. Please try again.';
            if (error.code === 'auth/email-already-in-use') {
                errorMessage = 'The email address is already in use.';
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = 'The email address is not valid.';
            } else if (error.code === 'auth/operation-not-allowed') {
                errorMessage = 'Email/password accounts are not enabled. Enable email/password sign-in in the Firebase console.';
            } else if (error.code === 'auth/weak-password') {
                errorMessage = 'The password is too weak.';
            }
            setErrors({ server: errorMessage });
        } finally {
            setIsLoading(false);
        }
    }
    const handleGoogleSignup = async () => {
        setIsLoading(true);
        setErrors({}); // Clear previous errors

        try {
            const provider = new GoogleAuthProvider();
            const result = await signInWithPopup(auth, provider);
            const user = result.user;

            // Check if the user is new
            // A common way to check if a user is new after signInWithPopup is to look at the 'isNewUser' flag
            // in the additionalUserInfo, but this is not always reliable across all providers.
            // A more robust way is to check if a document for this user already exists in your 'users' collection.
            const userDocRef = doc(db, "users", user.uid);
            const userDoc = await getDoc(userDocRef); // Need to import getDoc from firestore

            if (!userDoc.exists()) {
                // New user, store data in Firestore
                await setDoc(userDocRef, {
                    fullName: user.displayName || '', // Use display name from Google profile
                    email: user.email || '',
                    role: 'student', // Assign default role
                    registrationDate: new Date(),
                    // matricNumber is not available from Google, omit for now
                });
                console.log('New Google user registered and data stored:', user.uid);
            } else {
                console.log('Existing Google user logged in:', user.uid);
            }

            // Redirect after successful login/signup
            navigate('/dashboard');

        } catch (error) {
            console.error('Google Sign-up Error:', error);
            let errorMessage = 'Google Sign-up failed. Please try again.';
            if (error.code === 'auth/popup-closed-by-user') {
                errorMessage = 'Google Sign-up popup was closed.';
            } else if (error.code === 'auth/cancelled-popup-request') {
                 errorMessage = 'Multiple Google Sign-up popups were requested.';
            }
            // Add more specific error handling as needed
            setErrors({ server: errorMessage });
        } finally {
            setIsLoading(false);
        }
    };

    const isDisabled = !formData.fullName || !formData.matricNumber || 
                      !formData.email || !formData.password || 
                      !formData.confirmPassword || isLoading;

    return (
        <div className="flex items-center justify-center min-h-screen p-4 bg-gray-50">
            <div className="w-full max-w-md overflow-hidden bg-white rounded-lg shadow-md">
                <div className="p-6">
                    <div className="mb-6 text-center">
                        <div className="flex items-center justify-center w-12 h-12 mx-auto bg-green-100 rounded-full">
                            <span className="text-xl">📝</span>
                        </div>
                        <h2 className="mt-3 text-2xl font-bold text-gray-900">Create Student Account</h2>
                        <p className="mt-1 text-gray-600">Fill in your details to register</p>
                    </div>

                    {errors.server && (
                        <div className="p-3 mb-4 text-sm text-red-700 bg-red-100 rounded-md">
                            🔺 {errors.server}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        <div className="mb-4">
                            <label htmlFor="fullName" className="block mb-1 text-sm font-medium text-gray-700">
                                Full Name
                            </label>
                            <input
                                type="text"
                                id="fullName"
                                name="fullName"
                                className={`w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500 transition ${
                                    errors.fullName ? 'border-red-500' : 'border-gray-300'
                                }`}
                                placeholder="John Doe"
                                value={formData.fullName}
                                onChange={handleChange}
                            />
                            {errors.fullName && <p className="mt-1 text-sm text-red-600">{errors.fullName}</p>}
                        </div>

                        <div className="mb-4">
                            <label htmlFor="matricNumber" className="block mb-1 text-sm font-medium text-gray-700">
                                Matric Number
                            </label>
                            <input
                                type="text"
                                id="matricNumber"
                                name="matricNumber"
                                className={`w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500 transition ${
                                    errors.matricNumber ? 'border-red-500' : 'border-gray-300'
                                }`}
                                placeholder="MTR/CSC/2022/12345"
                                value={formData.matricNumber}
                                onChange={handleChange}
                            />
                            {errors.matricNumber && <p className="mt-1 text-sm text-red-600">{errors.matricNumber}</p>}
                        </div>

                        <div className="mb-4">
                            <label htmlFor="email" className="block mb-1 text-sm font-medium text-gray-700">
                                Email Address
                            </label>
                            <input
                                type="email"
                                id="email"
                                name="email"
                                className={`w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500 transition ${
                                    errors.email ? 'border-red-500' : 'border-gray-300'
                                }`}
                                placeholder="johndoe@student.edu.ng"
                                value={formData.email}
                                onChange={handleChange}
                            />
                            {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
                        </div>

                        <div className="mb-4">
                            <label htmlFor="password" className="block mb-1 text-sm font-medium text-gray-700">
                                Password
                            </label>
                            <div className="relative">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    id="password"
                                    name="password"
                                    className={`w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500 transition pr-10 ${
                                        errors.password ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                    placeholder="••••••••"
                                    value={formData.password}
                                    onChange={handleChange}
                                />
                                <button
                                    type="button"
                                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 hover:text-gray-700"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                >
                                    {showPassword ? '👁️' : '👁️'}
                                </button>
                            </div>
                            {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password}</p>}
                        </div>

                        <div className="mb-6">
                            <label htmlFor="confirmPassword" className="block mb-1 text-sm font-medium text-gray-700">
                                Confirm Password
                            </label>
                            <div className="relative">
                                <input
                                    type={showConfirmPassword ? "text" : "password"}
                                    id="confirmPassword"
                                    name="confirmPassword"
                                    className={`w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500 transition pr-10 ${
                                        errors.confirmPassword ? 'border-red-500' : 'border-gray-300'
                                    }`}
                                    placeholder="••••••••"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                />
                                <button
                                    type="button"
                                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 hover:text-gray-700"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                                >
                                    {showConfirmPassword ? '👁️' : '👁️'}
                                </button>
                            </div>
                            {errors.confirmPassword && <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>}
                        </div>

                        <button
                            type="submit"
                            disabled={isDisabled}
                            className={`w-full py-2 px-4 flex items-center justify-center gap-2 text-white font-medium rounded-md transition ${
                                isDisabled
                                    ? 'bg-gray-400 cursor-not-allowed'
                                    : 'bg-green-600 hover:bg-green-700 focus:ring-2 focus:ring-green-500 focus:ring-offset-2'
                            }`}
                        >
                            {isLoading ? (
                                <>
                                    <svg className="w-5 h-5 mr-2 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Registering...
                                </>
                            ) : (
                                <>
                                    <span>🚀</span> Register Account
                                </>
                            )}
                        </button>
                    </form>
<div className="mt-6 text-center">
                        <div className="relative my-6">
                            <div className="absolute inset-0 flex items-center" aria-hidden="true">
                                <div className="w-full border-t border-gray-300"></div>
                            </div>
                            <div className="relative flex justify-center text-sm">
                                <span className="px-2 bg-white text-gray-500">
                                    Or continue with
                                </span>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleGoogleSignup}
                            disabled={isLoading}
                            className={`w-full py-2 px-4 flex items-center justify-center gap-2 text-gray-700 font-medium rounded-md border border-gray-300 transition ${
                                isLoading
                                    ? 'bg-gray-100 cursor-not-allowed'
                                    : 'bg-white hover:bg-gray-50 focus:ring-2 focus:ring-green-500 focus:ring-offset-2'
                            }`}
                        >
                            {isLoading ? (
                                <>
                                    <svg className="w-5 h-5 mr-2 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Signing up with Google...
                                </>
                            ) : (
                                <>
                                    <svg className="w-5 h-5" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M44.5 20H24V28.8H36.4C35.8 32.1 33.6 34.9 30.4 36.8V42H37.8C42.1 38.2 44.5 32.5 44.5 26C44.5 24.2 44.3 22.1 44.5 20Z" fill="#4285F4"/>
                                        <path d="M24 45C30.6 45 36.2 42.9 40.5 39.2L33.1 33.9C31.1 35.3 28.6 36.2 26 36.2C21.1 36.2 16.9 33 15.4 28.5H7.8V33.8C10.1 38.3 16.5 42 24 45Z" fill="#34A853"/>
                                        <path d="M15.4 28.5C14.8 26.7 14.5 24.9 14.5 23C14.5 21.1 14.8 19.3 15.4 17.5V12.2H7.8C5.5 16.7 4.2 21.7 4.2 26C4.2 30.3 5.5 35.3 7.8 39.8L15.4 28.5Z" fill="#FBBC05"/>
                                        <path d="M24 9.8C27.5 9.8 30.6 11.1 33.1 13.6L40.7 6C36.2 2.3 30.6 0 24 0C16.5 0 10.1 3.7 7.8 8.2L15.4 13.5C16.9 9 21.1 5.8 26 5.8C28.6 5.8 31.1 6.7 33.1 8.1L30.6 10.6C28.6 8.6 26.4 7.8 24 7.8C19.1 7.8 14.9 11 13.4 15.5L5.8 10.2C8.1 5.7 14.5 2 22 0C28.6 0 34.2 2.3 38.7 6.1L46.3 13.7L41 19C38.5 16.5 35.4 15.2 32 15.2C27.1 15.2 22.9 18.4 21.4 22.9L13.8 17.6C16.1 13.1 22.5 9.4 30 7.4L32.5 9.9C30.5 11.9 28.3 12.7 26 12.7C21.1 12.7 16.9 15.9 15.4 20.4L7.8 15.1C10.1 10.6 16.5 6.9 24 9.8Z" fill="#EA4335"/>
                                    </svg>
                                    Sign up with Google
                                </>
                            )}
                        </button>
                    </div>

                    <div className="mt-4 text-sm text-center text-gray-600">
                        Already have an account?{' '}
                        <a 
                            href="/login" 
                            className="font-medium text-green-600 hover:text-green-800 hover:underline"
                        >
                            Sign in here
                        </a>
                    </div>
                </div>
                
                <div className="px-6 py-4 text-xs text-center text-gray-500 bg-gray-50">
                    By registering, you agree to our <a href="#" className="underline">Terms of Service</a> and <a href="#" className="underline">Privacy Policy</a>
                </div>
            </div>
        </div>
    );
}

export default Signup;