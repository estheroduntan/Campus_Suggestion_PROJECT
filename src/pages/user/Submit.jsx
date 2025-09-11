import React, { useState, useEffect } from "react";
import Nav from "../../components/user/Nav";
import Sidebar from "../../components/user/SideBar";
import Footer from "../../components/Footer";
import AIAnalysisAnimation from "../../components/AIAnalysisAnimation";

import { db, auth } from "../../firebase/firebaseConfig";
import {
  collection,
  addDoc,
  Timestamp,
  doc,
  getDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { ToastContainer, toast } from "react-toastify";
import { uploadSuggestionAttachment } from "../../utils/cloudinary";
import "react-toastify/dist/ReactToastify.css";
import { updateCategoryCount } from "../../utils/categoryUtils";

// Import text analysis utilities (some are used for client-side fallback/logic)
import {
  tokenize, // Needed for categorizeWithAI and calculateSuggestionSimilarity
  extractNgrams, // Needed for categorization and duplicate detection
  extractKeyPhrases, // Needed for categorizeWithAI
  calculateContextScore, // Needed for categorizeWithAI
  calculateStringSimilarity, // Needed for calculateSuggestionSimilarity
  calculateConfidence, // Needed for confidence calculation
  calculateEnhancedSimilarity, // Needed for client-side duplicate detection
} from "../../utils/textAnalysis";

// Import HuggingFace AI for enhanced semantic similarity and categorization
import {
  calculateHuggingFaceSimilarity,
  categorizeWithHuggingFace,
  testHuggingFaceConnection,
} from "../../utils/huggingfaceAI";

// IMPORTANT SECURITY WARNING: Storing API keys directly in client-side code is HIGHLY INSECURE.
// This is implemented as per user request despite the severe risks of exposing the key.
// In a production application, API calls should ALWAYS be made from a secure backend.
// If a backend is not an option, load this key from an environment variable during build,
// but be aware it will still be accessible in the client bundle.
const OPENAI_API_KEY_INSECURE = import.meta.env.VITE_OPENAI_API_KEY || ""; // Load from environment variable

// Define the models to use for client-side calls
const OPENAI_CAT_MODEL = "gpt-3.5-turbo"; // Or a more suitable model for categorization
const OPENAI_EMBEDDING_MODEL = "text-embedding-ada-002"; // Or a newer embedding model if preferred

// Client-side OpenAI categorization function

// Client-side OpenAI embedding function

function Submit({ unviewedCount }) {
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [category, setCategory] = useState("");
  const [suggestionTitle, setSuggestionTitle] = useState("");
  const [message, setMessage] = useState("");
  const [attachedFile, setAttachedFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [user, setUser] = useState(null); // State to hold the authenticated user
  const [studentMatricNumber, setStudentMatricNumber] = useState("Loading..."); // State for dynamic matric number

  // AI categorization states
  const [aiCategorizationEnabled, setAiCategorizationEnabled] = useState(false);
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [availableCategories, setAvailableCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [showAIAnalysis, setShowAIAnalysis] = useState(false);
  const [showDuplicateAnalysis, setShowDuplicateAnalysis] = useState(false);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [potentialDuplicates, setPotentialDuplicates] = useState([]);

  // State for client-side duplicate detection
  const [existingSuggestions, setExistingSuggestions] = useState([]);
  const [loadingExistingSuggestions, setLoadingExistingSuggestions] =
    useState(true);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile) setSidebarOpen(false);
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Effect to get the authenticated user
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // Effect to fetch user data from Firestore
  useEffect(() => {
    const fetchUserData = async () => {
      if (user) {
        try {
          const userDocRef = doc(db, "users", user.uid);
          const userDocSnap = await getDoc(userDocRef);
          if (userDocSnap.exists()) {
            const userData = userDocSnap.data();
            setStudentMatricNumber(userData.matricNumber || "N/A");
          } else {
            console.log("No such user document!");
            setStudentMatricNumber("N/A");
          }
        } catch (error) {
          console.error("Error fetching user data:", error);
          setStudentMatricNumber("Error");
        }
      } else {
        // Reset matric number if user logs out
        setStudentMatricNumber("N/A");
      }
    };

    fetchUserData();
  }, [user]); // Re-run when the user state changes

  // Fetch app settings
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        window.location.href = "/login";
        return;
      }
      const fetchSettings = async () => {
        try {
          setLoadingSettings(true);
          const settingsRef = doc(db, "settings", "appConfig");
          const settingsSnap = await getDoc(settingsRef);

          if (settingsSnap.exists()) {
            const data = settingsSnap.data();
            setAiCategorizationEnabled(data.aiCategorizationEnabled ?? false);
          }
        } catch (error) {
          console.error("Error loading settings:", error);
          setAiCategorizationEnabled(false);
        } finally {
          setLoadingSettings(false);
        }
      };
      fetchSettings();
    });
    return () => unsubscribe();
  }, []);

  // Effect to test HuggingFace API connection on component mount
  useEffect(() => {
    const testHuggingFaceAPI = async () => {
      console.log("🔍 HUGGINGFACE: Testing API connection...");
      const result = await testHuggingFaceConnection();
      if (result.success) {
        console.log("🔍 HUGGINGFACE: ✅ API connection successful");
      } else {
        console.warn(
          "🔍 HUGGINGFACE: ❌ API connection failed:",
          result.message
        );
      }
    };

    testHuggingFaceAPI();
  }, []);

  // Effect to fetch existing suggestions for client-side duplicate detection
  useEffect(() => {
    console.log(
      "🔍 DUPLICATE DETECTION: fetchExistingSuggestions useEffect triggered"
    );
    const fetchExistingSuggestions = async () => {
      try {
        console.log(
          "🔍 DUPLICATE DETECTION: Starting fetchExistingSuggestions..."
        );
        setLoadingExistingSuggestions(true);
        const suggestionsRef = collection(db, "suggestions");

        // Debugging logs
        console.log(
          "🔍 DUPLICATE DETECTION: Suggestions collection path:",
          suggestionsRef.path
        );
        // Use simple query without ordering to avoid index issues
        const q = query(suggestionsRef);
        console.log("🔍 DUPLICATE DETECTION: Firestore query object:", q);

        const querySnapshot = await getDocs(q);
        console.log(
          "🔍 DUPLICATE DETECTION: Query snapshot metadata:",
          querySnapshot.metadata
        );
        console.log(
          "🔍 DUPLICATE DETECTION: Query snapshot size:",
          querySnapshot.size
        );
        console.log(
          "🔍 DUPLICATE DETECTION: Raw documents found:",
          querySnapshot.docs.length
        );
        querySnapshot.forEach((doc) => {
          console.log(
            "🔍 DUPLICATE DETECTION: Found document:",
            doc.id,
            "Data:",
            doc.data()
          );
        });

        const fetchedSuggestions = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          // Include all suggestions for duplicate detection (including user's own suggestions)
          fetchedSuggestions.push({
            id: doc.id,
            title: data.title || "",
            message: data.description || data.message || "", // Use description field (new format) or message (legacy)
            embedding: data.embedding || null, // Include embedding
            voteCount: data.voteCount || 0,
            status: data.status || "Pending",
            category:
              typeof data.category === "object"
                ? data.category.category || "Uncategorized"
                : data.category || "Uncategorized",
            createdAt: data.createdAt,
            userId: data.userId,
          });
        });
        setExistingSuggestions(fetchedSuggestions);
        console.log(
          `🔍 DUPLICATE DETECTION: Successfully loaded ${fetchedSuggestions.length} suggestions into state`
        );
        console.log(
          `🔍 DUPLICATE DETECTION: State will now contain:`,
          fetchedSuggestions.map((s) => s.title)
        );
        fetchedSuggestions.forEach((sug) =>
          console.log(`Fetched suggestion title: "${sug.title}"`)
        );
      } catch (error) {
        console.error("Error fetching suggestions:", error);
        setExistingSuggestions([]); // Ensure state is reset on error
      } finally {
        setLoadingExistingSuggestions(false);
      }
    };

    // Always fetch existing suggestions for duplicate detection
    fetchExistingSuggestions();
  }, []); // Run once on component mount instead of depending on user

  // Fetch categories from Firestore
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoadingCategories(true);
        const categoriesRef = collection(db, "categories");
        const q = query(categoriesRef, orderBy("name"));
        const querySnapshot = await getDocs(q);

        const fetchedCategories = [];
        querySnapshot.forEach((doc) => {
          const categoryData = doc.data();
          fetchedCategories.push({
            id: doc.id,
            name: categoryData.name,
            description: categoryData.description || "",
            emoji: categoryData.emoji || "📝",
          });
        });

        if (fetchedCategories.length > 0) {
          setAvailableCategories(fetchedCategories);
        } else {
          // Fallback to default categories if none are found in Firestore
          setAvailableCategories([
            { id: "academics", name: "Academics", emoji: "📚" },
            { id: "facilities", name: "Facilities", emoji: "🏢" },
            { id: "welfare", name: "Welfare", emoji: "❤️" },
            { id: "campus-life", name: "Campus Life", emoji: "🎭" },
            { id: "cafeteria", name: "Cafeteria", emoji: "🍔" },
            { id: "others", name: "Others", emoji: "📝" },
          ]);
        }
      } catch (error) {
        console.error("Error fetching categories:", error);
        // Fallback to default categories
        setAvailableCategories([
          { id: "academics", name: "Academics", emoji: "📚" },
          { id: "facilities", name: "Facilities", emoji: "🏢" },
          { id: "welfare", name: "Welfare", emoji: "❤️" },
          { id: "campus-life", name: "Campus Life", emoji: "🎭" },
          { id: "cafeteria", name: "Cafeteria", emoji: "🍔" },
          { id: "others", name: "Others", emoji: "📝" },
        ]);
      } finally {
        setLoadingCategories(false);
      }
    };

    fetchCategories();
  }, []);

  // Default categories as fallback
  const defaultCategories = [
    "Academics",
    "Facilities",
    "Welfare",
    "Campus Life",
    "Cafeteria",
    "Others",
  ];

  // Add ToastContainer to the component
  useEffect(() => {
    return () => {
      // Cleanup function
    };
  }, []);

  // Enhanced AI categorization function that uses categories from the database
  const categorizeWithAI = (title, description) => {
    // Combine title and description for analysis, with title having more weight
    const titleLower = title.toLowerCase();
    const descriptionLower = description.toLowerCase();

    // If no categories are available, return a default
    if (availableCategories.length === 0) {
      console.log(
        "No categories available for AI categorization, using default"
      );
      return { category: "Others", confidence: 0 };
    }

    // Extract key phrases (unigrams, bigrams, trigrams) from title and description
    const titlePhrases = extractKeyPhrases(titleLower);
    const descriptionPhrases = extractKeyPhrases(descriptionLower);

    // Also extract bigrams and trigrams specifically for scoring
    const titleBigrams = extractNgrams(titleLower, 2);
    const descriptionBigrams = extractNgrams(descriptionLower, 2);
    const titleTrigrams = extractNgrams(titleLower, 3);
    const descriptionTrigrams = extractNgrams(descriptionLower, 3);

    // Define common keywords and phrases for different category types with weights
    // These are examples and should be expanded and refined based on actual suggestion data
    const commonKeywords = {
      // Academic Categories
      Academics: {
        primary: [
          "course",
          "lecture",
          "professor",
          "exam",
          "study",
          "academic",
          "education",
          "learning",
          "teaching",
          "curriculum",
          "grade",
          "assignment",
          "revision",
          "research",
          "class",
          "semester",
          "faculty",
          "department",
          "degree",
          "major",
          "minor",
          "thesis",
          "dissertation",
          "tutor",
          "tutorial",
        ],
        secondary: [
          "book",
          "note",
          "student",
          "school",
          "university",
          "college",
          "knowledge",
          "subject",
          "topic",
          "quiz",
          "test",
          "midterm",
          "final",
          "gpa",
          "credit",
          "syllabus",
          "deadline",
          "schedule",
          "timetable",
        ],
        phrases: [
          "office hours",
          "study group",
          "lecture hall",
          "course material",
          "academic advisor",
        ],
      },
      "Academics & Curriculum": {
        primary: [
          "course",
          "lecture",
          "professor",
          "exam",
          "study",
          "academic",
          "education",
          "learning",
          "teaching",
          "curriculum",
          "grade",
          "assignment",
          "revision",
          "research",
          "class",
          "semester",
          "faculty",
          "department",
          "degree",
          "major",
          "minor",
          "thesis",
          "dissertation",
          "tutor",
          "tutorial",
        ],
        secondary: [
          "book",
          "note",
          "student",
          "school",
          "university",
          "college",
          "knowledge",
          "subject",
          "topic",
          "quiz",
          "test",
          "midterm",
          "final",
          "gpa",
          "credit",
          "syllabus",
          "deadline",
          "schedule",
          "timetable",
        ],
        phrases: [
          "course structure",
          "curriculum review",
          "program requirements",
          "degree path",
        ],
      },
      "Library & Learning Resources": {
        primary: [
          "library",
          "book",
          "journal",
          "database",
          "resource",
          "study",
          "research",
          "collection",
          "archive",
          "catalog",
          "reference",
          "borrowing",
          "digital",
          "repository",
          "publication",
        ],
        secondary: [
          "quiet",
          "space",
          "desk",
          "computer",
          "printer",
          "scanner",
          "photocopy",
          "hours",
          "reservation",
          "librarian",
          "assistance",
          "search",
          "access",
          "material",
          "textbook",
        ],
        phrases: [
          "study space",
          "library hours",
          "online database",
          "research material",
          "borrow books",
        ],
      },
      "Faculty & Teaching": {
        primary: [
          "professor",
          "lecturer",
          "instructor",
          "faculty",
          "teaching",
          "classroom",
          "lecture",
          "seminar",
          "tutorial",
          "office hours",
          "feedback",
          "evaluation",
          "pedagogy",
          "method",
        ],
        secondary: [
          "quality",
          "style",
          "approach",
          "expertise",
          "knowledge",
          "communication",
          "presentation",
          "explanation",
          "engagement",
          "interaction",
          "availability",
          "support",
          "guidance",
        ],
        phrases: [
          "teaching quality",
          "professor feedback",
          "classroom management",
          "teaching style",
        ],
      },
      "Research Opportunities": {
        primary: [
          "research",
          "project",
          "lab",
          "laboratory",
          "experiment",
          "study",
          "investigation",
          "analysis",
          "data",
          "publication",
          "conference",
          "grant",
          "funding",
          "collaboration",
        ],
        secondary: [
          "undergraduate",
          "graduate",
          "assistant",
          "mentor",
          "supervisor",
          "thesis",
          "dissertation",
          "paper",
          "journal",
          "presentation",
          "poster",
          "methodology",
          "finding",
        ],
        phrases: [
          "research project",
          "lab equipment",
          "research funding",
          "publication opportunity",
        ],
      },

      // Campus Life Categories
      "Student Housing & Accommodation": {
        primary: [
          "dormitory",
          "hostel",
          "accommodation",
          "housing",
          "residence",
          "apartment",
          "room",
          "roommate",
          "hall",
          "building",
          "facility",
          "maintenance",
          "repair",
          "rent",
          "lease",
        ],
        secondary: [
          "furniture",
          "bed",
          "desk",
          "chair",
          "bathroom",
          "kitchen",
          "laundry",
          "common area",
          "lounge",
          "noise",
          "quiet",
          "clean",
          "dirty",
          "utility",
          "water",
          "electricity",
          "heating",
          "cooling",
        ],
        phrases: [
          "dorm room",
          "residence hall",
          "housing application",
          "roommate issue",
          "maintenance request",
        ],
      },
      "Campus Dining & Food Services": {
        primary: [
          "food",
          "drink",
          "meal",
          "breakfast",
          "lunch",
          "dinner",
          "snack",
          "cafe",
          "restaurant",
          "canteen",
          "menu",
          "price",
          "quality",
          "nutrition",
          "diet",
          "vegetarian",
          "vegan",
          "halal",
          "kosher",
          "allergy",
          "catering",
          "dining",
        ],
        secondary: [
          "hungry",
          "thirsty",
          "eat",
          "cook",
          "chef",
          "kitchen",
          "ingredient",
          "recipe",
          "taste",
          "flavor",
          "spicy",
          "sweet",
          "sour",
          "bitter",
          "salty",
          "delicious",
          "terrible",
          "expensive",
          "cheap",
          "affordable",
          "option",
          "variety",
          "choice",
        ],
        phrases: [
          "dining hall",
          "campus cafe",
          "food quality",
          "menu options",
          "meal plan",
        ],
      },
      "Student Activities & Events": {
        primary: [
          "event",
          "activity",
          "club",
          "society",
          "organization",
          "association",
          "union",
          "festival",
          "celebration",
          "party",
          "concert",
          "performance",
          "exhibition",
          "workshop",
          "seminar",
        ],
        secondary: [
          "social",
          "cultural",
          "entertainment",
          "fun",
          "experience",
          "participation",
          "involvement",
          "engagement",
          "volunteer",
          "leadership",
          "member",
          "join",
          "attend",
          "organize",
          "plan",
        ],
        phrases: [
          "student club",
          "campus event",
          "social activity",
          "student organization",
        ],
      },
      "Sports & Recreation": {
        primary: [
          "sport",
          "game",
          "team",
          "competition",
          "athlete",
          "fitness",
          "gym",
          "exercise",
          "training",
          "coach",
          "field",
          "court",
          "stadium",
          "tournament",
          "match",
          "play",
          "practice",
          "workout",
          "physical",
          "activity",
        ],
        secondary: [
          "win",
          "lose",
          "score",
          "point",
          "goal",
          "performance",
          "skill",
          "talent",
          "ability",
          "strength",
          "endurance",
          "speed",
          "agility",
          "flexibility",
          "equipment",
          "gear",
          "uniform",
          "schedule",
          "season",
          "championship",
        ],
        phrases: [
          "campus gym",
          "sports team",
          "recreation center",
          "fitness class",
        ],
      },

      // Support Services Categories
      "Health & Wellness": {
        primary: [
          "health",
          "wellness",
          "medical",
          "doctor",
          "nurse",
          "clinic",
          "hospital",
          "counseling",
          "therapy",
          "mental",
          "physical",
          "emotional",
          "psychological",
          "stress",
          "anxiety",
          "depression",
        ],
        secondary: [
          "appointment",
          "treatment",
          "medication",
          "prescription",
          "checkup",
          "emergency",
          "illness",
          "injury",
          "recovery",
          "prevention",
          "care",
          "support",
          "service",
          "program",
          "workshop",
        ],
        phrases: [
          "health center",
          "counseling service",
          "mental health",
          "wellness program",
        ],
      },
      Welfare: {
        primary: [
          "health",
          "counseling",
          "mental",
          "wellbeing",
          "support",
          "assistance",
          "aid",
          "scholarship",
          "financial",
          "insurance",
          "medical",
          "doctor",
          "nurse",
          "clinic",
          "hospital",
          "emergency",
          "safety",
          "security",
          "wellness",
          "therapy",
          "stress",
          "anxiety",
          "depression",
        ],
        secondary: [
          "help",
          "care",
          "service",
          "benefit",
          "program",
          "fund",
          "grant",
          "loan",
          "stipend",
          "allowance",
          "subsidy",
          "discount",
          "free",
          "affordable",
          "cost",
          "expense",
          "budget",
          "money",
          "payment",
          "fee",
          "charge",
        ],
        phrases: [
          "student welfare",
          "financial support",
          "emergency aid",
          "health insurance",
        ],
      },
      "Career Services & Internships": {
        primary: [
          "career",
          "job",
          "internship",
          "employment",
          "placement",
          "recruitment",
          "resume",
          "cv",
          "interview",
          "application",
          "employer",
          "industry",
          "professional",
          "skill",
          "development",
        ],
        secondary: [
          "fair",
          "workshop",
          "counseling",
          "guidance",
          "advice",
          "mentor",
          "network",
          "opportunity",
          "experience",
          "training",
          "preparation",
          "search",
          "full-time",
          "part-time",
          "summer",
        ],
        phrases: [
          "career fair",
          "internship opportunity",
          "resume workshop",
          "career counseling",
        ],
      },
      "Financial Aid & Scholarships": {
        primary: [
          "financial",
          "aid",
          "scholarship",
          "grant",
          "loan",
          "funding",
          "tuition",
          "fee",
          "payment",
          "money",
          "budget",
          "cost",
          "expense",
          "affordable",
          "assistance",
        ],
        secondary: [
          "application",
          "eligibility",
          "requirement",
          "deadline",
          "award",
          "merit",
          "need",
          "student",
          "family",
          "income",
          "debt",
          "interest",
          "repayment",
          "credit",
          "debit",
        ],
        phrases: [
          "financial aid",
          "scholarship application",
          "tuition fee",
          "student loan",
        ],
      },
      "International Student Services": {
        primary: [
          "international",
          "foreign",
          "visa",
          "immigration",
          "passport",
          "document",
          "legal",
          "status",
          "country",
          "culture",
          "language",
          "translation",
          "adaptation",
          "integration",
        ],
        secondary: [
          "orientation",
          "support",
          "assistance",
          "guidance",
          "advice",
          "resource",
          "program",
          "service",
          "community",
          "home",
          "abroad",
          "exchange",
          "global",
          "diversity",
        ],
        phrases: [
          "international student",
          "visa application",
          "immigration status",
          "cultural exchange",
        ],
      },

      // Infrastructure Categories
      "Campus Facilities & Maintenance": {
        primary: [
          "building",
          "classroom",
          "laboratory",
          "toilet",
          "bathroom",
          "hall",
          "auditorium",
          "parking",
          "infrastructure",
          "facility",
          "maintenance",
          "renovation",
          "repair",
          "construction",
          "equipment",
          "resource",
          "space",
          "room",
          "office",
          "center",
        ],
        secondary: [
          "light",
          "air conditioning",
          "ac",
          "elevator",
          "stairs",
          "door",
          "window",
          "furniture",
          "chair",
          "table",
          "desk",
          "board",
          "projector",
          "clean",
          "dirty",
          "broken",
          "fix",
          "upgrade",
          "improve",
          "install",
          "replace",
        ],
        phrases: [
          "campus building",
          "classroom facility",
          "maintenance request",
          "parking space",
          "restroom cleanliness",
        ],
      },
      Facilities: {
        primary: [
          "building",
          "classroom",
          "laboratory",
          "toilet",
          "bathroom",
          "hall",
          "auditorium",
          "parking",
          "infrastructure",
          "facility",
          "maintenance",
          "renovation",
          "repair",
          "construction",
          "equipment",
          "resource",
          "space",
          "room",
          "office",
          "center",
        ],
        secondary: [
          "light",
          "air conditioning",
          "ac",
          "elevator",
          "stairs",
          "door",
          "window",
          "furniture",
          "chair",
          "table",
          "desk",
          "board",
          "projector",
          "clean",
          "dirty",
          "broken",
          "fix",
          "upgrade",
          "improve",
          "install",
          "replace",
        ],
        phrases: [
          "campus building",
          "classroom facility",
          "maintenance request",
          "parking space",
          "restroom cleanliness",
        ],
      },
      "Technology & IT Services": {
        primary: [
          "computer",
          "laptop",
          "wifi",
          "internet",
          "software",
          "hardware",
          "app",
          "application",
          "device",
          "digital",
          "online",
          "electronic",
          "tech",
          "system",
          "network",
          "server",
          "database",
          "programming",
          "code",
          "website",
          "portal",
          "platform",
        ],
        secondary: [
          "connection",
          "speed",
          "bandwidth",
          "download",
          "upload",
          "access",
          "account",
          "password",
          "login",
          "user",
          "interface",
          "experience",
          "bug",
          "error",
          "issue",
          "problem",
          "solution",
          "update",
          "upgrade",
          "version",
          "compatibility",
        ],
        phrases: [
          "campus wifi",
          "internet connection",
          "IT support",
          "software access",
          "network issue",
        ],
      },
      Technology: {
        primary: [
          "computer",
          "laptop",
          "wifi",
          "internet",
          "software",
          "hardware",
          "app",
          "application",
          "device",
          "digital",
          "online",
          "electronic",
          "tech",
          "system",
          "network",
          "server",
          "database",
          "programming",
          "code",
          "website",
          "portal",
          "platform",
        ],
        secondary: [
          "connection",
          "speed",
          "bandwidth",
          "download",
          "upload",
          "access",
          "account",
          "password",
          "login",
          "user",
          "interface",
          "experience",
          "bug",
          "error",
          "issue",
          "problem",
          "solution",
          "update",
          "upgrade",
          "version",
          "compatibility",
        ],
        phrases: [
          "campus wifi",
          "internet connection",
          "IT support",
          "software access",
          "network issue",
        ],
      },
      "Transportation & Parking": {
        primary: [
          "bus",
          "shuttle",
          "car",
          "parking",
          "bicycle",
          "bike",
          "transport",
          "commute",
          "traffic",
          "road",
          "vehicle",
          "driver",
          "ride",
          "transit",
          "travel",
          "route",
          "schedule",
          "timetable",
          "stop",
          "station",
          "terminal",
        ],
        secondary: [
          "distance",
          "far",
          "near",
          "convenient",
          "inconvenient",
          "accessible",
          "inaccessible",
          "delay",
          "cancel",
          "late",
          "early",
          "on time",
          "frequent",
          "infrequent",
          "regular",
          "irregular",
          "reliable",
          "unreliable",
          "safe",
          "unsafe",
        ],
        phrases: [
          "campus bus",
          "parking lot",
          "shuttle service",
          "traffic congestion",
        ],
      },
      Transportation: {
        primary: [
          "bus",
          "shuttle",
          "car",
          "parking",
          "bicycle",
          "bike",
          "transport",
          "commute",
          "traffic",
          "road",
          "vehicle",
          "driver",
          "ride",
          "transit",
          "travel",
          "route",
          "schedule",
          "timetable",
          "stop",
          "station",
          "terminal",
        ],
        secondary: [
          "distance",
          "far",
          "near",
          "convenient",
          "inconvenient",
          "accessible",
          "inaccessible",
          "delay",
          "cancel",
          "late",
          "early",
          "on time",
          "frequent",
          "infrequent",
          "regular",
          "irregular",
          "reliable",
          "unreliable",
          "safe",
          "unsafe",
        ],
        phrases: [
          "campus bus",
          "parking lot",
          "shuttle service",
          "traffic congestion",
        ],
      },
      "Accessibility & Inclusion": {
        primary: [
          "accessibility",
          "accessible",
          "disability",
          "disabled",
          "inclusion",
          "inclusive",
          "accommodation",
          "barrier",
          "ramp",
          "elevator",
          "lift",
          "handicap",
          "wheelchair",
          "mobility",
          "impairment",
        ],
        secondary: [
          "visual",
          "hearing",
          "physical",
          "learning",
          "service",
          "support",
          "assistance",
          "aid",
          "equal",
          "opportunity",
          "participation",
          "integration",
          "diversity",
          "equity",
        ],
        phrases: [
          "accessible restroom",
          "disability support",
          "inclusive environment",
          "wheelchair access",
        ],
      },

      // Administrative Categories
      "Registration & Enrollment": {
        primary: [
          "registration",
          "enrollment",
          "course",
          "class",
          "schedule",
          "timetable",
          "add",
          "drop",
          "withdraw",
          "waitlist",
          "prerequisite",
          "requirement",
          "credit",
          "unit",
          "section",
        ],
        secondary: [
          "system",
          "process",
          "procedure",
          "deadline",
          "late",
          "early",
          "priority",
          "permission",
          "approval",
          "override",
          "conflict",
          "full",
          "closed",
          "open",
          "available",
        ],
        phrases: [
          "course registration",
          "enrollment process",
          "add drop period",
          "waitlist system",
        ],
      },
      "Campus Safety & Security": {
        primary: [
          "security",
          "safety",
          "guard",
          "camera",
          "surveillance",
          "emergency",
          "protection",
          "safe",
          "theft",
          "crime",
          "police",
          "patrol",
          "alarm",
          "lock",
          "access",
          "identification",
          "id",
          "badge",
          "card",
          "key",
          "password",
        ],
        secondary: [
          "danger",
          "risk",
          "threat",
          "hazard",
          "incident",
          "accident",
          "injury",
          "damage",
          "loss",
          "prevention",
          "precaution",
          "measure",
          "protocol",
          "procedure",
          "policy",
          "rule",
          "regulation",
          "compliance",
          "violation",
          "enforcement",
        ],
        phrases: [
          "campus security",
          "safety patrol",
          "emergency procedure",
          "security camera",
        ],
      },
      Security: {
        primary: [
          "security",
          "safety",
          "guard",
          "camera",
          "surveillance",
          "emergency",
          "protection",
          "safe",
          "theft",
          "crime",
          "police",
          "patrol",
          "alarm",
          "lock",
          "access",
          "identification",
          "id",
          "badge",
          "card",
          "key",
          "password",
        ],
        secondary: [
          "danger",
          "risk",
          "threat",
          "hazard",
          "incident",
          "accident",
          "injury",
          "damage",
          "loss",
          "prevention",
          "precaution",
          "measure",
          "protocol",
          "procedure",
          "policy",
          "rule",
          "regulation",
          "compliance",
          "violation",
          "enforcement",
        ],
        phrases: [
          "campus security",
          "safety patrol",
          "emergency procedure",
          "security camera",
        ],
      },
      "Sustainability & Environment": {
        primary: [
          "sustainability",
          "sustainable",
          "environment",
          "environmental",
          "green",
          "eco",
          "ecology",
          "recycle",
          "recycling",
          "waste",
          "energy",
          "conservation",
          "renewable",
          "climate",
          "carbon",
        ],
        secondary: [
          "reduce",
          "reuse",
          "compost",
          "organic",
          "natural",
          "pollution",
          "emission",
          "footprint",
          "efficiency",
          "resource",
          "consumption",
          "initiative",
          "program",
          "awareness",
          "education",
        ],
        phrases: [
          "campus sustainability",
          "recycling program",
          "energy conservation",
          "environmental initiative",
        ],
      },
      "Administrative Policies": {
        primary: [
          "policy",
          "procedure",
          "regulation",
          "rule",
          "guideline",
          "standard",
          "protocol",
          "code",
          "conduct",
          "governance",
          "administration",
          "management",
          "compliance",
          "enforcement",
        ],
        secondary: [
          "approval",
          "permission",
          "exception",
          "waiver",
          "appeal",
          "petition",
          "request",
          "form",
          "document",
          "submission",
          "deadline",
          "requirement",
          "restriction",
          "limitation",
        ],
        phrases: [
          "university policy",
          "administrative procedure",
          "code of conduct",
          "policy enforcement",
        ],
      },

      // Miscellaneous
      "Community Engagement": {
        primary: [
          "community",
          "engagement",
          "outreach",
          "service",
          "volunteer",
          "volunteering",
          "civic",
          "social",
          "responsibility",
          "partnership",
          "collaboration",
          "initiative",
          "project",
          "program",
        ],
        secondary: [
          "local",
          "neighborhood",
          "city",
          "town",
          "public",
          "resident",
          "citizen",
          "involvement",
          "participation",
          "contribution",
          "impact",
          "benefit",
          "relationship",
          "connection",
        ],
        phrases: [
          "community service",
          "volunteer program",
          "civic engagement",
          "local partnership",
        ],
      },
      "Alumni Relations": {
        primary: [
          "alumni",
          "graduate",
          "former",
          "network",
          "association",
          "connection",
          "relationship",
          "engagement",
          "involvement",
          "participation",
          "contribution",
          "donation",
          "giving",
        ],
        secondary: [
          "event",
          "reunion",
          "homecoming",
          "newsletter",
          "magazine",
          "communication",
          "update",
          "news",
          "achievement",
          "success",
          "career",
          "professional",
          "mentor",
          "mentorship",
        ],
        phrases: [
          "alumni network",
          "alumni event",
          "alumni association",
          "mentorship program",
        ],
      },
      "Campus Life": {
        primary: [
          "event",
          "club",
          "society",
          "organization",
          "activity",
          "social",
          "community",
          "dormitory",
          "hostel",
          "accommodation",
          "housing",
          "residence",
          "roommate",
          "entertainment",
          "recreation",
          "culture",
          "tradition",
          "celebration",
          "festival",
          "party",
          "gathering",
        ],
        secondary: [
          "fun",
          "friend",
          "peer",
          "network",
          "connection",
          "relationship",
          "experience",
          "memory",
          "opportunity",
          "involvement",
          "participation",
          "engagement",
          "volunteer",
          "leadership",
          "development",
          "growth",
          "skill",
          "talent",
          "hobby",
          "interest",
        ],
        phrases: [
          "campus event",
          "student club",
          "social activity",
          "campus community",
        ],
      },
      Cafeteria: {
        primary: [
          "food",
          "drink",
          "meal",
          "breakfast",
          "lunch",
          "dinner",
          "snack",
          "cafe",
          "restaurant",
          "canteen",
          "menu",
          "price",
          "quality",
          "nutrition",
          "diet",
          "vegetarian",
          "vegan",
          "halal",
          "kosher",
          "allergy",
          "catering",
          "dining",
        ],
        secondary: [
          "hungry",
          "thirsty",
          "eat",
          "cook",
          "chef",
          "kitchen",
          "ingredient",
          "recipe",
          "taste",
          "flavor",
          "spicy",
          "sweet",
          "sour",
          "bitter",
          "salty",
          "delicious",
          "terrible",
          "expensive",
          "cheap",
          "affordable",
          "option",
          "variety",
          "choice",
        ],
        phrases: [
          "campus cafeteria",
          "food menu",
          "meal quality",
          "dining options",
        ],
      },
      Others: {
        primary: [],
        secondary: [],
        phrases: [],
      },
      Other: {
        primary: [],
        secondary: [],
        phrases: [],
      },
    };

    // Initialize scores and confidence for each available category
    const scores = {};
    const confidenceScores = {};
    // Adjusted max possible score to account for new scoring components
    const maxPossibleScore = 100; // Increase max score to reflect more potential points

    // For each available category, try to find matching keywords and phrases
    for (const category of availableCategories) {
      const categoryName = category.name;
      scores[categoryName] = 0;

      // Calculate context score for the category name itself (highest weight)
      const categoryContextScore = calculateContextScore(
        categoryName.toLowerCase(),
        titleLower,
        descriptionLower
      );
      scores[categoryName] += categoryContextScore * 10; // Increased weight for category name match

      // Find the most similar predefined category for keyword and phrase matching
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

      // Use keywords and phrases from the best matching category if similarity is high enough
      let primaryKeywords = [];
      let secondaryKeywords = [];
      let commonPhrases = [];

      if (highestSimilarity > 0.5 && bestMatchCategory) {
        // Lowered threshold slightly for broader matching
        primaryKeywords = commonKeywords[bestMatchCategory].primary;
        secondaryKeywords = commonKeywords[bestMatchCategory].secondary;
        commonPhrases = commonKeywords[bestMatchCategory].phrases;
      }

      // Add category-specific keywords from description
      if (category.description) {
        // Extract important words from description using our tokenize function
        const descWords = tokenize(category.description);
        primaryKeywords = [...primaryKeywords, ...descWords];
      }

      // Score primary keywords with context awareness (higher weight)
      for (const keyword of primaryKeywords) {
        const contextScore = calculateContextScore(
          keyword,
          titleLower,
          descriptionLower
        );
        scores[categoryName] += contextScore * 3; // Increased weight for primary keywords
      }

      // Score secondary keywords with context awareness (lower weight)
      for (const keyword of secondaryKeywords) {
        const contextScore = calculateContextScore(
          keyword,
          titleLower,
          descriptionLower
        );
        scores[categoryName] += contextScore * 1.5; // Increased weight for secondary keywords
      }

      // Score title phrases (higher weight)
      for (const phrase of titlePhrases) {
        for (const keyword of primaryKeywords) {
          const similarity = calculateStringSimilarity(phrase, keyword);
          if (similarity > 0.7) {
            // High similarity threshold
            scores[categoryName] += 4 * similarity; // Increased weight for title phrase matches
          }
        }
      }

      // Score description phrases (lower weight)
      for (const phrase of descriptionPhrases) {
        for (const keyword of primaryKeywords) {
          const similarity = calculateStringSimilarity(phrase, keyword);
          if (similarity > 0.7) {
            // High similarity threshold
            scores[categoryName] += 2 * similarity; // Increased weight for description phrase matches
          }
        }
      }

      // Score matching bigrams (medium weight)
      for (const bigram of titleBigrams) {
        if (commonPhrases.includes(bigram)) {
          scores[categoryName] += 3; // Bonus for matching common phrases
        }
      }
      for (const bigram of descriptionBigrams) {
        if (commonPhrases.includes(bigram)) {
          scores[categoryName] += 1.5; // Bonus for matching common phrases (lower weight in description)
        }
      }

      // Score matching trigrams (higher weight)
      for (const trigram of titleTrigrams) {
        if (commonPhrases.includes(trigram)) {
          scores[categoryName] += 5; // Higher bonus for matching common trigrams
        }
      }
      for (const trigram of descriptionTrigrams) {
        if (commonPhrases.includes(trigram)) {
          scores[categoryName] += 2.5; // Higher bonus for matching common trigrams (lower weight in description)
        }
      }

      // Calculate confidence score for this category
      confidenceScores[categoryName] = calculateConfidence(
        scores[categoryName],
        maxPossibleScore,
        2 // Increased minimum threshold score
      );
    }

    console.log("Enhanced AI categorization scores:", scores);
    console.log("Confidence scores:", confidenceScores);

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

    // If no category has a significant score, look for an "Others" category
    if (highestScore <= 2) {
      // Adjusted threshold
      const othersCategory = availableCategories.find(
        (cat) =>
          cat.name.toLowerCase() === "others" ||
          cat.name.toLowerCase() === "other" ||
          cat.name.toLowerCase() === "miscellaneous" ||
          cat.name.toLowerCase() === "general"
      );

      return {
        category: othersCategory
          ? othersCategory.name
          : availableCategories[0].name,
        confidence: 0,
      };
    }

    return {
      category: bestCategory,
      confidence: confidence,
    };
  };

  // Note: We're now using the imported utility functions from textAnalysis.js
  // instead of these local implementations

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);

    // Wait for existing suggestions to load before proceeding with duplicate check
    while (loadingExistingSuggestions) {
      console.log("Waiting for existing suggestions to load...");
      await new Promise((resolve) => setTimeout(resolve, 100)); // Wait 100ms before checking again
    }

    const currentUser = auth.currentUser;
    if (!currentUser && !isAnonymous) {
      console.error("User not logged in and not submitting anonymously.");
      setIsSubmitting(false);
      toast.error("You must be logged in or submit anonymously");
      return;
    }

    // --- Always perform duplicate detection first ---
    console.log("🔍 DUPLICATE DETECTION: Starting comprehensive duplicate detection...");
    let potentialDuplicates = [];
    const newSuggestionText = `${suggestionTitle} ${message}`;

    // Dynamic threshold based on text length and content
    const baseThreshold = 0.35; // Lowered base threshold to catch more similar suggestions
    const textLength = newSuggestionText.length;
    let textDuplicateThreshold = baseThreshold;

    // Adjust threshold based on text length and semantic complexity
    if (textLength < 50) {
      textDuplicateThreshold = 0.55; // Higher threshold for short texts
    } else if (textLength > 200) {
      textDuplicateThreshold = 0.3; // Lower threshold for longer, more detailed texts
    }

    // Additional adjustment for semantic-rich content
    const semanticKeywords = ["library", "lighting", "study", "wifi", "parking", "food", "gym"];
    const keywordCount = semanticKeywords.filter(keyword =>
      newSuggestionText.toLowerCase().includes(keyword)
    ).length;

    if (keywordCount >= 2) {
      textDuplicateThreshold -= 0.05; // Lower threshold for content with multiple semantic keywords
    }

    console.log(`🔍 DUPLICATE DETECTION: Using dynamic threshold: ${textDuplicateThreshold} (text length: ${textLength})`);
    console.log(
      `🔍 DUPLICATE DETECTION: New suggestion text length: ${newSuggestionText.length}`
    );
    console.log(
      `🔍 DUPLICATE DETECTION: Existing suggestions in state: ${existingSuggestions.length}`
    );
    console.log(
      `🔍 DUPLICATE DETECTION: Loading status: ${loadingExistingSuggestions}`
    );
    console.log(
      `🔍 DUPLICATE DETECTION: Suggestions available:`,
      existingSuggestions.map((s) => s.title)
    );

    // TODO: Implement embedding-based similarity when embeddings are available
    // Currently using text similarity, but we should use cosine similarity of embeddings
    // once we start generating them for new suggestions

    console.log(
      `🔍 DUPLICATE DETECTION: Processing ${existingSuggestions.length} existing suggestions`
    );

    for (const existing of existingSuggestions) {
      // Use embeddings if available, otherwise fallback to text similarity
      let similarity = 0;
      const existingText = `${existing.title} ${existing.message}`;

      console.log(`🔍 DUPLICATE DETECTION: Checking against existing suggestion:
        ID: ${existing.id}
        Title: "${existing.title}"
        Message: "${existing.message}"
        Combined text: "${existingText}"`);

      if (
        existing.embedding &&
        Array.isArray(existing.embedding) &&
        existing.embedding.length > 0
      ) {
        // Use AI embeddings for semantic similarity (much more accurate)
        console.log(
          `Using AI embedding similarity for suggestion ID: ${existing.id}`
        );
        // For now, we'll need to generate an embedding for the new text
        // Since we don't have the embedding yet, we'll use enhanced text similarity
        similarity = calculateEnhancedSimilarity(
          newSuggestionText,
          existingText
        );
        console.log(
          `Enhanced similarity with existing suggestion (ID: ${
            existing.id
          }, Title: "${existing.title}"): ${similarity.toFixed(4)}`
        );
      } else {
        // Try HuggingFace AI for semantic similarity first, fallback to text similarity
        try {
          console.log(
            `🔍 HUGGINGFACE: Attempting HuggingFace AI similarity for suggestion ID: ${existing.id}`
          );

          // Use HuggingFace with proper error handling
          similarity = await calculateHuggingFaceSimilarity(
            newSuggestionText,
            existingText
          );

          console.log(
            `🔍 HUGGINGFACE: ✅ Similarity calculated (ID: ${existing.id}): ${similarity.toFixed(4)}`
          );

          // Validate similarity score
          if (isNaN(similarity) || similarity < 0 || similarity > 1) {
            console.warn(`🔍 HUGGINGFACE: Invalid similarity score: ${similarity}, using fallback`);
            throw new Error("Invalid similarity score");
          }

        } catch (huggingfaceError) {
          console.warn(
            `🔍 HUGGINGFACE: Failed for ID: ${existing.id}, using enhanced text similarity. Error:`,
            huggingfaceError.message
          );

          // Fallback to enhanced text similarity
          similarity = calculateEnhancedSimilarity(
            newSuggestionText,
            existingText
          );

          console.log(
            `🔍 TEXT: Fallback similarity (ID: ${existing.id}): ${similarity.toFixed(4)}`
          );
        }
      }

      // Enhanced duplicate detection with multiple criteria
      const isDuplicate = similarity > textDuplicateThreshold;

      // Additional checks for edge cases
      const titleSimilarity = calculateEnhancedSimilarity(suggestionTitle, existing.title);
      const isHighTitleSimilarity = titleSimilarity > 0.7;

      // Consider as duplicate if either overall similarity is high OR title similarity is very high
      if (isDuplicate || isHighTitleSimilarity) {
        const finalSimilarity = Math.max(similarity, titleSimilarity);

        console.log(
          `🔍 DUPLICATE FOUND: ID ${existing.id}
          Title: "${existing.title}"
          Overall Similarity: ${similarity.toFixed(4)}
          Title Similarity: ${titleSimilarity.toFixed(4)}
          Final Score: ${finalSimilarity.toFixed(4)}
          Threshold: ${textDuplicateThreshold}`
        );

        potentialDuplicates.push({
          id: existing.id,
          title: existing.title,
          similarity: parseFloat(finalSimilarity.toFixed(3)),
          titleSimilarity: parseFloat(titleSimilarity.toFixed(3)),
          overallSimilarity: parseFloat(similarity.toFixed(3)),
        });
      } else {
        console.log(
          `🔍 NOT DUPLICATE: ID ${existing.id}, Similarity: ${similarity.toFixed(4)} (threshold: ${textDuplicateThreshold})`
        );
      }
    }

    // Sort by similarity score (highest first)
    potentialDuplicates.sort((a, b) => b.similarity - a.similarity);

    // Remove duplicates with very low similarity scores (false positives)
    potentialDuplicates = potentialDuplicates.filter(dup => dup.similarity > 0.3);

    console.log(
      `🔍 DUPLICATE DETECTION: Completed. Found ${potentialDuplicates.length} potential duplicates:`
    );

    potentialDuplicates.forEach((dup, index) => {
      console.log(`  ${index + 1}. "${dup.title}" - Similarity: ${dup.similarity}`);
    });

    // Always show duplicate analysis loading animation to create illusion of AI analysis
    console.log("Showing duplicate analysis animation...");
    setShowDuplicateAnalysis(true);
    await new Promise((resolve) => setTimeout(resolve, 3000));
    setShowDuplicateAnalysis(false);

    // Show duplicate modal ONLY if duplicates found
    if (potentialDuplicates.length > 0) {
      console.log(
        "Potential duplicates found, showing similar suggestions modal."
      );
      setPotentialDuplicates(potentialDuplicates);
      setShowDuplicateModal(true);
      setIsSubmitting(false);
      return; // Stop submission process here
    }

    console.log(
      "No potential duplicates found. Proceeding with categorization."
    );
    // If no duplicates or user proceeds, continue with categorization
    let selectedCategory = category;
    let aiConfidence = 0;
    let aiCategorized = false;

    if (aiCategorizationEnabled) {
      console.log("AI Categorization enabled, starting analysis animation.");
      setShowAIAnalysis(true);
      await new Promise((resolve) => setTimeout(resolve, 1000));

      try {
        console.log("🤖 Attempting HuggingFace AI categorization...");

        // Validate inputs
        if (!suggestionTitle.trim() || !availableCategories.length) {
          throw new Error("Invalid input for categorization");
        }

        const huggingfaceResult = await categorizeWithHuggingFace(
          suggestionTitle,
          message,
          availableCategories
        );

        // Validate result
        if (!huggingfaceResult || !huggingfaceResult.category) {
          throw new Error("Invalid categorization result");
        }

        // Ensure the category exists in available categories
        const categoryExists = availableCategories.some(cat => cat.name === huggingfaceResult.category);
        if (!categoryExists) {
          console.warn(`🤖 HuggingFace returned unknown category: ${huggingfaceResult.category}`);
          throw new Error("Unknown category returned");
        }

        selectedCategory = huggingfaceResult.category;
        aiConfidence = Math.max(0, Math.min(100, huggingfaceResult.confidence || 0));
        aiCategorized = true;

        console.log(
          `🤖 ✅ HuggingFace AI categorized as: ${selectedCategory} with ${aiConfidence}% confidence`
        );
      } catch (huggingfaceError) {
        console.warn(
          "🤖 HuggingFace AI categorization failed, falling back to local NLP:",
          huggingfaceError.message
        );

        try {
          const nlpCatResult = categorizeWithAI(
            suggestionTitle,
            message,
            availableCategories
          );

          if (nlpCatResult && nlpCatResult.category) {
            selectedCategory = nlpCatResult.category;
            aiConfidence = Math.max(0, Math.min(100, nlpCatResult.confidence || 0));
            aiCategorized = true;

            console.log(
              `🤖 ✅ Local NLP categorized as: ${selectedCategory} with ${aiConfidence}% confidence`
            );
          } else {
            throw new Error("Local NLP also failed");
          }
        } catch (nlpError) {
          console.error("🤖 Both AI categorization methods failed:", nlpError.message);

          // Final fallback - use first available category
          selectedCategory = availableCategories[0]?.name || "Others";
          aiConfidence = 0;
          aiCategorized = false;

          console.log(`🤖 Using fallback category: ${selectedCategory}`);
        }
      }

      await new Promise((resolve) => setTimeout(resolve, 8000));
      setShowAIAnalysis(false);
      console.log("AI Categorization animation complete.");
    } else if (!category) {
      setIsSubmitting(false);
      toast.error("Please select a category");
      return;
    }

    console.log("Proceeding with file upload and submission to Firestore.");
    // Proceed with file upload and submission
    let attachmentURL = null;
    if (attachedFile) {
      try {
        console.log("Uploading file to Supabase...");
        attachmentURL = await uploadSuggestionAttachment(attachedFile);
        console.log("File uploaded successfully:", attachmentURL);
      } catch (error) {
        console.error("Error uploading file:", error);
        setIsSubmitting(false);
        toast.error("Error uploading file. Please try again.");
        return;
      }
    }

    try {
      console.log("Current user state:", {
        isLoggedIn: !!currentUser,
        uid: currentUser?.uid,
        isAnonymous: isAnonymous,
        matricNumber: studentMatricNumber,
      });

      const suggestionData = {
        title: suggestionTitle,
        description: message,
        category: selectedCategory,
        createdAt: serverTimestamp(),
        userId: isAnonymous ? null : currentUser?.uid,
        userDisplayName: isAnonymous
          ? "Anonymous"
          : currentUser?.displayName || "Anonymous",
        userMatricNumber: isAnonymous ? null : studentMatricNumber,
        status: "pending",
        aiConfidence: aiConfidence,
        aiCategorized: aiCategorized,
        embedding: null, // Embedding will be generated by the backend function
        aiCategorizationEnabled: aiCategorizationEnabled,
        isDuplicate: potentialDuplicates.length > 0, // This will be false here as we only reach here if no duplicates were found
        duplicateSuggestionId:
          potentialDuplicates.length > 0 ? potentialDuplicates[0].id : null, // This will be null here
        attachmentURL: attachmentURL || null,
        isAnonymous: isAnonymous,
      };

      console.log(
        "Final suggestion data before adding to Firestore:",
        suggestionData
      );

      const docRef = await addDoc(
        collection(db, "suggestions"),
        suggestionData
      );
      console.log("Suggestion submitted to Firestore with ID:", docRef.id);

      // Update category count
      try {
        await updateCategoryCount(selectedCategory, 1);
        console.log(`Updated category count for: ${selectedCategory}`);
      } catch (error) {
        console.error("Error updating category count:", error);
        // Don't fail the submission if category count update fails
      }

      // Verify document creation
      const docSnap = await getDoc(doc(db, "suggestions", docRef.id));
      if (docSnap.exists()) {
        console.log("Verified document exists in Firestore.");
        await new Promise((resolve) => setTimeout(resolve, 500));
      } else {
        console.error("Failed to verify document existence in Firestore.");
        // Although submission succeeded, verification failed. Log error but proceed.
      }

      setSubmitSuccess(true);
      // Clear form fields
      setCategory("");
      setSuggestionTitle("");
      setMessage("");
      setAttachedFile(null);
      setIsAnonymous(false);
      setTimeout(() => setSubmitSuccess(false), 5000);
      console.log("Submission successful, form cleared.");
    } catch (error) {
      console.error("Error submitting suggestion to Firestore:", error);
      setShowAIAnalysis(false); // Ensure animation is hidden on error
      toast.error("Error submitting suggestion. Please try again.");
    } finally {
      setIsSubmitting(false);
      console.log("Submission process finished.");
    }
  };

  const handleDuplicateChoice = (proceed) => {
    setShowDuplicateModal(false);
    if (proceed) {
      // If user chooses to proceed, re-initiate submission
      setIsSubmitting(true);
      handleSubmit(new Event("submit")); // Simulate submit event
    }
  };

  const handleCancel = () => {
    setCategory("");
    setSuggestionTitle("");
    setMessage("");
    setAttachedFile(null);
    setIsAnonymous(false);
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      {/* Toast notifications */}
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
      />

      {/* AI Analysis Animation */}
      <AIAnalysisAnimation
        isVisible={showAIAnalysis}
        onComplete={() => setShowAIAnalysis(false)}
      />

      {/* Duplicate Analysis Animation */}
      {showDuplicateAnalysis && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 text-center max-w-md">
            <div className="flex justify-center mb-4">
              <svg
                className="animate-spin h-12 w-12 text-green-600"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-800">
              Checking for Duplicates
            </h3>
            <p className="text-gray-600 mt-2">
              Analyzing your suggestion against existing ones...
            </p>
          </div>
        </div>
      )}

      {/* Duplicate Detection Modal */}
      {showDuplicateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full">
            <h2 className="text-xl font-bold mb-4">
              Similar Suggestions Found
            </h2>
            <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-md mb-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg
                    className="h-5 w-5 text-blue-400"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2h-1V9z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-blue-700">
                    We found similar suggestions that might address your
                    concern. To avoid duplicates, consider voting for an
                    existing suggestion instead of creating a new one.
                  </p>
                </div>
              </div>
            </div>

            <p className="mb-4 font-medium">Similar suggestions found:</p>
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {potentialDuplicates.map((dup) => {
                const existingSuggestion = existingSuggestions.find(
                  (s) => s.id === dup.id
                );
                const createdAtDate = existingSuggestion?.createdAt?.toDate
                  ? existingSuggestion.createdAt.toDate()
                  : existingSuggestion?.createdAt instanceof Date
                  ? existingSuggestion.createdAt
                  : new Date();

                return (
                  <div
                    key={dup.id}
                    className="border border-gray-200 rounded-lg p-4 bg-gray-50"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-semibold text-gray-800 text-sm">
                        {dup.title}
                      </h4>
                      <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs whitespace-nowrap ml-2">
                        {Math.round(dup.similarity * 100)}% match
                      </span>
                    </div>
                    {existingSuggestion && (
                      <>
                        <p
                          className="text-sm text-gray-600 mb-3"
                          style={{
                            display: "-webkit-box",
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                          }}
                        >
                          {existingSuggestion.message.length > 150
                            ? existingSuggestion.message.substring(0, 150) +
                              "..."
                            : existingSuggestion.message}
                        </p>
                        <div className="flex justify-between items-center">
                          <div className="flex items-center space-x-4 text-xs text-gray-500">
                            <span className="flex items-center">
                              <svg
                                className="w-3 h-3 mr-1"
                                fill="currentColor"
                                viewBox="0 0 20 20"
                              >
                                <path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z" />
                              </svg>
                              {existingSuggestion.voteCount} votes
                            </span>
                            <span
                              className={`px-2 py-1 rounded-full ${
                                existingSuggestion.status === "Pending"
                                  ? "bg-yellow-100 text-yellow-700"
                                  : existingSuggestion.status === "Approved"
                                  ? "bg-green-100 text-green-700"
                                  : existingSuggestion.status === "Rejected"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-gray-100 text-gray-700"
                              }`}
                            >
                              {existingSuggestion.status}
                            </span>
                            <span>{existingSuggestion.category}</span>
                            <span>{createdAtDate.toLocaleDateString()}</span>
                          </div>
                          <button
                            onClick={() =>
                              window.open(`/suggestion/${dup.id}`, "_blank")
                            }
                            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                          >
                            View & Vote →
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <button
                onClick={() => handleDuplicateChoice(false)}
                className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 transition-colors"
              >
                Go Back and Edit My Suggestion
              </button>
              <button
                onClick={() => {
                  // Open the most similar suggestion first
                  if (potentialDuplicates.length > 0) {
                    window.open(
                      `/suggestion/${potentialDuplicates[0].id}`,
                      "_blank"
                    );
                  }
                  handleDuplicateChoice(false);
                }}
                className="flex-1 px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg shadow-sm hover:bg-green-700 transition-colors"
              >
                Vote on Most Similar Suggestion
              </button>
            </div>
          </div>
        </div>
      )}

      <Nav
        isMobile={isMobile}
        sidebarOpen={sidebarOpen}
        sidebarCollapsed={sidebarCollapsed}
        setSidebarOpen={setSidebarOpen}
        unviewedCount={unviewedCount}
      />

      <div className="flex flex-1 pt-16">
        <Sidebar
          isMobile={isMobile}
          sidebarOpen={sidebarOpen}
          sidebarCollapsed={sidebarCollapsed}
          setSidebarOpen={setSidebarOpen}
          setSidebarCollapsed={setSidebarCollapsed}
        />

        <main
          className={`flex-1 transition-all duration-300 ${
            isMobile ? "ml-0" : sidebarCollapsed ? "ml-20" : "ml-64"
          }`}
        >
          <div className="p-4 md:p-6">
            {/* Loading Indicator */}
            {(loadingSettings ||
              loadingCategories ||
              loadingExistingSuggestions) && (
              <div className="flex justify-center items-center py-4 text-blue-600">
                <svg
                  className="animate-spin -ml-1 mr-3 h-5 w-5 text-blue-600"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                Loading AI settings, categories, and existing suggestions...
              </div>
            )}

            <div className="max-w-3xl p-6 mx-auto bg-white rounded-xl shadow-xs border border-gray-100">
              <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-800 flex items-center">
                  <span className="mr-2 text-green-600">📬</span>
                  Submit New Suggestion
                </h1>
                <p className="text-gray-600 mt-1">
                  Share your ideas to improve our campus
                </p>
              </div>

              {submitSuccess && (
                <div className="p-4 mb-6 text-green-800 bg-green-50 border-l-4 border-green-500 rounded-lg">
                  <div className="flex items-center">
                    <svg
                      className="w-5 h-5 mr-3 text-green-500"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <p className="font-medium">
                      Suggestion submitted successfully!
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="matricNumber"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Matric Number
                    </label>
                    <input
                      type="text"
                      id="matricNumber"
                      className="block w-full px-4 py-2 text-gray-700 bg-gray-50 border border-gray-200 rounded-lg focus:ring-green-500 focus:border-green-500"
                      value={studentMatricNumber} // Use dynamic matric number
                      readOnly
                    />
                  </div>

                  {/* Anonymous Toggle */}
                  <div className="sm:col-span-2">
                    <label className="flex items-center cursor-pointer">
                      <div className="relative">
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={isAnonymous}
                          onChange={() => setIsAnonymous(!isAnonymous)}
                        />
                        <div
                          className={`block w-10 h-6 rounded-full ${
                            isAnonymous ? "bg-green-500" : "bg-gray-300"
                          }`}
                        ></div>
                        <div
                          className={`absolute left-1 top-1 w-4 h-4 transition-transform duration-200 bg-white rounded-full ${
                            isAnonymous ? "transform translate-x-4" : ""
                          }`}
                        ></div>
                      </div>
                      <div className="ml-3 text-sm font-medium text-gray-700">
                        Post anonymously
                      </div>
                    </label>
                    <p className="mt-1 text-xs text-gray-500">
                      Your name will not be shown with this suggestion
                    </p>
                  </div>

                  {/* Category Selection - Only shown if AI categorization is disabled */}
                  {!aiCategorizationEnabled && (
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="category"
                        className="block text-sm font-medium text-gray-700 mb-1"
                      >
                        Category <span className="text-red-500">*</span>
                      </label>
                      <select
                        id="category"
                        className="block w-full px-4 py-2 text-gray-700 bg-white border border-gray-200 rounded-lg focus:ring-green-500 focus:border-green-500"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        required={!aiCategorizationEnabled}
                      >
                        <option value="">Select a category</option>
                        {availableCategories.length > 0
                          ? availableCategories.map((cat) => (
                              <option key={cat.id} value={cat.name}>
                                {cat.emoji} {cat.name}
                              </option>
                            ))
                          : defaultCategories.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                      </select>
                    </div>
                  )}

                  {/* AI Categorization Notice - Only shown if AI categorization is enabled */}
                  {aiCategorizationEnabled && (
                    <div className="sm:col-span-2">
                      <div className="p-4 bg-blue-50 border-l-4 border-blue-500 rounded-md">
                        <div className="flex">
                          <div className="flex-shrink-0">
                            <svg
                              className="h-5 w-5 text-blue-400"
                              xmlns="http://www.w3.org/2000/svg"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                            >
                              <path
                                fillRule="evenodd"
                                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2h-1V9z"
                                clipRule="evenodd"
                              />
                            </svg>
                          </div>
                          <div className="ml-3">
                            <p className="text-sm text-blue-700">
                              <strong>
                                Enhanced AI Categorization Enabled:
                              </strong>{" "}
                              Your suggestion will be automatically categorized
                              based on its content using advanced text analysis
                              and the categories defined by administrators.
                            </p>
                            <p className="text-sm text-blue-700 mt-1">
                              The AI will analyze your title and description to
                              find the most relevant category and provide a
                              confidence score.
                            </p>
                            {availableCategories.length > 0 && (
                              <div className="mt-2">
                                <p className="text-xs text-blue-600">
                                  Available categories:{" "}
                                  {availableCategories
                                    .map((cat) => cat.name)
                                    .join(", ")}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="suggestionTitle"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Suggestion Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="suggestionTitle"
                      className="block w-full px-4 py-2 text-gray-700 bg-white border border-gray-200 rounded-lg focus:ring-green-500 focus:border-green-500"
                      value={suggestionTitle}
                      onChange={(e) => setSuggestionTitle(e.target.value)}
                      placeholder="e.g., Request for more study lights in the library"
                      required
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="message"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Detailed Description{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="message"
                      rows={5}
                      className="block w-full px-4 py-2 text-gray-700 bg-white border border-gray-200 rounded-lg focus:ring-green-500 focus:border-green-500"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Please describe your suggestion in detail..."
                      required
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Be as specific as possible about your suggestion or
                      concern.
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Attachments (Optional)
                    </label>
                    <div className="flex items-center justify-center px-6 pt-5 pb-6 border-2 border-gray-200 border-dashed rounded-lg hover:border-gray-300 transition-colors">
                      <div className="space-y-1 text-center">
                        <svg
                          className="w-12 h-12 mx-auto text-gray-400"
                          stroke="currentColor"
                          fill="none"
                          viewBox="0 0 48 48"
                          aria-hidden="true"
                        >
                          <path
                            d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <div className="flex justify-center text-sm text-gray-600">
                          <label
                            htmlFor="attachedFile"
                            className="relative font-medium text-green-600 bg-white rounded-md cursor-pointer hover:text-green-500 focus-within:outline-none"
                          >
                            <span>Upload a file</span>
                            <input
                              id="attachedFile"
                              name="attachedFile"
                              type="file"
                              className="sr-only"
                              onChange={(e) =>
                                setAttachedFile(e.target.files[0])
                              }
                            />
                          </label>
                          <p className="pl-1">or drag and drop</p>
                        </div>
                        <p className="text-xs text-gray-500">
                          PNG, JPG up to 5MB
                        </p>
                      </div>
                    </div>
                    {attachedFile && (
                      <div className="flex items-center mt-3 p-3 bg-gray-50 rounded-lg">
                        <svg
                          className="flex-shrink-0 w-5 h-5 mr-3 text-gray-500"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                          />
                        </svg>
                        <span className="text-sm text-gray-700">
                          {attachedFile.name}
                        </span>
                        <button
                          type="button"
                          className="ml-auto text-sm text-red-500 hover:text-red-700"
                          onClick={() => setAttachedFile(null)}
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col-reverse pt-4 space-y-3 space-y-reverse sm:flex-row sm:justify-end sm:space-y-0 sm:space-x-3">
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={
                      isSubmitting ||
                      loadingSettings ||
                      loadingCategories ||
                      loadingExistingSuggestions
                    }
                    className={`inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 ${
                      isSubmitting ||
                      loadingSettings ||
                      loadingCategories ||
                      loadingExistingSuggestions
                        ? "bg-green-500 cursor-not-allowed"
                        : "bg-green-600 hover:bg-green-700"
                    } transition-colors`}
                  >
                    {isSubmitting ? (
                      <>
                        <svg
                          className="w-4 h-4 mr-2 -ml-1 animate-spin"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        Submitting...
                      </>
                    ) : loadingSettings ||
                      loadingCategories ||
                      loadingExistingSuggestions ? (
                      "Loading..."
                    ) : (
                      "Submit Suggestion"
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

export default Submit;
