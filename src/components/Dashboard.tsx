import { useState, useEffect } from 'react';
import { fetchApi, getUser, clearToken } from '../lib/api';
import { LogOut, RefreshCw, AlertTriangle, User as UserIcon, Phone, FileText } from 'lucide-react';
import LeadDrawer from './LeadDrawer';

export default function Dashboard({ onLogout }: { onLogout: () => void }) {
  const [user, setUserData] = useState<any>(getUser());
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedLead, setSelectedLead] = useState<any | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchApi('/dashboard/onboarding-priority');
      // Simulated processing to inject local priority scores if sf empty or lacking
      setLeads(res.records || []);
      if (res.warning) setError(res.warning);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleLogout = () => {
    clearToken();
    onLogout();
  };

  return (
    <div className="flex flex-col h-screen w-full bg-slate-50 text-slate-900 font-sans overflow-hidden">
      <header className="flex items-center justify-between flex-shrink-0 px-6 py-3 bg-white border-b border-slate-200">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-xl">P</div>
          <div>
            <h1 className="text-lg font-bold leading-tight text-slate-800">PRE Onboarding AI Priority Dashboard</h1>
            <p className="text-xs font-medium text-emerald-600 uppercase tracking-wider">Staging Environment &bull; Salesforce Connected</p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end">
            <span className="text-xs text-slate-500 uppercase font-semibold">Logged in as</span>
            <span className="text-sm font-bold text-slate-700">{user?.full_name} ({user?.role})</span>
          </div>
          <div className="w-10 h-10 rounded-full bg-slate-200 border-2 border-white shadow-sm flex items-center justify-center text-xs font-bold text-slate-700">
            {user?.full_name?.substring(0,2).toUpperCase() || 'U'}
          </div>
          <div className="flex items-center ml-2 space-x-2">
            <button
              onClick={loadData}
              className="p-1 text-slate-500 hover:text-slate-900 focus:outline-none"
              title="Refresh"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handleLogout}
              className="p-1 text-slate-500 hover:text-red-600 focus:outline-none"
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex-grow flex flex-col overflow-hidden">
        
        {error && (
          <div className="mx-6 mt-4 bg-amber-50 border-l-4 border-amber-400 p-4 flex items-start flex-shrink-0">
            <AlertTriangle className="h-5 w-5 text-amber-500 mr-2 flex-shrink-0" />
            <p className="text-sm text-amber-700">{error}</p>
          </div>
        )}

        {/* Dashboard Stats (KPIs) */}
        <div className="grid grid-cols-2 lg:grid-cols-8 gap-4 px-6 py-4 flex-shrink-0">
          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-center col-span-2 lg:col-span-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase leading-tight mb-1">Active Leads</span>
            <span className="text-xl font-black text-slate-800">{leads.length}</span>
          </div>
          <div className="bg-red-50 p-3 rounded-xl border border-red-100 shadow-sm flex flex-col justify-center">
            <span className="text-[10px] font-bold text-red-600 uppercase leading-tight mb-1">P0 Critical</span>
            <span className="text-xl font-black text-red-700">{leads.filter((l: any) => l.Lead_Priority__c === 'P0').length || 0}</span>
          </div>
          <div className="bg-orange-50 p-3 rounded-xl border border-orange-100 shadow-sm flex flex-col justify-center">
            <span className="text-[10px] font-bold text-orange-600 uppercase leading-tight mb-1">P1 High</span>
            <span className="text-xl font-black text-orange-700">{leads.filter((l: any) => l.Lead_Priority__c === 'P1').length || 0}</span>
          </div>
          <div className="bg-amber-50 p-3 rounded-xl border border-amber-100 shadow-sm flex flex-col justify-center">
            <span className="text-[10px] font-bold text-amber-600 uppercase leading-tight mb-1">Overdue</span>
            <span className="text-xl font-black text-amber-700">{leads.filter((l: any) => l.Next_Followup_Date_Time_PRE__c && new Date(l.Next_Followup_Date_Time_PRE__c) < new Date()).length || 0}</span>
          </div>
          <div className="bg-blue-50 p-3 rounded-xl border border-blue-100 shadow-sm flex flex-col justify-center col-span-2 lg:col-span-1">
            <span className="text-[10px] font-bold text-blue-600 uppercase leading-tight mb-1">EMI Setup Pending</span>
            <span className="text-xl font-black text-blue-700">{leads.filter((l: any) => l.EMI_Setup_Done_Checkbox_PRE__c !== true).length || 0}</span>
          </div>
          <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100 shadow-sm flex flex-col justify-center col-span-2 lg:col-span-1">
            <span className="text-[10px] font-bold text-emerald-600 uppercase leading-tight mb-1">Partial Pmt Pending</span>
            <span className="text-xl font-black text-emerald-700">{leads.filter((l: any) => l.Partial_Paid_Status__c && !['Completed','Closed','No Action Required'].includes(l.Partial_Paid_Status__c)).length || 0}</span>
          </div>
          <div className="bg-purple-50 p-3 rounded-xl border border-purple-100 shadow-sm flex flex-col justify-center col-span-2 lg:col-span-1">
            <span className="text-[10px] font-bold text-purple-600 uppercase leading-tight mb-1">Escalations</span>
            <span className="text-xl font-black text-purple-700">0</span>
          </div>
        </div>

        {/* Filter Bar Placeholder */}
        <div className="px-6 mb-4 flex-shrink-0">
          <div className="bg-white px-4 py-3 rounded-lg border border-slate-200 flex items-center gap-4">
            <div className="relative flex-grow">
              <input type="text" placeholder="Search lead, phone, or owner..." className="w-full pl-3 py-1.5 text-sm border border-slate-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none" />
            </div>
            <select className="text-sm border border-slate-300 rounded px-3 py-1.5 bg-slate-50 text-slate-600 outline-none">
              <option>All Priorities</option>
              <option>P0 Critical</option>
              <option>P1 High</option>
            </select>
            <select className="text-sm border border-slate-300 rounded px-3 py-1.5 bg-slate-50 text-slate-600 outline-none">
              <option>All EMI Setup</option>
              <option>Pending</option>
              <option>Done</option>
            </select>
            <button className="bg-indigo-600 text-white text-sm font-semibold px-4 py-1.5 rounded hover:bg-indigo-700">Apply Filters</button>
            <button className="text-slate-500 text-sm font-semibold px-2">Reset</button>
          </div>
        </div>

        {/* Main Table Container */}
        <div className="flex-grow px-6 pb-6 overflow-hidden flex flex-col">
          <div className="bg-white h-full border border-slate-200 rounded-xl flex flex-col overflow-hidden">
            <div className="overflow-hidden rounded-t-xl border-b border-slate-200 flex-shrink-0">
              <table className="w-full text-left table-fixed">
                <thead>
                  <tr className="bg-slate-50 text-[11px] uppercase font-bold text-slate-500 tracking-wider">
                    <th className="px-4 py-3 w-16">PRI</th>
                    <th className="px-4 py-3 w-48">Student Details</th>
                    <th className="px-4 py-3 w-32">Payment / NBFC</th>
                    <th className="px-4 py-3 w-32">KYC / EMI Stage</th>
                    <th className="px-4 py-3 w-40">Action</th>
                    <th className="px-4 py-3">Next Remarks / Follow-up</th>
                  </tr>
                </thead>
              </table>
            </div>
            <div className="flex-grow overflow-y-auto">
              <table className="w-full text-left table-fixed">
                <tbody className="divide-y divide-slate-100">
                  {leads.length === 0 && !loading && !error && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                        No matching onboarding records found in Salesforce for your role scope.
                      </td>
                    </tr>
                  )}
                  {leads.map((lead: any) => (
                    <tr key={lead.Id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 w-16 align-top">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                          lead.Lead_Priority__c === 'P0' ? 'bg-red-600 text-white' : 
                          lead.Lead_Priority__c === 'P1' ? 'bg-orange-500 text-white' : 
                          lead.Lead_Priority__c === 'P2' ? 'bg-amber-400 text-white' : 'bg-slate-200 text-slate-700'
                        }`}>
                          {lead.Lead_Priority__c || 'N/A'}
                        </span>
                      </td>
                      <td className="px-4 py-3 w-48 align-top">
                        <div className="font-bold text-sm text-slate-800">{lead.Student_PRE__c || lead.Name}</div>
                        <div className="text-[11px] text-slate-500">{lead.PHONE_NUMBER__c || 'No phone'}</div>
                      </td>
                      <td className="px-4 py-3 w-32 align-top">
                        <div className="flex flex-col gap-1 items-start">
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            lead.Payment_Status__c === 'Payment Done' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                          }`}>
                            PAY: {lead.Payment_Status__c ? lead.Payment_Status__c.toUpperCase().substring(0, 4) : 'PEND'}
                          </span>
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            lead.NBFC_Status__c ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'
                          }`}>
                            NBFC: {lead.NBFC_Status__c ? lead.NBFC_Status__c.toUpperCase().substring(0, 8) : 'MISSING'}
                          </span>
                          {lead.Partial_Paid_Status__c && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 mt-1">
                              PARTIAL: {lead.Partial_Paid_Status__c.toUpperCase()}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 w-32 align-top">
                        <div className="flex flex-col gap-1">
                          <span className="text-[11px] text-slate-600 italic mb-1">{lead.Stage_PRE__c || lead.Onboarding_Status__c || 'Initial Stage'}</span>
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded self-start ${
                            lead.KYC_Submitted__c ? 'bg-emerald-100 text-emerald-700' : 'bg-orange-100 text-orange-700'
                          }`}>
                            KYC: {lead.KYC_Submitted__c ? 'DONE' : 'PENDING'}
                          </span>
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded self-start ${
                            lead.EMI_Setup_Done_Checkbox_PRE__c ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                          }`}>
                            EMI: {lead.EMI_Setup_Done_Checkbox_PRE__c ? 'DONE' : 'PENDING'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 w-40 align-top">
                        <button 
                          onClick={() => setSelectedLead(lead)}
                          className="text-[10px] font-bold px-2 py-1.5 rounded bg-indigo-100 text-indigo-700 hover:bg-indigo-200 transition-colors"
                        >
                          AI ANALYZE &rarr;
                        </button>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="text-[12px] leading-snug">
                          <div className="flex gap-1 items-center mb-1">
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                              lead.Next_Followup_Date_Time_PRE__c && new Date(lead.Next_Followup_Date_Time_PRE__c) < new Date() 
                              ? 'bg-red-100 text-red-700' 
                              : 'bg-slate-100 text-slate-600'
                            }`}>
                              NFA: {lead.Next_Followup_Date_Time_PRE__c ? new Date(lead.Next_Followup_Date_Time_PRE__c).toLocaleString() : 'Not Set'}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 truncate max-w-sm mt-1" title={lead.Latest_Remarks__c}>
                            {lead.Latest_Remarks__c || 'No remarks recorded.'}
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Footer Pagination / Status Info */}
            <div className="p-3 border-t border-slate-200 bg-slate-50 rounded-b-xl flex justify-between items-center flex-shrink-0">
              <div className="text-xs text-slate-500 font-medium">
                Showing {leads.length} active records &bull; Last synced: just now
              </div>
            </div>
          </div>
        </div>
      </div>

      {selectedLead && (
        <LeadDrawer lead={selectedLead} onClose={() => setSelectedLead(null)} />
      )}
    </div>
  );
}

