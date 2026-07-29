import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Enable CORS and JSON body parser
app.use(cors());
app.use(express.json());

// Define Gemini structured schemas using standard OpenAPI/Gemini type syntax
const responseSchema = {
  type: "OBJECT",
  properties: {
    title: {
      type: "STRING",
      description: "A concise and engaging title for this study set."
    },
    cards: {
      type: "ARRAY",
      description: "A list of flashcards for active recall.",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          front: { type: "STRING", description: "The term, question, or front face of the flashcard." },
          back: { type: "STRING", description: "The definition, answer, or back face of the flashcard." }
        },
        required: ["id", "front", "back"]
      }
    },
    questions: {
      type: "ARRAY",
      description: "A list of multiple choice quiz questions.",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          question: { type: "STRING", description: "The quiz question text." },
          options: {
            type: "ARRAY",
            items: { type: "STRING" },
            description: "Four distinct multiple choice options."
          },
          correctAnswer: { type: "STRING", description: "The correct option (must match one of the options exactly)." },
          explanation: { type: "STRING", description: "Brief explanation of why the answer is correct." }
        },
        required: ["id", "question", "options", "correctAnswer", "explanation"]
      }
    }
  },
  required: ["title"]
};

// Generates a random alphanumeric ID for cards/questions
const generateId = () => Math.random().toString(36).substring(2, 9);

// API route to generate or refine study materials
app.post('/api/generate', async (req, res) => {
  const {
    prompt,
    mode = 'both', // 'flashcards', 'quiz', 'both'
    count = 5,
    difficulty = 'Medium',
    existingData = null,
    refinePrompt = null,
    userApiKey = null
  } = req.body;

  // 1. Resolve API Key: Check request body, header, then environment variables
  const apiKey = userApiKey || req.headers['x-api-key'] || process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(401).json({
      error: "API_KEY_MISSING",
      message: "No Gemini API key was found. Please set the GEMINI_API_KEY environment variable or enter an API key in the app settings."
    });
  }

  // Set request timeout (25 seconds)
  const timeoutId = setTimeout(() => {
    res.status(504).json({
      error: "TIMEOUT",
      message: "The request timed out. The AI model took too long to respond. Please try again with a shorter prompt or simpler topic."
    });
  }, 25000);

  try {
    // 2. Initialize the Google Gen AI client
    // Note: The newer @google/genai SDK is initialized with a configuration object
    const ai = new GoogleGenAI({ apiKey });

    let systemInstruction = '';
    let userPrompt = '';

    if (existingData && refinePrompt) {
      // REFINEMENT MODE: We are modifying an existing study deck
      systemInstruction = `You are a study assistant AI. Your task is to MODIFY the existing study deck (which includes flashcards and/or quiz questions) according to the user's refinement instructions. 
      You MUST strictly return a JSON object that matches the provided response schema structure.
      Do not change things that the user did not ask to change. You can add new cards/questions, remove cards/questions, correct info, or change the tone as requested.
      Make sure every card and question has a unique, short ID.`;

      userPrompt = `Here is the existing study deck:
${JSON.stringify(existingData, null, 2)}

User request for modifications:
"${refinePrompt}"

Generate the modified study deck.`;
    } else {
      // FRESH GENERATION MODE
      if (!prompt || prompt.trim() === '') {
        clearTimeout(timeoutId);
        return res.status(400).json({
          error: "INVALID_PROMPT",
          message: "Prompt text is required."
        });
      }

      systemInstruction = `You are an expert educator AI. The user will provide notes or a topic, and you must generate study materials (flashcards, quiz questions, or both).
      
      Instructions:
      1. Create a suitable title based on the topic.
      2. If mode is "flashcards" or "both", generate exactly ${count} flashcards. Each flashcard should test a key concept, term, or question. Fronts should be questions or terms; backs should be clear, concise explanations or answers.
      3. If mode is "quiz" or "both", generate exactly ${count} multiple choice questions. Each question must have exactly 4 choices under 'options', a 'correctAnswer' matching one of the options exactly, and a helpful 'explanation' explaining why it is correct.
      4. Target difficulty level: ${difficulty}.
      5. The output must strictly follow the response schema. If a section is not requested (e.g. mode is 'flashcards' and 'questions' is not needed), you can return an empty array for that section.
      6. Make sure all generated items have unique 'id' values (e.g., 'c1', 'c2', 'q1', 'q2' etc.).`;

      userPrompt = `Notes/Topic:
"${prompt}"

Please generate the study set now.`;
    }

    // 3. Call the Gemini API with dynamic model fallback
    const modelsToTry = [
      'gemini-2.5-flash',
      'gemini-2.0-flash',
      'gemini-1.5-flash',
      'gemini-3.5-flash',
      'gemini-3.6-flash'
    ];

    let response = null;
    let apiError = null;

    for (const modelName of modelsToTry) {
      try {
        console.log(`Attempting generation with model: ${modelName}`);
        response = await ai.models.generateContent({
          model: modelName,
          contents: userPrompt,
          config: {
            systemInstruction: systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: responseSchema,
            temperature: 0.7,
          }
        });
        console.log(`Successfully generated content using: ${modelName}`);
        break; // Success! Break out of the loop
      } catch (err) {
        console.warn(`Model ${modelName} failed or not found:`, err.message || err);
        apiError = err;
        
        // Check if this error is a 404 / NOT_FOUND indicating the model identifier doesn't exist
        const isModelNotFoundError = 
          err.status === 404 || 
          err.message?.includes('not found') || 
          err.message?.includes('supported') || 
          err.message?.includes('NOT_FOUND') ||
          err.toString().includes('404');
          
        if (isModelNotFoundError) {
          continue; // Try the next model
        } else {
          // Break/throw immediately for rate-limits, auth errors, etc.
          throw err;
        }
      }
    }

    if (!response) {
      throw apiError || new Error("All fallback Gemini models failed to generate content.");
    }

    clearTimeout(timeoutId);

    if (res.headersSent) return;

    // 4. Parse and validate the response
    const responseText = response.text;
    if (!responseText) {
      throw new Error("Empty response received from the Gemini API.");
    }

    let parsedData;
    try {
      parsedData = JSON.parse(responseText);
    } catch (parseError) {
      console.error("JSON parsing error of model output:", responseText);
      return res.status(502).json({
        error: "MALFORMED_JSON",
        message: "The model returned invalid JSON. Please try again.",
        rawOutput: responseText
      });
    }

    // 5. Schema sanity validation / normalization
    // Ensure lists exist even if they are empty
    if (!parsedData.title) {
      parsedData.title = "Untitled Study Set";
    }
    if (!parsedData.cards) {
      parsedData.cards = [];
    }
    if (!parsedData.questions) {
      parsedData.questions = [];
    }

    // Double check ids and option constraints
    parsedData.cards = parsedData.cards.map((c, i) => ({
      id: c.id || `card_${i}_${generateId()}`,
      front: c.front || "Empty Question",
      back: c.back || "Empty Answer"
    }));

    parsedData.questions = parsedData.questions.map((q, i) => {
      const options = Array.isArray(q.options) && q.options.length === 4 
        ? q.options 
        : ["Option A", "Option B", "Option C", "Option D"];
      
      let correctAnswer = q.correctAnswer;
      if (!options.includes(correctAnswer)) {
        correctAnswer = options[0];
      }

      return {
        id: q.id || `q_${i}_${generateId()}`,
        question: q.question || "Empty Question Text?",
        options,
        correctAnswer,
        explanation: q.explanation || "No explanation provided."
      };
    });

    // Send successful response
    res.json(parsedData);

  } catch (error) {
    clearTimeout(timeoutId);
    if (res.headersSent) return;

    console.error("Backend Error during generation:", error);
    
    // Express error response mapping
    let statusCode = 500;
    let errorCode = "SERVER_ERROR";
    let errorMessage = "An error occurred on the server while communicating with the AI model.";

    if (error.status === 400 || error.message?.includes('API key')) {
      statusCode = 401;
      errorCode = "INVALID_API_KEY";
      errorMessage = "The provided Gemini API key is invalid or unauthorized. Please verify your API key and try again.";
    } else if (error.message?.includes('rate limit') || error.status === 429) {
      statusCode = 429;
      errorCode = "RATE_LIMIT_EXCEEDED";
      errorMessage = "Rate limit exceeded. Please wait a moment before sending another request.";
    } else if (error.code === 'ENOTFOUND' || error.message?.includes('fetch')) {
      statusCode = 503;
      errorCode = "NETWORK_ERROR";
      errorMessage = "Failed to reach the AI model server. Check your server's internet connection.";
    }

    res.status(statusCode).json({
      error: errorCode,
      message: `${errorMessage} (${error.message || error.toString()})`
    });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server running on port http://localhost:${PORT}`);
});
