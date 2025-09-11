import React from 'react'
import { Link } from 'react-router-dom'

const Hero = () => {
    return (
        <div className="relative z-10">
            {/* Headline Section */}
            <div className="flex justify-center px-4 mt-6 sm:px-6 lg:px-8 sm:mt-8">
                <div className="flex flex-col items-center w-full max-w-3xl space-y-4 text-center">
                    <h1 className="text-2xl font-bold leading-tight text-green-900 sm:text-4xl md:text-5xl">
                        Welcome to <span className="text-green-600">FPI Suggestion Box</span>
                    </h1>
                    
                    <p className="text-2xl font-medium text-gray-800 sm:text-3xl md:text-4xl">
                        Toward fostering <span className="relative inline-block">
                        <span className="relative z-10">Ubiquitous Communication</span>
                        <span className="absolute bottom-0 left-0 w-full h-2 bg-green-200 opacity-50 -z-1"></span>
                        </span>
                    </p>
                
                    <p className="max-w-2xl mt-2 text-base leading-relaxed text-gray-600 sm:text-lg md:text-xl">
                    Your voice matters! Share your ideas, feedback, or concerns to help us improve your learning experience and campus environment. All suggestions are welcome and reviewed with care.
                    </p>
                </div>
            </div>
            
            {/* Action Buttons */}
            <div className="flex items-center justify-center gap-4 px-4 mt-8 mb-10 sm:flex-row sm:mt-10">
                {/* Get App Button */}
                <button 
                    type="button" 
                    className="relative inline-flex items-center justify-center px-6 py-3.5 text-sm font-medium text-white bg-gray-800 rounded-lg shadow-sm hover:bg-gray-700 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 group"
                    title="Mobile app coming soon!"
                >
                    <span className="mr-2">📱</span>
                    Get App
                    <span className="absolute w-3 h-3 bg-green-400 rounded-full -right-1 -top-1 animate-pulse"></span>
                    
                    {/* Coming soon badge */}
                    <span className="absolute -top-2 -right-2 bg-amber-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full transform scale-0 group-hover:scale-100 transition-transform duration-200">
                        SOON
                    </span>
                </button>
            
                {/* Member's Login Button */}
                <Link to="/dashboard" className="relative inline-flex items-center justify-center p-0.5 overflow-hidden text-sm font-medium text-green-900 rounded-lg group bg-gradient-to-br from-green-500 to-amber-300 hover:from-green-600 hover:to-amber-400 hover:text-white focus:ring-4 focus:outline-none focus:ring-green-200 transition-all duration-300">
                    <span className="relative px-6 py-3.5 transition-all ease-in duration-75 bg-white rounded-md group-hover:bg-opacity-0 flex items-center gap-2">
                        <span>Dashboard</span>
                        <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className="w-5 h-5" 
                        viewBox="0 0 24 24" 
                        fill="none" 
                        stroke="currentColor" 
                        strokeWidth="2" 
                        strokeLinecap="round" 
                        strokeLinejoin="round"
                        >
                        <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
                        <path d="M6.376 18.91a6 6 0 0 1 11.249.003" />
                        <circle cx="12" cy="11" r="4" />
                        </svg>
                    </span>
                </Link>
            </div>
        </div>
    )
}

export default Hero
