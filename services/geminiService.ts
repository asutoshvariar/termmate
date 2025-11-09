import { GoogleGenAI, Modality, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
const multimodalModel = 'gemini-2.5-flash';
const ttsModel = "gemini-2.5-flash-preview-tts";
const textModel = 'gemini-2.5-flash';

const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            if (typeof reader.result === 'string') {
                // The result includes the Base64 prefix, which we need to remove.
                const base64 = reader.result.split(',')[1];
                resolve(base64);
            } else {
                reject(new Error("Failed to convert blob to Base64 string."));
            }
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
};

const generateSpeech = async (text: string): Promise<string> => {
    try {
        const audioResponse = await ai.models.generateContent({
            model: ttsModel,
            contents: [{ parts: [{ text }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Kore' },
                    },
                },
            },
        });
        const base64Audio = audioResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        return base64Audio || '';
    } catch (error) {
        console.error("Error generating speech:", error);
        return '';
    }
};


export const generateContentFromAudioWithSpeech = async (audioBlob: Blob): Promise<{ transcription: string; text: string; audio: string; }> => {
  try {
    const base64Audio = await blobToBase64(audioBlob);
    
    const audioPart = {
      inlineData: {
        mimeType: audioBlob.type,
        data: base64Audio,
      },
    };

    const textPart = {
      text: "You are TermMate, an AI tutor for the Linux terminal. The user is a complete beginner. First, transcribe the user's spoken words from the audio. Second, provide a helpful and encouraging response to their question. Return ONLY a JSON object with two keys: 'transcription' and 'response'.",
    };

    const textResult = await ai.models.generateContent({
        model: multimodalModel,
        contents: { parts: [textPart, audioPart] },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    transcription: { type: Type.STRING },
                    response: { type: Type.STRING },
                },
                required: ["transcription", "response"],
            },
        },
    });
    
    const jsonResponse = JSON.parse(textResult.text);
    const { transcription, response: responseText } = jsonResponse;

    if (!responseText || !transcription) {
        throw new Error("Invalid response structure from API.");
    }
    
    const responseAudio = await generateSpeech(responseText);

    return { transcription, text: responseText, audio: responseAudio };
  } catch (error) {
    console.error("Error generating content from Gemini:", error);
    const errorMessage = "Sorry, I had trouble understanding. Could you please try again?";
    const errorAudio = await generateSpeech(errorMessage);
    return { transcription: "...", text: errorMessage, audio: errorAudio };
  }
};

export const getTerminalResponse = async (command: string): Promise<string> => {
    try {
        const result = await ai.models.generateContent({
            model: textModel,
            contents: `You are a Linux terminal simulator running inside a Google Cloud VM. You are an expert in Linux commands and provide realistic, concise output. The user is a beginner. Provide a plausible output for the following command. For commands that would produce no output (like 'touch file.txt' or 'mkdir dir'), return a realistic empty response (an empty string). For invalid commands, return a 'command not found' error. Do not add any conversational text or explanations. Only provide the raw terminal output.

Command: "${command}"`,
        });
        return result.text ?? '';
    } catch (error) {
        console.error("Error generating terminal response:", error);
        return `Error: Could not process command.`;
    }
};