import { useState, useEffect } from 'react';
import { X, Bot, Activity, AlertCircle, Clock, ChevronRight } from 'lucide-react';
import { fetchApi } from '../lib/api';

export default function LeadDrawer({ lead, onClose }: { lead: any, onClose: () => void }) {
  const [aiData, setAiData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAiData = async () => {
      setLoading(true);
      setError('');
      try {
        const result = await fetchApi(`/dashboard/onboarding-lead/${lead.Id}/ai-remark`, {
          method: 'POST'
        });
        setAiData(result);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    
    fetchAiData();
  }, [lead.Id]);

  return (
    <div className="fixed inset-0 overflow-hidden z-50 font-sans">
      <div className="absolute inset-0 bg-slate-900 bg-opacity-30 transition-opacity backdrop-blur-sm" onClick={onClose} />
      <section className="absolute inset-y-0 right-0 max-w-full flex">
        <div className="w-screen max-w-md bg-slate-50 shadow-2xl flex flex-col pt-6 h-full border-l border-slate-200">
          <div className="px-4 sm:px-6 flex items-start justify-between border-b border-slate-200 pb-4 bg-slate-50">
            <h2 className="text-xl font-bold text-slate-800 truncate pr-4">
              {lead.Student_PRE__c || lead.Name}
            </h2>
            <button
              onClick={onClose}
              className="rounded-md text-slate-400 hover:text-slate-600 focus:outline-none bg-slate-200/50 hover:bg-slate-200 p-1 transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          
          <div className="flex-1 px-4 sm:px-6 overflow-y-auto pb-6 pt-4 bg-white">
            <div className="space-y-6">
              
              {/* AI Section (The core requirement) */}
              <div className="bg-indigo-50 rounded-xl border border-indigo-100 p-5 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 -mt-2 -mr-2">
                  <Bot className="h-20 w-20 text-indigo-100 opacity-60" />
                </div>
                <h3 className="text-sm font-bold text-indigo-900 flex items-center mb-4 uppercase tracking-wider">
                  <Bot className="h-4 w-4 mr-1.5" /> AI Lead Diagnosis
                </h3>
                
                {loading ? (
                  <div className="animate-pulse space-y-3">
                    <div className="h-4 bg-indigo-200/50 rounded w-3/4"></div>
                    <div className="h-4 bg-indigo-200/50 rounded w-full"></div>
                    <div className="h-4 bg-indigo-200/50 rounded w-5/6"></div>
                  </div>
                ) : error ? (
                  <div className="text-red-700 text-sm font-medium">{error}</div>
                ) : aiData ? (
                  <div className="space-y-5 relative z-10">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Calculated Priority</span>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded ${aiData.ai_priority?.includes('P0') ? 'bg-red-600 text-white' : 'bg-indigo-600 text-white'}`}>
                          {aiData.ai_priority} ({aiData.priority_score})
                        </span>
                      </div>
                      <p className="text-sm text-slate-800 leading-relaxed font-medium">"{aiData.ai_lead_remark}"</p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-indigo-200/60 text-sm">
                      <div>
                        <span className="block text-[10px] font-bold text-indigo-600 uppercase mb-1">Effort Quality</span>
                        <span className="text-slate-800 font-bold">{aiData.effort_quality}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold text-indigo-600 uppercase mb-1">Remarks Quality</span>
                        <span className="text-slate-800 font-bold">{aiData.remarks_quality}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-indigo-800 font-medium">No diagnosis available.</div>
                )}
              </div>

              {/* Status breakdown */}
              <div className="bg-white border text-sm border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
                <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100 pb-2 mb-3">Salesforce Status</h3>
                
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Stage</span>
                  <span className="font-bold text-slate-800 text-right">{lead.Stage_PRE__c || lead.Onboarding_Status__c || 'N/A'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Payment</span>
                  <span className="font-bold text-slate-800 text-right">{lead.Payment_Status__c || 'N/A'}</span>
                </div>
                {lead.Partial_Paid_Status__c && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Partial Payment</span>
                    <span className="font-bold text-slate-800 text-right">{lead.Partial_Paid_Status__c}</span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">NBFC Status</span>
                  <span className="font-bold text-slate-800 text-right">{lead.NBFC_Status__c || 'N/A'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">KYC Submitted</span>
                  <span className="font-bold text-slate-800 text-right">{lead.KYC_Submitted__c ? 'Yes' : 'No'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">EMI Setup Done</span>
                  <span className="font-bold text-slate-800 text-right">{lead.EMI_Setup_Done_Checkbox_PRE__c ? 'Yes' : 'No'}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-slate-100 mt-2 text-amber-700">
                  <span className="font-bold">Next Follow-up</span>
                  <span className="font-black">{lead.Next_Followup_Date_Time_PRE__c ? new Date(lead.Next_Followup_Date_Time_PRE__c).toLocaleString() : 'Not Set'}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4 shadow-sm">
                <button className="w-full text-left bg-white border border-slate-300 rounded text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors py-2.5 px-4 flex justify-between items-center shadow-sm">
                  Add Remark / Follow-up <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>
                <button className="w-full text-left bg-white border border-red-200 rounded text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors py-2.5 px-4 flex justify-between items-center shadow-sm">
                  Escalate to SM / Manager <AlertCircle className="h-4 w-4 text-red-500" />
                </button>
                <a 
                  href={`${import.meta.env.VITE_SALESFORCE_URL || '#'}/${lead.Id}`}
                  target="_blank" rel="noopener noreferrer"
                  className="w-full inline-block text-center bg-indigo-600 border border-transparent rounded py-2.5 px-4 text-sm font-bold text-white hover:bg-indigo-700 transition shadow-sm mt-2"
                >
                  Open in Salesforce
                </a>
              </div>

            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
