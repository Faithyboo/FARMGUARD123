import { GoogleGenAI, Type } from '@google/genai';
import {
  DiseaseDetectionResult,
  ChemicalTreatment,
  AgroStore,
  ChatMessage,
} from '../../src/types/index.js';
import {
  DISEASE_KNOWLEDGE_BASE,
  CAMEROON_CHEMICAL_TREATMENTS,
  CAMEROON_AGRO_STORES,
} from '../data/cameroonData.js';

let aiClient: GoogleGenAI | null = null;

function getAIClient(): GoogleGenAI | null {
  if (!process.env.GEMINI_API_KEY) {
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Helper to find matching chemicals for a disease or crop
export function findCameroonChemicals(diseaseName: string, cropName: string): ChemicalTreatment[] {
  const dLower = diseaseName.toLowerCase();
  const cLower = cropName.toLowerCase();

  const matched = CAMEROON_CHEMICAL_TREATMENTS.filter((chem) => {
    const hitsDisease = chem.targetDiseases.some((td) => dLower.includes(td.toLowerCase()) || td.toLowerCase().includes(dLower));
    const hitsCrop = chem.targetCrops.some((tc) => cLower.includes(tc.toLowerCase()) || tc.toLowerCase().includes(cLower));
    return hitsDisease || hitsCrop;
  });

  if (matched.length > 0) return matched;
  return CAMEROON_CHEMICAL_TREATMENTS.slice(0, 3);
}

// Helper to find nearest Cameroon agro stores / Farmers House
export function findNearestAgroStores(userRegion?: string): AgroStore[] {
  if (userRegion) {
    const regLower = userRegion.toLowerCase();
    const regionalStores = CAMEROON_AGRO_STORES.filter((s) => s.region.toLowerCase().includes(regLower));
    if (regionalStores.length > 0) return regionalStores;
  }
  return CAMEROON_AGRO_STORES;
}

export async function diagnoseCropImage(
  imageBase64: string,
  mimeType: string = 'image/jpeg',
  cropHint?: string,
  farmerRegion: string = 'North West'
): Promise<DiseaseDetectionResult> {
  const ai = getAIClient();

  let isAgriculturalCrop = true;
  let detectedObjectType = 'Plant / Crop Leaf';
  let nonAgriculturalReason = '';
  let nonAgriculturalReasonFr = '';
  let cropDetected = 'Tomato';
  let diseaseDetected = 'Tomato Early Blight';
  let diseaseNameFr = 'Alternariose de la Tomate';
  let confidence = 92;
  let severity: DiseaseDetectionResult['severity'] = 'High';
  let possibleSymptoms = [
    'Concentric target-like brown rings on older lower leaves',
    'Yellow chlorotic halos surrounding lesions',
    'Sunken leathery stem cankers near soil level',
  ];
  let recommendedActions = [
    'Remove and safely dispose of severely infected lower leaves immediately',
    'Apply registered Cameroon fungicide spray early morning before heavy rainfall',
    'Mulch bed to prevent rain-splash spore transmission',
  ];
  let preventiveMeasures = [
    'Practice 3-year crop rotation away from Solanaceous crops (tomatoes, potatoes, peppers)',
    'Use drip or furrow irrigation rather than overhead hose wetting',
    'Space plants adequately for rapid air drying after dew or rain',
  ];
  let organicRemedies = [
    '1% Bordeaux mixture spray (Copper sulfate + Hydrated lime)',
    'Bio-Neem cold-pressed seed oil spray (50ml / 15L water)',
    'Wood ash application around plant stem base',
  ];
  let scientificName = 'Alternaria solani';
  let favorableWeather = 'Warm temperatures (24-28°C) and relative humidity above 80%';
  let possibleSolution = 'Remove infected leaves, spray a registered fungicide, and improve air circulation around the crop.';
  let farmerSummary = 'Your crop is showing signs of disease. Remove infected leaves, spray a recommended product, and keep the field well ventilated.';
  let isHealthy = false;

  if (ai) {
    try {
      let cleanBase64 = imageBase64;
      let effectiveMime = mimeType || 'image/jpeg';

      if (imageBase64.includes(';base64,')) {
        const parts = imageBase64.split(';base64,');
        cleanBase64 = parts[1] || '';
        const mimeMatch = parts[0].match(/data:([^;]+)/);
        if (mimeMatch && mimeMatch[1]) {
          effectiveMime = mimeMatch[1];
        }
      } else if (imageBase64.startsWith('data:')) {
        cleanBase64 = imageBase64.replace(/^data:[^,]+,/, '');
      }

      // Remove any lingering whitespace
      cleanBase64 = cleanBase64.trim().replace(/\s/g, '');

      // Normalize MIME type for Gemini Vision (must be JPEG, PNG, WEBP, HEIC, HEIF)
      if (effectiveMime.includes('svg') || !effectiveMime.startsWith('image/')) {
        effectiveMime = 'image/png';
      }

      const prompt = `You are Cameroon's Senior Agricultural Plant Doctor & Phytosanitary Expert (MINADER & IRAD consultant).
Analyze the provided image carefully.

CRITICAL INSTRUCTION - AGRICULTURAL CROP VERIFICATION:
First, inspect the image to determine whether it contains an agricultural crop, farm plant, crop leaf, stem, fruit, vegetable, seedling, tuber, grain, legume, cash crop, flower, or harvested agricultural produce.

CASE 1: If the image is NOT an agricultural crop or plant (for example, if it contains a person, human face/selfie, motor vehicle/car/bike, animal/pet, electronic device/phone/computer, furniture, clothing, footwear, building, document/paper, household object, or non-botanical item):
- Set "isAgriculturalCrop" to false.
- Set "detectedObjectType" to a concise description of what is visible (e.g. "Motor Vehicle", "Human Portrait", "Electronic Device", "Household Object", "Domestic Animal", "Footwear / Clothing", etc.).
- Set "nonAgriculturalReason" to: "The uploaded photo appears to be a [detectedObjectType], not an agricultural crop or plant. The AI Crop Doctor is strictly specialized for diagnosing agricultural crops, plant leaves, stems, fruits, and farm produce. Please capture a clear photo of an agricultural plant to receive a phytosanitary diagnosis."
- Set "nonAgriculturalReasonFr" to: "La photo fournie montre un(e) [detectedObjectType] et non une culture ou plante agricole. Le Docteur Plante est strictement réservé au diagnostic des cultures, des maladies végétales et des produits agricoles. Veuillez prendre une photo claire d'une plante agricole pour obtenir un diagnostic."
- Set "cropDetected" to "Non-Agricultural Item"
- Set "diseaseDetected" to "Non-Plant / Ineligible for Diagnosis"
- Set "diseaseNameFr" to "Objet non agricole / Inéligible"
- Set "confidence" to confidence in your object identification (between 80 and 99).
- Set "severity" to "Healthy"
- Set "isHealthy" to false
- Set "possibleSymptoms" to ["Subject is not a plant or agricultural crop", "No botanical tissue identified"]
- Set "recommendedActions" to [
    "Snap a clear, focused photo of a crop leaf, stem, fruit, or farm produce.",
    "Ensure sufficient daylight without strong glare or blurriness.",
    "Hold the camera 15-30 cm from the plant foliage showing symptoms."
  ]
- Set "preventiveMeasures" to []
- Set "organicRemedies" to []
- Set "scientificName" to "N/A"
- Set "favorableWeather" to "N/A"

CASE 2: If the image IS an agricultural crop, plant, or farm produce:
- Set "isAgriculturalCrop" to true.
- Set "detectedObjectType" to the specific crop or botanical part (e.g. "Tomato Leaf", "Irish Potato Foliage", "Maize Cob / Leaf", "Cassava Foliage", "Cabbage Head", etc.).
- Set "nonAgriculturalReason" to ""
- Set "nonAgriculturalReasonFr" to ""
- Determine:
  1. Identified crop name (e.g., Tomato, Irish Potato, Maize, Cassava, Cabbage, Pepper, Cocoa, Coffee, Plantain, Carrot, Onion, Green Beans, Yam, etc.)
  2. Disease or pathology detected (e.g., Tomato Early Blight, Potato Late Blight, Cassava Mosaic Disease, Maize Fall Armyworm damage, Anthracnose, Bacterial Wilt, or "Healthy Crop")
  3. French translation of disease name
  4. Confidence percentage (55 to 98)
  5. Severity level: "Healthy", "Low", "Medium", "High", or "Critical"
  6. Observed visual symptoms
  7. Immediate actions to take (phytosanitary and agronomic measures)
  8. Preventive cultural measures
  9. Organic / biological remedies
  10. Scientific binomial pathogen name (e.g., Alternaria solani, Phytophthora infestans)
  11. Weather conditions favoring this disease
  12. isHealthy boolean (true only if no disease/pest damage is present)

${cropHint ? `Farmer indicated crop hint: ${cropHint}.` : ''}
Farmer region in Cameroon: ${farmerRegion}.

Return ONLY a valid JSON object matching the requested schema.`;

      // Check if image data is valid base64 payload
      if (cleanBase64.length > 50) {
        const response = await ai.models.generateContent({
          model: 'gemini-3.7-flash',
          contents: {
            parts: [
              {
                inlineData: {
                  data: cleanBase64,
                  mimeType: effectiveMime,
                },
              },
              {
                text: prompt,
              },
            ],
          },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                isAgriculturalCrop: { type: Type.BOOLEAN },
                detectedObjectType: { type: Type.STRING },
                nonAgriculturalReason: { type: Type.STRING },
                nonAgriculturalReasonFr: { type: Type.STRING },
                cropDetected: { type: Type.STRING },
                diseaseDetected: { type: Type.STRING },
                diseaseNameFr: { type: Type.STRING },
                confidence: { type: Type.NUMBER },
                severity: { type: Type.STRING },
                possibleSymptoms: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                recommendedActions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                preventiveMeasures: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                organicRemedies: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                scientificName: { type: Type.STRING },
                favorableWeather: { type: Type.STRING },
                isHealthy: { type: Type.BOOLEAN },
              },
              required: [
                'isAgriculturalCrop',
                'cropDetected',
                'diseaseDetected',
                'confidence',
                'severity',
                'possibleSymptoms',
                'recommendedActions',
                'preventiveMeasures',
                'organicRemedies',
                'isHealthy',
              ],
            },
          },
        });

        const parsed = JSON.parse(response.text || '{}');
        if (typeof parsed.isAgriculturalCrop === 'boolean') isAgriculturalCrop = parsed.isAgriculturalCrop;
        if (parsed.detectedObjectType) detectedObjectType = parsed.detectedObjectType;
        if (parsed.nonAgriculturalReason) nonAgriculturalReason = parsed.nonAgriculturalReason;
        if (parsed.nonAgriculturalReasonFr) nonAgriculturalReasonFr = parsed.nonAgriculturalReasonFr;
        if (parsed.cropDetected) cropDetected = parsed.cropDetected;
        if (parsed.diseaseDetected) diseaseDetected = parsed.diseaseDetected;
        if (parsed.diseaseNameFr) diseaseNameFr = parsed.diseaseNameFr;
        if (parsed.confidence) confidence = Math.min(Math.max(parsed.confidence, 55), 99);
        if (parsed.severity) severity = parsed.severity as any;
        if (parsed.possibleSymptoms) possibleSymptoms = parsed.possibleSymptoms;
        if (parsed.recommendedActions) recommendedActions = parsed.recommendedActions;
        if (parsed.preventiveMeasures) preventiveMeasures = parsed.preventiveMeasures;
        if (parsed.organicRemedies) organicRemedies = parsed.organicRemedies;
        if (parsed.scientificName) scientificName = parsed.scientificName;
        if (parsed.favorableWeather) favorableWeather = parsed.favorableWeather;
        isHealthy = Boolean(parsed.isHealthy);

        const solutionParts = [...recommendedActions.slice(0, 3), ...preventiveMeasures.slice(0, 2)];
        possibleSolution = solutionParts.length > 0 ? solutionParts.join(' ') : possibleSolution;
        farmerSummary = isAgriculturalCrop
          ? `Crop: ${cropDetected}. Disease: ${diseaseDetected}. Possible solution: ${possibleSolution}`
          : `The image is not a crop. Please upload a clear photo of a leaf, stem, or fruit from a farm plant.`;
      }
    } catch (err) {
      console.warn('Gemini vision screening fallback:', err);
      isAgriculturalCrop = false;
      detectedObjectType = 'Unverified image';
      cropDetected = 'Unable to verify';
      diseaseDetected = 'Diagnosis unavailable';
      diseaseNameFr = 'Diagnostic indisponible';
      confidence = 0;
      severity = 'Healthy';
      possibleSymptoms = [];
      recommendedActions = ['Please retry with a clear crop photo when AI screening is available.', 'Do not apply treatment based on this result; consult an agricultural extension officer for urgent cases.'];
      preventiveMeasures = [];
      organicRemedies = [];
      scientificName = 'N/A';
      favorableWeather = 'N/A';
      possibleSolution = 'Please upload a clear photo of a crop leaf, stem, fruit, or tuber for a proper diagnosis.';
      farmerSummary = 'The image is not a crop. Please upload a clear photo of a crop part to continue.';
    }
  } else {
    isAgriculturalCrop = false;
    detectedObjectType = 'Unverified image';
    cropDetected = 'AI screening unavailable';
    diseaseDetected = 'Diagnosis unavailable';
    diseaseNameFr = 'Diagnostic indisponible';
    confidence = 0;
    severity = 'Healthy';
    possibleSymptoms = [];
    recommendedActions = ['AI screening is not configured. Please consult a qualified agricultural extension officer before applying treatment.'];
    preventiveMeasures = [];
    organicRemedies = [];
    scientificName = 'N/A';
    favorableWeather = 'N/A';
    possibleSolution = 'Please upload a clear photo of a crop leaf, stem, fruit, or tuber for a proper diagnosis.';
    farmerSummary = 'AI screening is not configured. Please speak with an agricultural extension officer before treating the crop.';
  }

  // Get matching chemicals and nearest stores ONLY if it is an agricultural crop
  const cameroonChemicals = isAgriculturalCrop
    ? findCameroonChemicals(diseaseDetected, cropDetected)
    : [];
  const nearestStores = isAgriculturalCrop
    ? findNearestAgroStores(farmerRegion)
    : [];

  return {
    isAgriculturalCrop,
    detectedObjectType,
    nonAgriculturalReason,
    nonAgriculturalReasonFr,
    cropDetected,
    diseaseDetected,
    diseaseNameFr,
    confidence,
    severity,
    possibleSymptoms,
    recommendedActions,
    possibleSolution,
    farmerSummary,
    preventiveMeasures,
    organicRemedies,
    cameroonChemicals,
    nearestStores,
    scientificName,
    favorableWeather,
    disclaimer: isAgriculturalCrop
      ? 'FarmGuard Cameroon Plant Health Screening. For serious chemical treatments, always verify with your local Maison du Paysan or MINADER agricultural extension post.'
      : 'FarmGuard AI Plant Doctor is dedicated exclusively to agricultural crops and plant pathologies.',
    isHealthy,
  };
}

export async function askAIFarmAssistant(
  question: string,
  userContext?: {
    location?: string;
    region?: string;
    role?: string;
  }
): Promise<{ text: string; suggestedPrompts?: string[] }> {
  const ai = getAIClient();

  if (ai) {
    try {
      const prompt = `You are FarmGuard Cameroon's AI Agricultural Specialist and Farmers Marketplace Advisor.
You possess expert knowledge in:
1. Plant pathology, crop protection, and exact chemicals available in Cameroon (Ridomil Gold, Mancozeb 80 WP, Nordox 75, Karate 5 EC, Confidor, Callisulfur, Bio-Neem).
2. Exact dosages in Cameroon smallholder terminology (e.g. "50g or 2 matchboxes per 15-litre knapsack sprayer").
3. Nearest Farmers Houses & Agrochemical Stores (Maison du Paysan in Bamenda Commercial Avenue, Bafoussam Marché A, Foumbot, Douala Sandaga, Yaoundé Mokolo, Buea Central).
4. Farmers Marketplace trading: connecting buyers (wholesalers, buyam-sellams, restaurants) and farmers, price bargaining, transport logistics between regions (e.g. Santa to Douala/Yaoundé).
5. Languages: English and French with warm Cameroonian cultural understanding.

User Context:
Region: ${userContext?.region || 'North West / West Cameroon'}
Location: ${userContext?.location || 'Bamenda / Santa'}
User Role: ${userContext?.role || 'Farmer / Marketplace Trader'}

Question: "${question}"

Respond clearly, concisely, and practically. Give exact product names, dosages, and specific locations in Cameroon when appropriate.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: prompt,
      });

      return {
        text: response.text || 'I am here to help you protect your crops, locate registered chemicals at Maison du Paysan, and trade on the Farmers Marketplace.',
        suggestedPrompts: [
          'What is the dosage of Ridomil Gold for Tomato Blight?',
          'Where is the nearest Maison du Paysan in Bamenda?',
          'How do I price 50 bags of Irish Potatoes for Sandaga Douala?',
          'What organic remedy repels Fall Armyworm in Maize?',
        ],
      };
    } catch (err) {
      console.warn('Gemini chat fallback:', err);
    }
  }

  // Fallback response
  return {
    text: `Hello! In Cameroon, for fungal crop diseases like Late Blight or Black Pod, we recommend registered treatments such as **Ridomil Gold Plus 66 WP** (Metalaxyl + Copper at 50g per 15L knapsack) or **Mancozeb 80% WP** (40-50g per 15L). You can purchase these at **Maison du Paysan** (Commercial Avenue Bamenda, Marché A Bafoussam, Sandaga Douala, or Mokolo Yaoundé). You can also post or find produce on our Farmers Marketplace!`,
    suggestedPrompts: [
      'Where is the nearest Maison du Paysan in Bamenda?',
      'How to mix Mancozeb for potato blight?',
      'How can I sell 50 bags of Irish potatoes on the marketplace?',
    ],
  };
}

// ----------------------------------------------------
// VOICE INTENT ROUTING LAYER
// ----------------------------------------------------
export async function extractVoiceIntent(
  userQuery: string,
  userContext?: { role?: string; region?: string; name?: string }
): Promise<any> {
  const queryLower = userQuery.toLowerCase().trim();
  const ai = getAIClient();

  // Fast Rule-Based Fallback Matching
  let fallbackIntent = 'GENERAL_ASSISTANCE';
  let fallbackActionTab = 'home';
  let fallbackActionModal: string | undefined = undefined;
  let fallbackResponse = `I understood your request: "${userQuery}". How would you like me to guide you?`;
  let fallbackData: Record<string, any> = {};

  if (
    queryLower.includes('doctor') ||
    queryLower.includes('disease') ||
    queryLower.includes('sick') ||
    queryLower.includes('blight') ||
    queryLower.includes('yellow leaf') ||
    queryLower.includes('spots') ||
    queryLower.includes('rot') ||
    queryLower.includes('pesticide') ||
    queryLower.includes('chemical') ||
    queryLower.includes('spray') ||
    queryLower.includes('ridomil') ||
    queryLower.includes('mancozeb') ||
    queryLower.includes('diagnos') ||
    queryLower.includes('maladie')
  ) {
    fallbackIntent = 'PLANT_DIAGNOSIS';
    fallbackActionTab = 'doctor';
    fallbackResponse =
      'Opening Crop Doctor. Take or upload a photo of your leaf for instant disease identification and registered Cameroon treatments.';
  } else if (
    queryLower.includes('plant guide') ||
    queryLower.includes('cassava') ||
    queryLower.includes('manioc') ||
    queryLower.includes('plantain') ||
    queryLower.includes('cocoa') ||
    queryLower.includes('cacao') ||
    queryLower.includes('bitterleaf') ||
    queryLower.includes('ndole') ||
    queryLower.includes('how to plant') ||
    queryLower.includes('growing period') ||
    queryLower.includes('guide des plantes')
  ) {
    fallbackIntent = 'PLANT_INFORMATION';
    fallbackActionTab = 'plants';
    fallbackResponse =
      'Opening the Cameroon Plant Knowledge Encyclopedia with full cultivation guides, nutritional values, and traditional uses.';
  } else if (
    queryLower.includes('spent') ||
    queryLower.includes('expense') ||
    queryLower.includes('bought fertilizer') ||
    queryLower.includes('bought seeds') ||
    queryLower.includes('paid labour') ||
    queryLower.includes('dépense') ||
    queryLower.includes('achat engrais')
  ) {
    fallbackIntent = 'FARM_EXPENSE';
    fallbackActionTab = 'farm';
    fallbackActionModal = 'add_expense';
    const amountMatch = queryLower.match(/\d+[\s,]?\d*/);
    const amount = amountMatch ? parseInt(amountMatch[0].replace(/[\s,]/g, ''), 10) : 0;
    fallbackData = { amountFcfa: amount, category: 'Fertilizer', description: userQuery };
    fallbackResponse = `Recording farm expense of ${amount > 0 ? amount.toLocaleString() + ' FCFA' : 'funds'}. Opening Farm Management.`;
  } else if (
    queryLower.includes('sold') ||
    queryLower.includes('harvested and sold') ||
    queryLower.includes('sale') ||
    queryLower.includes('vente') ||
    queryLower.includes('vendu')
  ) {
    fallbackIntent = 'FARM_SALE';
    fallbackActionTab = 'farm';
    fallbackActionModal = 'add_sale';
    const amountMatch = queryLower.match(/\d+[\s,]?\d*/);
    const amount = amountMatch ? parseInt(amountMatch[0].replace(/[\s,]/g, ''), 10) : 0;
    fallbackData = { totalAmountFcfa: amount, description: userQuery };
    fallbackResponse = `Recording farm sale of ${amount > 0 ? amount.toLocaleString() + ' FCFA' : 'produce'}. Opening Farm Records.`;
  } else if (
    queryLower.includes('profit') ||
    queryLower.includes('loss') ||
    queryLower.includes('balance') ||
    queryLower.includes('analytics') ||
    queryLower.includes('how much did i make') ||
    queryLower.includes('rentabilité')
  ) {
    fallbackIntent = 'VIEW_ANALYTICS';
    fallbackActionTab = 'farm';
    fallbackResponse = 'Opening your Farm Financial Analytics dashboard to review sales, expenses, and net profit balance.';
  } else if (
    queryLower.includes('expert') ||
    queryLower.includes('agronomist') ||
    queryLower.includes('forcha') ||
    queryLower.includes('minader officer') ||
    queryLower.includes('consultation') ||
    queryLower.includes('conseiller')
  ) {
    fallbackIntent = 'CONTACT_EXPERT';
    fallbackActionTab = 'experts';
    fallbackResponse = 'Opening Agricultural Expert Consultations to connect directly with certified agronomists and plant pathologists.';
  } else if (
    queryLower.includes('sell') ||
    queryLower.includes('post listing') ||
    queryLower.includes('want to sell') ||
    queryLower.includes('vendre')
  ) {
    fallbackIntent = 'CREATE_LISTING';
    fallbackActionTab = 'market';
    fallbackActionModal = 'create_listing';
    fallbackResponse = 'Opening the Produce Listing form. Ready to post your harvest to thousands of wholesale buyers and buyam-sellams.';
  } else if (
    queryLower.includes('buy') ||
    queryLower.includes('market') ||
    queryLower.includes('price of') ||
    queryLower.includes('order') ||
    queryLower.includes('looking for') ||
    queryLower.includes('marché') ||
    queryLower.includes('acheter')
  ) {
    fallbackIntent = 'MARKET_SEARCH';
    fallbackActionTab = 'market';
    fallbackResponse = 'Opening the Cameroon Farmers Marketplace to browse fresh produce, prices, and verified sellers.';
  }

  if (ai) {
    try {
      const prompt = `You are the AI Voice Intent Router for FarmGuard Cameroon.
Analyze the user's spoken voice command or text query:
"${userQuery}"

User Role: ${userContext?.role || 'farmer'}
User Region: ${userContext?.region || 'Cameroon'}

Classify into exactly one of these intents:
- PLANT_DIAGNOSIS (actionTab: "doctor")
- PLANT_IDENTIFICATION (actionTab: "doctor")
- PLANT_INFORMATION (actionTab: "plants")
- AGRICULTURAL_ADVICE (actionTab: "doctor")
- MARKET_SEARCH (actionTab: "market")
- CREATE_LISTING (actionTab: "market", actionModal: "create_listing")
- BUY_PRODUCT (actionTab: "market")
- FARM_EXPENSE (actionTab: "farm", actionModal: "add_expense")
- FARM_SALE (actionTab: "farm", actionModal: "add_sale")
- VIEW_ANALYTICS (actionTab: "farm")
- CONTACT_EXPERT (actionTab: "experts")
- PROFILE_UPDATE (actionTab: "profile")
- GENERAL_ASSISTANCE (actionTab: "home")

Extract any entities (e.g. cropName, amountFcfa, quantity, unit, category, sellerOrBuyerName).
Produce a concise, clear spoken response (in simple, friendly language for farmers).

Return JSON only:
{
  "intent": "PLANT_DIAGNOSIS" | "PLANT_IDENTIFICATION" | "PLANT_INFORMATION" | "AGRICULTURAL_ADVICE" | "MARKET_SEARCH" | "CREATE_LISTING" | "BUY_PRODUCT" | "FARM_EXPENSE" | "FARM_SALE" | "VIEW_ANALYTICS" | "CONTACT_EXPERT" | "PROFILE_UPDATE" | "GENERAL_ASSISTANCE",
  "confidence": number (0.8 to 1.0),
  "actionTab": "home" | "doctor" | "plants" | "market" | "farm" | "orders" | "experts" | "profile",
  "actionModal": "create_listing" | "add_expense" | "add_sale" | null,
  "extractedData": { ... },
  "responseText": "string for Text-to-Speech audio response"
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });

      if (response.text) {
        const parsed = JSON.parse(response.text);
        return {
          intent: parsed.intent || fallbackIntent,
          confidence: parsed.confidence || 0.95,
          actionTab: parsed.actionTab || fallbackActionTab,
          actionModal: parsed.actionModal || fallbackActionModal,
          extractedData: parsed.extractedData || fallbackData,
          responseText: parsed.responseText || fallbackResponse,
        };
      }
    } catch (err) {
      console.warn('Gemini intent extraction fallback:', err);
    }
  }

  return {
    intent: fallbackIntent,
    confidence: 0.9,
    actionTab: fallbackActionTab,
    actionModal: fallbackActionModal,
    extractedData: fallbackData,
    responseText: fallbackResponse,
  };
}
