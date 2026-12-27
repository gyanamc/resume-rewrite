import OpenAI from 'openai';
import { RESUME_CONTEXT } from '../data/resumeContext';

// --- CONFIGURATION ---
export const HARDCODED_API_KEY = import.meta.env.VITE_OPENAI_API_KEY || "";
// ---------------------

let openai = null;

export const initializeOpenAI = (apiKey) => {
    const keyToUse = apiKey || HARDCODED_API_KEY;
    if (!keyToUse) return;

    openai = new OpenAI({
        apiKey: keyToUse,
        dangerouslyAllowBrowser: true // Required for client-side usage
    });
};

export const generateOpenAIResponse = async (inputMessages) => {
    if (!openai) throw new Error("API Key not set");

    // Convert our message format {sender: 'user', text: '...'} to OpenAI format
    const history = inputMessages.map(msg => ({
        role: msg.sender === 'user' ? 'user' : 'assistant',
        content: msg.text
    }));

    try {
        const completion = await openai.chat.completions.create({
            messages: [
                { role: "system", content: RESUME_CONTEXT + "\n\nCRITICAL INSTRUCTION: Answer the question concisely using Markdown.\n\nALWAYS use bullet points (-) for listing details.\nALWAYS use **bold** for key terms and metrics.\n\nAvailable actions: ['open_linkedin', 'open_github', 'open_portfolio', 'call_phone', 'email_me', 'download_resume']. Use 'download_resume' if user asks for the file.\n\nYou MUST append a '💡 Suggested Question' section at the end. \n\nReturn ONLY a raw JSON object: { \"text\": \"...\", \"nodeId\": \"...\", \"action\": \"...\" }" },
                ...history
            ],
            model: "gpt-4o",
            response_format: { type: "json_object" }
        });

        const content = completion.choices[0].message.content;
        return JSON.parse(content);
    } catch (error) {
        console.error("OpenAI Error:", error);
        return {
            text: `Connection Error: ${error.message || "Unknown error"}. Check your API Key usage/quota.`,
            nodeId: null
        };
    }
};
