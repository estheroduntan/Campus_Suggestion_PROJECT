/**
 * Advanced text analysis utilities for client-side AI categorization and duplicate detection.
 * This implementation uses traditional NLP techniques and does NOT rely on external AI model APIs
 * to ensure a free and secure implementation within the client-side environment.
 */

// Common English stop words to filter out
const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'is', 'are', 'was', 'were',
  'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
  'to', 'from', 'in', 'out', 'on', 'off', 'over', 'under', 'again',
  'further', 'then', 'once', 'here', 'there', 'when', 'where', 'why',
  'how', 'all', 'any', 'both', 'each', 'few', 'more', 'most', 'other',
  'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so',
  'than', 'too', 'very', 'can', 'will', 'just', 'should', 'now', 'for',
  'of', 'by', 'with', 'about', 'against', 'between', 'into', 'through',
  'during', 'before', 'after', 'above', 'below', 'up', 'down', 'this',
  'that', 'these', 'those', 'am', 'im', 'i', 'we', 'our', 'ours', 'you',
  'your', 'yours', 'he', 'him', 'his', 'she', 'her', 'hers', 'it', 'its',
  'they', 'them', 'their', 'theirs', 'what', 'which', 'who', 'whom',
  'would', 'could', 'should', 'may', 'might', 'must', 'need',
  // Additional stop words for better filtering
  'as', 'at', 'been', 'could', 'did', 'does', 'doing', 'had', 'has', 'having', 
  'just', 'might', 'must', 'need', 'shall', 'should', 'that', 'this', 'those', 
  'through', 'too', 'very', 'was', 'were', 'what', 'when', 'where', 'who', 
  'whom', 'would', 'your', 'yours', 'myself', 'ourselves', 'yourself', 
  'yourselves', 'himself', 'herself', 'itself', 'themselves'
]);

// Simple stemmer to reduce words to their root form
const stemWord = (word) => {
  if (word.length < 4) return word;
  if (word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.endsWith('es')) return word.slice(0, -2);
  if (word.endsWith('ed')) return word.slice(0, -2);
  if (word.endsWith('ing')) return word.slice(0, -3);
  if (word.endsWith('ly')) return word.slice(0, -2);
  if (word.endsWith('s')) return word.slice(0, -1);
  return word;
};

/**
 * Tokenizes text into words, removing punctuation and converting to lowercase
 * @param {string} text - The text to tokenize
 * @returns {string[]} Array of tokens
 */
export const tokenize = (text) => {
  if (!text) return [];

  // Convert to lowercase and replace punctuation with spaces
  const cleanedText = text.toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, ' ')
    .replace(/\s{2,}/g, ' ');

  // Split into words, filter out stop words and short words, then stem
  return cleanedText.split(' ')
    .filter(word => word.length > 1 && !STOP_WORDS.has(word))
    .map(word => stemWord(word));
};

/**
 * Extracts n-grams (phrases of n words) from text
 * @param {string} text - The text to analyze
 * @param {number} n - The size of n-grams to extract
 * @returns {string[]} Array of n-grams
 */
export const extractNgrams = (text, n = 2) => {
  if (!text) return [];

  // Convert to lowercase and replace punctuation with spaces
  const cleanedText = text.toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, ' ')
    .replace(/\s{2,}/g, ' ');

  // Split into words
  const words = cleanedText.split(' ');

  // Generate n-grams
  const ngrams = [];
  for (let i = 0; i <= words.length - n; i++) {
    ngrams.push(words.slice(i, i + n).join(' '));
  }

  return ngrams;
};

/**
 * Calculate TF-IDF like score for a term in a document
 * @param {string} term - The term to calculate score for
 * @param {string} document - The document text
 * @param {number} documentCount - Total number of documents
 * @param {number} termDocumentCount - Number of documents containing the term
 * @returns {number} TF-IDF score
 */
export const calculateTermImportance = (term, document, documentCount = 10, termDocumentCount = 1) => {
  if (!term || !document) return 0;

  // Calculate term frequency
  const termRegex = new RegExp(`\\b${term}\\b`, 'gi');
  const matches = document.match(termRegex);
  const termFrequency = matches ? matches.length : 0;

  // Calculate inverse document frequency
  const idf = Math.log(documentCount / (termDocumentCount + 0.5));

  // Return TF-IDF score
  return termFrequency * idf;
};

/**
 * Calculate string similarity using Levenshtein distance
 * @param {string} str1 - First string
 * @param {string} str2 - Second string
 * @returns {number} Similarity score between 0 and 1
 */
export const calculateStringSimilarity = (str1, str2) => {
  if (!str1 || !str2) return 0;
  if (str1 === str2) return 1.0;

  // Convert to lowercase
  const s1 = str1.toLowerCase();
  const s2 = str2.toLowerCase();

  // Check if one is a substring of the other
  if (s1.includes(s2)) return s2.length / s1.length;
  if (s2.includes(s1)) return s1.length / s2.length;

  // Calculate Levenshtein distance
  const matrix = [];

  // Initialize matrix
  for (let i = 0; i <= s1.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= s2.length; j++) {
    matrix[0][j] = j;
  }

  // Fill matrix
  for (let i = 1; i <= s1.length; i++) {
    for (let j = 1; j <= s2.length; j++) {
      const cost = s1.charAt(i - 1) === s2.charAt(j - 1) ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,      // deletion
        matrix[i][j - 1] + 1,      // insertion
        matrix[i - 1][j - 1] + cost // substitution
      );
    }
  }

  // Calculate similarity score
  const distance = matrix[s1.length][s2.length];
  const maxLength = Math.max(s1.length, s2.length);

  return 1 - (distance / maxLength);
};

/**
 * Check if text contains a partial match for a keyword
 * @param {string} text - The text to search in
 * @param {string} keyword - The keyword to search for
 * @returns {boolean} True if a partial match is found
 */
export const hasPartialMatch = (text, keyword) => {
  if (!text || !keyword) return false;

  // Create regex for word boundary matches
  const regex = new RegExp(`\\b${keyword}|${keyword}\\b`, 'i');
  return regex.test(text);
};

/**
 * Extract key phrases from text
 * @param {string} text - The text to analyze
 * @returns {string[]} Array of key phrases
 */
export const extractKeyPhrases = (text) => {
  if (!text) return [];

  // Get unigrams (single words)
  const unigrams = tokenize(text);

  // Get bigrams (two-word phrases)
  const bigrams = extractNgrams(text, 2);

  // Get trigrams (three-word phrases)
  const trigrams = extractNgrams(text, 3);

  // Combine all n-grams, prioritizing longer phrases
  return [...trigrams, ...bigrams, ...unigrams];
};

/**
 * Calculate context-aware importance score for a term
 * @param {string} term - The term to calculate score for
 * @param {string} title - The title text
 * @param {string} description - The description text
 * @returns {number} Importance score
 */
export const calculateContextScore = (term, title, description) => {
  if (!term) return 0;

  let score = 0;

  // Title has higher weight
  if (title && title.toLowerCase().includes(term.toLowerCase())) {
    // Exact match in title
    score += 3;

    // Term is at the beginning of the title
    if (title.toLowerCase().startsWith(term.toLowerCase())) {
      score += 1;
    }

    // Term is a significant portion of the title
    if (term.length > 3 && term.length / title.length > 0.3) {
      score += 1;
    }
  }

  // Description has lower weight
  if (description && description.toLowerCase().includes(term.toLowerCase())) {
    // Exact match in description
    score += 1.5;

    // Term appears multiple times in description
    const regex = new RegExp(term, 'gi');
    const matches = description.match(regex);
    if (matches && matches.length > 1) {
      score += Math.min(matches.length - 1, 3) * 0.5;
    }
  }

  return score;
};

/**
 * Calculate confidence score for a category match
 * @param {number} score - The raw category score
 * @param {number} maxPossibleScore - The maximum possible score
 * @param {number} threshold - Minimum score threshold
 * @returns {number} Confidence percentage (0-100)
 */
export const calculateConfidence = (score, maxPossibleScore, threshold = 1) => {
  if (score < threshold) return 0;

  // Normalize score to 0-100 range
  const normalizedScore = Math.min(score / maxPossibleScore, 1) * 100;

  // Apply sigmoid-like function to emphasize high and low confidence
  return Math.round(
    100 / (1 + Math.exp(-0.1 * (normalizedScore - 50)))
  );
};

/**
 * Calculate enhanced similarity score between two suggestion texts
 * for client-side duplicate detection.
 * @param {string} text1 - First suggestion text (title + description).
 * @param {string} text2 - Second suggestion text (title + description).
 * @returns {number} Similarity score between 0 and 1 (higher is more similar).
 */
export const calculateEnhancedSimilarity = (text1, text2) => {
  if (!text1 || !text2) return 0;
  if (text1 === text2) return 1.0;

  const t1 = text1.toLowerCase().trim();
  const t2 = text2.toLowerCase().trim();

  // Split into words to separate title from description
  const words1 = t1.split(/\s+/);
  const words2 = t2.split(/\s+/);
  
  // Extract likely titles (first 15 words, or until we hit common description starters)
  const titleEndWords = ['i', 'we', 'the', 'this', 'there', 'please', 'can', 'would', 'should', 'it', 'my', 'our'];
  
  let title1EndIndex = Math.min(15, words1.length);
  let title2EndIndex = Math.min(15, words2.length);
  
  // Find natural title break points
  for (let i = 3; i < Math.min(15, words1.length); i++) {
    if (titleEndWords.includes(words1[i]) && i > 3) {
      title1EndIndex = i;
      break;
    }
  }
  
  for (let i = 3; i < Math.min(15, words2.length); i++) {
    if (titleEndWords.includes(words2[i]) && i > 3) {
      title2EndIndex = i;
      break;
    }
  }
  
  const title1 = words1.slice(0, title1EndIndex).join(' ');
  const title2 = words2.slice(0, title2EndIndex).join(' ');
  const desc1 = words1.slice(title1EndIndex).join(' ');
  const desc2 = words2.slice(title2EndIndex).join(' ');

  // 1. Title similarity (80% weight) - most important for duplicates
  const titleSim = calculateStringSimilarity(title1, title2);

  // 2. Description similarity (15% weight) 
  const descSim = desc1 && desc2 ? calculateStringSimilarity(desc1, desc2) : 0;

  // 3. Key word overlap across full text (5% weight)
  const words1Set = new Set(words1.filter(w => w.length > 3 && !STOP_WORDS.has(w)));
  const words2Set = new Set(words2.filter(w => w.length > 3 && !STOP_WORDS.has(w)));
  const intersection = new Set([...words1Set].filter(x => words2Set.has(x)));
  const union = new Set([...words1Set, ...words2Set]);
  const wordOverlap = union.size > 0 ? intersection.size / union.size : 0;

  // Combined score with emphasis on title matching
  const finalScore = (titleSim * 0.8) + (descSim * 0.15) + (wordOverlap * 0.05);
  
  console.log(`DEBUG Similarity - Title1: "${title1}" vs Title2: "${title2}"`);
  console.log(`DEBUG Similarity - Title sim: ${titleSim.toFixed(3)}, Desc sim: ${descSim.toFixed(3)}, Word overlap: ${wordOverlap.toFixed(3)}`);
  console.log(`DEBUG Similarity - Final score: ${finalScore.toFixed(3)}`);
  
  return Math.min(finalScore, 1.0);
};

// TODO: Future enhancement functions - currently unused but kept for potential improvements

// Calculate keyword/phrase overlap - kept for future use
// const calculateKeywordOverlap = (arr1, arr2) => {
//   if (!arr1.length || !arr2.length) return 0;
//   
//   const set1 = new Set(arr1.map(k => k.toLowerCase()));
//   const set2 = new Set(arr2.map(k => k.toLowerCase()));
//   
//   const intersection = new Set([...set1].filter(x => set2.has(x)));
//   const union = new Set([...set1, ...set2]);
//   
//   return intersection.size / union.size; // Jaccard similarity
// };

/**
 * FUTURE ENHANCEMENT: Semantic similarity using AI embeddings
 * 
 * For true contextual similarity, we would need:
 * 1. AI embeddings (OpenAI, HuggingFace, etc.)
 * 2. Vector similarity (cosine similarity)
 * 3. Domain-specific training data
 * 4. Contextual understanding models
 * 
 * Current algorithm limitations:
 * - Primarily lexical matching, not semantic
 * - Limited understanding of synonyms/context
 * - Cannot detect conceptual similarity
 * 
 * Example: "need lighting" vs "request illumination" = low similarity
 * With AI embeddings: would be high similarity (85%+)
 */

// Semantic similarity using synonym/related word detection - kept for future use
// const calculateSemanticSimilarity = (text1, text2) => {
//   // Common synonym groups for campus suggestions
//   const synonymGroups = [
//     ['library', 'study area', 'reading room', 'learning space'],
//     ['wifi', 'internet', 'connectivity', 'network'],
//     ['lighting', 'lights', 'illumination', 'brightness'],
//     ['parking', 'vehicle', 'car park', 'automobile'],
//     ['dining', 'food', 'cafeteria', 'restaurant', 'canteen'],
//     ['security', 'safety', 'protection'],
//     ['toilet', 'restroom', 'bathroom', 'washroom'],
//     ['air conditioning', 'cooling', 'ventilation', 'ac'],
//     ['computer', 'laptop', 'device', 'technology'],
//     ['improve', 'enhance', 'better', 'upgrade', 'increase'],
//     ['add', 'install', 'provide', 'create'],
//     ['more', 'additional', 'extra', 'increase'],
//     ['need', 'require', 'request', 'want']
//   ];

//   const words1 = tokenize(text1);
//   const words2 = tokenize(text2);
//   
//   let semanticMatches = 0;
//   let totalComparisons = 0;

//   for (const word1 of words1) {
//     for (const word2 of words2) {
//       totalComparisons++;
//       
//       // Direct match
//       if (word1 === word2) {
//         semanticMatches += 1;
//         continue;
//       }
//       
//       // Check synonym groups
//       for (const group of synonymGroups) {
//         if (group.includes(word1) && group.includes(word2)) {
//           semanticMatches += 0.8; // Slightly lower than exact match
//           break;
//         }
//       }
//     }
//   }

//   return totalComparisons > 0 ? semanticMatches / totalComparisons : 0;
// };

export const calculateSuggestionSimilarity = calculateEnhancedSimilarity;


export default {
  tokenize,
  extractNgrams,
  calculateTermImportance,
  calculateStringSimilarity,
  hasPartialMatch,
  extractKeyPhrases,
  calculateContextScore,
  calculateConfidence,
  calculateEnhancedSimilarity,
  calculateSuggestionSimilarity
};
