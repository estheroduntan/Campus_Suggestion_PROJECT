import React, { useState } from 'react';
import Nav from '../../components/admin/Nav';
import Sidebar from '../../components/admin/SideBar';
import Footer from '../../components/Footer';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { recalculateCategoryCounts, fixCategoryDataConsistency } from '../../utils/categoryUtils';

function DataUtilities() {
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [isFixingData, setIsFixingData] = useState(false);
  const [lastRecalculation, setLastRecalculation] = useState(null);
  const [lastDataFix, setLastDataFix] = useState(null);

  // Handle recalculating category counts
  const handleRecalculateCounts = async () => {
    setIsRecalculating(true);
    try {
      const updatedCounts = await recalculateCategoryCounts();
      setLastRecalculation({
        timestamp: new Date(),
        counts: updatedCounts
      });
      toast.success('Category counts updated successfully!');
    } catch (error) {
      console.error('Error recalculating counts:', error);
      toast.error('Failed to update category counts. Please try again.');
    } finally {
      setIsRecalculating(false);
    }
  };

  // Handle fixing category data consistency
  const handleFixDataConsistency = async () => {
    setIsFixingData(true);
    try {
      const updatedCount = await fixCategoryDataConsistency();
      setLastDataFix({
        timestamp: new Date(),
        updatedCount
      });
      
      if (updatedCount > 0) {
        toast.success(`Fixed category data for ${updatedCount} suggestions!`);
        // Also recalculate counts after fixing data
        setTimeout(() => {
          handleRecalculateCounts();
        }, 1000);
      } else {
        toast.info('No category data inconsistencies found.');
      }
    } catch (error) {
      console.error('Error fixing data consistency:', error);
      toast.error('Failed to fix category data consistency. Please try again.');
    } finally {
      setIsFixingData(false);
    }
  };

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
          <div className="p-6 bg-white rounded-lg shadow-sm">
            <div className="mb-8">
              <h1 className="flex items-center text-2xl font-bold text-gray-800">
                <span className="mr-2">🔧</span> Data Utilities
              </h1>
              <p className="text-gray-600">Tools to maintain and fix data consistency issues</p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Category Count Recalculation */}
              <div className="p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
                <div className="flex items-center mb-4">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-lg font-medium text-gray-900">Recalculate Category Counts</h3>
                    <p className="text-sm text-gray-500">Update suggestion counts for all categories</p>
                  </div>
                </div>
                
                <p className="mb-4 text-sm text-gray-600">
                  This will count all suggestions in each category and update the category documents with the correct counts.
                </p>

                {lastRecalculation && (
                  <div className="p-3 mb-4 bg-green-50 border border-green-200 rounded-md">
                    <p className="text-sm text-green-800">
                      <strong>Last run:</strong> {lastRecalculation.timestamp.toLocaleString()}
                    </p>
                    <p className="text-xs text-green-600 mt-1">
                      Updated {Object.keys(lastRecalculation.counts).length} categories
                    </p>
                  </div>
                )}

                <button
                  onClick={handleRecalculateCounts}
                  disabled={isRecalculating}
                  className="w-full inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isRecalculating ? (
                    <>
                      <svg className="w-4 h-4 mr-2 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      Recalculating...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      Recalculate Counts
                    </>
                  )}
                </button>
              </div>

              {/* Category Data Consistency Fix */}
              <div className="p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
                <div className="flex items-center mb-4">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-lg font-medium text-gray-900">Fix Category Data</h3>
                    <p className="text-sm text-gray-500">Normalize category data format</p>
                  </div>
                </div>
                
                <p className="mb-4 text-sm text-gray-600">
                  This will fix suggestions that have category data stored in object format and convert them to string format for consistency.
                </p>

                {lastDataFix && (
                  <div className="p-3 mb-4 bg-green-50 border border-green-200 rounded-md">
                    <p className="text-sm text-green-800">
                      <strong>Last run:</strong> {lastDataFix.timestamp.toLocaleString()}
                    </p>
                    <p className="text-xs text-green-600 mt-1">
                      Fixed {lastDataFix.updatedCount} suggestions
                    </p>
                  </div>
                )}

                <button
                  onClick={handleFixDataConsistency}
                  disabled={isFixingData}
                  className="w-full inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-md shadow-sm hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isFixingData ? (
                    <>
                      <svg className="w-4 h-4 mr-2 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      Fixing Data...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      Fix Data Consistency
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Instructions */}
            <div className="mt-8 p-4 bg-yellow-50 border border-yellow-200 rounded-md">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-yellow-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2h-1V9z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-yellow-800">
                    Usage Instructions
                  </h3>
                  <div className="mt-2 text-sm text-yellow-700">
                    <ul className="list-disc list-inside space-y-1">
                      <li>Run "Fix Data Consistency" first if you suspect category data format issues</li>
                      <li>Then run "Recalculate Category Counts" to ensure all counts are accurate</li>
                      <li>These operations are safe to run multiple times</li>
                      <li>Monitor the console for detailed logs during execution</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <Footer />
        </main>
      </div>
    </div>
  );
}

export default DataUtilities;
