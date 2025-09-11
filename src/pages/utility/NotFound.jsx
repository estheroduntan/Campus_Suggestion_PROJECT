// /src/pages/utility/NotFound.jsx
import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => {
  return (
    <div className="bg-gradient-to-br from-gray-100 via-green-50 to-gray-100 min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8 bg-white rounded-lg shadow-xl p-8">
            <div>
                <img
                    className="mx-auto h-24 w-auto"
                    src="https://img.freepik.com/free-vector/oops-404-error-with-broken-robot-concept_114360-5529.jpg?w=740&t=st=1714067287~exp=1714067887~hmac=567619598193452f8551c981712a5027859c418c4130023466d8b4991312909c" // Replace with your sticker/image URL
                    alt="Broken Robot Sticker"
                />
            </div>
            <div className="text-center">
                <h1 className="text-4xl font-extrabold text-green-600 tracking-tight mb-4">
                    Oops! Page Not Found
                </h1>
                <p className="mt-2 text-lg text-gray-600">
                    We're sorry, but the page you were looking for could not be found.
                </p>
                <p className="mt-6">
                    <Link
                    to="/"
                    className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                    >
                    <svg className="-ml-1 mr-2 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16l-4-4m0 0l4-4m-4 4h18m-4-4l-4 4m0 0l4 4m-4-4v12" />
                    </svg>
                    Go back home
                    </Link>
                </p>
            </div>
        </div>
    </div>
  );
};

export default NotFound;