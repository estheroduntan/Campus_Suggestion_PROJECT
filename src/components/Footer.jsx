import React from 'react';

const Footer = () => {
  return (
    <footer className="mt-auto bg-white border-t border-gray-200 shadow-sm">
      <div className="flex flex-col items-center justify-between px-4 py-4 mx-auto text-sm text-gray-600 max-w-7xl md:flex-row">
        {/* Left side */}
        <div className="mb-2 text-center md:text-left md:mb-0">
          <span className="font-medium text-blue-600">Designed & Developed by:</span> Dr Mrs Esther Oduntan & Aleshinloye Itunu A. 
        </div>


        {/* Copyright */}
        <div className="text-center md:text-left">
          © {new Date().getFullYear()} Student Suggestion System. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;