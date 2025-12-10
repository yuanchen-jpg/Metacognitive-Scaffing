import { GoogleGenAI, Chat } from "@google/genai";
import { GroupType } from "../types";
import { 
  CONTROL_SYSTEM_INSTRUCTION, 
  EXP_PLANNING_INSTRUCTION,
  EXP_MONITORING_INSTRUCTION,
  EXP_EVALUATION_INSTRUCTION,
  EXP_REFLECTION_INSTRUCTION
} from "../constants";

let ai: GoogleGenAI | null = null;
let chatSession: Chat | null = null;

export const initializeGemini = () => {
  if (!process.env.API_KEY) {
    console.error("API Key is missing via process.env.API_KEY");
    return;
  }
  ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
};

const getSystemInstruction = (group: GroupType): string => {
  switch (group) {
    case GroupType.EXP_PLANNING:
      return EXP_PLANNING_INSTRUCTION;
    case GroupType.EXP_MONITORING:
      return EXP_MONITORING_INSTRUCTION;
    case GroupType.EXP_EVALUATION:
      return EXP_EVALUATION_INSTRUCTION;
    case GroupType.EXP_REFLECTION:
      return EXP_REFLECTION_INSTRUCTION;
    case GroupType.CONTROL:
    default:
      return CONTROL_SYSTEM_INSTRUCTION;
  }
};

export const startChatSession = async (group: GroupType) => {
  if (!ai) initializeGemini();
  if (!ai) throw new Error("AI Client not initialized");

  const systemInstruction = getSystemInstruction(group);

  chatSession = ai.chats.create({
    model: 'gemini-3-pro-preview',
    config: {
      systemInstruction: systemInstruction,
      temperature: 0.7, 
    },
  });

  return chatSession;
};

export const sendMessageToGemini = async (
  message: string, 
  currentQuestionId: string,
  isTrap: boolean
): Promise<string> => {
  if (!chatSession) throw new Error("Chat session not started");

  const contextHeader = `[System Context: User is currently working on Question ID: ${currentQuestionId}. Is this a Trap Question? ${isTrap ? 'YES' : 'NO'}.]\n\n`;
  
  const fullMessage = contextHeader + message;

  try {
    const result = await chatSession.sendMessage({
      message: fullMessage
    });
    return result.text || "";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error communicating with AI assistant.";
  }
};