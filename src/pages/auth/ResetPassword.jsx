import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sendPasswordResetEmail } from 'firebase/auth'; // Import Auth function
import { auth } from '../../firebase/firebaseConfig'; // Import Firebase auth instance

function ResetPassword() {
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!email) {
            setError('Please enter your email address');
            return;
        }
        
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setError('Please enter a valid email address');
            return;
        }

        setIsLoading(true);
        setError('');
        
        try {
            await sendPasswordResetEmail(auth, email);
            setSuccess(true);
        } catch (error) {
            console.error('Firebase Auth Error:', error);
            let errorMessage = 'Failed to send reset link. Please try again.';
            if (error.code === 'auth/user-not-found') {
                errorMessage = 'No user found with that email address.';
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = 'The email address is not valid.';
            }
            // Add more specific error handling as needed
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen p-4 bg-gray-50">
            <div className="w-full max-w-md overflow-hidden bg-white rounded-lg shadow-md">
                <div className="p-4 text-center bg-gradient-to-r from-green-600 to-green-500">
                    <div className="inline-flex items-center justify-center w-12 h-12 mx-auto mb-3 bg-green-100 rounded-full">
                        <span className="text-xl">🔒</span>
                    </div>
                    <h2 className="text-xl font-bold text-white">Reset Your Password</h2>
                </div>
                
                <div className="p-6">
                    {success ? (
                        <div className="text-center">
                            <div className="inline-flex items-center justify-center w-16 h-16 mx-auto mb-4 bg-green-100 rounded-full">
                                <span className="text-2xl">📨</span>
                            </div>
                            <h3 className="mb-2 text-lg font-medium text-gray-900">Reset Link Sent!</h3>
                            <p className="mb-6 text-gray-600">
                                We've sent a password reset link to <span className="font-semibold">{email}</span>.
                                Please check your inbox and follow the instructions.
                            </p>
                            <button
                                onClick={() => navigate('/login')}
                                className="w-full px-4 py-2 font-medium text-white bg-green-600 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                            >
                                Return to Login
                            </button>
                        </div>
                    ) : (
                        <>
                            <p className="mb-6 text-center text-gray-600">
                                Enter the email address associated with your account and we'll send you a link to reset your password.
                            </p>
                            
                            {error && (
                                <div className="p-3 mb-4 text-sm text-red-700 bg-red-100 rounded-md">
                                    ⚠️ {error}
                                </div>
                            )}
                            
                            <form onSubmit={handleSubmit}>
                                <div className="mb-4">
                                    <label htmlFor="email" className="block mb-2 text-sm font-medium text-gray-700">
                                        Email Address
                                    </label>
                                    <input
                                        type="email"
                                        id="email"
                                        className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
                                        placeholder="your@email.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        autoFocus
                                    />
                                </div>
                                
                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className={`w-full py-2 px-4 flex items-center justify-center gap-2 text-white font-medium rounded-md transition ${
                                        isLoading
                                            ? 'bg-green-400 cursor-not-allowed'
                                            : 'bg-green-600 hover:bg-green-700 focus:ring-2 focus:ring-green-500 focus:ring-offset-2'
                                    }`}
                                >
                                    {isLoading ? (
                                        <>
                                            <svg className="w-5 h-5 mr-2 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            Sending...
                                        </>
                                    ) : (
                                        <>
                                            <span>📩</span> Send Reset Link
                                        </>
                                    )}
                                </button>
                            </form>
                            
                            <div className="mt-4 text-sm text-center">
                                <button
                                    onClick={() => navigate('/login')}
                                    className="font-medium text-green-600 hover:text-green-800 hover:underline"
                                >
                                    ← Back to login
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

export default ResetPassword;