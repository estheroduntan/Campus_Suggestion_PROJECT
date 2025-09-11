// EditSuggestion.js
import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Nav from '../../components/user/Nav';
import Sidebar from '../../components/user/SideBar';
import Footer from '../../components/Footer';
import {
  FaArrowLeft,
  FaSave,
  FaTrashAlt,
  FaPaperclip,
  FaTimes,
  FaEdit,
  FaFileAlt,
  FaRobot
} from 'react-icons/fa';
import {
  doc,
  getDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  orderBy,
  getDocs
} from 'firebase/firestore'; // Import Firestore functions
import { db } from '../../firebase/firebaseConfig'; // Import db
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Import text analysis utilities for enhanced AI categorization
import {
  tokenize,
  extractKeyPhrases,
  calculateContextScore,
  calculateStringSimilarity,
  calculateConfidence
} from '../../utils/textAnalysis';

function EditSuggestion() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [attachmentPreview, setAttachmentPreview] = useState(null);
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [isAnonymous, setIsAnonymous] = useState(false); // Added anonymous state for edit

  // AI categorization states
  const [aiCategorizationEnabled, setAiCategorizationEnabled] = useState(false);
  const [availableCategories, setAvailableCategories] = useState([]);
  const [originalCategory, setOriginalCategory] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    category: 'Academics',
    message: '',
    attachment: null,
    isAnonymous: false, // Initialize anonymous state in form data
  });

  // Default categories as fallback (using useMemo to prevent unnecessary re-renders)
  const defaultCategories = useMemo(() => [
    'Academics',
    'Facilities',
    'Student Services',
    'Campus Life',
    'Administration',
    'Technology',
    'Other'
  ], []);

  // Fetch app settings
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const settingsRef = doc(db, 'settings', 'appConfig');
        const settingsSnap = await getDoc(settingsRef);

        if (settingsSnap.exists()) {
          const data = settingsSnap.data();
          setAiCategorizationEnabled(data.aiCategorizationEnabled ?? false);
        }
      } catch (error) {
        console.error('Error loading settings:', error);
        // Default to manual category selection if there's an error
        setAiCategorizationEnabled(false);
      }
    };

    fetchSettings();
  }, []);

  // Fetch categories from Firestore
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
            id: doc.id,
            name: categoryData.name,
            description: categoryData.description || '',
            emoji: categoryData.emoji || '📝'
          });
        });

        if (fetchedCategories.length > 0) {
          setAvailableCategories(fetchedCategories);
        } else {
          // Fallback to default categories if none are found in Firestore
          setAvailableCategories(defaultCategories.map(cat => ({
            id: cat.toLowerCase().replace(/\s+/g, '-'),
            name: cat,
            emoji: '📝'
          })));
        }
      } catch (error) {
        console.error('Error fetching categories:', error);
        // Fallback to default categories
        setAvailableCategories(defaultCategories.map(cat => ({
          id: cat.toLowerCase().replace(/\s+/g, '-'),
          name: cat,
          emoji: '📝'
        })));
      }
    };

    fetchCategories();
  }, [defaultCategories]);

  // Enhanced AI categorization function that uses categories from the database
  const categorizeWithAI = (title, description) => {
    // Combine title and description for analysis, with title having more weight
    const titleLower = title.toLowerCase();
    const descriptionLower = description.toLowerCase();

    // If no categories are available, return a default
    if (availableCategories.length === 0) {
      console.log('No categories available for AI categorization, using default');
      return { category: originalCategory || 'Other', confidence: 0 };
    }

    // Extract key phrases from title and description for better matching
    const titlePhrases = extractKeyPhrases(titleLower);
    const descriptionPhrases = extractKeyPhrases(descriptionLower);

    // Define common keywords for different category types with weights
    const commonKeywords = {
      // Academic Categories
      'Academics': {
        primary: ['course', 'lecture', 'professor', 'exam', 'study', 'academic', 'education', 'learning', 'teaching', 'curriculum', 'grade', 'assignment', 'revision', 'research', 'class', 'semester', 'faculty', 'department', 'degree', 'major', 'minor', 'thesis', 'dissertation', 'tutor', 'tutorial'],
        secondary: ['book', 'note', 'student', 'school', 'university', 'college', 'knowledge', 'subject', 'topic', 'quiz', 'test', 'midterm', 'final', 'gpa', 'credit', 'syllabus', 'deadline', 'schedule', 'timetable']
      },
      'Academics & Curriculum': {
        primary: ['course', 'lecture', 'professor', 'exam', 'study', 'academic', 'education', 'learning', 'teaching', 'curriculum', 'grade', 'assignment', 'revision', 'research', 'class', 'semester', 'faculty', 'department', 'degree', 'major', 'minor', 'thesis', 'dissertation', 'tutor', 'tutorial'],
        secondary: ['book', 'note', 'student', 'school', 'university', 'college', 'knowledge', 'subject', 'topic', 'quiz', 'test', 'midterm', 'final', 'gpa', 'credit', 'syllabus', 'deadline', 'schedule', 'timetable']
      },
      'Library & Learning Resources': {
        primary: ['library', 'book', 'journal', 'database', 'resource', 'study', 'research', 'collection', 'archive', 'catalog', 'reference', 'borrowing', 'digital', 'repository', 'publication'],
        secondary: ['quiet', 'space', 'desk', 'computer', 'printer', 'scanner', 'photocopy', 'hours', 'reservation', 'librarian', 'assistance', 'search', 'access', 'material', 'textbook']
      },
      'Faculty & Teaching': {
        primary: ['professor', 'lecturer', 'instructor', 'faculty', 'teaching', 'classroom', 'lecture', 'seminar', 'tutorial', 'office hours', 'feedback', 'evaluation', 'pedagogy', 'method'],
        secondary: ['quality', 'style', 'approach', 'expertise', 'knowledge', 'communication', 'presentation', 'explanation', 'engagement', 'interaction', 'availability', 'support', 'guidance']
      },
      'Research Opportunities': {
        primary: ['research', 'project', 'lab', 'laboratory', 'experiment', 'study', 'investigation', 'analysis', 'data', 'publication', 'conference', 'grant', 'funding', 'collaboration'],
        secondary: ['undergraduate', 'graduate', 'assistant', 'mentor', 'supervisor', 'thesis', 'dissertation', 'paper', 'journal', 'presentation', 'poster', 'methodology', 'finding']
      },

      // Campus Life Categories
      'Student Housing & Accommodation': {
        primary: ['dormitory', 'hostel', 'accommodation', 'housing', 'residence', 'apartment', 'room', 'roommate', 'hall', 'building', 'facility', 'maintenance', 'repair', 'rent', 'lease'],
        secondary: ['furniture', 'bed', 'desk', 'chair', 'bathroom', 'kitchen', 'laundry', 'common area', 'lounge', 'noise', 'quiet', 'clean', 'dirty', 'utility', 'water', 'electricity', 'heating', 'cooling']
      },
      'Campus Dining & Food Services': {
        primary: ['food', 'drink', 'meal', 'breakfast', 'lunch', 'dinner', 'snack', 'cafe', 'restaurant', 'canteen', 'menu', 'price', 'quality', 'nutrition', 'diet', 'vegetarian', 'vegan', 'halal', 'kosher', 'allergy', 'catering', 'dining'],
        secondary: ['hungry', 'thirsty', 'eat', 'cook', 'chef', 'kitchen', 'ingredient', 'recipe', 'taste', 'flavor', 'spicy', 'sweet', 'sour', 'bitter', 'salty', 'delicious', 'terrible', 'expensive', 'cheap', 'affordable', 'option', 'variety', 'choice']
      },
      'Student Activities & Events': {
        primary: ['event', 'activity', 'club', 'society', 'organization', 'association', 'union', 'festival', 'celebration', 'party', 'concert', 'performance', 'exhibition', 'workshop', 'seminar'],
        secondary: ['social', 'cultural', 'entertainment', 'fun', 'experience', 'participation', 'involvement', 'engagement', 'volunteer', 'leadership', 'member', 'join', 'attend', 'organize', 'plan']
      },
      'Sports & Recreation': {
        primary: ['sport', 'game', 'team', 'competition', 'athlete', 'fitness', 'gym', 'exercise', 'training', 'coach', 'field', 'court', 'stadium', 'tournament', 'match', 'play', 'practice', 'workout', 'physical', 'activity'],
        secondary: ['win', 'lose', 'score', 'point', 'goal', 'performance', 'skill', 'talent', 'ability', 'strength', 'endurance', 'speed', 'agility', 'flexibility', 'equipment', 'gear', 'uniform', 'schedule', 'season', 'championship']
      },

      // Support Services Categories
      'Health & Wellness': {
        primary: ['health', 'wellness', 'medical', 'doctor', 'nurse', 'clinic', 'hospital', 'counseling', 'therapy', 'mental', 'physical', 'emotional', 'psychological', 'stress', 'anxiety', 'depression'],
        secondary: ['appointment', 'treatment', 'medication', 'prescription', 'checkup', 'emergency', 'illness', 'injury', 'recovery', 'prevention', 'care', 'support', 'service', 'program', 'workshop']
      },
      'Welfare': {
        primary: ['health', 'counseling', 'mental', 'wellbeing', 'support', 'assistance', 'aid', 'scholarship', 'financial', 'insurance', 'medical', 'doctor', 'nurse', 'clinic', 'hospital', 'emergency', 'safety', 'security', 'wellness', 'therapy', 'stress', 'anxiety', 'depression'],
        secondary: ['help', 'care', 'service', 'benefit', 'program', 'fund', 'grant', 'loan', 'stipend', 'allowance', 'subsidy', 'discount', 'free', 'affordable', 'cost', 'expense', 'budget', 'money', 'payment', 'fee', 'charge']
      },
      'Career Services & Internships': {
        primary: ['career', 'job', 'internship', 'employment', 'placement', 'recruitment', 'resume', 'cv', 'interview', 'application', 'employer', 'industry', 'professional', 'skill', 'development'],
        secondary: ['fair', 'workshop', 'counseling', 'guidance', 'advice', 'mentor', 'network', 'opportunity', 'experience', 'training', 'preparation', 'search', 'full-time', 'part-time', 'summer']
      },
      'Financial Aid & Scholarships': {
        primary: ['financial', 'aid', 'scholarship', 'grant', 'loan', 'funding', 'tuition', 'fee', 'payment', 'money', 'budget', 'cost', 'expense', 'affordable', 'assistance'],
        secondary: ['application', 'eligibility', 'requirement', 'deadline', 'award', 'merit', 'need', 'student', 'family', 'income', 'debt', 'interest', 'repayment', 'credit', 'debit']
      },
      'International Student Services': {
        primary: ['international', 'foreign', 'visa', 'immigration', 'passport', 'document', 'legal', 'status', 'country', 'culture', 'language', 'translation', 'adaptation', 'integration'],
        secondary: ['orientation', 'support', 'assistance', 'guidance', 'advice', 'resource', 'program', 'service', 'community', 'home', 'abroad', 'exchange', 'global', 'diversity']
      },

      // Infrastructure Categories
      'Campus Facilities & Maintenance': {
        primary: ['building', 'classroom', 'laboratory', 'toilet', 'bathroom', 'hall', 'auditorium', 'parking', 'infrastructure', 'facility', 'maintenance', 'renovation', 'repair', 'construction', 'equipment', 'resource', 'space', 'room', 'office', 'center'],
        secondary: ['light', 'air conditioning', 'ac', 'elevator', 'stairs', 'door', 'window', 'furniture', 'chair', 'table', 'desk', 'board', 'projector', 'clean', 'dirty', 'broken', 'fix', 'upgrade', 'improve', 'install', 'replace']
      },
      'Facilities': {
        primary: ['building', 'classroom', 'laboratory', 'toilet', 'bathroom', 'hall', 'auditorium', 'parking', 'infrastructure', 'facility', 'maintenance', 'renovation', 'repair', 'construction', 'equipment', 'resource', 'space', 'room', 'office', 'center'],
        secondary: ['light', 'air conditioning', 'ac', 'elevator', 'stairs', 'door', 'window', 'furniture', 'chair', 'table', 'desk', 'board', 'projector', 'clean', 'dirty', 'broken', 'fix', 'upgrade', 'improve', 'install', 'replace']
      },
      'Technology & IT Services': {
        primary: ['computer', 'laptop', 'wifi', 'internet', 'software', 'hardware', 'app', 'application', 'device', 'digital', 'online', 'electronic', 'tech', 'system', 'network', 'server', 'database', 'programming', 'code', 'website', 'portal', 'platform'],
        secondary: ['connection', 'speed', 'bandwidth', 'download', 'upload', 'access', 'account', 'password', 'login', 'user', 'interface', 'experience', 'bug', 'error', 'issue', 'problem', 'solution', 'update', 'upgrade', 'version', 'compatibility']
      },
      'Technology': {
        primary: ['computer', 'laptop', 'wifi', 'internet', 'software', 'hardware', 'app', 'application', 'device', 'digital', 'online', 'electronic', 'tech', 'system', 'network', 'server', 'database', 'programming', 'code', 'website', 'portal', 'platform'],
        secondary: ['connection', 'speed', 'bandwidth', 'download', 'upload', 'access', 'account', 'password', 'login', 'user', 'interface', 'experience', 'bug', 'error', 'issue', 'problem', 'solution', 'update', 'upgrade', 'version', 'compatibility']
      },
      'Transportation & Parking': {
        primary: ['bus', 'shuttle', 'car', 'parking', 'bicycle', 'bike', 'transport', 'commute', 'traffic', 'road', 'vehicle', 'driver', 'ride', 'transit', 'travel', 'route', 'schedule', 'timetable', 'stop', 'station', 'terminal'],
        secondary: ['distance', 'far', 'near', 'convenient', 'inconvenient', 'accessible', 'inaccessible', 'delay', 'cancel', 'late', 'early', 'on time', 'frequent', 'infrequent', 'regular', 'irregular', 'reliable', 'unreliable', 'safe', 'unsafe']
      },
      'Transportation': {
        primary: ['bus', 'shuttle', 'car', 'parking', 'bicycle', 'bike', 'transport', 'commute', 'traffic', 'road', 'vehicle', 'driver', 'ride', 'transit', 'travel', 'route', 'schedule', 'timetable', 'stop', 'station', 'terminal'],
        secondary: ['distance', 'far', 'near', 'convenient', 'inconvenient', 'accessible', 'inaccessible', 'delay', 'cancel', 'late', 'early', 'on time', 'frequent', 'infrequent', 'regular', 'irregular', 'reliable', 'unreliable', 'safe', 'unsafe']
      },
      'Accessibility & Inclusion': {
        primary: ['accessibility', 'accessible', 'disability', 'disabled', 'inclusion', 'inclusive', 'accommodation', 'barrier', 'ramp', 'elevator', 'lift', 'handicap', 'wheelchair', 'mobility', 'impairment'],
        secondary: ['visual', 'hearing', 'physical', 'learning', 'service', 'support', 'assistance', 'aid', 'equal', 'opportunity', 'participation', 'integration', 'diversity', 'equity']
      },

      // Administrative Categories
      'Registration & Enrollment': {
        primary: ['registration', 'enrollment', 'course', 'class', 'schedule', 'timetable', 'add', 'drop', 'withdraw', 'waitlist', 'prerequisite', 'requirement', 'credit', 'unit', 'section'],
        secondary: ['system', 'process', 'procedure', 'deadline', 'late', 'early', 'priority', 'permission', 'approval', 'override', 'conflict', 'full', 'closed', 'open', 'available']
      },
      'Campus Safety & Security': {
        primary: ['security', 'safety', 'guard', 'camera', 'surveillance', 'emergency', 'protection', 'safe', 'theft', 'crime', 'police', 'patrol', 'alarm', 'lock', 'access', 'identification', 'id', 'badge', 'card', 'key', 'password'],
        secondary: ['danger', 'risk', 'threat', 'hazard', 'incident', 'accident', 'injury', 'damage', 'loss', 'prevention', 'precaution', 'measure', 'protocol', 'procedure', 'policy', 'rule', 'regulation', 'compliance', 'violation', 'enforcement']
      },
      'Security': {
        primary: ['security', 'safety', 'guard', 'camera', 'surveillance', 'emergency', 'protection', 'safe', 'theft', 'crime', 'police', 'patrol', 'alarm', 'lock', 'access', 'identification', 'id', 'badge', 'card', 'key', 'password'],
        secondary: ['danger', 'risk', 'threat', 'hazard', 'incident', 'accident', 'injury', 'damage', 'loss', 'prevention', 'precaution', 'measure', 'protocol', 'procedure', 'policy', 'rule', 'regulation', 'compliance', 'violation', 'enforcement']
      },
      'Sustainability & Environment': {
        primary: ['sustainability', 'sustainable', 'environment', 'environmental', 'green', 'eco', 'ecology', 'recycle', 'recycling', 'waste', 'energy', 'conservation', 'renewable', 'climate', 'carbon'],
        secondary: ['reduce', 'reuse', 'compost', 'organic', 'natural', 'pollution', 'emission', 'footprint', 'efficiency', 'resource', 'consumption', 'initiative', 'program', 'awareness', 'education']
      },
      'Administrative Policies': {
        primary: ['policy', 'procedure', 'regulation', 'rule', 'guideline', 'standard', 'protocol', 'code', 'conduct', 'governance', 'administration', 'management', 'compliance', 'enforcement'],
        secondary: ['approval', 'permission', 'exception', 'waiver', 'appeal', 'petition', 'request', 'form', 'document', 'submission', 'deadline', 'requirement', 'restriction', 'limitation']
      },

      // Miscellaneous
      'Community Engagement': {
        primary: ['community', 'engagement', 'outreach', 'service', 'volunteer', 'volunteering', 'civic', 'social', 'responsibility', 'partnership', 'collaboration', 'initiative', 'project', 'program'],
        secondary: ['local', 'neighborhood', 'city', 'town', 'public', 'resident', 'citizen', 'involvement', 'participation', 'contribution', 'impact', 'benefit', 'relationship', 'connection']
      },
      'Alumni Relations': {
        primary: ['alumni', 'graduate', 'former', 'network', 'association', 'connection', 'relationship', 'engagement', 'involvement', 'participation', 'contribution', 'donation', 'giving'],
        secondary: ['event', 'reunion', 'homecoming', 'newsletter', 'magazine', 'communication', 'update', 'news', 'achievement', 'success', 'career', 'professional', 'mentor', 'mentorship']
      },
      'Campus Life': {
        primary: ['event', 'club', 'society', 'organization', 'activity', 'social', 'community', 'dormitory', 'hostel', 'accommodation', 'housing', 'residence', 'roommate', 'entertainment', 'recreation', 'culture', 'tradition', 'celebration', 'festival', 'party', 'gathering'],
        secondary: ['fun', 'friend', 'peer', 'network', 'connection', 'relationship', 'experience', 'memory', 'opportunity', 'involvement', 'participation', 'engagement', 'volunteer', 'leadership', 'development', 'growth', 'skill', 'talent', 'hobby', 'interest']
      },
      'Cafeteria': {
        primary: ['food', 'drink', 'meal', 'breakfast', 'lunch', 'dinner', 'snack', 'cafe', 'restaurant', 'canteen', 'menu', 'price', 'quality', 'nutrition', 'diet', 'vegetarian', 'vegan', 'halal', 'kosher', 'allergy', 'catering', 'dining'],
        secondary: ['hungry', 'thirsty', 'eat', 'cook', 'chef', 'kitchen', 'ingredient', 'recipe', 'taste', 'flavor', 'spicy', 'sweet', 'sour', 'bitter', 'salty', 'delicious', 'terrible', 'expensive', 'cheap', 'affordable', 'option', 'variety', 'choice']
      },
      'Sports': {
        primary: ['sport', 'game', 'team', 'competition', 'athlete', 'fitness', 'gym', 'exercise', 'training', 'coach', 'field', 'court', 'stadium', 'tournament', 'match', 'play', 'practice', 'workout', 'physical', 'activity'],
        secondary: ['win', 'lose', 'score', 'point', 'goal', 'performance', 'skill', 'talent', 'ability', 'strength', 'endurance', 'speed', 'agility', 'flexibility', 'equipment', 'gear', 'uniform', 'schedule', 'season', 'championship']
      },
      'Others': {
        primary: [],
        secondary: []
      },
      'Other': {
        primary: [],
        secondary: []
      }
    };

    // Initialize scores and confidence for each available category
    const scores = {};
    const confidenceScores = {};
    const maxPossibleScore = 50; // Theoretical maximum score for normalization

    // For each available category, try to find matching keywords
    for (const category of availableCategories) {
      const categoryName = category.name;
      scores[categoryName] = 0;

      // Calculate context score for the category name itself (highest weight)
      const categoryContextScore = calculateContextScore(
        categoryName.toLowerCase(),
        titleLower,
        descriptionLower
      );
      scores[categoryName] += categoryContextScore * 5; // Multiply by 5 for higher weight

      // Find the most similar predefined category for keyword matching
      let bestMatchCategory = null;
      let highestSimilarity = 0;

      for (const commonCategory of Object.keys(commonKeywords)) {
        // Calculate similarity between category names
        const similarity = calculateStringSimilarity(
          categoryName.toLowerCase(),
          commonCategory.toLowerCase()
        );

        if (similarity > highestSimilarity) {
          highestSimilarity = similarity;
          bestMatchCategory = commonCategory;
        }
      }

      // Use keywords from the best matching category if similarity is high enough
      let primaryKeywords = [];
      let secondaryKeywords = [];

      if (highestSimilarity > 0.6 && bestMatchCategory) {
        primaryKeywords = commonKeywords[bestMatchCategory].primary;
        secondaryKeywords = commonKeywords[bestMatchCategory].secondary;
      }

      // Add category-specific keywords from description
      if (category.description) {
        // Extract important words from description using our tokenize function
        const descWords = tokenize(category.description);
        primaryKeywords = [...primaryKeywords, ...descWords];
      }

      // Score primary keywords with context awareness (higher weight)
      for (const keyword of primaryKeywords) {
        const contextScore = calculateContextScore(keyword, titleLower, descriptionLower);
        scores[categoryName] += contextScore * 2; // Double the context score for primary keywords
      }

      // Score secondary keywords with context awareness (lower weight)
      for (const keyword of secondaryKeywords) {
        const contextScore = calculateContextScore(keyword, titleLower, descriptionLower);
        scores[categoryName] += contextScore;
      }

      // Score title phrases (higher weight)
      for (const phrase of titlePhrases) {
        for (const keyword of primaryKeywords) {
          const similarity = calculateStringSimilarity(phrase, keyword);
          if (similarity > 0.7) { // High similarity threshold
            scores[categoryName] += 3 * similarity;
          }
        }
      }

      // Score description phrases (lower weight)
      for (const phrase of descriptionPhrases) {
        for (const keyword of primaryKeywords) {
          const similarity = calculateStringSimilarity(phrase, keyword);
          if (similarity > 0.7) { // High similarity threshold
            scores[categoryName] += 1.5 * similarity;
          }
        }
      }

      // Calculate confidence score for this category
      confidenceScores[categoryName] = calculateConfidence(
        scores[categoryName],
        maxPossibleScore,
        1.5 // Minimum threshold score
      );
    }

    console.log('Enhanced AI categorization scores:', scores);
    console.log('Confidence scores:', confidenceScores);

    // Find the category with the highest score
    let bestCategory = availableCategories[0].name; // Default to first category
    let highestScore = -1;
    let confidence = 0;

    for (const [categoryName, score] of Object.entries(scores)) {
      if (score > highestScore) {
        highestScore = score;
        bestCategory = categoryName;
        confidence = confidenceScores[categoryName];
      }
    }

    // If no category has a significant score, look for an "Others" category or return original
    if (highestScore <= 1.5) {
      // First try to return the original category if it exists
      if (originalCategory) {
        return {
          category: originalCategory,
          confidence: 0
        };
      }

      // Otherwise look for an "Others" category
      const othersCategory = availableCategories.find(cat =>
        cat.name.toLowerCase() === 'others' ||
        cat.name.toLowerCase() === 'other' ||
        cat.name.toLowerCase() === 'miscellaneous' ||
        cat.name.toLowerCase() === 'general'
      );

      return {
        category: othersCategory ? othersCategory.name : availableCategories[0].name,
        confidence: 0
      };
    }

    return {
      category: bestCategory,
      confidence: confidence
    };
  };

  // Note: We're now using the imported utility functions from textAnalysis.js
  // instead of these local implementations

  // Load suggestion data from Firestore
  useEffect(() => {
    const fetchSuggestion = async () => {
      if (!id) {
        toast.error('No suggestion ID provided.');
        navigate('/my-suggestions'); // Redirect if no ID
        return;
      }

      try {
        const suggestionRef = doc(db, 'suggestions', id);
        const suggestionSnap = await getDoc(suggestionRef);

        if (suggestionSnap.exists()) {
          const data = suggestionSnap.data();
          setFormData({
            title: data.title || '',
            category: data.category || 'Academics',
            message: data.message || '',
            attachment: data.attachment || null,
            isAnonymous: data.isAnonymous || false,
          });
          setIsAnonymous(data.isAnonymous || false);
          setOriginalCategory(data.category || 'Academics');
        } else {
          toast.error('Suggestion not found.');
          navigate('/my-suggestions');
        }
      } catch (error) {
        toast.error('Failed to load suggestion data.');
        console.error('Error fetching suggestion:', error);
        navigate('/my-suggestions');
      }
    };

    fetchSuggestion(); // Add this line to actually call the function
  }, [id, navigate]); // Add dependency array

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

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAttachmentFile(file);

      // Create preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setAttachmentPreview(reader.result);
        };
        reader.readAsDataURL(file);
      } else {
        setAttachmentPreview(null);
      }
    }
  };

  const removeAttachment = () => {
    setAttachmentFile(null);
    setAttachmentPreview(null);
    setFormData(prev => ({
      ...prev,
      attachment: null
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // TODO: Implement attachment upload logic here if attachmentFile is not null

      // If AI categorization is enabled, categorize the suggestion
      let selectedCategory = formData.category;
      let aiConfidence = 0;

      if (aiCategorizationEnabled) {
        const aiResult = categorizeWithAI(formData.title, formData.message);
        selectedCategory = aiResult.category;
        aiConfidence = aiResult.confidence;
        console.log(`AI categorized suggestion as: ${selectedCategory} with ${aiConfidence}% confidence`);

        // Show toast with AI categorization result
        if (aiConfidence > 0) {
          toast.info(`AI categorized as: ${selectedCategory} (${aiConfidence}% confidence)`);
        }
      }

      const suggestionRef = doc(db, 'suggestions', id);
      await updateDoc(suggestionRef, {
        title: formData.title,
        category: selectedCategory,
        message: formData.message,
        isAnonymous: isAnonymous,
        updatedAt: new Date(), // Add timestamp for when it was updated
        aiCategorized: aiCategorizationEnabled, // Flag to indicate if this was categorized by AI
        aiConfidence: aiCategorizationEnabled ? aiConfidence : null, // Store AI confidence score if AI categorization was used
        // TODO: Add attachment URL to update if uploaded
      });

      toast.success('Suggestion updated successfully!');
      navigate(`/my-suggestions`); // Navigate back to my suggestions page
    } catch (error) {
      toast.error('Failed to update suggestion.');
      console.error('Error updating suggestion:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    try {
      if (!id) {
        console.error("No suggestion ID provided for deletion.");
        toast.error('Could not delete suggestion.');
        return;
      }

      const suggestionRef = doc(db, 'suggestions', id);
      await deleteDoc(suggestionRef);

      // TODO: Delete associated attachment from Firebase Storage if it exists

      toast.success('Suggestion deleted successfully!');
      navigate('/my-suggestions'); // Navigate back to my suggestions page
    } catch (error) {
      toast.error('Failed to delete suggestion.');
      console.error('Error deleting suggestion:', error);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      {/* Toast notifications */}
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
          } p-4 md:p-6`}>
          <div className="max-w-4xl mx-auto">
            <div className="mb-6">
              <button
                onClick={() => navigate(-1)}
                className="inline-flex items-center text-gray-600 hover:text-gray-900"
              >
                <FaArrowLeft className="mr-2" />
                Back to Suggestion
              </button>
              <h1 className="flex mt-4 text-2xl ml-2 font-bold text-gray-800">
                <FaEdit className="-ml-1 mr-2 h-6 w-6 text-green-600" />
                <span>Edit Suggestion #{id}</span>
              </h1>
            </div>

            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <form onSubmit={handleSubmit}>
                <div className="p-6 space-y-6">
                  {/* Title Field */}
                  <div>
                    <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
                      Title *
                    </label>
                    <input
                      type="text"
                      id="title"
                      name="title"
                      value={formData.title}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                      required
                      maxLength={100}
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      {formData.title.length}/100 characters
                    </p>
                  </div>

                  {/* Category Field - Only shown if AI categorization is disabled */}
                  {!aiCategorizationEnabled ? (
                    <div>
                      <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">
                        Category *
                      </label>
                      <select
                        id="category"
                        name="category"
                        value={formData.category}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                        required
                      >
                        {availableCategories.length > 0 ? (
                          availableCategories.map((category) => (
                            <option key={category.id} value={category.name}>
                              {category.emoji} {category.name}
                            </option>
                          ))
                        ) : (
                          defaultCategories.map((category) => (
                            <option key={category} value={category}>{category}</option>
                          ))
                        )}
                      </select>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-sm font-medium text-gray-700">
                          Category
                        </label>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          <FaRobot className="mr-1" /> AI Categorization Enabled
                        </span>
                      </div>
                      <div className="p-4 bg-blue-50 border-l-4 border-blue-500 rounded-md">
                        <div className="flex">
                          <div className="flex-shrink-0">
                            <FaRobot className="h-5 w-5 text-blue-400" />
                          </div>
                          <div className="ml-3">
                            <p className="text-sm text-blue-700">
                              <strong>Enhanced AI Categorization Enabled:</strong> Your suggestion will be automatically categorized based on its content using advanced text analysis and the categories defined by administrators.
                            </p>
                            <p className="text-sm text-blue-700 mt-1">
                              The AI will analyze your title and description to find the most relevant category and provide a confidence score.
                            </p>
                            {availableCategories.length > 0 && (
                              <div className="mt-2">
                                <p className="text-xs text-blue-600">Available categories: {availableCategories.map(cat => cat.name).join(', ')}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Anonymous Toggle */}
                  <div>
                    <label className="flex items-center cursor-pointer">
                      <div className="relative">
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={isAnonymous}
                          onChange={() => setIsAnonymous(!isAnonymous)}
                        />
                        <div className={`block w-10 h-6 rounded-full ${isAnonymous ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                        <div className={`absolute left-1 top-1 w-4 h-4 transition-transform duration-200 bg-white rounded-full ${isAnonymous ? 'transform translate-x-4' : ''}`}></div>
                      </div>
                      <div className="ml-3 text-sm font-medium text-gray-700">
                        Post anonymously
                      </div>
                    </label>
                    <p className="mt-1 text-xs text-gray-500">
                      Your name will not be shown with this suggestion
                    </p>
                  </div>

                  {/* Message Field */}
                  <div>
                    <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">
                      Detailed Description *
                    </label>
                    <textarea
                      id="message"
                      name="message"
                      rows={6}
                      value={formData.message}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                      required
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Be as detailed as possible about your suggestion
                    </p>
                  </div>

                  {/* Attachment Field */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Attachment
                    </label>

                    {formData.attachment && !attachmentFile && (
                      <div className="flex items-center justify-between p-3 border border-gray-300 rounded-md bg-gray-50 mb-2">
                        <div className="flex items-center">
                          <FaFileAlt className="text-gray-500 mr-3" />
                          <span className="text-sm text-gray-700">{formData.attachment}</span>
                        </div>
                        <button
                          type="button"
                          onClick={removeAttachment}
                          className="text-gray-500 hover:text-gray-700"
                        >
                          <FaTimes />
                        </button>
                      </div>
                    )}

                    {attachmentPreview ? (
                      <div className="mb-3">
                        <img
                          src={attachmentPreview}
                          alt="Attachment preview"
                          className="max-w-full h-auto max-h-48 rounded-md border border-gray-300"
                        />
                        <button
                          type="button"
                          onClick={removeAttachment}
                          className="mt-2 inline-flex items-center text-sm text-red-600 hover:text-red-800"
                        >
                          <FaTimes className="mr-1" />
                          Remove attachment
                        </button>
                      </div>
                    ) : attachmentFile ? (
                      <div className="flex items-center justify-between p-3 border border-gray-300 rounded-md bg-gray-50 mb-2">
                        <div className="flex items-center">
                          <FaFileAlt className="text-gray-500 mr-3" />
                          <span className="text-sm text-gray-700">{attachmentFile.name}</span>
                        </div>
                        <button
                          type="button"
                          onClick={removeAttachment}
                          className="text-gray-500 hover:text-gray-700"
                        >
                          <FaTimes />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center w-full">
                        <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100">
                          <div className="flex flex-col items-center justify-center pt-5 pb-6">
                            <FaPaperclip className="w-8 h-8 mb-3 text-gray-500" />
                            <p className="mb-2 text-sm text-gray-500">
                              <span className="font-semibold">Click to upload</span> or drag and drop
                            </p>
                            <p className="text-xs text-gray-500">
                              PDF, DOC, JPG, PNG (MAX. 5MB)
                            </p>
                          </div>
                          <input
                            id="attachment"
                            name="attachment"
                            type="file"
                            className="hidden"
                            onChange={handleFileChange}
                            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                </div>

                {/* Form Actions */}
                <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex flex-wrap justify-between gap-3">
                  <div>
                    {showDeleteConfirm ? (
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-gray-700">Are you sure?</span>
                        <button
                          type="button"
                          onClick={() => setShowDeleteConfirm(false)}
                          className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleDelete}
                          className="inline-flex items-center px-3 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                        >
                          <FaTrashAlt className="-ml-1 mr-2 h-4 w-4" />
                          Confirm Delete
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(true)}
                        className="inline-flex items-center px-4 py-2 border border-red-300 rounded-md shadow-sm text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                      >
                        <FaTrashAlt className="-ml-1 mr-2 h-4 w-4" />
                        Delete Suggestion
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-75 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Saving...
                      </>
                    ) : (
                      <>
                        <FaSave className="-ml-1 mr-2 h-4 w-4" />
                        Save Changes
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
}

export default EditSuggestion;