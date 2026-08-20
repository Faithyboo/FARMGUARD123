import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  Upload,
  ScanEye,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Save,
  Leaf,
  FlaskConical,
  RefreshCw,
  Volume2,
  VolumeX,
  Phone,
  MessageCircle,
  MapPin,
  Clock,
  Store,
  Info,
  ExternalLink,
  ChevronRight,
  Image as ImageIcon,
  FolderOpen,
} from 'lucide-react';
import {
  DiseaseDetectionResult,
  DiseaseRecord,
  Language,
  ChemicalTreatment,
  AgroStore,
} from '../types/index.js';
import { translations } from '../i18n/translations.js';
import { SAMPLE_CROP_IMAGES, SampleImage } from '../data/mockSampleImages.js';
import { speakText, stopSpeaking, isSpeechSupported } from '../utils/speech.js';
import { getImageQualityWarning, processImageFile } from '../utils/imageUtils.js';

interface DiseaseDetectionScreenProps {
  onDiagnose: (imageBase64: string, cropHint?: string, region?: string) => Promise<DiseaseDetectionResult>;
  onSaveRecord: (record: Partial<DiseaseRecord>) => void;
  savedRecords: DiseaseRecord[];
  lang: Language;
  userRegion?: string;
}

const REGIONS = [
  'North West',
  'West',
  'Littoral',
  'Centre',
  'South West',
  'Far North',
  'North',
  'Adamawa',
  'East',
  'South',
];

export const DiseaseDetectionScreen: React.FC<DiseaseDetectionScreenProps> = ({
  onDiagnose,
  onSaveRecord,
  savedRecords,
  lang,
  userRegion = 'North West',
}) => {
  const isEn = lang === 'en';

  const [selectedImage, setSelectedImage] = useState<string | null>(
    SAMPLE_CROP_IMAGES[0]?.base64Data || null
  );
  const [cropHint, setCropHint] = useState<string>('Tomato');
  const [selectedRegion, setSelectedRegion] = useState<string>(userRegion);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [diagnosisResult, setDiagnosisResult] = useState<DiseaseDetectionResult | null>(null);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'chemicals' | 'stores' | 'organic' | 'prevention'>('chemicals');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const handleProcessFile = async (file: File) => {
    try {
      setUploadError(getImageQualityWarning(file));
      const base64 = await processImageFile(file);
      setSelectedImage(base64);
      setDiagnosisResult(null);
      setSavedSuccess(false);
      stopSpeaking();
      setIsSpeaking(false);
    } catch (err: any) {
      console.error('File processing error:', err);
      setUploadError(
        isEn
          ? 'Failed to load photo. Please ensure it is a valid image (PNG/JPEG/WEBP).'
          : 'Impossible de charger la photo. Vérifiez le format (PNG/JPEG/WEBP).'
      );
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await handleProcessFile(file);
    }
    // Reset input value so the same file can be chosen again if needed
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await handleProcessFile(file);
    }
  };

  const handleSelectSample = (sample: SampleImage) => {
    setSelectedImage(sample.base64Data);
    setCropHint(sample.crop);
    setDiagnosisResult(null);
    setSavedSuccess(false);
    stopSpeaking();
    setIsSpeaking(false);
  };

  const handleRunDiagnosis = async () => {
    if (!selectedImage) return;
    setIsAnalyzing(true);
    stopSpeaking();
    setIsSpeaking(false);
    try {
      const result = await onDiagnose(selectedImage, cropHint, selectedRegion);
      setDiagnosisResult(result);
    } catch (err) {
      console.error('Diagnosis failed:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleToggleVoice = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
    } else if (diagnosisResult) {
      if (diagnosisResult.isAgriculturalCrop === false) {
        const textToSpeak = isEn
          ? `Non-agricultural subject detected. The photo appears to be ${diagnosisResult.detectedObjectType || 'a non-crop object'}. FarmGuard AI Plant Doctor only diagnoses agricultural crops, plant leaves, and farm produce. Please snap a clear photo of an agricultural plant.`
          : `Objet non agricole détecté. La photo semble être ${diagnosisResult.detectedObjectType || 'un objet non végétal'}. Le Docteur Plante diagnostique uniquement les cultures et produits agricoles. Veuillez prendre une photo claire d'une plante agricole.`;
        speakText(textToSpeak, lang);
        setIsSpeaking(true);
        return;
      }

      const firstChem = diagnosisResult.cameroonChemicals?.[0]?.commercialName || 'a registered crop protection product';
      const firstStore = diagnosisResult.nearestStores?.[0]?.name || 'Maison du Paysan';
      const summaryText = diagnosisResult.farmerSummary || `${diagnosisResult.cropDetected} may have ${diagnosisResult.diseaseDetected}. Follow the recommendations and contact ${firstStore} for the crop treatment.`;
      const textToSpeak = isEn
        ? `Crop: ${diagnosisResult.cropDetected}. Disease: ${diagnosisResult.diseaseDetected}. Possible solution: ${diagnosisResult.possibleSolution || summaryText}. You can buy ${firstChem} from ${firstStore}.`
        : `Culture: ${diagnosisResult.cropDetected}. Maladie: ${diagnosisResult.diseaseNameFr || diagnosisResult.diseaseDetected}. Solution possible: ${diagnosisResult.possibleSolution || summaryText}. Vous pouvez acheter ${firstChem} chez ${firstStore}.`;

      speakText(textToSpeak, lang);
      setIsSpeaking(true);
    }
  };

  const handleSaveToHistory = () => {
    if (!diagnosisResult || diagnosisResult.isAgriculturalCrop === false) return;
    onSaveRecord({
      crop: diagnosisResult.cropDetected,
      imageUrl: selectedImage || undefined,
      predictedDisease: diagnosisResult.diseaseDetected,
      confidence: diagnosisResult.confidence,
      severity: diagnosisResult.severity,
      symptoms: diagnosisResult.possibleSymptoms,
      recommendation: diagnosisResult.recommendedActions.join('; '),
      chemicalsRecommended: diagnosisResult.cameroonChemicals?.map((c) => c.commercialName),
      nearestStoreRecommended: diagnosisResult.nearestStores?.[0]?.name,
    });
    setSavedSuccess(true);
  };

  const getSeverityBadge = (severity: DiseaseDetectionResult['severity']) => {
    switch (severity) {
      case 'Healthy':
        return <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Healthy Crop</span>;
      case 'Low':
        return <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1"><Info className="w-3.5 h-3.5" /> Low Severity</span>;
      case 'Medium':
        return <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> Medium Risk</span>;
      case 'High':
        return <span className="bg-orange-100 text-orange-800 text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> High Urgency</span>;
      case 'Critical':
        return <span className="bg-red-100 text-red-800 text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1"><ShieldAlert className="w-3.5 h-3.5" /> Critical Alert</span>;
    }
  };

  return (
    <div id="crop-doctor-screen-container" className="space-y-4 pb-20">
      {/* Header Banner */}
      <div
        id="crop-doctor-hero"
        className="bg-gradient-to-br from-teal-900 via-emerald-800 to-slate-900 text-white rounded-2xl p-4 sm:p-6 shadow-md relative overflow-hidden"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 max-w-xl">
            <div className="inline-flex items-center gap-1.5 bg-emerald-500/30 backdrop-blur-sm px-2.5 py-0.5 rounded-full text-xs font-semibold text-emerald-200 border border-emerald-400/20">
              <FlaskConical className="w-3.5 h-3.5" />
              <span>{isEn ? 'AI Plant Doctor & Agrochemicals' : 'Docteur Plante & Produits Homologués'}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              {isEn ? 'Diagnose Crop Diseases & Find Nearest Maison du Paysan' : 'Diagnostic des Maladies & Magasins Agricoles Proches'}
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/80 leading-relaxed">
              {isEn
                ? 'Scan damaged leaves for tailored treatment guidance, practical knapsack dosages, and nearby agro-dealer contacts.'
                : 'Scannez vos feuilles malades pour obtenir des conseils de traitement, des dosages pratiques et des contacts de magasins proches.'}
            </p>
          </div>
        </div>
      </div>

      {/* Main Scanner & Photo Upload Section */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Left Column: Image Canvas & Controls */}
        <div className="md:col-span-5 space-y-3">
          <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-emerald-700" />
                <span>{isEn ? 'Leaf Photo or Sample' : 'Photo de la feuille'}</span>
              </label>
              <span className="text-[11px] text-slate-400">
                {selectedImage ? (isEn ? 'Ready to scan' : 'Prêt à scanner') : (isEn ? 'Select image' : 'Choisir image')}
              </span>
            </div>

            {uploadError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            {/* Hidden file and camera inputs with IDs for reliable native label bindings */}
            <input
              id="crop-photo-file-input"
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="sr-only"
            />
            <input
              id="crop-photo-camera-input"
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileUpload}
              className="sr-only"
            />

            {/* Image Canvas Preview & Drop Zone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`relative aspect-4/3 rounded-xl overflow-hidden border-2 transition-all ${
                isDragging
                  ? 'border-emerald-500 bg-emerald-950/20 scale-[1.01]'
                  : 'border-slate-200 bg-slate-900'
              }`}
            >
              {selectedImage ? (
                <>
                  <img
                    src={selectedImage}
                    alt="Selected leaf"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  {isAnalyzing && (
                    <div className="absolute inset-0 bg-emerald-950/70 backdrop-blur-xs flex flex-col items-center justify-center text-white space-y-2 p-4 text-center z-10">
                      <div className="w-10 h-10 border-3 border-emerald-400 border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-xs font-bold tracking-wide">
                        {isEn ? 'AI Plant Doctor Screening...' : 'Analyse Phytopathologique...'}
                      </span>
                      <span className="text-[11px] text-emerald-200">
                        {isEn ? 'Finding treatments & nearby stores' : 'Recherche des produits et magasins'}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <label
                  htmlFor="crop-photo-file-input"
                  className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-4 text-center space-y-2 cursor-pointer hover:bg-slate-800/80 transition-colors"
                >
                  <Leaf className="w-10 h-10 text-emerald-500 stroke-1" />
                  <span className="text-xs font-semibold text-slate-200">
                    {isEn ? 'Click or Drag & Drop photo here' : 'Cliquez ou glissez une photo ici'}
                  </span>
                  <span className="text-[10px] text-slate-400">PNG, JPG, JPEG, WEBP</span>
                </label>
              )}
            </div>

            {/* Upload Action Buttons (Camera & File Picker) */}
            <div className="grid grid-cols-2 gap-2">
              <label
                htmlFor="crop-photo-camera-input"
                className="cursor-pointer bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold py-2.5 px-3 rounded-xl border border-slate-700 flex items-center justify-center gap-1.5 transition-colors shadow-xs"
              >
                <Camera className="w-4 h-4 text-amber-400" />
                <span>{isEn ? 'Take Photo' : 'Prendre Photo'}</span>
              </label>

              <label
                htmlFor="crop-photo-file-input"
                className="cursor-pointer bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-xs"
              >
                <Upload className="w-4 h-4 text-white" />
                <span>{isEn ? 'Upload File' : 'Téléverser'}</span>
              </label>
            </div>

            {/* Crop Hint & Farmer Region Selectors */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-slate-500 font-semibold block mb-1">
                  {isEn ? 'Crop Species' : 'Culture'}
                </label>
                <select
                  value={cropHint}
                  onChange={(e) => setCropHint(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-medium text-slate-800"
                >
                  <option value="Tomato">Tomato (Tomate)</option>
                  <option value="Irish Potato">Irish Potato (Pomme de Terre)</option>
                  <option value="Maize">Maize (Maïs)</option>
                  <option value="Cassava">Cassava (Manioc)</option>
                  <option value="Plantain">Plantain</option>
                  <option value="Cocoa">Cocoa (Cacao)</option>
                  <option value="Beans">Common Beans (Haricot)</option>
                  <option value="Cabbage">Cabbage (Chou)</option>
                </select>
              </div>

              <div>
                <label className="text-slate-500 font-semibold block mb-1">
                  {isEn ? 'Your Region' : 'Votre Région'}
                </label>
                <select
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-medium text-slate-800"
                >
                  {REGIONS.map((reg) => (
                    <option key={reg} value={reg}>
                      {reg}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Run Analysis CTA */}
            <button
              id="btn-run-diagnosis"
              onClick={handleRunDiagnosis}
              disabled={isAnalyzing || !selectedImage}
              className="w-full py-3 bg-gradient-to-r from-emerald-700 to-teal-800 hover:from-emerald-800 hover:to-teal-900 text-white font-bold rounded-xl shadow-md flex items-center justify-center gap-2 text-sm transition-all hover:scale-[1.01] active:scale-95 disabled:opacity-50"
            >
              <ScanEye className="w-4 h-4" />
              <span>{isAnalyzing ? (isEn ? 'Analyzing Crop...' : 'Analyse en cours...') : isEn ? 'Diagnose & Find Treatment' : 'Diagnostiquer & Trouver Traitement'}</span>
            </button>
          </div>

          {/* Sample Field Presets */}
          <div className="bg-white rounded-2xl p-3 border border-slate-100 shadow-xs space-y-2">
            <span className="text-xs font-bold text-slate-700 block">
              {isEn ? 'Try field photo examples:' : 'Essayez des exemples de photos terrain :'}
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {SAMPLE_CROP_IMAGES.slice(0, 6).map((s) => (
                <button
                  key={s.id}
                  onClick={() => handleSelectSample(s)}
                  className="p-1.5 bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-lg text-left transition-colors"
                >
                  <div className="text-[11px] font-bold text-slate-800 truncate">{s.crop}</div>
                  <div className="text-[9px] text-slate-500 truncate">{s.condition}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Diagnosis Results, Cameroon Chemicals & Nearest Stores */}
        <div className="md:col-span-7 space-y-3">
          {diagnosisResult ? (
            <div className="space-y-3 animate-in fade-in zoom-in duration-200">
              {diagnosisResult.confidence === 0 ? (
                <div role="alert" className="bg-white rounded-2xl p-5 border-2 border-slate-300 shadow-sm space-y-3">
                  <div className="flex items-center gap-3">
                    <Info className="w-6 h-6 text-slate-600" />
                    <div>
                      <h2 className="text-lg font-black text-slate-900">{isEn ? 'AI screening is unavailable' : 'Le diagnostic IA est indisponible'}</h2>
                      <p className="text-xs text-slate-600">{isEn ? 'No diagnosis or treatment has been provided. Please retry later or contact a qualified extension officer.' : 'Aucun diagnostic ni traitement n’a été fourni. Réessayez plus tard ou contactez un conseiller agricole.'}</p>
                    </div>
                  </div>
                  <button onClick={() => cameraInputRef.current?.click()} className="min-h-11 w-full bg-emerald-700 text-white rounded-xl text-xs font-bold">{isEn ? 'Take a clearer crop photo' : 'Prendre une photo plus nette'}</button>
                </div>
              ) : diagnosisResult.isAgriculturalCrop === false ? (
                /* Non-Agricultural Subject Warning Card */
                <div className="bg-white rounded-2xl p-5 border-2 border-amber-300 shadow-sm space-y-4">
                  <div className="flex items-start justify-between gap-3 border-b border-amber-100 pb-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                        <ShieldAlert className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="bg-amber-100 text-amber-900 text-xs font-bold px-2.5 py-0.5 rounded-full">
                            {isEn ? 'Non-Agricultural Subject' : 'Objet non agricole'}
                          </span>
                          <span className="text-xs text-slate-500 font-semibold">
                            {diagnosisResult.confidence}% {isEn ? 'Confidence' : 'Confiance'}
                          </span>
                        </div>
                        <h2 className="text-lg font-black text-slate-900 mt-1">
                          {isEn ? 'Agricultural Crop Not Detected' : 'Culture agricole non détectée'}
                        </h2>
                        {diagnosisResult.detectedObjectType && (
                          <p className="text-xs font-semibold text-amber-800 mt-0.5">
                            {isEn ? 'Detected Object:' : 'Objet identifié:'}{' '}
                            <span className="font-bold">{diagnosisResult.detectedObjectType}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Audio Read-out */}
                    {isSpeechSupported() && (
                      <button
                        onClick={handleToggleVoice}
                        title={isSpeaking ? 'Stop Audio' : 'Listen to Alert'}
                        className={`p-2 rounded-xl border transition-colors ${
                          isSpeaking
                            ? 'bg-amber-100 text-amber-800 border-amber-300 animate-pulse'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      </button>
                    )}
                  </div>

                  {/* Informative Explanation */}
                  <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-950 space-y-2">
                    <p className="leading-relaxed font-medium">
                      {isEn
                        ? (diagnosisResult.nonAgriculturalReason ||
                          'The AI Crop Doctor exclusively diagnoses agricultural crops, plant leaves, stems, fruits, vegetables, and farm produce. It does not provide chemical or phytosanitary diagnoses for non-plant items.')
                        : (diagnosisResult.nonAgriculturalReasonFr ||
                          'Le Docteur Plante est strictement dédié au diagnostic des cultures, des feuilles de plantes, des fruits, des légumes et des produits agricoles. Aucun traitement phytosanitaire ne peut être prescrit pour les objets non agricoles.')}
                    </p>
                  </div>

                  {/* Guidance on taking crop photos */}
                  <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-2 text-xs">
                    <span className="font-bold text-slate-900 block">
                      🌿 {isEn ? 'How to capture a valid crop for screening:' : 'Comment photographier votre culture pour le diagnostic :'}
                    </span>
                    <ul className="space-y-1.5 text-slate-700">
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>
                          {isEn
                            ? 'Focus directly on an affected leaf, stem, tuber, or fruit with visible symptoms.'
                            : 'Cadrez directement sur la feuille, la tige, le tubercule ou le fruit présentant des symptômes.'}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>
                          {isEn
                            ? 'Ensure bright daylight and hold the camera steady 15–30 cm away.'
                            : 'Assurez une bonne luminosité naturelle à 15–30 cm de distance.'}
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>
                          {isEn
                            ? 'Select your target crop from the selector on the left (e.g. Tomato, Irish Potato, Maize, Cassava).'
                            : 'Sélectionnez le type de culture dans la liste (ex: Tomate, Pomme de terre, Maïs, Manioc).'}
                        </span>
                      </li>
                    </ul>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      onClick={() => cameraInputRef.current?.click()}
                      className="flex-1 min-w-[140px] bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                    >
                      <Camera className="w-4 h-4" />
                      <span>{isEn ? 'Snap Plant Leaf / Crop' : 'Photographier une culture'}</span>
                    </button>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="flex-1 min-w-[140px] bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors border border-slate-200"
                    >
                      <Upload className="w-4 h-4" />
                      <span>{isEn ? 'Upload Crop Photo' : 'Téléverser une photo'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Standard Agricultural Diagnosis Summary Card */
                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-xs space-y-3">
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        {getSeverityBadge(diagnosisResult.severity)}
                        <span className="text-xs text-slate-500 font-semibold">
                          {diagnosisResult.confidence}% {isEn ? 'Confidence' : 'Confiance'}
                        </span>
                      </div>
                      <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-1">
                        {diagnosisResult.diseaseDetected}
                      </h2>
                      {diagnosisResult.diseaseNameFr && (
                        <p className="text-xs font-semibold text-emerald-800 italic">
                          {diagnosisResult.diseaseNameFr} • {diagnosisResult.scientificName}
                        </p>
                      )}
                    </div>

                    {/* Audio Read-out & Save actions */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isSpeechSupported() && (
                        <button
                          onClick={handleToggleVoice}
                          title={isSpeaking ? 'Stop Audio' : 'Listen to Report'}
                          className={`p-2 rounded-xl border transition-colors ${
                            isSpeaking
                              ? 'bg-amber-100 text-amber-800 border-amber-300 animate-pulse'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                        </button>
                      )}

                      <button
                        onClick={handleSaveToHistory}
                        disabled={savedSuccess}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1 transition-colors ${
                          savedSuccess
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savedSuccess ? (isEn ? 'Saved' : 'Enregistré') : isEn ? 'Save' : 'Sauvegarder'}</span>
                      </button>
                    </div>
                  </div>

                {/* Visual Symptoms */}
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                    {isEn ? 'Farmer-friendly diagnosis' : 'Diagnostic simple pour l’agriculteur'}
                  </div>
                  <div className="space-y-1 text-sm text-slate-900">
                    <div><span className="font-bold">{isEn ? 'Crop:' : 'Culture :'}</span> {diagnosisResult.cropDetected}</div>
                    <div><span className="font-bold">{isEn ? 'Disease:' : 'Maladie :'}</span> {diagnosisResult.diseaseDetected}</div>
                    <div><span className="font-bold">{isEn ? 'Possible solution:' : 'Solution possible :'}</span> {diagnosisResult.possibleSolution || diagnosisResult.recommendedActions[0] || 'Follow the treatment steps below.'}</div>
                  </div>
                </div>

                <div>
                  <span className="text-xs font-bold text-slate-800 block mb-1">
                    {isEn ? 'Observed Symptoms:' : 'Symptômes Observés:'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(diagnosisResult?.possibleSymptoms || []).map((sym, idx) => (
                      <span
                        key={idx}
                        className="bg-amber-50 border border-amber-200 text-amber-900 text-xs px-2.5 py-1 rounded-lg"
                      >
                        • {sym}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Sub-Navigation Tabs */}
                <div className="flex items-center gap-1.5 border-b border-slate-100 pt-2 overflow-x-auto no-scrollbar">
                  <button
                    onClick={() => setActiveTab('chemicals')}
                    className={`pb-2 px-3 text-xs font-bold transition-all border-b-2 whitespace-nowrap flex items-center gap-1 ${
                      activeTab === 'chemicals'
                        ? 'border-emerald-700 text-emerald-800'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Recommended Treatments' : 'Traitements recommandés'} ({diagnosisResult.cameroonChemicals?.length || 0})</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('stores')}
                    className={`pb-2 px-3 text-xs font-bold transition-all border-b-2 whitespace-nowrap flex items-center gap-1 ${
                      activeTab === 'stores'
                        ? 'border-emerald-700 text-emerald-800'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Store className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Nearest Maison du Paysan' : 'Magasins Proches'} ({diagnosisResult.nearestStores?.length || 0})</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('organic')}
                    className={`pb-2 px-3 text-xs font-bold transition-all border-b-2 whitespace-nowrap flex items-center gap-1 ${
                      activeTab === 'organic'
                        ? 'border-emerald-700 text-emerald-800'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Leaf className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Organic & Cultural' : 'Bio & Pratiques'}</span>
                  </button>
                </div>

                {/* TAB 1: Cameroon Registered Chemicals */}
                {activeTab === 'chemicals' && (
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{isEn ? 'Suggested treatments available from local agro-dealers:' : 'Traitements suggérés disponibles chez les magasins agricoles locaux :'}</span>
                    </div>

                    {diagnosisResult.cameroonChemicals && diagnosisResult.cameroonChemicals.length > 0 ? (
                      (diagnosisResult.cameroonChemicals || []).map((chem) => (
                        <div
                          key={chem.id}
                          className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 hover:border-emerald-300 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="inline-block bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-md mb-1">
                                {chem.category} • {chem.cameroonRegistration}
                              </div>
                              <h4 className="text-sm font-bold text-slate-900">{chem.commercialName}</h4>
                              <p className="text-xs text-slate-600 font-medium">
                                {isEn ? 'Active Ingredient:' : 'Matière Active:'} {chem.activeIngredient}
                              </p>
                            </div>
                            <span className="text-xs font-black text-emerald-800 bg-white px-2 py-1 rounded-lg border border-slate-200 whitespace-nowrap">
                              {chem.priceRangeFcfa}
                            </span>
                          </div>

                          {/* Dosage & Application Instructions */}
                          <div className="bg-emerald-50/60 border border-emerald-100 p-2.5 rounded-lg text-xs space-y-1">
                            <div className="font-bold text-emerald-950 flex items-center gap-1">
                              <span>📏 {isEn ? 'Standard Dosage:' : 'Dosage Recommandé:'}</span>
                              <span className="text-emerald-800 font-semibold">{chem.dosageStandard}</span>
                            </div>
                            <p className="text-emerald-900/90 text-[11px] leading-relaxed">
                              {chem.applicationMethod}
                            </p>
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                            <span>⏱️ {isEn ? `Pre-Harvest Interval: ${chem.preHarvestIntervalDays} days` : `Délai avant récolte: ${chem.preHarvestIntervalDays} jours`}</span>
                            <span className="text-amber-700 font-medium">{chem.safetyWarnings}</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500 italic">
                        {isEn ? 'No chemical treatment needed for this condition.' : 'Aucun produit chimique requis.'}
                      </p>
                    )}
                  </div>
                )}

                {/* TAB 2: Nearest Farmers House / Maison du Paysan */}
                {activeTab === 'stores' && (
                  <div className="space-y-2.5 pt-1">
                    <div className="text-xs text-slate-500">
                      {isEn
                        ? `Registered agrochemical suppliers near ${selectedRegion} to purchase medications:`
                        : `Magasins agréés pour acheter vos intrants en région ${selectedRegion}:`}
                    </div>

                    {diagnosisResult.nearestStores && diagnosisResult.nearestStores.length > 0 ? (
                      (diagnosisResult.nearestStores || []).map((store) => (
                        <div
                          key={store.id}
                          className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="inline-block bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded-md mb-0.5">
                                {store.storeType}
                              </div>
                              <h4 className="text-sm font-bold text-slate-900">{store.name}</h4>
                              <div className="flex items-center gap-1 text-xs text-slate-600">
                                <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                <span>{store.quarter}, {store.town}</span>
                                {store.distanceKmEstimated && (
                                  <span className="text-slate-400 font-normal">
                                    (~{store.distanceKmEstimated} km)
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="text-xs font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">
                                ★ {store.rating}
                              </span>
                            </div>
                          </div>

                          <div className="text-[11px] text-slate-500 bg-white p-2 rounded-lg border border-slate-100 flex items-center justify-between">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>{store.openHours}</span>
                            </span>
                            <span className="font-semibold text-emerald-800">
                              {store.isVerified ? '✓ Verified Partner' : ''}
                            </span>
                          </div>

                          {/* Quick Store Call & WhatsApp Actions */}
                          <div className="flex items-center gap-2 pt-1">
                            <a
                              href={`tel:${store.phoneNumber}`}
                              className="flex-1 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                            >
                              <Phone className="w-3.5 h-3.5 text-emerald-700" />
                              <span>{isEn ? 'Call Store' : 'Appeler'} ({store.phoneNumber})</span>
                            </a>

                            <a
                              href={`https://wa.me/${store.whatsappNumber}?text=${encodeURIComponent(
                                `Hello ${store.name}, I was recommended by FarmGuard Crop Doctor to purchase treatments for ${diagnosisResult.diseaseDetected}. Do you have them in stock?`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </a>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500 italic">
                        {isEn ? 'No registered stores listed for this region.' : 'Aucun magasin enregistré dans cette région.'}
                      </p>
                    )}
                  </div>
                )}

                {/* TAB 3: Organic Remedies */}
                {activeTab === 'organic' && (
                  <div className="space-y-2.5 pt-1">
                    <div className="space-y-1.5">
                      <span className="text-xs font-bold text-slate-800 block">
                        🌿 {isEn ? 'Natural & Organic Solutions:' : 'Solutions Biologiques & Naturelles:'}
                      </span>
                      {(diagnosisResult.organicRemedies || []).map((org, idx) => (
                        <div
                          key={idx}
                          className="bg-emerald-50/70 border border-emerald-100 p-2.5 rounded-xl text-xs text-emerald-950 flex items-start gap-2"
                        >
                          <Leaf className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{org}</span>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1.5 pt-2">
                      <span className="text-xs font-bold text-slate-800 block">
                        🛡️ {isEn ? 'Preventive Cultural Practices:' : 'Pratiques Culturales Préventives:'}
                      </span>
                      {(diagnosisResult.preventiveMeasures || []).map((prev, idx) => (
                        <div
                          key={idx}
                          className="bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs text-slate-800 flex items-start gap-2"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{prev}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-8 border border-dashed border-slate-200 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
                <Leaf className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-sm mx-auto">
                <h3 className="text-sm font-bold text-slate-800">
                  {isEn ? 'Plant Health Doctor Ready' : 'Docteur Plante Prêt'}
                </h3>
                <p className="text-xs text-slate-500">
                  {isEn
                    ? 'Upload a crop photo or choose a preset on the left, then click "Diagnose & Find Treatment" to get chemical options and store recommendations.'
                    : 'Téléversez une photo ou choisissez un exemple, puis lancez le diagnostic pour voir les produits et magasins recommandés.'}
                </p>
              </div>
            </div>
          )}

          {/* Diagnosis History Records */}
          {savedRecords && savedRecords.length > 0 && (
            <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs space-y-2">
              <span className="text-xs font-bold text-slate-800 block">
                📋 {isEn ? 'Recent Medical Screening Records:' : 'Historique des diagnostics récents:'}
              </span>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {(savedRecords || []).map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between bg-slate-50 p-2 rounded-xl text-xs border border-slate-100"
                  >
                    <div>
                      <span className="font-bold text-slate-900">{rec.crop}</span> -{' '}
                      <span className="text-emerald-800 font-semibold">{rec.predictedDisease}</span>
                      <span className="text-[10px] text-slate-400 block">{rec.date}</span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      {rec.confidence}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
