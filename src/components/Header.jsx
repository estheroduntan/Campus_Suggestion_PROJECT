import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Fpi_logo from '../assets/images/fpi image.png';

function Header() {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 640); // sm breakpoint

    const toggleMobileMenu = () => {
        setIsMobileMenuOpen(!isMobileMenuOpen);
    };

    useEffect(() => {
        const handleResize = () => {
            const isNowDesktop = window.innerWidth >= 640;
            setIsDesktop(isNowDesktop);
            
            // Close mobile menu when resizing to desktop
            if (isNowDesktop) {
                setIsMobileMenuOpen(false);
            }
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    return (
        <header className="sticky top-0 z-50">
            {/* Promo Banner */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-green-200/80">
                <div className="container mx-auto px-4 py-2.5">
                <div className="flex justify-center items-center gap-2 text-sm text-green-800">
                    <span className="flex items-center gap-2">
                    <span className="text-lg animate-pulse">✨</span>
                    <span>Your messages remain completely anonymous</span>
                    </span>
                </div>
                </div>
            </div>

            {/* Main Navigation */}
            <nav className="w-full bg-white/95 backdrop-blur-sm shadow-sm">
                <div className="container mx-auto px-4 py-3 md:px-6 lg:py-3">
                    <div className="flex items-center justify-between">
                        {/* Logo */}
                        <Link to="/" className="focus:outline-none focus:ring-2 focus:ring-green-300 focus:ring-offset-2 rounded-md transition-all">
                            <img src={Fpi_logo} alt="Company Logo" className="w-12 h-auto hover:opacity-90 transition-opacity" />
                        </Link>

                        {/* Desktop Navigation - Conditionally rendered with JS */}
                        {isDesktop && (
                        <ul className="flex items-center gap-1 text-gray-800 text-[0.95rem] font-medium">
                            <li>
                                <Link 
                                    to="/" 
                                    className="hover:text-green-600 transition-colors py-2 px-4 rounded-md hover:bg-green-50 focus:outline-none focus:ring-2 focus:ring-green-300 focus:ring-offset-2"
                                >
                                    Home
                                </Link>
                            </li>
                            <li>
                                <Link 
                                    to="/faq" 
                                    className="hover:text-green-600 transition-colors py-2 px-4 rounded-md hover:bg-green-50 focus:outline-none focus:ring-2 focus:ring-green-300 focus:ring-offset-2"
                                >
                                    FAQ
                                </Link>
                            </li>
                            <li className="ml-2">
                                <Link 
                                    to="/login" 
                                    className="flex items-center justify-center gap-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white py-2.5 px-5 rounded-md transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-green-300 focus:ring-offset-2 shadow-sm hover:shadow-md"
                                >
                                    <svg 
                                    xmlns="http://www.w3.org/2000/svg" 
                                    className="w-5 h-5" 
                                    viewBox="0 0 20 20" 
                                    fill="currentColor"
                                    >
                                    <path 
                                        fillRule="evenodd" 
                                        d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-6-3a2 2 0 11-4 0 2 2 0 014 0zm-2 4a5 5 0 00-4.546 2.916A5.986 5.986 0 0010 16a5.986 5.986 0 004.546-2.084A5 5 0 0010 11z" 
                                        clipRule="evenodd" 
                                    />
                                    </svg>
                                    Login
                                </Link>
                            </li>
                        </ul>
                        )}

                        {/* Mobile Menu Button - Only shown on mobile */}
                        {!isDesktop && (
                        <button 
                            className="text-gray-700 focus:outline-none p-2 rounded-md focus:ring-2 focus:ring-green-300 focus:ring-offset-2 transition-all" 
                            aria-label="Toggle menu" 
                            onClick={toggleMobileMenu}
                        >
                            {isMobileMenuOpen ? (
                            <svg 
                                xmlns="http://www.w3.org/2000/svg" 
                                className="w-6 h-6" 
                                fill="none" 
                                viewBox="0 0 24 24" 
                                stroke="currentColor" 
                                strokeWidth={2}
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                            ) : (
                            <svg 
                                xmlns="http://www.w3.org/2000/svg" 
                                className="w-6 h-6" 
                                fill="none" 
                                viewBox="0 0 24 24" 
                                stroke="currentColor" 
                                strokeWidth={2}
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                            )}
                        </button>
                        )}
                    </div>
                </div>

                {/* Mobile Navigation - Only shown on mobile when toggled */}
                {!isDesktop && isMobileMenuOpen && (
                <div className="bg-white/95 backdrop-blur-sm border-t border-gray-200/80 shadow-md">
                    <div className="container mx-auto px-4 py-3">
                        <ul className="flex flex-col space-y-2 text-gray-800 font-medium">
                            <li>
                                <Link 
                                    to="/" 
                                    className="block py-3 px-4 hover:text-green-600 hover:bg-green-50 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-green-300 focus:ring-offset-2" 
                                    onClick={toggleMobileMenu}
                                >
                                    Home
                                </Link>
                            </li>
                            <li>
                                <Link 
                                    to="/faq" 
                                    className="block py-3 px-4 hover:text-green-600 hover:bg-green-50 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-green-300 focus:ring-offset-2" 
                                    onClick={toggleMobileMenu}
                                >
                                    FAQ
                                </Link>
                            </li>
                            <li className="mt-2">
                                <Link 
                                    to="/login" 
                                    className="flex items-center justify-center gap-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white py-2.5 px-4 rounded-md transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-green-300 focus:ring-offset-2"
                                    onClick={toggleMobileMenu}
                                >
                                    <svg 
                                    xmlns="http://www.w3.org/2000/svg" 
                                    className="w-5 h-5" 
                                    viewBox="0 0 20 20" 
                                    fill="currentColor"
                                    >
                                        <path 
                                            fillRule="evenodd" 
                                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-6-3a2 2 0 11-4 0 2 2 0 014 0zm-2 4a5 5 0 00-4.546 2.916A5.986 5.986 0 0010 16a5.986 5.986 0 004.546-2.084A5 5 0 0010 11z" 
                                            clipRule="evenodd" 
                                        />
                                    </svg>
                                    Login
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>
                )}
            </nav>
        </header>
    );
}

export default Header;