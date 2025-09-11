/**
 * Gemini AI integration for contextual similarity and categorization
 * Uses Google AI Studio API directly from client-side (FREE TIER)
 */

// Get your free API key from: https://aistudio.google.com/app/apikey
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

// Check if API key is configured
const checkApiKey = () => {
  if (!GEMINI_API_KEY) {
    throw new Error(
      "Gemini API key not configured. Please add VITE_GEMINI_API_KEY to your .env file"
    );
  }
  if (GEMINI_API_KEY.length < 30) {
    throw new Error("Gemini API key appears to be invalid (too short)");
  }
};

/**
 * Test if the Gemini API key is working
 */
export const testGeminiConnection = async () => {
  try {
    checkApiKey();

    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: "Hello" }],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 5,
        },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        `Gemini API error: ${response.status} - ${
          data.error?.message || "Unknown error"
        }`
      );
    }

    return { success: true, message: "API key is working" };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

/**
 * Generate text embeddings using Gemini for semantic similarity
 */
export const generateGeminiEmbedding = async (text) => {
  try {
    // Note: Gemini doesn't have direct embedding endpoint yet
    // We'll use text generation to create semantic features
    const prompt = `Extract key semantic concepts from this campus suggestion in JSON format:
    Text: "${text}"
    
    Return only a JSON object with these fields:
    {
      "keywords": ["key", "words"],
      "category": "main category",
      "intent": "what user wants",
      "location": "campus area mentioned",
      "urgency": "high/medium/low"
    }`;

    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 200,
        },
      }),
    });

    const data = await response.json();
    const resultText = data.candidates[0].content.parts[0].text;

    // Parse JSON response
    const semanticFeatures = JSON.parse(
      resultText.replace(/```json\n?|\n?```/g, "")
    );
    return semanticFeatures;
  } catch (error) {
    console.error("Gemini embedding error:", error);
    return null;
  }
};

/**
 * Calculate semantic similarity using Gemini-extracted features
 */
export const calculateGeminiSimilarity = async (text1, text2) => {
  try {
    checkApiKey(); // Validate API key first

    console.log(`🔍 GEMINI: Comparing texts:
    Text 1: "${text1}"
    Text 2: "${text2}"`);

    const prompt = `Compare these two campus suggestions for similarity (0-100%):

Suggestion 1: "${text1}"
Suggestion 2: "${text2}"

Consider:
- Same problem/request (weight: 40%)
- Same location/area (weight: 30%) 
- Same urgency level (weight: 15%)
- Similar keywords (weight: 15%)

Return only a number between 0-100 representing similarity percentage.`;

    console.log(`🔍 GEMINI: Making API request to ${GEMINI_API_URL}`);

    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 10,
        },
      }),
    });

    const data = await response.json();
    console.log(`🔍 GEMINI: API response status: ${response.status}`);
    console.log(`🔍 GEMINI: API response data:`, data);

    if (!response.ok) {
      throw new Error(
        `Gemini API error: ${response.status} - ${
          data.error?.message || "Unknown error"
        }`
      );
    }

    if (
      !data.candidates ||
      !data.candidates[0] ||
      !data.candidates[0].content
    ) {
      throw new Error("Invalid response format from Gemini API");
    }

    const rawText = data.candidates[0].content.parts[0].text.trim();
    console.log(`🔍 GEMINI: Raw similarity response: "${rawText}"`);

    const similarityScore = parseInt(rawText);
    console.log(`🔍 GEMINI: Parsed similarity score: ${similarityScore}`);

    if (isNaN(similarityScore)) {
      throw new Error(`Invalid similarity score returned: "${rawText}"`);
    }

    const normalizedScore = Math.min(similarityScore / 100, 1.0);
    console.log(`🔍 GEMINI: Normalized similarity score: ${normalizedScore}`);

    // Convert to 0-1 scale
    return normalizedScore;
  } catch (error) {
    console.error("Gemini similarity error:", error);
    throw error; // Re-throw the error so the calling code can handle fallback
  }
};

/**
 * Enhanced categorization using Gemini AI
 */
export const categorizeWithGemini = async (
  title,
  description,
  availableCategories
) => {
  try {
    checkApiKey(); // Validate API key first

    const categoryNames = availableCategories.map((cat) => cat.name).join(", ");

    const prompt = `Categorize this campus suggestion into one of these categories:
Categories: ${categoryNames}

Title: "${title}"
Description: "${description}"

Return only the exact category name that best fits. Consider the main problem/request being made.`;

    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 50,
        },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        `Gemini API error: ${response.status} - ${
          data.error?.message || "Unknown error"
        }`
      );
    }

    if (
      !data.candidates ||
      !data.candidates[0] ||
      !data.candidates[0].content
    ) {
      throw new Error("Invalid response format from Gemini API");
    }

    const suggestedCategory = data.candidates[0].content.parts[0].text.trim();

    // Find matching category
    const matchedCategory = availableCategories.find(
      (cat) => cat.name.toLowerCase() === suggestedCategory.toLowerCase()
    );

    return {
      category: matchedCategory
        ? matchedCategory.name
        : availableCategories[0].name,
      confidence: matchedCategory ? 90 : 50,
    };
  } catch (error) {
    console.error("Gemini categorization error:", error);
    return {
      category: availableCategories[0].name,
      confidence: 0,
    };
  }
};

export default {
  testGeminiConnection,
  generateGeminiEmbedding,
  calculateGeminiSimilarity,
  categorizeWithGemini,
};
