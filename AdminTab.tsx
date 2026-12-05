import React, { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  Users,
  Briefcase,
  Megaphone,
  ShieldCheck,
  RefreshCw,
  Check,
  X,
  Database,
} from 'lucide-react';
import { CURATED_JOBS } from '../data/jobsData';
import {
  addAdminUser,
  deleteAnnouncement,
  deleteJobPost,
  listAdminUsers,
  listAllUsersForAdmin,
  removeAdminUser,
  saveAnnouncement,
  saveJobPost,
  SUPER_ADMIN_EMAIL,
} from '../services/firestoreService';
import type {
  AdminUserRecord,
  AnnouncementRecord,
  JobCategory,
  JobPostRecord,
  UserProfile,
} from '../types';

interface AdminTabProps {
  adminUid: string;
  adminEmail: string;
  liveJobs: JobPostRecord[];
  announcements: AnnouncementRecord[];
  onRefreshPublicData: () => Promise<void>;
}

const JOB_CATEGORIES: JobCategory[] = [
  'Security Guard',
  'Driver',
  'Delivery & Warehouse',
  'Hotel & Hospitality',
  'Technician',
  'Office',
];

export const AdminTab: React.FC<AdminTabProps> = ({
  adminUid,
  adminEmail,
  liveJobs,
  announcements,
  onRefreshPublicData,
}) => {
  const [subTab, setSubTab] = useState<'jobs' | 'announcements' | 'users'>('jobs');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [userSearch, setUserSearch] = useState('');

  // Job Form State
  const [showJobForm, setShowJobForm] = useState(false);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [jobTitle, setJobTitle] = useState('');
  const [jobTitleHindi, setJobTitleHindi] = useState('');
  const [jobCompany, setJobCompany] = useState('');
  const [jobLocation, setJobLocation] = useState('');
  const [jobCountry, setJobCountry] = useState<'India' | 'Dubai'>('Dubai');
  const [jobSalary, setJobSalary] = useState('');
  const [jobCategory, setJobCategory] = useState<JobCategory>('Security Guard');
  const [jobShift, setJobShift] = useState('');
  const [jobReqsText, setJobReqsText] = useState('');
  const [jobApplySteps, setJobApplySteps] = useState('');
  const [jobPortalName, setJobPortalName] = useState('Naukrigulf / Indeed');
  const [jobPortalUrl, setJobPortalUrl] = useState('https://www.naukrigulf.com');
  const [jobActive, setJobActive] = useState(true);
  const [savingJob, setSavingJob] = useState(false);
  const [seedingJobs, setSeedingJobs] = useState(false);

  // Announcement Form State
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annType, setAnnType] = useState<'info' | 'alert' | 'hiring'>('hiring');
  const [savingAnn, setSavingAnn] = useState(false);

  // Add Admin Form State
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');

  const loadAdminCollections = async () => {
    setLoadingAdminData(true);
    setErrorMsg('');
    try {
      const [uList, aList] = await Promise.all([listAllUsersForAdmin(), listAdminUsers()]);
      setUsers(uList);
      setAdminUsers(aList);
    } catch {
      setErrorMsg('एडमिन डेटा लोड करने में समस्या आई। कृपया नियम और लॉगिन जांचें।');
    } finally {
      setLoadingAdminData(false);
    }
  };

  useEffect(() => {
    void loadAdminCollections();
  }, []);

  const resetJobForm = () => {
    setEditingJobId(null);
    setJobTitle('');
    setJobTitleHindi('');
    setJobCompany('');
    setJobLocation('');
    setJobCountry('Dubai');
    setJobSalary('');
    setJobCategory('Security Guard');
    setJobShift('');
    setJobReqsText('');
    setJobApplySteps('');
    setJobPortalName('Naukrigulf / Indeed');
    setJobPortalUrl('https://www.naukrigulf.com');
    setJobActive(true);
  };

  const openEditJob = (job: JobPostRecord) => {
    setEditingJobId(job.jobId);
    setJobTitle(job.title);
    setJobTitleHindi(job.titleHindi);
    setJobCompany(job.company);
    setJobLocation(job.location);
    setJobCountry(job.country);
    setJobSalary(job.salary);
    setJobCategory(job.category);
    setJobShift(job.shiftAndBenefits);
    setJobReqsText((job.requirementsHindi || []).join('\n'));
    setJobApplySteps(job.applyStepsHindi);
    setJobPortalName(job.portalName);
    setJobPortalUrl(job.portalUrl);
    setJobActive(job.isActive);
    setShowJobForm(true);
  };

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle.trim() || !jobTitleHindi.trim() || !jobCompany.trim() || !jobSalary.trim()) {
      setErrorMsg('कृपया नौकरी का शीर्षक, हिंदी नाम, कंपनी और सैलरी भरें।');
      return;
    }
    setSavingJob(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const id = editingJobId || `job_${Date.now()}`;
      const reqs = jobReqsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10);

      await saveJobPost(
        adminUid,
        {
          id,
          jobId: id,
          title: jobTitle.trim(),
          titleHindi: jobTitleHindi.trim(),
          company: jobCompany.trim(),
          location: jobLocation.trim() || jobCountry,
          country: jobCountry,
          salary: jobSalary.trim(),
          category: jobCategory,
          shiftAndBenefits: jobShift.trim() || 'Full time shift',
          requirementsHindi: reqs.length > 0 ? reqs : ['10वीं पास और वैध पहचान पत्र'],
          applyStepsHindi: jobApplySteps.trim() || 'कंपनी की आधिकारिक वेबसाइट से सीधे आवेदन करें।',
          portalName: jobPortalName.trim() || 'Official Portal',
          portalUrl: jobPortalUrl.trim() || 'https://www.naukri.com',
          isActive: jobActive,
        },
        Boolean(editingJobId)
      );

      await onRefreshPublicData();
      setStatusMsg(editingJobId ? 'नौकरी अपडेट हो गई!' : 'नई नौकरी लाइव पब्लिश हो गई!');
      setShowJobForm(false);
      resetJobForm();
    } catch {
      setErrorMsg('नौकरी सेव करने में समस्या आई।');
    } finally {
      setSavingJob(false);
    }
  };

  const handleToggleJobActive = async (job: JobPostRecord) => {
    try {
      await saveJobPost(
        adminUid,
        {
          ...job,
          isActive: !job.isActive,
        },
        true
      );
      await onRefreshPublicData();
    } catch {
      setErrorMsg('स्टेटस बदलने में समस्या आई।');
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    try {
      await deleteJobPost(jobId);
      await onRefreshPublicData();
      setStatusMsg('नौकरी हटा दी गई।');
    } catch {
      setErrorMsg('नौकरी हटाने में समस्या आई।');
    }
  };

  const handleSeedDefaultJobs = async () => {
    setSeedingJobs(true);
    setErrorMsg('');
    try {
      for (const job of CURATED_JOBS.slice(0, 9)) {
        await saveJobPost(
          adminUid,
          {
            ...job,
            jobId: job.id,
            isActive: true,
          },
          false
        );
      }
      await onRefreshPublicData();
      setStatusMsg('भारत और दुबई की डिफ़ॉल्ट नौकरियाँ डेटाबेस में जुड़ गईं!');
    } catch {
      setErrorMsg('डिफ़ॉल्ट नौकरियाँ जोड़ने में समस्या आई।');
    } finally {
      setSeedingJobs(false);
    }
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMessage.trim()) return;
    setSavingAnn(true);
    setErrorMsg('');
    try {
      const id = `ann_${Date.now()}`;
      await saveAnnouncement(
        adminUid,
        {
          id,
          title: annTitle.trim(),
          message: annMessage.trim(),
          type: annType,
          isActive: true,
        },
        false
      );
      await onRefreshPublicData();
      setAnnTitle('');
      setAnnMessage('');
      setStatusMsg('नई सूचना (Announcement) ऐप में लाइव हो गई!');
    } catch {
      setErrorMsg('सूचना सेव करने में समस्या आई।');
    } finally {
      setSavingAnn(false);
    }
  };

  const handleToggleAnnActive = async (ann: AnnouncementRecord) => {
    try {
      await saveAnnouncement(adminUid, { ...ann, isActive: !ann.isActive }, true);
      await onRefreshPublicData();
    } catch {
      setErrorMsg('सूचना अपडेट करने में समस्या आई।');
    }
  };

  const handleDeleteAnn = async (id: string) => {
    try {
      await deleteAnnouncement(id);
      await onRefreshPublicData();
      setStatusMsg('सूचना हटा दी गई।');
    } catch {
      setErrorMsg('सूचना हटाने में समस्या आई।');
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
    try {
      await addAdminUser(adminUid, newAdminUid.trim(), newAdminEmail.trim());
      setNewAdminUid('');
      setNewAdminEmail('');
      await loadAdminCollections();
      setStatusMsg('नया एडमिन सफलतापूर्वक जोड़ा गया!');
    } catch {
      setErrorMsg('एडमिन जोड़ने में समस्या आई। कृपया सही UID जांचें।');
    }
  };

  const handleRemoveAdmin = async (uid: string) => {
    try {
      await removeAdminUser(uid);
      await loadAdminCollections();
      setStatusMsg('एडमिन हटा दिया गया।');
    } catch {
      setErrorMsg('एडमिन हटाने में समस्या आई।');
    }
  };

  const totalPractice = users.reduce(
    (sum, u) => sum + (u.interviewsPracticed || 0) + (u.completedLessons?.length || 0),
    0
  );

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.fullName || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.city || '').toLowerCase().includes(q) ||
      (u.preferredRole || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Admin Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-blue-700">Admin Management Console</p>
          <h1 className="text-xl font-bold text-slate-900">Job AI Pro एडमिन डैशबोर्ड</h1>
          <p className="text-xs text-slate-600 mt-0.5">लॉगिन: {adminEmail}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            void loadAdminCollections();
            void onRefreshPublicData();
          }}
          className="min-h-[42px] px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 hover:bg-slate-50 whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${loadingAdminData ? 'animate-spin' : ''}`} />
          <span>डेटा रिफ्रेश करें</span>
        </button>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">रजिस्टर्ड यूज़र्स</p>
          <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">{users.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">लाइव नौकरियाँ (DB)</p>
          <p className="text-2xl font-extrabold text-blue-700 tabular-nums mt-1">
            {liveJobs.filter((j) => j.isActive).length}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">सक्रिय सूचनाएँ</p>
          <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
            {announcements.filter((a) => a.isActive).length}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">कुल अभ्यास गतिविधि</p>
          <p className="text-2xl font-extrabold text-emerald-700 tabular-nums mt-1">{totalPractice}</p>
        </div>
      </div>

      {statusMsg && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-sm text-emerald-900">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 rounded-xl">
        <button
          type="button"
          onClick={() => setSubTab('jobs')}
          className={`min-h-[42px] px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap ${
            subTab === 'jobs' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          <Briefcase className="w-4 h-4 shrink-0" />
          <span>नौकरियाँ ({liveJobs.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('announcements')}
          className={`min-h-[42px] px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap ${
            subTab === 'announcements' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          <Megaphone className="w-4 h-4 shrink-0" />
          <span>सूचना ({announcements.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('users')}
          className={`min-h-[42px] px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap ${
            subTab === 'users' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          <Users className="w-4 h-4 shrink-0" />
          <span>यूज़र्स ({users.length})</span>
        </button>
      </div>

      {/* 1. MANAGE JOBS */}
      {subTab === 'jobs' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                resetJobForm();
                setShowJobForm((p) => !p);
              }}
              className="min-h-[44px] px-4 rounded-xl bg-blue-700 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 hover:bg-blue-800"
            >
              <Plus className="w-4 h-4" />
              <span>{showJobForm ? 'फॉर्म बंद करें' : 'नई नौकरी जोड़ें'}</span>
            </button>

            {liveJobs.length === 0 && (
              <button
                type="button"
                onClick={() => void handleSeedDefaultJobs()}
                disabled={seedingJobs}
                className="min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs sm:text-sm font-semibold flex items-center gap-1.5 hover:bg-slate-50"
              >
                <Database className="w-4 h-4 text-blue-700" />
                <span>{seedingJobs ? 'जुड़ रही हैं...' : 'डिफ़ॉल्ट 9 नौकरियाँ डेटाबेस में जोड़ें'}</span>
              </button>
            )}
          </div>

          {showJobForm && (
            <form
              onSubmit={handleSaveJob}
              className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  {editingJobId ? 'नौकरी एडिट करें' : 'नई नौकरी पब्लिश करें'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setShowJobForm(false);
                    resetJobForm();
                  }}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">हिंदी शीर्षक *</label>
                  <input
                    type="text"
                    value={jobTitleHindi}
                    onChange={(e) => setJobTitleHindi(e.target.value)}
                    placeholder="जैसे: सिक्योरिटी गार्ड — दुबई मॉल"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">English Title *</label>
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. SIRA Security Guard"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">कंपनी का नाम *</label>
                  <input
                    type="text"
                    value={jobCompany}
                    onChange={(e) => setJobCompany(e.target.value)}
                    placeholder="e.g. Transguard Group"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">शहर / लोकेशन *</label>
                  <input
                    type="text"
                    value={jobLocation}
                    onChange={(e) => setJobLocation(e.target.value)}
                    placeholder="e.g. Business Bay, Dubai / Noida"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">देश *</label>
                  <select
                    value={jobCountry}
                    onChange={(e) => setJobCountry(e.target.value as 'India' | 'Dubai')}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                  >
                    <option value="Dubai">दुबई (Dubai)</option>
                    <option value="India">भारत (India)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">कैटेगरी *</label>
                  <select
                    value={jobCategory}
                    onChange={(e) => setJobCategory(e.target.value as JobCategory)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                  >
                    {JOB_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">सैलरी *</label>
                  <input
                    type="text"
                    value={jobSalary}
                    onChange={(e) => setJobSalary(e.target.value)}
                    placeholder="AED 2,400 – 2,900 / माह"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">शिफ्ट व सुविधाएँ</label>
                  <input
                    type="text"
                    value={jobShift}
                    onChange={(e) => setJobShift(e.target.value)}
                    placeholder="12 घंटे ड्यूटी · रहना व मेडिकल फ्री"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">आवेदन पोर्टल नाम</label>
                  <input
                    type="text"
                    value={jobPortalName}
                    onChange={(e) => setJobPortalName(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">पोर्टल लिंक (URL)</label>
                  <input
                    type="url"
                    value={jobPortalUrl}
                    onChange={(e) => setJobPortalUrl(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  जरूरी योग्यताएँ (हर लाइन में एक पॉइंट लिखें)
                </label>
                <textarea
                  rows={3}
                  value={jobReqsText}
                  onChange={(e) => setJobReqsText(e.target.value)}
                  placeholder="10वीं पास और वैध पासपोर्ट&#10;बेसिक इंग्लिश की समझ"
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">आवेदन का तरीका (हिंदी में)</label>
                <textarea
                  rows={2}
                  value={jobApplySteps}
                  onChange={(e) => setJobApplySteps(e.target.value)}
                  placeholder="कंपनी की वेबसाइट या नजदीकी सेंटर पर वॉक-इन इंटरव्यू के लिए जाएँ।"
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={jobActive}
                  onChange={(e) => setJobActive(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-700"
                />
                <span>ऐप में तुरंत लाइव दिखाएँ (Active)</span>
              </label>

              <div className="flex gap-2.5">
                <button
                  type="submit"
                  disabled={savingJob}
                  className="min-h-[46px] px-5 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60"
                >
                  {savingJob ? 'सेव हो रहा है...' : editingJobId ? 'अपडेट सेव करें' : 'नौकरी पब्लिश करें'}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {liveJobs.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-sm text-slate-600">
                अभी डेटाबेस में कोई कस्टम नौकरी नहीं है (यूज़र्स को डिफ़ॉल्ट नौकरियाँ दिख रही हैं)। ऊपर दिए बटन से आप डिफ़ॉल्ट नौकरियाँ इम्पोर्ट कर सकते हैं या नई नौकरी जोड़ सकते हैं।
              </div>
            ) : (
              liveJobs.map((job) => (
                <div
                  key={job.jobId}
                  className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs text-slate-500">
                      {job.country} · {job.category} · {job.isActive ? 'सक्रिय (Live)' : 'छिपी हुई (Hidden)'}
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 truncate">{job.titleHindi}</h3>
                    <p className="text-xs text-slate-600 truncate">
                      {job.company} · {job.salary}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleToggleJobActive(job)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold border ${
                        job.isActive
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-slate-100 border-slate-200 text-slate-600'
                      }`}
                    >
                      {job.isActive ? 'लाइव है' : 'चालू करें'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditJob(job)}
                      className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 text-slate-700 flex items-center justify-center hover:bg-slate-50"
                      aria-label="एडिट करें"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteJob(job.jobId)}
                      className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 text-red-600 flex items-center justify-center hover:bg-red-50"
                      aria-label="हटाएँ"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 2. ANNOUNCEMENTS */}
      {subTab === 'announcements' && (
        <div className="space-y-4">
          <form
            onSubmit={handleSaveAnnouncement}
            className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3.5"
          >
            <h2 className="text-base font-bold text-slate-900">नई सूचना या भर्ती अलर्ट पब्लिश करें</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="शीर्षक (जैसे: दुबई SIRA वॉक-इन इंटरव्यू)"
                className="sm:col-span-2 min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
              />
              <select
                value={annType}
                onChange={(e) => setAnnType(e.target.value as 'info' | 'alert' | 'hiring')}
                className="min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
              >
                <option value="hiring">भर्ती सूचना (Hiring)</option>
                <option value="alert">सावधानी अलर्ट (Alert)</option>
                <option value="info">सामान्य जानकारी (Info)</option>
              </select>
            </div>
            <textarea
              rows={2}
              value={annMessage}
              onChange={(e) => setAnnMessage(e.target.value)}
              placeholder="पूरी जानकारी लिखें जो सभी यूज़र्स को दिखेगी..."
              className="w-full p-3 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              disabled={savingAnn || !annTitle.trim() || !annMessage.trim()}
              className="min-h-[44px] px-5 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-50"
            >
              {savingAnn ? 'पब्लिश हो रहा है...' : 'सूचना पब्लिश करें'}
            </button>
          </form>

          <div className="space-y-3">
            {announcements.map((ann) => (
              <div
                key={ann.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-blue-700">
                    {ann.type} · {ann.isActive ? 'सक्रिय' : 'बंद'}
                  </p>
                  <h3 className="text-sm font-bold text-slate-900">{ann.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{ann.message}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleToggleAnnActive(ann)}
                    className="min-h-[38px] px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {ann.isActive ? 'बंद करें' : 'चालू करें'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteAnn(ann.id)}
                    className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 text-red-600 flex items-center justify-center hover:bg-red-50"
                    aria-label="हटाएँ"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. USERS & ADMINS */}
      {subTab === 'users' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900">रजिस्टर्ड यूज़र्स ({users.length})</h2>
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="नाम, ईमेल, शहर या काम खोजें..."
                className="w-full sm:w-64 min-h-[40px] px-3 rounded-xl border border-slate-300 text-xs sm:text-sm"
              />
            </div>

            <div className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">कोई यूज़र नहीं मिला।</p>
              ) : (
                filteredUsers.map((u) => (
                  <div key={u.uid} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{u.fullName}</p>
                      <p className="text-xs text-slate-600 truncate">
                        {u.email || u.phone || u.uid} · {u.city || 'India'} · {u.preferredRole} ({u.targetCountry})
                      </p>
                    </div>
                    <div className="text-xs font-medium text-slate-700 tabular-nums shrink-0">
                      English: {u.englishScore} pts · Interviews: {u.interviewsPracticed}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Admin Access Control */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-700" />
              <h2 className="text-base font-bold text-slate-900">एडमिन टीम प्रबंधन</h2>
            </div>

            <div className="bg-slate-50 rounded-xl p-3 flex items-center justify-between text-xs sm:text-sm">
              <span className="font-semibold text-slate-900">{SUPER_ADMIN_EMAIL}</span>
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <Check className="w-4 h-4" /> Super Admin
              </span>
            </div>

            <form onSubmit={handleAddAdmin} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={newAdminUid}
                onChange={(e) => setNewAdminUid(e.target.value)}
                placeholder="Firebase User UID"
                className="min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs sm:text-sm"
              />
              <input
                type="email"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="Admin Email"
                className="min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs sm:text-sm"
              />
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                एडमिन जोड़ें
              </button>
            </form>

            {adminUsers.length > 0 && (
              <div className="divide-y divide-slate-100">
                {adminUsers.map((a) => (
                  <div key={a.uid} className="py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm">
                    <div>
                      <p className="font-semibold text-slate-900">{a.email}</p>
                      <p className="text-xs text-slate-500 font-mono">{a.uid}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRemoveAdmin(a.uid)}
                      className="min-h-[36px] px-3 rounded-lg border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50"
                    >
                      हटाएँ
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
