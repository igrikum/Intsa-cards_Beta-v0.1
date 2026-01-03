
import { GoogleGenAI } from "@google/genai";
import { ModelType, AspectRatio, Resolution } from "../types";

// Note: Client is instantiated inside functions to ensure it uses the latest API Key if changed.

interface ImagePart {
  inlineData: {
    data: string;
    mimeType: string;
  };
}

interface GenerateImageParams {
  prompt: string;
  model: ModelType;
  aspectRatio: AspectRatio;
  resolution: Resolution;
  imageParts?: ImagePart[];
}

export const generateImageContent = async (params: GenerateImageParams): Promise<string | null> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const { prompt, model, aspectRatio, resolution, imageParts } = params;

    let targetAspectRatio = aspectRatio === AspectRatio.AUTO ? "1:1" : aspectRatio;

    // Validate Aspect Ratio for Nano Banana (gemini-2.5-flash-image)
    if (model === ModelType.NANO_BANANA) {
      const supportedRatios = ['1:1', '3:4', '4:3', '9:16', '16:9'];
      if (!supportedRatios.includes(targetAspectRatio)) {
        switch (targetAspectRatio) {
            case AspectRatio.TALL:
            case AspectRatio.INVERTED_PHOTO:
                targetAspectRatio = AspectRatio.VERTICAL;
                break;
            case AspectRatio.CINEMA:
                targetAspectRatio = AspectRatio.LANDSCAPE;
                break;
            case AspectRatio.LARGE_FORMAT:
            case AspectRatio.PHOTO:
                targetAspectRatio = AspectRatio.STANDARD;
                break;
            default:
                targetAspectRatio = "1:1";
        }
        console.warn(`Aspect ratio ${aspectRatio} not supported by ${model}, falling back to ${targetAspectRatio}`);
      }
    }

    const config: any = {
      imageConfig: {
        aspectRatio: targetAspectRatio,
      }
    };

    if (model === ModelType.NANO_BANANA_PRO) {
       config.imageConfig.imageSize = resolution;
    }

    // Construct content parts explicitly
    const parts: any[] = [];
    
    // Add images if present
    if (imageParts && imageParts.length > 0) {
        imageParts.forEach(part => {
          if (part && part.inlineData) {
            parts.push({
              inlineData: {
                data: String(part.inlineData.data),
                mimeType: String(part.inlineData.mimeType)
              }
            });
          }
        });
    }
    
    // Add text prompt last
    parts.push({ text: String(prompt) });

    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: parts,
      },
      config: config,
    });

    // Defensive parsing of the response parts
    const candidates = response.candidates;
    if (candidates && candidates.length > 0) {
        const candidate = candidates[0];
        const contentParts = candidate.content?.parts;
        if (contentParts) {
            for (const part of contentParts) {
                if (part.inlineData && part.inlineData.data) {
                    const mime = part.inlineData.mimeType || 'image/png';
                    return `data:${mime};base64,${part.inlineData.data}`;
                }
            }
        }
    }
    
    // Log if no image part was found in a successful-looking response
    console.warn("No image data found in Gemini response", response);
    return null;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return null; 
  }
};

export const describeImage = async (base64Data: string, mimeType: string = 'image/png'): Promise<string> => {
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: {
                parts: [
                    {
                        inlineData: {
                            data: base64Data,
                            mimeType: mimeType
                        }
                    },
                    {
                        text: "Describe this image in extreme detail, covering composition, lighting, colors, textures, and subject matter. The description should be at least 300 words. Be precise and exhaustive."
                    }
                ]
            }
        });
        return response.text || "No description generated.";
    } catch (e) {
        console.error("Description Generation Error:", e);
        return "";
    }
};

export const runLLMNode = async (
  prompt: string, 
  config: { temperature: number; topP: number; maxTokens: number; model: string }
): Promise<string> => {
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-preview',
            contents: String(prompt),
            config: {
                temperature: Number(config.temperature),
                topP: Number(config.topP),
                maxOutputTokens: Number(config.maxTokens),
            }
        });
        return response.text || "No response generated.";
    } catch (e) {
        console.error("LLM Node Error:", e);
        return `Error: ${e instanceof Error ? e.message : String(e)}`;
    }
}
