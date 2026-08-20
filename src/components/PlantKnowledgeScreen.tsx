import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Search,
  Sprout,
  Calendar,
  Layers,
  ShieldAlert,
  Apple,
  TrendingUp,
  Volume2,
  VolumeX,
  X,
  ChevronRight,
  Info,
  CheckCircle2,
} from 'lucide-react';
import { Language, PlantKnowledge } from '../types/index.js';
import { api } from '../services/api.js';

interface PlantKnowledgeScreenProps {
  language: Language;
  onNavigateToCropDoctor?: (cropName: string) => void;
}

export const PlantKnowledgeScreen: React.FC<PlantKnowledgeScreenProps> = ({
  language,
  onNavigateToCropDoctor,
}) => {
  const isEn = language === 'en';
  const [plants, setPlants] = useState<PlantKnowledge[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedPlant, setSelectedPlant] = useState<PlantKnowledge | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  useEffect(() => {
    fetchPlants();
  }, [selectedCategory, searchQuery]);

  const fetchPlants = async () => {
    try {
      setLoading(true);
      const res = await api.getPlants(
        selectedCategory !== 'all' ? selectedCategory : undefined,
        searchQuery || undefined
      );
      setPlants(res.plants || []);
    } catch (err) {
      console.error('Failed to load plants:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSpeak = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'fr' ? 'fr-FR' : 'en-US';
    utterance.rate = 0.92;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const categories = [
    { id: 'all', labelEn: 'All Crops', labelFr: 'Toutes les cultures' },
    { id: 'Tubers & Roots', labelEn: 'Tubers & Roots', labelFr: 'Tubercules & Racines' },
    { id: 'Cereals & Grains', labelEn: 'Cereals & Grains', labelFr: 'Céréales & Grains' },
    { id: 'Vegetables', labelEn: 'Vegetables', labelFr: 'Légumes' },
    { id: 'Cash Crops', labelEn: 'Cash Crops', labelFr: 'Cultures de Rente' },
    { id: 'Fruits & Musaceae', labelEn: 'Plantains & Fruits', labelFr: 'Plantains & Fruits' },
  ];

  return (
    <div id="plant-knowledge-screen" className="pb-24 pt-3 px-3 sm:px-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-900 text-white rounded-3xl p-5 sm:p-7 shadow-lg mb-6 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider mb-2">
            <BookOpen className="w-4 h-4" />
            <span>{isEn ? 'Cameroon Agro Encyclopedia' : 'Encyclopédie Agricole Cameroun'}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white mb-2">
            {isEn ? 'Plant Cultivation & Knowledge Guide' : 'Guide de Culture & Connaissances'}
          </h1>
          <p className="text-emerald-100 text-xs sm:text-sm max-w-2xl leading-relaxed">
            {isEn
              ? 'Complete planting calendars, optimal soil types, spacing guidelines, companion planting, and disease prevention for Cameroon crops.'
              : 'Calendriers culturaux, sols optimaux, espacements, associations de cultures et gestion des maladies pour les cultures du Cameroun.'}
          </p>
        </div>
      </div>

      {/* Search & Category Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm mb-6">
        <div className="relative mb-3">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="plant-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isEn
                ? 'Search crops (e.g. Cassava, Irish Potato, Plantain, Ndolé, Tomato)...'
                : 'Rechercher une culture (ex. Manioc, Pomme de terre, Plantain, Ndolé)...'
            }
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* Categories Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {(categories || []).map((cat) => (
            <button
              key={cat.id}
              id={`plant-cat-${cat.id}`}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {isEn ? cat.labelEn : cat.labelFr}
            </button>
          ))}
        </div>
      </div>

      {/* Plant Grid Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="bg-white rounded-2xl p-4 h-64 animate-pulse border border-slate-200" />
          ))}
        </div>
      ) : (plants || []).length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 p-6">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700 mb-1">
            {isEn ? 'No crops found' : 'Aucune culture trouvée'}
          </h3>
          <p className="text-xs text-slate-500">
            {isEn ? 'Try adjusting your search keywords.' : 'Essayez un autre mot-clé de recherche.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(plants || []).map((plant) => (
            <div
              key={plant.id}
              id={`plant-card-${plant.id}`}
              onClick={() => setSelectedPlant(plant)}
              className="bg-white rounded-2xl border border-slate-200 hover:border-emerald-500 shadow-sm hover:shadow-md transition-all cursor-pointer overflow-hidden flex flex-col group"
            >
              <div className="h-44 relative overflow-hidden bg-slate-100">
                <img
                  src={plant.imageUrl}
                  alt={plant.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-2.5 left-2.5">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-900/80 backdrop-blur-sm text-white text-[11px] font-bold">
                    {plant.category}
                  </span>
                </div>
                <div className="absolute bottom-2.5 right-2.5">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-600/90 text-white text-[10px] font-extrabold uppercase tracking-wider">
                    {plant.growthPeriod}
                  </span>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-baseline justify-between gap-1 mb-1">
                    <h3 className="text-base font-extrabold text-slate-900 group-hover:text-emerald-700">
                      {isEn ? plant.name : plant.nameFr}
                    </h3>
                    <span className="text-xs italic text-slate-400 font-mono">
                      {plant.scientificName}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2 mb-3">
                    {plant.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
                  <div className="flex items-center gap-1 text-emerald-700 font-bold">
                    <Sprout className="w-3.5 h-3.5" />
                    <span>{plant.optimalYield}</span>
                  </div>
                  <span className="text-emerald-700 font-bold flex items-center gap-0.5 group-hover:translate-x-1 transition-transform">
                    {isEn ? 'View Guide' : 'Voir Guide'} <ChevronRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Full Plant Guide Modal with Speech Audio Reading */}
      {selectedPlant && (
        <div
          id="plant-detail-modal-backdrop"
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in"
        >
          <div
            id="plant-detail-card"
            className="bg-white rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200"
          >
            {/* Modal Hero Image */}
            <div className="relative h-60 w-full bg-slate-100">
              <img
                src={selectedPlant.imageUrl}
                alt={selectedPlant.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
              <button
                id="close-plant-modal-btn"
                onClick={() => {
                  if (window.speechSynthesis) window.speechSynthesis.cancel();
                  setIsSpeaking(false);
                  setSelectedPlant(null);
                }}
                className="absolute top-4 right-4 p-2 rounded-full bg-slate-900/70 text-white hover:bg-slate-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="absolute bottom-4 left-4 right-4 text-white">
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-md bg-emerald-500 text-slate-950 font-black text-xs uppercase">
                    {selectedPlant.category}
                  </span>
                  <span className="text-xs text-slate-300 font-mono italic">
                    {selectedPlant.scientificName}
                  </span>
                </div>
                <h2 className="text-2xl font-black text-white">
                  {isEn ? selectedPlant.name : selectedPlant.nameFr}
                </h2>
              </div>
            </div>

            {/* Modal Body Content */}
            <div className="p-5 sm:p-6 space-y-5">
              {/* Listen Aloud Button for Farmers */}
              <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                    <Volume2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-emerald-950">
                      {isEn ? 'Audio Agro-Guide' : 'Guide Audio Parlé'}
                    </h4>
                    <p className="text-[11px] text-emerald-700">
                      {isEn ? 'Listen to spoken instructions' : 'Écouter les instructions lues à voix haute'}
                    </p>
                  </div>
                </div>
                <button
                  id="plant-speak-audio-btn"
                  onClick={() =>
                    handleSpeak(
                      `${isEn ? selectedPlant.name : selectedPlant.nameFr}. ${
                        selectedPlant.description
                      }. Planting season: ${selectedPlant.plantingSeason}. Soil requirements: ${
                        selectedPlant.soilRequirements
                      }. Spacing: ${selectedPlant.spacing}. Expected yield: ${
                        selectedPlant.optimalYield
                      }. Agricultural value: ${selectedPlant.agriculturalImportance}`
                    )
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    isSpeaking
                      ? 'bg-red-600 text-white animate-pulse'
                      : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                  }`}
                >
                  {isSpeaking ? (isEn ? 'Stop Audio' : 'Arrêter') : isEn ? '🔊 Read Aloud' : '🔊 Écouter'}
                </button>
              </div>

              {/* Description */}
              <p className="text-sm text-slate-700 leading-relaxed">
                {selectedPlant.description}
              </p>

              {/* Cultivation Facts Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-1.5 text-slate-500 text-xs font-semibold mb-1">
                    <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{isEn ? 'Planting Season' : 'Période Semis'}</span>
                  </div>
                  <p className="text-xs font-bold text-slate-900">{selectedPlant.plantingSeason}</p>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-1.5 text-slate-500 text-xs font-semibold mb-1">
                    <Sprout className="w-3.5 h-3.5 text-teal-600" />
                    <span>{isEn ? 'Growth Cycle' : 'Cycle de culture'}</span>
                  </div>
                  <p className="text-xs font-bold text-slate-900">{selectedPlant.growthPeriod}</p>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-1.5 text-slate-500 text-xs font-semibold mb-1">
                    <TrendingUp className="w-3.5 h-3.5 text-amber-600" />
                    <span>{isEn ? 'Expected Yield' : 'Rendement'}</span>
                  </div>
                  <p className="text-xs font-bold text-slate-900">{selectedPlant.optimalYield}</p>
                </div>
              </div>

              {/* Soil & Spacing */}
              <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-900 mb-2 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-amber-700" />
                  <span>{isEn ? 'Soil & Spacing Guidelines' : 'Sol & Espacement'}</span>
                </h4>
                <div className="text-xs text-amber-950 space-y-1.5">
                  <p>
                    <strong className="font-bold">{isEn ? 'Soil:' : 'Sol:'}</strong>{' '}
                    {selectedPlant.soilRequirements}
                  </p>
                  <p>
                    <strong className="font-bold">{isEn ? 'Recommended Spacing:' : 'Espacement:'}</strong>{' '}
                    {selectedPlant.spacing}
                  </p>
                  <p>
                    <strong className="font-bold">{isEn ? 'Best Intercropping:' : 'Association:'}</strong>{' '}
                    {selectedPlant.companionPlants ? selectedPlant.companionPlants.join(', ') : 'None specified'}
                  </p>
                </div>
              </div>

              {/* Common Diseases & Pests */}
              <div className="bg-red-50/80 border border-red-200 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-red-950 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-red-600" />
                    <span>{isEn ? 'Major Diseases & Pests' : 'Maladies & Ravageurs'}</span>
                  </h4>
                  {onNavigateToCropDoctor && (
                    <button
                      id="plant-open-crop-doctor-btn"
                      onClick={() => {
                        setSelectedPlant(null);
                        onNavigateToCropDoctor(selectedPlant.name);
                      }}
                      className="text-xs font-bold text-red-700 hover:text-red-900 flex items-center gap-1"
                    >
                      <span>{isEn ? 'Screen in Crop Doctor' : 'Vérifier dans Crop Doctor'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(selectedPlant.commonDiseases || []).map((d, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-red-100 text-red-900 text-xs font-semibold"
                    >
                      {d}
                    </span>
                  ))}
                </div>
              </div>

              {/* Nutritional & Cultural Value */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 mb-2 flex items-center gap-1.5">
                  <Apple className="w-4 h-4 text-emerald-600" />
                  <span>{isEn ? 'Nutritional & Traditional Significance' : 'Valeur Nutritionnelle & Culinaire'}</span>
                </h4>
                <p className="text-xs text-slate-700 leading-relaxed mb-2">
                  {selectedPlant.nutritionalValue}
                </p>
                <p className="text-xs text-slate-700 leading-relaxed">
                  <strong className="font-bold">{isEn ? 'Commercial & Social Value:' : 'Valeur Commerciale:'}</strong>{' '}
                  {selectedPlant.agriculturalImportance}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
