import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../../firebase/firebaseConfig'; // Import Firebase services
import { signInWithEmailAndPassword } from 'firebase/auth'; // Import Auth functions
import { doc, getDoc } from 'firebase/firestore'; // Import Firestore functions

function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async () => {
        setIsLoading(true);
        setErrorMessage('');

        try {
            // Authenticate user
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            
            // Check user role in Firestore
            const userDocRef = doc(db, 'users', user.uid);
            const userDocSnap = await getDoc(userDocRef);
            
            if (userDocSnap.exists()) {
                const userData = userDocSnap.data();
                
                // Redirect based on role
                if (userData.role === 'admin') {
                    navigate('/admin');
                } else {
                    navigate('/dashboard');
                }
            } else {
                // Default to user dashboard if no role found
                navigate('/dashboard');
            }

        } catch (error) {
            console.error('Firebase Auth Error:', error);
            let errorMessage = 'Login failed. Please check your credentials.';
            if (error.code === 'auth/invalid-email') {
                errorMessage = 'Invalid email address format.';
            } else if (error.code === 'auth/user-disabled') {
                errorMessage = 'This user account has been disabled.';
            } else if (error.code === 'auth/user-not-found') {
                errorMessage = 'No user found with this email address.';
            } else if (error.code === 'auth/wrong-password') {
                errorMessage = 'Incorrect password.';
            }
            setErrorMessage(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !isLoginDisabled) {
            handleLogin();
        }
    };

    const isLoginDisabled = !email || !password || isLoading;

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-50">
            <div className="w-full max-w-md p-8 mx-4 bg-white rounded-lg shadow-lg sm:mx-0">
                <div className="flex flex-col items-center mb-8">
                    <div className="flex items-center justify-center w-16 h-16 mb-4 bg-green-100 rounded-full">
                        <span className="text-2xl">🔑</span>
                    </div>
                    <h1 className="text-2xl font-bold text-gray-800">Campus Suggestion System</h1>
                    <p className="text-gray-600">Login to access your account</p>
                </div>

                {errorMessage && (
                    <div className="p-3 mb-4 text-sm text-red-700 bg-red-100 rounded-md">
                        🔺 {errorMessage}
                    </div>
                )}

                <div className="mb-4">
                    <label htmlFor="email" className="block mb-2 text-sm font-medium text-gray-700">
                        Email
                    </label>
                    <input
                        type="email"
                        id="email"
                        className="w-full px-4 py-2 transition border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
                        placeholder="johndoe@gmail.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        onKeyPress={handleKeyPress}
                        autoComplete="username"
                        aria-describedby="emailHelp"
                    />
                    <p id="emailHelp" className="mt-1 text-xs text-gray-500">
                        Format: johndoe@gmail.com
                    </p>
                </div>

                <div className="mb-6">
                    <label htmlFor="password" className="block mb-2 text-sm font-medium text-gray-700">
                        Password
                    </label>
                    <div className="relative">
                        <input
                            type={showPassword ? "text" : "password"}
                            id="password"
                            className="w-full px-4 py-2 pr-10 transition border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            onKeyPress={handleKeyPress}
                            autoComplete="current-password"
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
                </div>

                <button
                    className={`w-full py-2 px-4 flex items-center justify-center gap-2 text-white font-medium rounded-md transition ${
                        isLoginDisabled 
                            ? 'bg-gray-400 cursor-not-allowed' 
                            : 'bg-green-600 hover:bg-green-700 focus:ring-2 focus:ring-green-500 focus:ring-offset-2'
                    }`}
                    onClick={handleLogin}
                    disabled={isLoginDisabled}
                >
                    {isLoading ? (
                        <>
                            <svg className="w-5 h-5 mr-2 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Authenticating...
                        </>
                    ) : (
                        <>
                            <span>🔓</span> Login
                        </>
                    )}
                </button>

                <div className="flex items-center justify-between mt-4 text-sm">
                    <a 
                        href="/reset-password" 
                        className="font-medium text-green-600 hover:text-green-800 hover:underline"
                    >
                        Forgot password?
                    </a>
                    <a 
                        href="/signup" 
                        className="font-medium text-green-600 hover:text-green-800 hover:underline"
                    >
                        Create new account
                    </a>
                </div>

                <div className="mt-6 text-xs text-center text-gray-500">
                    By logging in, you agree to our <a href="#" className="underline">Terms</a> and <a href="#" className="underline">Privacy Policy</a>
                </div>
            </div>
        </div>
    );
}

export default Login;