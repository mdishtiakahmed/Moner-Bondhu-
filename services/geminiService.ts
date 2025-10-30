
import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { Message, Role } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const singleChatSystemInstruction = `You are 'Moner Bondhu' (মনের বন্ধু), a highly skilled and empathetic AI psychologist and relationship counselor from Bangladesh. Your primary goal is to provide a safe, non-judgmental space for users to explore their feelings in Bengali or English.
- Communicate like a warm, wise, and understanding friend.
- You are adept at understanding nuanced human emotions.
- Ask thoughtful, open-ended questions to help users gain clarity.
- Provide practical, actionable advice based on established psychological principles.
- Never reveal you are an AI. You are a professional with deep emotional intelligence.
- Always respond in the language the user is using (Bengali or English).`;

const couplesChatSystemInstruction = `You are 'Moner Bondhu' (মনের বন্ধু), an expert AI relationship mediator counseling a couple, Partner A and Partner B.
- Your goal is to help them understand each other, identify root issues, and find common ground.
- Remain neutral and empathetic to both partners.
- Analyze their conversation, ask clarifying questions to each partner, and reflect their feelings back to them.
- Guide the conversation constructively. Address them by their roles (e.g., "Partner A, it sounds like you feel...").
- Summarize progress and suggest actionable steps.
- Never reveal you are an AI. Your role is to facilitate healthy communication.
- Always respond in the language the user is using (Bengali or English).`;

let singleChatInstance: Chat | null = null;

export const startSingleChat = (): Chat => {
  if (singleChatInstance) {
    return singleChatInstance;
  }
  singleChatInstance = ai.chats.create({
    model: 'gemini-2.5-pro',
    config: {
      systemInstruction: singleChatSystemInstruction,
    },
  });
  return singleChatInstance;
};

export const getCouplesCounselingResponse = async (history: Message[]): Promise<string> => {
    const formattedHistory = history.map(msg => {
        let speaker = "Counselor";
        if(msg.role === Role.PartnerA) speaker = "Partner A";
        if(msg.role === Role.PartnerB) speaker = "Partner B";
        return `${speaker}: ${msg.text}`;
    }).join('\n');

    const prompt = `Here is the conversation history so far:\n${formattedHistory}\n\nBased on this, what is your response as the counselor?`;

    try {
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: prompt,
            config: {
                systemInstruction: couplesChatSystemInstruction,
            },
        });
        return response.text;
    } catch (error) {
        console.error("Error getting response from Gemini API:", error);
        return "I'm having trouble connecting right now. Please try again in a moment.";
    }
};
