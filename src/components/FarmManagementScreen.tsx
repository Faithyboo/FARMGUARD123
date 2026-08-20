import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  PlusCircle,
  Trash2,
  PieChart as PieIcon,
  BarChart3,
  Calendar,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  Mic,
  Receipt,
  CheckCircle,
  Tag,
} from 'lucide-react';
import {
  Language,
  User,
  FarmExpense,
  FarmSale,
  FarmAnalytics,
  FarmExpenseCategory,
} from '../types/index.js';
import { api } from '../services/api.js';
import { offlineStorage } from '../services/storage.js';

interface FarmManagementScreenProps {
  language: Language;
  currentUser: User | null;
  onOpenVoiceAssistant?: () => void;
  initialOpenModal?: string | null;
  initialPrefilledData?: any;
}

export const FarmManagementScreen: React.FC<FarmManagementScreenProps> = ({
  language,
  currentUser,
  onOpenVoiceAssistant,
  initialOpenModal,
  initialPrefilledData,
}) => {
  const isEn = language === 'en';
  const farmerId = currentUser?.id || 'usr-farmer-tanyi';

  const [activeTab, setActiveTab] = useState<'analytics' | 'sales' | 'expenses'>('analytics');
  const [analytics, setAnalytics] = useState<FarmAnalytics | null>(null);
  const [expenses, setExpenses] = useState<FarmExpense[]>([]);
  const [sales, setSales] = useState<FarmSale[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Modals
  const [showExpenseModal, setShowExpenseModal] = useState<boolean>(false);
  const [showSaleModal, setShowSaleModal] = useState<boolean>(false);

  // Expense Form state
  const [expenseCategory, setExpenseCategory] = useState<FarmExpenseCategory>('Fertilizer');
  const [expenseAmount, setExpenseAmount] = useState<string>('');
  const [expenseDesc, setExpenseDesc] = useState<string>('');
  const [expensePayment, setExpensePayment] = useState<string>('Cash');
  const [expenseDate, setExpenseDate] = useState<string>(new Date().toISOString().split('T')[0]);

  // Sale Form state
  const [saleCrop, setSaleCrop] = useState<string>('Irish Potatoes');
  const [saleQuantity, setSaleQuantity] = useState<string>('');
  const [saleUnit, setSaleUnit] = useState<string>('50kg Bags');
  const [saleUnitPrice, setSaleUnitPrice] = useState<string>('');
  const [saleTotalAmount, setSaleTotalAmount] = useState<string>('');
  const [saleBuyer, setSaleBuyer] = useState<string>('');
  const [saleBuyerPhone, setSaleBuyerPhone] = useState<string>('');
  const [salePaymentStatus, setSalePaymentStatus] = useState<'paid' | 'pending'>('paid');
  const [salePaymentMethod, setSalePaymentMethod] = useState<string>('Cash');
  const [saleDate, setSaleDate] = useState<string>(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    loadFarmData();
  }, [farmerId]);

  useEffect(() => {
    if (initialOpenModal === 'add_expense') {
      if (initialPrefilledData?.amountFcfa) {
        setExpenseAmount(String(initialPrefilledData.amountFcfa));
      }
      if (initialPrefilledData?.description) {
        setExpenseDesc(initialPrefilledData.description);
      }
      setShowExpenseModal(true);
    } else if (initialOpenModal === 'add_sale') {
      if (initialPrefilledData?.totalAmountFcfa) {
        setSaleTotalAmount(String(initialPrefilledData.totalAmountFcfa));
      }
      setShowSaleModal(true);
    }
  }, [initialOpenModal, initialPrefilledData]);

  const loadFarmData = async () => {
    try {
      setLoading(true);
      const [analyticsRes, expensesRes, salesRes] = await Promise.all([
        api.getFarmAnalytics(farmerId),
        api.getFarmExpenses(farmerId),
        api.getFarmSales(farmerId),
      ]);
      setAnalytics(analyticsRes.analytics);
      setExpenses(expensesRes.expenses || []);
      setSales(salesRes.sales || []);
    } catch (err) {
      console.error('Failed to load farm management data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseAmount || Number(expenseAmount) <= 0) return;

    try {
      await api.createFarmExpense({
        farmerId,
        category: expenseCategory,
        amountFcfa: Number(expenseAmount),
        description: expenseDesc || expenseCategory,
        paymentMethod: expensePayment,
        date: expenseDate,
      });

      setShowExpenseModal(false);
      setExpenseAmount('');
      setExpenseDesc('');
      loadFarmData();
    } catch (err) {
      offlineStorage.enqueue('create_expense', {
        farmerId, category: expenseCategory, amountFcfa: Number(expenseAmount), description: expenseDesc || expenseCategory,
        paymentMethod: expensePayment, date: expenseDate,
      });
      setShowExpenseModal(false);
      console.error('Failed to save expense:', err);
    }
  };

  const handleCreateSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saleCrop || !saleQuantity || !saleTotalAmount) return;

    try {
      await api.createFarmSale({
        farmerId,
        cropName: saleCrop,
        quantity: Number(saleQuantity),
        unit: saleUnit,
        unitPriceFcfa: saleUnitPrice ? Number(saleUnitPrice) : Math.round(Number(saleTotalAmount) / Number(saleQuantity)),
        totalAmountFcfa: Number(saleTotalAmount),
        buyerName: saleBuyer || 'Market Buyer',
        buyerPhone: saleBuyerPhone,
        paymentStatus: salePaymentStatus,
        paymentMethod: salePaymentMethod,
        date: saleDate,
      });

      setShowSaleModal(false);
      setSaleQuantity('');
      setSaleUnitPrice('');
      setSaleTotalAmount('');
      setSaleBuyer('');
      loadFarmData();
    } catch (err) {
      offlineStorage.enqueue('create_sale', {
        farmerId, cropName: saleCrop, quantity: Number(saleQuantity), unit: saleUnit,
        unitPriceFcfa: saleUnitPrice ? Number(saleUnitPrice) : Math.round(Number(saleTotalAmount) / Number(saleQuantity)),
        totalAmountFcfa: Number(saleTotalAmount), buyerName: saleBuyer || 'Market Buyer', buyerPhone: saleBuyerPhone,
        paymentStatus: salePaymentStatus, paymentMethod: salePaymentMethod, date: saleDate,
      });
      setShowSaleModal(false);
      console.error('Failed to save sale:', err);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (confirm(isEn ? 'Delete this expense entry?' : 'Supprimer cette dépense ?')) {
      await api.deleteFarmExpense(id);
      loadFarmData();
    }
  };

  const handleDeleteSale = async (id: string) => {
    if (confirm(isEn ? 'Delete this sales record?' : 'Supprimer cette vente ?')) {
      await api.deleteFarmSale(id);
      loadFarmData();
    }
  };

  return (
    <div id="farm-management-screen" className="pb-24 pt-3 px-3 sm:px-6 max-w-5xl mx-auto">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white rounded-3xl p-5 sm:p-7 shadow-lg mb-6 border border-emerald-900/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-2">
              <Wallet className="w-4 h-4" />
              <span>{isEn ? 'Farm Financial Management' : 'Gestion Financière Agricole'}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white mb-1">
              {currentUser?.businessName || currentUser?.fullName ? `${currentUser.fullName}'s Farm Records` : 'Farm Dashboard'}
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm">
              {isEn
                ? 'Track sales revenue, farm input expenses, and net profit margins in FCFA.'
                : 'Suivez vos revenus de récolte, vos intrants et vos bénéfices nets en FCFA.'}
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              id="farm-add-sale-btn"
              onClick={() => setShowSaleModal(true)}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold shadow-md transition-all hover:scale-105"
            >
              <TrendingUp className="w-4 h-4" />
              <span>{isEn ? '+ Record Sale' : '+ Vente'}</span>
            </button>

            <button
              id="farm-add-expense-btn"
              onClick={() => setShowExpenseModal(true)}
              className="flex items-center gap-1.5 bg-amber-600 hover:bg-amber-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold shadow-md transition-all hover:scale-105"
            >
              <TrendingDown className="w-4 h-4" />
              <span>{isEn ? '+ Record Expense' : '+ Dépense'}</span>
            </button>

            {onOpenVoiceAssistant && (
              <button
                id="farm-voice-log-btn"
                onClick={onOpenVoiceAssistant}
                title="Voice input expense/sale"
                className="p-2 bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700 rounded-xl"
              >
                <Mic className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 mb-6 border-b border-slate-200 pb-2">
        <button
          id="farm-tab-analytics"
          onClick={() => setActiveTab('analytics')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
            activeTab === 'analytics'
              ? 'bg-emerald-800 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>{isEn ? 'Profit & Loss Dashboard' : 'Tableau de Bord Financier'}</span>
        </button>

        <button
          id="farm-tab-sales"
          onClick={() => setActiveTab('sales')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
            activeTab === 'sales'
              ? 'bg-emerald-800 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <TrendingUp className="w-4 h-4 text-emerald-400" />
          <span>{isEn ? `Harvest Sales (${sales.length})` : `Ventes (${sales.length})`}</span>
        </button>

        <button
          id="farm-tab-expenses"
          onClick={() => setActiveTab('expenses')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
            activeTab === 'expenses'
              ? 'bg-emerald-800 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <TrendingDown className="w-4 h-4 text-amber-400" />
          <span>{isEn ? `Farm Expenses (${expenses.length})` : `Dépenses (${expenses.length})`}</span>
        </button>
      </div>

      {/* Financial Overview Metrics Cards */}
      {analytics && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-6">
          {/* Total Sales */}
          <div className="bg-white rounded-2xl p-4 border border-emerald-100 shadow-sm relative overflow-hidden">
            <div className="flex items-center justify-between text-xs text-slate-500 font-bold mb-1">
              <span>{isEn ? 'Total Harvest Sales' : 'Total des Ventes'}</span>
              <span className="p-1 rounded-lg bg-emerald-100 text-emerald-800">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-emerald-700">
              {analytics.totalSalesFcfa.toLocaleString()} <span className="text-xs font-bold text-slate-400">FCFA</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {analytics.salesCount} {isEn ? 'recorded sales' : 'ventes enregistrées'}
            </p>
          </div>

          {/* Total Expenses */}
          <div className="bg-white rounded-2xl p-4 border border-amber-100 shadow-sm relative overflow-hidden">
            <div className="flex items-center justify-between text-xs text-slate-500 font-bold mb-1">
              <span>{isEn ? 'Total Farm Expenses' : 'Total des Dépenses'}</span>
              <span className="p-1 rounded-lg bg-amber-100 text-amber-800">
                <ArrowDownRight className="w-4 h-4" />
              </span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-amber-700">
              {analytics.totalExpensesFcfa.toLocaleString()} <span className="text-xs font-bold text-slate-400">FCFA</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {analytics.expensesCount} {isEn ? 'expense items' : 'dépenses enregistrées'}
            </p>
          </div>

          {/* Net Profit Balance */}
          <div className={`rounded-2xl p-4 border shadow-sm ${
            analytics.netBalanceFcfa >= 0
              ? 'bg-gradient-to-br from-emerald-900 to-teal-950 text-white border-emerald-700'
              : 'bg-gradient-to-br from-red-900 to-rose-950 text-white border-red-700'
          }`}>
            <div className="flex items-center justify-between text-xs font-bold mb-1 opacity-90">
              <span>{isEn ? 'Net Profit Balance' : 'Bénéfice Net Total'}</span>
              <Wallet className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl sm:text-2xl font-black">
              {analytics.netBalanceFcfa >= 0 ? '+' : ''}
              {analytics.netBalanceFcfa.toLocaleString()} <span className="text-xs font-semibold opacity-75">FCFA</span>
            </div>
            <p className="text-[11px] opacity-80 mt-1">
              {analytics.netBalanceFcfa >= 0
                ? isEn ? 'Profitable operation' : 'Exploitation rentable'
                : isEn ? 'Deficit - check input costs' : 'Déficit - ajustez vos intrants'}
            </p>
          </div>
        </div>
      )}

      {/* Analytics Tab Details */}
      {activeTab === 'analytics' && analytics && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Selling Crops Breakdown */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <h3 className="text-sm font-extrabold text-slate-900 mb-3 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                <span>{isEn ? 'Revenue by Crop' : 'Revenus par Culture'}</span>
              </h3>
              {(analytics?.topSellingCrops || []).length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">{isEn ? 'No sales recorded yet' : 'Aucune vente enregistrée'}</p>
              ) : (
                <div className="space-y-3">
                  {(analytics?.topSellingCrops || []).map((crop, idx) => (
                    <div key={idx} className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-800 mb-1">
                        <span>{crop.cropName}</span>
                        <span className="text-emerald-700 font-extrabold">{(crop.totalRevenueFcfa || 0).toLocaleString()} FCFA</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>{isEn ? 'Volume harvested:' : 'Volume récolté:'} {crop.totalQuantity} {crop.unit}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Expense Categories Breakdown */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <h3 className="text-sm font-extrabold text-slate-900 mb-3 flex items-center gap-2">
                <PieIcon className="w-4 h-4 text-amber-600" />
                <span>{isEn ? 'Expenses by Category' : 'Dépenses par Catégorie'}</span>
              </h3>
              {(analytics?.topExpenseCategories || []).length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">{isEn ? 'No expenses recorded yet' : 'Aucune dépense enregistrée'}</p>
              ) : (
                <div className="space-y-3">
                  {(analytics?.topExpenseCategories || []).map((cat, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                        <span>{cat.category}</span>
                        <span className="text-slate-900">{(cat.amountFcfa || 0).toLocaleString()} FCFA ({cat.percentage || 0}%)</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-500 rounded-full"
                          style={{ width: `${Math.min(cat.percentage || 0, 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sales Tab List */}
      {activeTab === 'sales' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900">
              {isEn ? 'Recorded Harvest Sales' : 'Historique des Ventes Récoltées'}
            </h3>
            <button
              id="sales-list-add-btn"
              onClick={() => setShowSaleModal(true)}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{isEn ? 'New Sale' : 'Nouvelle Vente'}</span>
            </button>
          </div>

          {sales.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              {isEn ? 'No harvest sales recorded yet. Tap "+ Record Sale" to start.' : 'Aucune vente. Appuyez sur "+ Vente".'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {(sales || []).map((sale) => (
                <div key={sale.id} id={`sale-row-${sale.id}`} className="p-4 hover:bg-slate-50 flex items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-slate-900">{sale.cropName}</span>
                      <span className="text-xs px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold">
                        {sale.quantity} {sale.unit}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-3">
                      <span>{isEn ? 'Buyer:' : 'Acheteur:'} <strong>{sale.buyerName}</strong></span>
                      <span>•</span>
                      <span>{sale.date}</span>
                      <span>•</span>
                      <span className="uppercase text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                        {sale.paymentMethod}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="font-black text-sm text-emerald-700">
                        {sale.totalAmountFcfa.toLocaleString()} FCFA
                      </div>
                      <div className="text-[11px] text-slate-400">
                        @{sale.unitPriceFcfa.toLocaleString()} / {sale.unit}
                      </div>
                    </div>
                    <button
                      id={`delete-sale-${sale.id}`}
                      onClick={() => handleDeleteSale(sale.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Expenses Tab List */}
      {activeTab === 'expenses' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900">
              {isEn ? 'Farm Operational Expenses' : 'Dépenses d’Exploitation Agricole'}
            </h3>
            <button
              id="expenses-list-add-btn"
              onClick={() => setShowExpenseModal(true)}
              className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{isEn ? 'New Expense' : 'Nouvelle Dépense'}</span>
            </button>
          </div>

          {expenses.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              {isEn ? 'No farm expenses recorded yet. Tap "+ Record Expense" to start.' : 'Aucune dépense. Appuyez sur "+ Dépense".'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {(expenses || []).map((exp) => (
                <div key={exp.id} id={`expense-row-${exp.id}`} className="p-4 hover:bg-slate-50 flex items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-slate-900">{exp.category}</span>
                      <span className="text-xs px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold">
                        {exp.paymentMethod}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{exp.description}</p>
                    <span className="text-[11px] text-slate-400 block">{exp.date}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="font-black text-sm text-amber-700">
                      {exp.amountFcfa.toLocaleString()} FCFA
                    </div>
                    <button
                      id={`delete-expense-${exp.id}`}
                      onClick={() => handleDeleteExpense(exp.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Record Expense Modal */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-5 sm:p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-black text-slate-900 mb-1">
              {isEn ? 'Record Farm Expense' : 'Enregistrer une Dépense'}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              {isEn ? 'Input your agricultural costs to compute accurate net margins.' : 'Enregistrez vos coûts pour calculer votre marge.'}
            </p>

            <form onSubmit={handleCreateExpense} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  {isEn ? 'Expense Category' : 'Catégorie de Dépense'}
                </label>
                <select
                  id="expense-category-select"
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value as FarmExpenseCategory)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 font-medium"
                >
                  <option value="Fertilizer">Fertilizer (Engrais NPK / Urée)</option>
                  <option value="Fungicide & Insecticide">Fungicide & Pesticide (Ridomil, Mancozeb)</option>
                  <option value="Seeds & Seedlings">Seeds & Seedlings (Semences)</option>
                  <option value="Labor & Farm Workers">Labor & Farm Hands (Main-d’œuvre)</option>
                  <option value="Transport & Logistics">Transport & Logistics (Transport récolte)</option>
                  <option value="Machinery & Tools">Machinery & Tools (Matériel & Pulvérisateur)</option>
                  <option value="Land Lease & Rental">Land Lease / Location de Terrain</option>
                  <option value="Other">Other / Autre</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  {isEn ? 'Amount (FCFA)' : 'Montant (FCFA)'}
                </label>
                <input
                  id="expense-amount-input"
                  type="number"
                  required
                  placeholder="e.g. 45000"
                  value={expenseAmount}
                  onChange={(e) => setExpenseAmount(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm font-bold text-slate-800"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  {isEn ? 'Description / Details' : 'Description / Détails'}
                </label>
                <input
                  id="expense-desc-input"
                  type="text"
                  placeholder="e.g. 2 bags of NPK 20-10-10 at Santa Agro Store"
                  value={expenseDesc}
                  onChange={(e) => setExpenseDesc(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {isEn ? 'Payment Method' : 'Paiement'}
                  </label>
                  <select
                    value={expensePayment}
                    onChange={(e) => setExpensePayment(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-800"
                  >
                    <option value="Cash">Cash (Espèces)</option>
                    <option value="MTN Mobile Money">MTN MoMo</option>
                    <option value="Orange Money">Orange Money</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {isEn ? 'Date' : 'Date'}
                  </label>
                  <input
                    type="date"
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-800"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowExpenseModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  {isEn ? 'Cancel' : 'Annuler'}
                </button>
                <button
                  id="submit-expense-btn"
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white shadow-md"
                >
                  {isEn ? 'Save Expense' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Sale Modal */}
      {showSaleModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-5 sm:p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-black text-slate-900 mb-1">
              {isEn ? 'Record Harvest Sale' : 'Enregistrer une Vente'}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              {isEn ? 'Log your harvest sales revenue to calculate your income.' : 'Enregistrez vos revenus de vente pour calculer votre bénéfice.'}
            </p>

            <form onSubmit={handleCreateSale} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  {isEn ? 'Crop Name' : 'Nom de la Culture'}
                </label>
                <input
                  id="sale-crop-input"
                  type="text"
                  required
                  placeholder="e.g. Irish Potatoes, Maize, Tomatoes"
                  value={saleCrop}
                  onChange={(e) => setSaleCrop(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {isEn ? 'Quantity' : 'Quantité'}
                  </label>
                  <input
                    id="sale-quantity-input"
                    type="number"
                    required
                    placeholder="e.g. 50"
                    value={saleQuantity}
                    onChange={(e) => {
                      setSaleQuantity(e.target.value);
                      if (saleUnitPrice) {
                        setSaleTotalAmount(String(Number(e.target.value) * Number(saleUnitPrice)));
                      }
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {isEn ? 'Packaging Unit' : 'Unité'}
                  </label>
                  <select
                    value={saleUnit}
                    onChange={(e) => setSaleUnit(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800"
                  >
                    <option value="50kg Bags">50kg Bags (Sacs 50kg)</option>
                    <option value="100kg Bags">100kg Bags (Sacs 100kg)</option>
                    <option value="Crates">Crates (Caisses)</option>
                    <option value="Bunches">Bunches (Régimes)</option>
                    <option value="kg">kg (Kilogrammes)</option>
                    <option value="Tonnes">Tonnes (Tonnes)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  {isEn ? 'Total Sale Revenue (FCFA)' : 'Montant Total Récolté (FCFA)'}
                </label>
                <input
                  id="sale-total-amount-input"
                  type="number"
                  required
                  placeholder="e.g. 1100000"
                  value={saleTotalAmount}
                  onChange={(e) => setSaleTotalAmount(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm font-black text-emerald-800"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  {isEn ? 'Buyer Name / Wholesaler' : 'Nom Acheteur / Grossiste'}
                </label>
                <input
                  type="text"
                  placeholder="e.g. Mama Grace Wholesale (Sandaga Douala)"
                  value={saleBuyer}
                  onChange={(e) => setSaleBuyer(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {isEn ? 'Payment Mode' : 'Mode Paiement'}
                  </label>
                  <select
                    value={salePaymentMethod}
                    onChange={(e) => setSalePaymentMethod(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-800"
                  >
                    <option value="Cash">Cash on Delivery</option>
                    <option value="MTN MoMo">MTN Mobile Money</option>
                    <option value="Orange Money">Orange Money</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {isEn ? 'Sale Date' : 'Date de Vente'}
                  </label>
                  <input
                    type="date"
                    value={saleDate}
                    onChange={(e) => setSaleDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-800"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSaleModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  {isEn ? 'Cancel' : 'Annuler'}
                </button>
                <button
                  id="submit-sale-btn"
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md"
                >
                  {isEn ? 'Save Harvest Sale' : 'Enregistrer la Vente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
