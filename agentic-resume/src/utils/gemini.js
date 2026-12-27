
import { GoogleGenerativeAI } from "@google/generative-ai";
import { RESUME_CONTEXT } from "../data/resumeContext";

// --- CONFIGURATION ---
// 1. Get your free key: https://aistudio.google.com/app/apikey
// 2. Paste it in .env file as VITE_GEMINI_API_KEY
export const HARDCODED_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || "";
// ---------------------
let genAI = null;
let model = null;

// Initialize the model with the user's API key
export const initializeGemini = (apiKey) => {
    const keyToUse = apiKey || HARDCODED_API_KEY;
    if (!keyToUse) return;

    genAI = new GoogleGenerativeAI(keyToUse);
    model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
};

export const generateGeminiResponse = async (messages) => {
    if (!model) throw new Error("API Key not set");

    // Format history
    const lastMessage = messages[messages.length - 1]; // The user's new question
    const history = messages.slice(0, -1).map(m => `${m.sender === 'user' ? 'User' : 'Advisor'}: ${m.text}`).join('\n');

    try {
        const result = await model.generateContent(`
            ${RESUME_CONTEXT}
            
            PREVIOUS CONVERSATION HISTORY:
            ${history}
            
            USER QUESTION: "${lastMessage.text}"
            
            INSTRUCTION: Agree to answer the question concisely.
            CRITICAL: You MUST append a "💡 Suggested Question" section at the end. Look at the history. What is a logical next step? Suggest it clearly.
            
            Remember to return ONLY a raw JSON object (no code blocks). 
            Inside the "text" field, YOU MUST USE Markdown:
            - Use bullet points (-) for skills/experience.
            - Use **bold** for numbers and key achievements.
            
            Action Enum: ["open_linkedin", "open_github", "open_portfolio", "call_phone", "email_me", "download_resume"]
            
            Example: { "text": "I have **20 years** of experience in...", "nodeId": "...", "action": "download_resume" }
`);
        const response = result.response;
        const text = response.text();

        // Clean up markdown code blocks if Gemini adds them
        const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(cleanText);
    } catch (error) {
        console.error("Gemini Error:", error);
        return {
            text: `Connection Error: ${error.message || "Unknown error"}. \n\nPlease verify your API key supports 'gemini-1.5-flash' and hasn't expired.`,
            nodeId: null
        };
    }
};
