import { GoogleGenAI } from "@google/genai";

const getAiClient = () => {
  if (!process.env.API_KEY) {
    console.warn("API_KEY is not set in environment variables.");
    throw new Error("API Key missing");
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const generateBio = async (name: string, context: string = ""): Promise<string> => {
  try {
    const ai = getAiClient();
    const modelId = 'gemini-3-flash-preview'; 
    const prompt = `Write a short, respectful, and engaging biography (approx 50-80 words) for a family member named ${name}. 
    ${context ? `Context provided: ${context}` : 'Invent a plausible, dignified backstory suitable for a family tree.'}
    Focus on their character and potential achievements.`;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
    });
    
    return response.text || "Biography generation failed.";
  } catch (error) {
    console.error("Error generating bio:", error);
    return "Could not generate biography at this time.";
  }
};

export const translateName = async (name: string): Promise<string> => {
  try {
    const ai = getAiClient();
    const modelId = 'gemini-3-flash-preview';
    const prompt = `Translate the name "${name}" into Arabic. Return only the Arabic name, nothing else.`;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
    });
    
    return response.text?.trim() || "";
  } catch (error) {
    console.error("Error translating name:", error);
    return "";
  }
};

export const generatePortrait = async (description: string): Promise<string | null> => {
  try {
    const ai = getAiClient();
    // Using gemini-2.5-flash-image for generation as requested for general image tasks
    const modelId = 'gemini-2.5-flash-image'; 
    
    const prompt = `A dignified, oil-painting style portrait of a person. Description: ${description}. 
    High quality, classic artistic style, dark background, warm lighting. Head and shoulders view.`;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [{ text: prompt }]
      },
    });

    const candidates = response.candidates;
    if (candidates && candidates.length > 0) {
       for (const part of candidates[0].content.parts) {
          if (part.inlineData && part.inlineData.data) {
             return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
          }
       }
    }
    
    return null;
  } catch (error) {
    console.error("Error generating portrait:", error);
    throw error;
  }
};