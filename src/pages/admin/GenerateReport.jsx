import React, { useState, useEffect } from 'react';
import Nav from '../../components/admin/Nav';
import Sidebar from '../../components/admin/SideBar';
import Footer from '../../components/Footer';
import {
  FaFileAlt,
  FaFileExcel,
  FaFilePdf,
  FaCalendarAlt,
  FaFilter,
  FaDownload,
  FaChartBar,
  FaChartLine,
  FaChartPie,
  FaExclamationTriangle,
  FaSpinner
} from 'react-icons/fa';
import { DateRangePicker } from 'react-date-range';
import 'react-date-range/dist/styles.css';
import 'react-date-range/dist/theme/default.css';
import { fetchReportData } from '../../utils/reportDataFetcher';
import {
  generatePDFReport,
  generateExcelReport,
  getReportColumns,
  filterReportData,
  formatDate as formatDateUtil
} from '../../utils/reportUtils';
import { saveAs } from 'file-saver';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '../../firebase/firebaseConfig';

function GenerateReport() {
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [reportType, setReportType] = useState('suggestions');

  // Set default date range to last 30 days
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 30);

  const [dateRange, setDateRange] = useState([
    {
      startDate: startDate,
      endDate: endDate,
      key: 'selection'
    }
  ]);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [filters, setFilters] = useState({
    status: 'all',
    category: 'all',
    minVotes: 0
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [filteredData, setFilteredData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [reportFormat, setReportFormat] = useState('pdf');
  const [categories, setCategories] = useState([]);
  const [previewData, setPreviewData] = useState(null);

  // Fetch categories for filter dropdown
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const categoriesRef = collection(db, 'categories');
        const q = query(categoriesRef, orderBy('name'));
        const querySnapshot = await getDocs(q);

        const fetchedCategories = [];
        querySnapshot.forEach((doc) => {
          const categoryData = doc.data();
          fetchedCategories.push({
            value: categoryData.name.toLowerCase(),
            label: categoryData.name,
            emoji: categoryData.emoji || '📝'
          });
        });

        // Add "All Categories" option at the beginning
        fetchedCategories.unshift({ value: 'all', label: 'All Categories' });
        setCategories(fetchedCategories);
      } catch (error) {
        console.error('Error fetching categories:', error);
        toast.error('Failed to load categories');
      }
    };

    fetchCategories();
  }, []);

  // Handle window resize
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

  // Fetch report data when report type or date range changes
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        const data = await fetchReportData(
          reportType,
          dateRange[0].startDate,
          dateRange[0].endDate
        );

        // Apply filters to the data
        const filtered = filterReportData(data, {
          startDate: dateRange[0].startDate,
          endDate: dateRange[0].endDate
        }, filters);

        setFilteredData(filtered);

        // Generate preview data
        generatePreviewData(filtered);
      } catch (error) {
        console.error('Error fetching report data:', error);
        setError('Failed to load report data. Please try again.');
        toast.error('Failed to load report data');
      } finally {
        setLoading(false);
      }
    };

    // Only fetch data if date range is valid
    if (dateRange[0].startDate && dateRange[0].endDate) {
      fetchData();
    }
  }, [reportType, dateRange, filters]);

  const reportTypes = [
    { value: 'suggestions', label: 'Suggestions Report' },
    { value: 'activities', label: 'User Activities' },
    { value: 'votes', label: 'Voting Trends' },
    { value: 'categories', label: 'Category Analysis' }
  ];

  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'pending', label: 'Pending' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'implemented', label: 'Implemented' }
  ];

  const categoryOptions = [
    { value: 'all', label: 'All Categories' },
    { value: 'academics', label: 'Academics' },
    { value: 'facilities', label: 'Facilities' },
    { value: 'services', label: 'Student Services' },
    { value: 'technology', label: 'Technology' },
    { value: 'campus-life', label: 'Campus Life' }
  ];

  // Generate preview data for the report
  const generatePreviewData = (data) => {
    if (!data || data.length === 0) {
      setPreviewData(null);
      return;
    }

    // Get columns for the current report type
    const columns = getReportColumns(reportType);

    // Create preview data with limited rows
    const previewRows = data.slice(0, 5).map(item => {
      const row = {};
      columns.forEach(column => {
        if (typeof column.selector === 'function') {
          row[column.name] = column.selector(item);
        } else {
          row[column.name] = item[column.selector];
        }
      });
      return row;
    });

    setPreviewData({
      columns: columns.map(col => col.name),
      rows: previewRows,
      totalRows: data.length
    });
  };

  // Generate and download the report
  const handleGenerateReport = async () => {
    if (filteredData.length === 0) {
      toast.warning('No data available for the selected filters');
      return;
    }

    setIsGenerating(true);

    try {
      // Get report title based on type
      const reportTitle = reportTypes.find(type => type.value === reportType)?.label || 'Report';

      // Get columns for the current report type
      const columns = getReportColumns(reportType);

      // Generate report based on selected format
      if (reportFormat === 'pdf') {
        // Generate PDF report
        const doc = generatePDFReport(
          reportTitle,
          filteredData,
          columns,
          filters,
          {
            startDate: dateRange[0].startDate,
            endDate: dateRange[0].endDate
          }
        );

        // Save the PDF
        doc.save(`${reportTitle.replace(/\s+/g, '-').toLowerCase()}-${new Date().toISOString().split('T')[0]}.pdf`);

        toast.success('PDF report generated successfully');
      } else {
        // Generate Excel report
        const excelBlob = generateExcelReport(
          reportTitle,
          filteredData,
          columns,
          filters,
          {
            startDate: dateRange[0].startDate,
            endDate: dateRange[0].endDate
          }
        );

        // Save the Excel file
        saveAs(excelBlob, `${reportTitle.replace(/\s+/g, '-').toLowerCase()}-${new Date().toISOString().split('T')[0]}.xlsx`);

        toast.success('Excel report generated successfully');
      }
    } catch (error) {
      console.error('Error generating report:', error);
      toast.error('Failed to generate report');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <ToastContainer position="top-right" autoClose={3000} />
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
          } p-4 md:p-6`}>
          <div className="p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
              <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <FaFileAlt className="text-green-600" /> Generate Reports
              </h1>
            </div>

            {/* Report Configuration */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 mb-8">
              {/* Report Type Selection */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Report Type
                </label>
                <div className="grid grid-cols-1 xs:grid-cols-2 gap-2">
                  {reportTypes.map((type) => (
                    <button
                      key={type.value}
                      onClick={() => setReportType(type.value)}
                      className={`px-3 py-2 text-sm rounded-md flex items-center gap-1 ${
                        reportType === type.value
                          ? 'bg-green-100 text-green-700 border border-green-300'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      <span className="flex-shrink-0">
                        {type.value === 'suggestions' && <FaFileAlt />}
                        {type.value === 'activities' && <FaChartBar />}
                        {type.value === 'votes' && <FaChartLine />}
                        {type.value === 'categories' && <FaChartPie />}
                      </span>
                      <span className="truncate">{type.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Date Range Selection */}
              <div className="space-y-2 relative">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date Range
                </label>
                <button
                  onClick={() => setShowDatePicker(!showDatePicker)}
                  className="w-full px-3 py-2 text-left bg-gray-100 rounded-md hover:bg-gray-200 flex items-center justify-between"
                >
                  <span className="flex items-center gap-2 truncate">
                    <FaCalendarAlt className="text-gray-500 flex-shrink-0" />
                    <span className="truncate">
                      {formatDate(dateRange[0].startDate)} - {formatDate(dateRange[0].endDate)}
                    </span>
                  </span>
                  <FaFilter className="text-gray-500 flex-shrink-0" />
                </button>
                {showDatePicker && (
                  <div className="absolute z-10 mt-1 bg-white border border-gray-300 rounded-md shadow-lg left-0 right-0 md:left-auto md:right-auto">
                    <div className="overflow-x-auto">
                      <DateRangePicker
                        ranges={dateRange}
                        onChange={item => setDateRange([item.selection])}
                        moveRangeOnFirstSelection={false}
                        months={window.innerWidth < 768 ? 1 : 2}
                        direction={window.innerWidth < 768 ? "vertical" : "horizontal"}
                        className="w-full"
                      />
                    </div>
                    <div className="flex justify-end p-2 border-t">
                      <button
                        onClick={() => setShowDatePicker(false)}
                        className="px-4 py-1 text-sm bg-green-600 text-white rounded-md"
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Report Format */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Export Format
                </label>
                <div className="flex gap-2">
                  {/*<button
                    onClick={() => setReportFormat('pdf')}
                    className={`px-3 py-2 rounded-md flex items-center gap-2 flex-1 justify-center ${
                      reportFormat === 'pdf'
                        ? 'bg-red-600 text-white'
                        : 'bg-red-100 text-red-700 hover:bg-red-200'
                    }`}
                  >
                    <FaFilePdf className="flex-shrink-0" /> <span>PDF</span>
                  </button>*/}
                  <button
                    onClick={() => setReportFormat('excel')}
                    className={`px-3 py-2 rounded-md flex items-center gap-2 flex-1 justify-center ${
                      reportFormat === 'excel'
                        ? 'bg-green-600 text-white'
                        : 'bg-green-100 text-green-700 hover:bg-green-200'
                    }`}
                  >
                    <FaFileExcel className="flex-shrink-0" /> <span>Excel</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Additional Filters */}
            <div className="bg-gray-50 rounded-lg p-4 mb-8">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-gray-700">Additional Filters</h3>
                <button
                  className="text-xs text-green-600 hover:text-green-800"
                  onClick={() => setFilters({
                    status: 'all',
                    category: 'all',
                    minVotes: 0
                  })}
                >
                  Reset Filters
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    id="status"
                    name="status"
                    value={filters.status}
                    onChange={handleFilterChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    {statusOptions.map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">
                    Category
                  </label>
                  <select
                    id="category"
                    name="category"
                    value={filters.category}
                    onChange={handleFilterChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    {categories.length > 0
                      ? categories.map(option => (
                          <option key={option.value} value={option.value}>
                            {option.emoji ? `${option.emoji} ` : ''}{option.label}
                          </option>
                        ))
                      : categoryOptions.map(option => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))
                    }
                  </select>
                </div>

                <div>
                  <label htmlFor="minVotes" className="block text-sm font-medium text-gray-700 mb-1">
                    Minimum Votes
                  </label>
                  <input
                    type="number"
                    id="minVotes"
                    name="minVotes"
                    min="0"
                    value={filters.minVotes}
                    onChange={handleFilterChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
              </div>
            </div>

            {/* Generate Report Button */}
            <div className="flex flex-col sm:flex-row justify-center items-center gap-4 mt-8">
              <div className="text-center text-sm text-gray-500">
                {filteredData.length > 0 ? (
                  <span>{filteredData.length} records match your filters</span>
                ) : loading ? (
                  <span>Loading data...</span>
                ) : (
                  <span>No data available for selected filters</span>
                )}
              </div>

              <button
                onClick={handleGenerateReport}
                disabled={isGenerating || filteredData.length === 0 || loading}
                className={`w-full sm:w-auto px-6 py-3 rounded-md flex items-center justify-center gap-2 ${
                  isGenerating || filteredData.length === 0 || loading
                    ? 'bg-gray-400 text-white cursor-not-allowed'
                    : 'bg-green-600 text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2'
                }`}
              >
                {isGenerating ? (
                  <>
                    <FaSpinner className="animate-spin" />
                    <span>Generating Report...</span>
                  </>
                ) : (
                  <>
                    <FaDownload />
                    <span>Generate EXECL Report</span>
                  </>
                )}
              </button>
            </div>

            {/* Report Preview Section */}
            <div className="mt-12">
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <FaChartBar className="text-green-500" /> Report Preview
              </h2>

              {loading ? (
                <div className="bg-gray-50 rounded-lg p-8 flex justify-center items-center h-64">
                  <div className="flex flex-col items-center">
                    <FaSpinner className="animate-spin text-green-500 text-3xl mb-2" />
                    <p className="text-gray-500">Loading report data...</p>
                  </div>
                </div>
              ) : error ? (
                <div className="bg-gray-50 rounded-lg p-8 flex justify-center items-center h-64">
                  <div className="flex flex-col items-center text-red-500">
                    <FaExclamationTriangle className="text-3xl mb-2" />
                    <p>{error}</p>
                    <button
                      onClick={() => window.location.reload()}
                      className="mt-4 px-4 py-2 bg-red-100 text-red-700 rounded-md hover:bg-red-200"
                    >
                      Retry
                    </button>
                  </div>
                </div>
              ) : filteredData.length === 0 ? (
                <div className="bg-gray-50 rounded-lg p-8 flex justify-center items-center h-64">
                  <div className="flex flex-col items-center text-gray-500">
                    <p>No data available for the selected filters</p>
                    <p className="text-sm mt-2">Try changing your filters or date range</p>
                  </div>
                </div>
              ) : (
                <div className="bg-gray-50 rounded-lg p-4 sm:p-6">
                  <div className="mb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                    <div>
                      <p className="text-gray-500 text-sm">
                        Showing preview of {Math.min(5, filteredData.length)} out of {filteredData.length} records
                      </p>
                      {previewData?.columns.length > 4 && (
                        <p className="text-xs text-gray-400 mt-1 flex items-center">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 9l3 3m0 0l-3 3m3-3H8m13 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          Scroll horizontally to see all columns
                        </p>
                      )}
                    </div>
                    <p className="text-sm text-gray-500">
                      Date Range: {formatDateUtil(dateRange[0].startDate)} - {formatDateUtil(dateRange[0].endDate)}
                    </p>
                  </div>

                  {/* Table with horizontal scrolling */}
                  <div className="border border-gray-200 rounded-lg overflow-hidden relative">
                    {/* This outer div constrains the width and enables the scrollbar */}
                    <div
                      className="overflow-x-auto w-full"
                      style={{
                        WebkitOverflowScrolling: 'touch',
                        scrollbarWidth: 'thin',
                        scrollbarColor: '#e5e7eb #f9fafb'
                      }}
                    >
                      {/* Force minimum width to ensure scrolling works properly */}
                      <div style={{ minWidth: '100%' }}>
                        <table className="w-full divide-y divide-gray-200">
                          <thead className="bg-gray-100">
                            <tr>
                              {previewData?.columns.map((column, index) => (
                                <th
                                  key={index}
                                  className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap"
                                  style={{ minWidth: '150px' }}
                                >
                                  {column}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {previewData?.rows.map((row, rowIndex) => (
                              <tr key={rowIndex} className={rowIndex % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                                {Object.values(row).map((cell, cellIndex) => (
                                  <td
                                    key={cellIndex}
                                    className="px-3 py-2 text-sm text-gray-700 whitespace-nowrap"
                                    style={{ maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis' }}
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Gradient indicators for horizontal scrolling */}
                    <div className="absolute top-0 right-0 pointer-events-none bg-gradient-to-l from-gray-50 to-transparent h-full w-8 opacity-75"></div>
                    <div className="absolute top-0 left-0 pointer-events-none bg-gradient-to-r from-gray-50 to-transparent h-full w-8 opacity-75"></div>
                  </div>

                  <div className="mt-4 text-center">
                    <p className="text-sm text-gray-500">
                      Generate the full report to see all {filteredData.length} records
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
}

export default GenerateReport;