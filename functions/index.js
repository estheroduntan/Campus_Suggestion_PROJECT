/**
 * Firebase Cloud Functions for AI Categorization and Duplicate Detection
 */

const functions = require('firebase-functions');
const admin = require('firebase-admin');
const axios = require('axios'); // Using axios for making HTTP requests to external APIs

// Initialize Firebase Admin SDK
admin.initializeApp();
const db = admin.firestore();

// --- Configuration ---
// IMPORTANT: Store your API keys securely in Firebase Environment Configuration
// https://firebase.google.com/docs/functions/config-env
// Example: firebase functions:config:set openai.apikey="YOUR_OPENAI_API_KEY" deepseek.apikey="YOUR_DEEPSEEK_API_KEY" gemini.apikey="YOUR_GEMINI_API_KEY"
const openaiApiKey = functions.config().openai?.apikey;
const deepseekApiKey = functions.config().deepseek?.apikey;
const geminiApiKey = functions.config().gemini?.apikey;

// Define the models to use
const OPENAI_CAT_MODEL = 'gpt-3.5-turbo'; // Or a more suitable model for categorization
const OPENAI_EMBEDDING_MODEL = 'text-embedding-ada-002'; // Or a newer embedding model if preferred

const DEEPSEEK_CAT_MODEL = 'deepseek-coder'; // Example Deepseek model, choose appropriate one
const DEEPSEEK_EMBEDDING_MODEL = 'text-embedding-v2.0'; // Example Deepseek embedding model

const GEMINI_CAT_MODEL = 'gemini-pro'; // Example Gemini model, choose appropriate one
const GEMINI_EMBEDDING_MODEL = 'gemini-embedding-001'; // Example Gemini embedding model

// --- Helper Functions for API Calls ---

/**
 * Calls the OpenAI Chat Completion API for categorization.
 * @param {string} title - Suggestion title.
 * @param {string} description - Suggestion description.
 * @param {string[]} categories - Array of available categories.
 * @returns {Promise<{category: string, confidence: number}|null>} Predicted category and confidence, or null on failure.
 */
async function categorizeWithOpenAI(title, description, categories) {
  if (!openaiApiKey) {
    console.error('OpenAI API key not configured.');
    return null;
  }

  const prompt = `Categorize the following suggestion into one of the provided categories.
Suggestion Title: "${title}"
Suggestion Description: "${description}"
Available Categories: ${categories.join(', ')}

Respond with ONLY the name of the most relevant category. If none are suitable, respond with "Others".`;

  try {
    const response = await axios.post('https://api.openai.com/v1/chat/completions', {
      model: OPENAI_CAT_MODEL,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 20, // Keep response short
      temperature: 0.1, // Low temperature for less randomness
    }, {
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
    });

    const predictedCategory = response.data.choices[0]?.message?.content.trim();

    // Basic confidence estimation (can be improved)
    // Check if the predicted category is one of the available categories
    const confidence = categories.includes(predictedCategory) ? 90 : 50; // Higher confidence if it matches an explicit category

    return { category: predictedCategory, confidence: confidence };

  } catch (error) {
    console.error('Error calling OpenAI Categorization API:', error.message);
    // Log more details for debugging
    if (error.response) {
      console.error('OpenAI API response error:', error.response.data);
    }
    return null;
  }
}

/**
 * Calls the Deepseek Chat Completion API for categorization.
 * @param {string} title - Suggestion title.
 * @param {string} description - Suggestion description.
 * @param {string[]} categories - Array of available categories.
 * @returns {Promise<{category: string, confidence: number}|null>} Predicted category and confidence, or null on failure.
 */
async function categorizeWithDeepseek(title, description, categories) {
   if (!deepseekApiKey) {
    console.error('Deepseek API key not configured.');
    return null;
  }

  const prompt = `Categorize the following suggestion into one of the provided categories.
Suggestion Title: "${title}"
Suggestion Description: "${description}"
Available Categories: ${categories.join(', ')}

Respond with ONLY the name of the most relevant category. If none are suitable, respond with "Others".`;

  try {
    const response = await axios.post('https://api.deepseek.com/chat/completions', { // Verify Deepseek API endpoint
      model: DEEPSEEK_CAT_MODEL,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 20,
      temperature: 0.1,
    }, {
      headers: {
        'Authorization': `Bearer ${deepseekApiKey}`,
        'Content-Type': 'application/json',
      },
    });

    const predictedCategory = response.data.choices[0]?.message?.content.trim();
    const confidence = categories.includes(predictedCategory) ? 80 : 40; // Slightly lower confidence for fallback

    return { category: predictedCategory, confidence: confidence };

  } catch (error) {
    console.error('Error calling Deepseek Categorization API:', error.message);
     if (error.response) {
      console.error('Deepseek API response error:', error.response.data);
    }
    return null;
  }
}

/**
 * Calls the Gemini Chat Completion API for categorization.
 * @param {string} title - Suggestion title.
 * @param {string} description - Suggestion description.
 * @param {string[]} categories - Array of available categories.
 * @returns {Promise<{category: string, confidence: number}|null>} Predicted category and confidence, or null on failure.
 */
async function categorizeWithGemini(title, description, categories) {
   if (!geminiApiKey) {
    console.error('Gemini API key not configured.');
    return null;
  }

  const prompt = `Categorize the following suggestion into one of the provided categories.
Suggestion Title: "${title}"
Suggestion Description: "${description}"
Available Categories: ${categories.join(', ')}

Respond with ONLY the name of the most relevant category. If none are suitable, respond with "Others".`;

  try {
    // Gemini API endpoint might differ, verify with documentation
    const response = await axios.post(`https://generativelanguage.googleapis.com/v1/models/${GEMINI_CAT_MODEL}:generateContent?key=${geminiApiKey}`, {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 20,
      },
    });

    const predictedCategory = response.data.candidates[0]?.content?.parts[0]?.text.trim();
    const confidence = categories.includes(predictedCategory) ? 85 : 45; // Slightly lower confidence for fallback

    return { category: predictedCategory, confidence: confidence };

  } catch (error) {
    console.error('Error calling Gemini Categorization API:', error.message);
     if (error.response) {
      console.error('Gemini API response error:', error.response.data);
    }
    return null;
  }
}


/**
 * Calls the OpenAI Embedding API.
 * @param {string} text - The text to embed.
 * @returns {Promise<number[]|null>} Embedding vector, or null on failure.
 */
async function embedWithOpenAI(text) {
  if (!openaiApiKey) {
    console.error('OpenAI API key not configured.');
    return null;
  }

  try {
    const response = await axios.post('https://api.openai.com/v1/embeddings', {
      model: OPENAI_EMBEDDING_MODEL,
      input: text,
    }, {
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
    });

    return response.data.data[0]?.embedding || null;

  } catch (error) {
    console.error('Error calling OpenAI Embedding API:', error.message);
     if (error.response) {
      console.error('OpenAI API response error:', error.response.data);
    }
    return null;
  }
}

/**
 * Calls the Deepseek Embedding API.
 * @param {string} text - The text to embed.
 * @returns {Promise<number[]|null>} Embedding vector, or null on failure.
 */
async function embedWithDeepseek(text) {
   if (!deepseekApiKey) {
    console.error('Deepseek API key not configured.');
    return null;
  }

  try {
    const response = await axios.post('https://api.deepseek.com/embedding', { // Verify Deepseek Embedding API endpoint
      model: DEEPSEEK_EMBEDDING_MODEL,
      input: text,
    }, {
      headers: {
        'Authorization': `Bearer ${deepseekApiKey}`,
        'Content-Type': 'application/json',
      },
    });

    return response.data.data[0]?.embedding || null;

  } catch (error) {
    console.error('Error calling Deepseek Embedding API:', error.message);
     if (error.response) {
      console.error('Deepseek API response error:', error.response.data);
    }
    return null;
  }
}

/**
 * Calls the Gemini Embedding API.
 * @param {string} text - The text to embed.
 * @returns {Promise<number[]|null>} Embedding vector, or null on failure.
 */
async function embedWithGemini(text) {
   if (!geminiApiKey) {
    console.error('Gemini API key not configured.');
    return null;
  }

  try {
    // Gemini Embedding API endpoint might differ, verify with documentation
     const response = await axios.post(`https://generativelanguage.googleapis.com/v1/models/${GEMINI_EMBEDDING_MODEL}:embedContent?key=${geminiApiKey}`, {
      model: GEMINI_EMBEDDING_MODEL,
      content: { parts: [{ text: text }] },
    });

    return response.data.embedding?.values || null;

  } catch (error) {
    console.error('Error calling Gemini Embedding API:', error.message);
     if (error.response) {
      console.error('Gemini API response error:', error.response.data);
    }
    return null;
  }
}


/**
 * Calculates cosine similarity between two vectors.
 * @param {number[]} vec1 - First vector.
 * @param {number[]} vec2 - Second vector.
 * @returns {number} Cosine similarity score between 0 and 1.
 */
function cosineSimilarity(vec1, vec2) {
    if (!vec1 || !vec2 || vec1.length !== vec2.length) {
        return 0;
    }

    let dotProduct = 0;
    let magnitude1 = 0;
    let magnitude2 = 0;

    for (let i = 0; i < vec1.length; i++) {
        dotProduct += vec1[i] * vec2[i];
        magnitude1 += vec1[i] * vec1[i];
        magnitude2 += vec2[i] * vec2[i];
    }

    magnitude1 = Math.sqrt(magnitude1);
    magnitude2 = Math.sqrt(magnitude2);

    if (magnitude1 === 0 || magnitude2 === 0) {
        return 0;
    }

    return dotProduct / (magnitude1 * magnitude2);
}


// --- Main Cloud Function ---

/**
 * Firebase Cloud Function triggered on new suggestion creation.
 * Performs AI categorization and generates embedding.
 */
exports.processNewSuggestion = functions.firestore
  .document('suggestions/{suggestionId}')
  .onCreate(async (snap, context) => {
    const suggestionData = snap.data();
    const suggestionId = context.params.suggestionId;

    const title = suggestionData.title || '';
    const description = suggestionData.message || '';
    const combinedText = `${title} ${description}`;

    console.log(`Processing new suggestion ${suggestionId}: "${title}"`);

    // --- Fetch Categories ---
    let availableCategories = [];
    try {
      const categoriesSnapshot = await db.collection('categories').orderBy('name').get();
      availableCategories = categoriesSnapshot.docs.map(doc => doc.data().name);
      if (availableCategories.length === 0) {
         // Fallback to default categories if none in DB
         availableCategories = [
            'Academics', 'Facilities', 'Welfare', 'Campus Life',
            'Cafeteria', 'Others', 'Technology', 'Transportation',
            'Security' // Add other relevant defaults
         ];
         console.warn('No categories found in DB, using defaults:', availableCategories);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
       // Fallback to default categories on error
       availableCategories = [
            'Academics', 'Facilities', 'Welfare', 'Campus Life',
            'Cafeteria', 'Others', 'Technology', 'Transportation',
            'Security' // Add other relevant defaults
         ];
       console.warn('Error fetching categories, using defaults:', availableCategories);
    }


    // --- AI Categorization (OpenAI primary, Deepseek/Gemini fallback) ---
    let aiCategory = 'Uncategorized';
    let aiConfidence = 0;
    let categorizationModel = 'None';

    if (openaiApiKey) {
        const openAICatResult = await categorizeWithOpenAI(title, description, availableCategories);
        if (openAICatResult) {
            aiCategory = openAICatResult.category;
            aiConfidence = openAICatResult.confidence;
            categorizationModel = 'OpenAI';
            console.log(`Categorized by OpenAI: ${aiCategory} (${aiConfidence}%)`);
        } else {
            console.warn('OpenAI categorization failed, attempting fallback...');
        }
    } else {
        console.warn('OpenAI API key not configured for categorization, attempting fallback...');
    }

    // Fallback to Deepseek if OpenAI failed or not configured
    if (categorizationModel === 'None' && deepseekApiKey) {
         const deepseekCatResult = await categorizeWithDeepseek(title, description, availableCategories);
         if (deepseekCatResult) {
            aiCategory = deepseekCatResult.category;
            aiConfidence = deepseekCatResult.confidence;
            categorizationModel = 'Deepseek';
            console.log(`Categorized by Deepseek: ${aiCategory} (${aiConfidence}%)`);
         } else {
            console.warn('Deepseek categorization failed, attempting next fallback...');
         }
    } else if (categorizationModel === 'None') {
        console.warn('Deepseek API key not configured for categorization, attempting next fallback...');
    }

     // Fallback to Gemini if previous models failed or not configured
    if (categorizationModel === 'None' && geminiApiKey) {
         const geminiCatResult = await categorizeWithGemini(title, description, availableCategories);
         if (geminiCatResult) {
            aiCategory = geminiCatResult.category;
            aiConfidence = geminiCatResult.confidence;
            categorizationModel = 'Gemini';
            console.log(`Categorized by Gemini: ${aiCategory} (${aiConfidence}%)`);
         } else {
            console.warn('Gemini categorization failed.');
         }
    } else if (categorizationModel === 'None') {
        console.warn('Gemini API key not configured for categorization.');
    }

    // If all failed, keep default 'Uncategorized'


    // --- Embedding Generation (OpenAI primary, Deepseek/Gemini fallback) ---
    let embedding = null;
    let embeddingModel = 'None';

    if (openaiApiKey) {
        embedding = await embedWithOpenAI(combinedText);
        if (embedding) {
            embeddingModel = 'OpenAI';
            console.log(`Embedding generated by OpenAI.`);
        } else {
            console.warn('OpenAI embedding failed, attempting fallback...');
        }
    } else {
        console.warn('OpenAI API key not configured for embedding, attempting fallback...');
    }

    // Fallback to Deepseek if OpenAI failed or not configured
    if (!embedding && deepseekApiKey) {
         embedding = await embedWithDeepseek(combinedText);
         if (embedding) {
            embeddingModel = 'Deepseek';
            console.log(`Embedding generated by Deepseek.`);
         } else {
            console.warn('Deepseek embedding failed, attempting next fallback...');
         }
    } else if (!embedding) {
        console.warn('Deepseek API key not configured for embedding, attempting next fallback...');
    }

     // Fallback to Gemini if previous models failed or not configured
    if (!embedding && geminiApiKey) {
         embedding = await embedWithGemini(combinedText);
         if (embedding) {
            embeddingModel = 'Gemini';
            console.log(`Embedding generated by Gemini.`);
         } else {
            console.warn('Gemini embedding failed.');
         }
    } else if (!embedding) {
        console.warn('Gemini API key not configured for embedding.');
    }


    // --- Duplicate Detection (using the generated embedding) ---
    const potentialDuplicates = [];
    if (embedding) {
        try {
            // Fetch existing suggestions with embeddings (excluding the current one)
            const existingSuggestionsSnapshot = await db.collection('suggestions')
                .where('embedding', '!=', null) // Only fetch documents that have an embedding
                .get();

            existingSuggestionsSnapshot.docs.forEach(doc => {
                if (doc.id !== suggestionId) {
                    const existingData = doc.data();
                    const existingEmbedding = existingData.embedding;

                    if (existingEmbedding && existingEmbedding.length === embedding.length) {
                        const similarity = cosineSimilarity(embedding, existingEmbedding);
                        // Define a similarity threshold (e.g., 0.8)
                        if (similarity > 0.8) {
                            potentialDuplicates.push({
                                id: doc.id,
                                title: existingData.title || 'No Title',
                                similarity: similarity
                            });
                        }
                    }
                }
            });

            // Sort potential duplicates by similarity (highest first)
            potentialDuplicates.sort((a, b) => b.similarity - a.similarity);
            console.log(`Found ${potentialDuplicates.length} potential duplicates.`);

        } catch (error) {
            console.error('Error fetching existing suggestions or calculating similarity:', error);
        }
    } else {
        console.warn('No embedding generated, skipping duplicate detection.');
    }


    // --- Update Suggestion Document ---
    const updateData = {
      aiCategorized: categorizationModel !== 'None', // True if any model was used
      aiCategory: aiCategory,
      aiConfidence: aiConfidence,
      categorizationModelUsed: categorizationModel, // Store which model was used
      embedding: embedding || null, // Store the generated embedding
      embeddingModelUsed: embeddingModel, // Store which model was used for embedding
      potentialDuplicates: potentialDuplicates, // Store potential duplicates found
      processedByAI: true, // Flag to indicate this function has run
      processedAt: admin.firestore.Timestamp.now(),
    };

    try {
      await snap.ref.update(updateData);
      console.log(`Suggestion ${suggestionId} updated with AI results.`);
    } catch (error) {
      console.error(`Error updating suggestion ${suggestionId}:`, error);
    }

    return null; // Cloud Functions should return null or a Promise
  });

// You might also want an HTTP-triggered function for testing or manual processing
/*
exports.manualProcessSuggestion = functions.https.onCall(async (data, context) => {
    // Check authentication if needed
    // if (!context.auth) {
    //     throw new functions.https.HttpsError('unauthenticated', 'The function must be called while authenticated.');
    // }

    const suggestionId = data.suggestionId;
    if (!suggestionId) {
         throw new functions.https.HttpsError('invalid-argument', 'The function must be called with a suggestionId.');
    }

    try {
        const suggestionRef = db.collection('suggestions').doc(suggestionId);
        const suggestionSnap = await suggestionRef.get();

        if (!suggestionSnap.exists) {
             throw new functions.https.HttpsError('not-found', 'Suggestion not found.');
        }

        const suggestionData = suggestionSnap.data();
        const title = suggestionData.title || '';
        const description = suggestionData.message || '';
        const combinedText = `${title} ${description}`;

        console.log(`Manually processing suggestion ${suggestionId}: "${title}"`);

        // --- Fetch Categories ---
        let availableCategories = [];
        try {
            const categoriesSnapshot = await db.collection('categories').orderBy('name').get();
            availableCategories = categoriesSnapshot.docs.map(doc => doc.data().name);
             if (availableCategories.length === 0) {
                availableCategories = [
                    'Academics', 'Facilities', 'Welfare', 'Campus Life',
                    'Cafeteria', 'Others', 'Technology', 'Transportation',
                    'Security'
                ];
                console.warn('No categories found in DB, using defaults:', availableCategories);
            }
        } catch (error) {
            console.error('Error fetching categories:', error);
             availableCategories = [
                'Academics', 'Facilities', 'Welfare', 'Campus Life',
                'Cafeteria', 'Others', 'Technology', 'Transportation',
                'Security'
            ];
            console.warn('Error fetching categories, using defaults:', availableCategories);
        }


        // --- AI Categorization (OpenAI primary, Deepseek/Gemini fallback) ---
        let aiCategory = 'Uncategorized';
        let aiConfidence = 0;
        let categorizationModel = 'None';

        if (openaiApiKey) {
            const openAICatResult = await categorizeWithOpenAI(title, description, availableCategories);
            if (openAICatResult) {
                aiCategory = openAICatResult.category;
                aiConfidence = openAICatResult.confidence;
                categorizationModel = 'OpenAI';
                console.log(`Categorized by OpenAI: ${aiCategory} (${aiConfidence}%)`);
            } else {
                console.warn('OpenAI categorization failed, attempting fallback...');
            }
        } else {
            console.warn('OpenAI API key not configured for categorization, attempting fallback...');
        }

        // Fallback to Deepseek if OpenAI failed or not configured
        if (categorizationModel === 'None' && deepseekApiKey) {
            const deepseekCatResult = await categorizeWithDeepseek(title, description, availableCategories);
            if (deepseekCatResult) {
                aiCategory = deepseekCatResult.category;
                aiConfidence = deepseekCatResult.confidence;
                categorizationModel = 'Deepseek';
                console.log(`Categorized by Deepseek: ${aiCategory} (${aiConfidence}%)`);
            } else {
                console.warn('Deepseek categorization failed, attempting next fallback...');
            }
        } else if (categorizationModel === 'None') {
            console.warn('Deepseek API key not configured for categorization, attempting next fallback...');
        }

        // Fallback to Gemini if previous models failed or not configured
        if (categorizationModel === 'None' && geminiApiKey) {
            const geminiCatResult = await categorizeWithGemini(title, description, availableCategories);
            if (geminiCatResult) {
                aiCategory = geminiCatResult.category;
                aiConfidence = geminiCatResult.confidence;
                categorizationModel = 'Gemini';
                console.log(`Categorized by Gemini: ${aiCategory} (${aiConfidence}%)`);
            } else {
                console.warn('Gemini categorization failed.');
            }
        } else if (categorizationModel === 'None') {
            console.warn('Gemini API key not configured for categorization.');
        }


        // --- Embedding Generation (OpenAI primary, Deepseek/Gemini fallback) ---
        let embedding = null;
        let embeddingModel = 'None';

        if (openaiApiKey) {
            embedding = await embedWithOpenAI(combinedText);
            if (embedding) {
                embeddingModel = 'OpenAI';
                console.log(`Embedding generated by OpenAI.`);
            } else {
                console.warn('OpenAI embedding failed, attempting fallback...');
            }
        } else {
            console.warn('OpenAI API key not configured for embedding, attempting fallback...');
        }

        // Fallback to Deepseek if OpenAI failed or not configured
        if (!embedding && deepseekApiKey) {
            embedding = await embedWithDeepseek(combinedText);
            if (embedding) {
                embeddingModel = 'Deepseek';
                console.log(`Embedding generated by Deepseek.`);
            } else {
                console.warn('Deepseek embedding failed, attempting next fallback...');
            }
        } else if (!embedding) {
            console.warn('Deepseek API key not configured for embedding, attempting next fallback...');
        }

        // Fallback to Gemini if previous models failed or not configured
        if (!embedding && geminiApiKey) {
            embedding = await embedWithGemini(combinedText);
            if (embedding) {
                embeddingModel = 'Gemini';
                console.log(`Embedding generated by Gemini.`);
            } else {
                console.warn('Gemini embedding failed.');
            }
        } else if (!embedding) {
            console.warn('Gemini API key not configured for embedding.');
        }


        // --- Duplicate Detection (using the generated embedding) ---
        const potentialDuplicates = [];
        if (embedding) {
            try {
                // Fetch existing suggestions with embeddings (excluding the current one)
                const existingSuggestionsSnapshot = await db.collection('suggestions')
                    .where('embedding', '!=', null) // Only fetch documents that have an embedding
                    .get();

                existingSuggestionsSnapshot.docs.forEach(doc => {
                    if (doc.id !== suggestionId) {
                        const existingData = doc.data();
                        const existingEmbedding = existingData.embedding;

                        if (existingEmbedding && existingEmbedding.length === embedding.length) {
                            const similarity = cosineSimilarity(embedding, existingEmbedding);
                            // Define a similarity threshold (e.g., 0.8)
                            if (similarity > 0.8) {
                                potentialDuplicates.push({
                                    id: doc.id,
                                    title: existingData.title || 'No Title',
                                    similarity: similarity
                                });
                            }
                        }
                    }
                });

                // Sort potential duplicates by similarity (highest first)
                potentialDuplicates.sort((a, b) => b.similarity - a.similarity);
                console.log(`Found ${potentialDuplicates.length} potential duplicates.`);

            } catch (error) {
                console.error('Error fetching existing suggestions or calculating similarity:', error);
            }
        } else {
            console.warn('No embedding generated, skipping duplicate detection.');
        }


        // --- Update Suggestion Document ---
        const updateData = {
            aiCategorized: categorizationModel !== 'None',
            aiCategory: aiCategory,
            aiConfidence: aiConfidence,
            categorizationModelUsed: categorizationModel,
            embedding: embedding || null,
            embeddingModelUsed: embeddingModel,
            potentialDuplicates: potentialDuplicates,
            processedByAI: true,
            processedAt: admin.firestore.Timestamp.now(),
        };

        await suggestionRef.update(updateData);
        console.log(`Suggestion ${suggestionId} updated with AI results.`);

        return { success: true, suggestionId: suggestionId, updateData: updateData };

    } catch (error) {
        console.error(`Error processing suggestion ${suggestionId}:`, error);
        throw new functions.https.HttpsError('internal', 'Failed to process suggestion.', error.message);
    }
});
*/
