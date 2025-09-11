// src/utils/reportUtils.js
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

/**
 * Generate a PDF report
 * @param {string} title - Report title
 * @param {Array} data - Data to include in the report
 * @param {Array} columns - Column definitions
 * @param {Object} filters - Applied filters
 * @param {Object} dateRange - Date range for the report
 * @returns {jsPDF} PDF document
 */
export const generatePDFReport = (title, data, columns, filters, dateRange) => {
  // Create a new PDF document
  const doc = new jsPDF();
  
  // Add title
  doc.setFontSize(18);
  doc.text(title, 14, 22);
  
  // Add report metadata
  doc.setFontSize(10);
  doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);
  doc.text(`Date Range: ${formatDate(dateRange.startDate)} - ${formatDate(dateRange.endDate)}`, 14, 35);
  
  // Add filters information
  let filterText = 'Filters: ';
  if (filters.status !== 'all') filterText += `Status: ${filters.status}, `;
  if (filters.category !== 'all') filterText += `Category: ${filters.category}, `;
  if (filters.minVotes > 0) filterText += `Min Votes: ${filters.minVotes}, `;
  
  // Remove trailing comma and space if there are filters
  if (filterText !== 'Filters: ') {
    filterText = filterText.slice(0, -2);
  } else {
    filterText += 'None';
  }
  
  doc.text(filterText, 14, 40);
  
  // Format data for the table
  const tableData = data.map(item => {
    return columns.map(column => {
      if (typeof column.selector === 'function') {
        return column.selector(item);
      }
      return item[column.selector];
    });
  });
  
  // Add the table
  doc.autoTable({
    startY: 45,
    head: [columns.map(col => col.name)],
    body: tableData,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [39, 174, 96], textColor: [255, 255, 255] }
  });
  
  return doc;
};

/**
 * Generate an Excel report
 * @param {string} title - Report title
 * @param {Array} data - Data to include in the report
 * @param {Array} columns - Column definitions
 * @param {Object} filters - Applied filters
 * @param {Object} dateRange - Date range for the report
 * @returns {Blob} Excel file as a Blob
 */
export const generateExcelReport = (title, data, columns, filters, dateRange) => {
  // Create a new workbook
  const wb = XLSX.utils.book_new();
  
  // Format data for the worksheet
  const wsData = [
    // Header row
    columns.map(col => col.name)
  ];
  
  // Data rows
  data.forEach(item => {
    const row = columns.map(column => {
      if (typeof column.selector === 'function') {
        return column.selector(item);
      }
      return item[column.selector];
    });
    wsData.push(row);
  });
  
  // Create worksheet
  const ws = XLSX.utils.aoa_to_sheet(wsData);
  
  // Add metadata to a separate sheet
  const metaData = [
    ['Report Title', title],
    ['Generated On', new Date().toLocaleString()],
    ['Date Range', `${formatDate(dateRange.startDate)} - ${formatDate(dateRange.endDate)}`],
    ['Filters', ''],
    ['Status', filters.status],
    ['Category', filters.category],
    ['Min Votes', filters.minVotes.toString()]
  ];
  
  const metaWs = XLSX.utils.aoa_to_sheet(metaData);
  
  // Add worksheets to workbook
  XLSX.utils.book_append_sheet(wb, ws, 'Report Data');
  XLSX.utils.book_append_sheet(wb, metaWs, 'Metadata');
  
  // Generate Excel file
  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  
  return new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
};

/**
 * Format a date object to a readable string
 * @param {Date} date - Date to format
 * @returns {string} Formatted date string
 */
export const formatDate = (date) => {
  if (!date) return 'N/A';
  
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

/**
 * Get column definitions for different report types
 * @param {string} reportType - Type of report
 * @returns {Array} Column definitions
 */
export const getReportColumns = (reportType) => {
  switch (reportType) {
    case 'suggestions':
      return [
        { name: 'ID', selector: 'id' },
        { name: 'Title', selector: 'title' },
        { name: 'Category', selector: 'category' },
        { name: 'Status', selector: 'status' },
        { name: 'Votes', selector: 'votes' },
        { name: 'Submitted By', selector: 'submittedBy' },
        { name: 'Date', selector: 'date' },
        { name: 'AI Categorized', selector: item => item.aiCategorized ? 'Yes' : 'No' },
        { name: 'AI Confidence', selector: item => item.aiCategorized ? `${item.aiConfidence}%` : 'N/A' }
      ];
    
    case 'activities':
      return [
        { name: 'User', selector: 'user' },
        { name: 'Action', selector: 'action' },
        { name: 'Target', selector: 'target' },
        { name: 'Date', selector: 'date' },
        { name: 'Details', selector: 'details' }
      ];
    
    case 'votes':
      return [
        { name: 'Suggestion ID', selector: 'suggestionId' },
        { name: 'Suggestion Title', selector: 'title' },
        { name: 'Total Votes', selector: 'totalVotes' },
        { name: 'Upvotes', selector: 'upvotes' },
        { name: 'Downvotes', selector: 'downvotes' },
        { name: 'Category', selector: 'category' },
        { name: 'Status', selector: 'status' }
      ];
    
    case 'categories':
      return [
        { name: 'Category', selector: 'name' },
        { name: 'Description', selector: 'description' },
        { name: 'Suggestion Count', selector: 'suggestionCount' },
        { name: 'AI Accuracy', selector: item => item.aiAccuracy ? `${item.aiAccuracy}%` : 'N/A' }
      ];
    
    default:
      return [];
  }
};

/**
 * Filter data based on date range and other filters
 * @param {Array} data - Data to filter
 * @param {Object} dateRange - Date range for filtering
 * @param {Object} filters - Other filters to apply
 * @returns {Array} Filtered data
 */
export const filterReportData = (data, dateRange, filters) => {
  if (!data || !Array.isArray(data)) return [];
  
  return data.filter(item => {
    // Date range filter
    const itemDate = item.createdAt ? new Date(item.createdAt) : null;
    if (itemDate && (itemDate < dateRange.startDate || itemDate > dateRange.endDate)) {
      return false;
    }
    
    // Status filter
    if (filters.status !== 'all' && item.status && item.status.toLowerCase() !== filters.status.toLowerCase()) {
      return false;
    }
    
    // Category filter
    if (filters.category !== 'all' && item.category && item.category.toLowerCase() !== filters.category.toLowerCase()) {
      return false;
    }
    
    // Votes filter
    if (filters.minVotes > 0 && item.votes < filters.minVotes) {
      return false;
    }
    
    return true;
  });
};

export default {
  generatePDFReport,
  generateExcelReport,
  formatDate,
  getReportColumns,
  filterReportData
};
