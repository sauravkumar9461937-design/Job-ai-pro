import React, { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  FileText,
  Mic,
  Languages,
  ShieldCheck,
  UserCircle2,
  LogOut,
  X,
  LogIn,
  LayoutDashboard,
} from 'lucide-react';
import {
  auth,
  googleProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from './firebase';
import {
  checkIsAdmin,
  createUserProfile,
  deleteUserResume,
  getUserProfile,
  listAnnouncements,
  listPublicJobs,
  listUserResumes,
  listUserSavedJobs,
  removeJobBookmark,
  saveJobBookmark,
  saveUserResume,
  updateUserEnglishProgress,
  updateUserInterviewCount,
  updateUserProfileFields,
} from './services/firestoreService';
import type {
  ActiveTab,
  AnnouncementRecord,
  JobListing,
  JobPostRecord,
  ResumeData,
  SavedJobRecord,
  TargetCountry,
  UserProfile,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { JobsTab } from './components/JobsTab';
import { ResumeTab } from './components/ResumeTab';
import { InterviewTab } from './components/InterviewTab';
import { EnglishTab } from './components/EnglishTab';
import { GuideTab } from './components/GuideTab';
import { AdminTab } from './components/AdminTab';

const BASE_NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'jobs', label: 'नौकरी खोजें', shortLabel: 'नौकरी', icon: Briefcase },
  { id: 'resume', label: 'रिज्यूमे मेकर', shortLabel: 'रिज्यूमे', icon: FileText },
  { id: 'interview', label: 'AI इंटरव्यू', shortLabel: 'इंटरव्यू', icon: Mic },
  { id: 'english', label: 'इंग्लिश सीखें', shortLabel: 'इंग्लिश', icon: Languages },
  { id: 'guide', label: 'गार्ड व ड्राइवर', shortLabel: 'गाइड', icon: ShieldCheck },
];

function MainApp() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [isGuest, setIsGuest] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [savedResumes, setSavedResumes] = useState<ResumeData[]>([]);
  const [savedJobs, setSavedJobs] = useState<SavedJobRecord[]>([]);
  const [liveJobs, setLiveJobs] = useState<JobPostRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('jobs');
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [editSaving, setEditSaving] = useState(false);

  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editCountry, setEditCountry] = useState<TargetCountry>('Both');
  const [editRole, setEditRole] = useState('Security Guard');

  const refreshPublicData = useCallback(async () => {
    try {
      const [jobsList, annList] = await Promise.all([listPublicJobs(), listAnnouncements()]);
      setLiveJobs(jobsList);
      setAnnouncements(annList);
    } catch {
      // Fallback gracefully to curated jobs if public collections aren't populated yet
    }
  }, []);

  useEffect(() => {
    void refreshPublicData();
  }, [refreshPublicData]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        setIsGuest(false);
        try {
          const [existing, adminStatus] = await Promise.all([
            getUserProfile(user.uid),
            checkIsAdmin(user.uid, user.email),
          ]);
          setIsAdmin(adminStatus);

          if (existing) {
            setProfile(existing);
            setNeedsOnboarding(false);
            const [resumes, jobs] = await Promise.all([
              listUserResumes(user.uid),
              listUserSavedJobs(user.uid),
            ]);
            setSavedResumes(resumes);
            setSavedJobs(jobs);
          } else {
            setProfile(null);
            setNeedsOnboarding(true);
          }
        } catch (err) {
          console.error('Error loading user data:', err);
          setAuthError('प्रोफ़ाइल लोड करने में समस्या आई। कृपया पुनः प्रयास करें।');
        }
      } else {
        setIsAdmin(false);
        setNeedsOnboarding(false);
        const guestRaw = sessionStorage.getItem('job_ai_pro_guest');
        if (guestRaw) {
          try {
            const parsed = JSON.parse(guestRaw) as UserProfile;
            setProfile(parsed);
            setIsGuest(true);
          } catch {
            setProfile(null);
          }
        } else {
          setProfile(null);
        }
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const handleGoogleLogin = async () => {
    setAuthLoading(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
      sessionStorage.removeItem('job_ai_pro_guest');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('लॉगिन विंडो बंद कर दी गई। कृपया दोबारा प्रयास करें।');
      } else {
        setAuthError('Google लॉगिन में समस्या आई। आप चाहें तो नीचे "Quick Start" से भी शुरू कर सकते हैं।');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCompleteOnboarding = async (newProfile: Omit<UserProfile, 'createdAt' | 'updatedAt'>) => {
    await createUserProfile(newProfile);
    const loaded = await getUserProfile(newProfile.uid);
    setProfile(
      loaded || {
        ...newProfile,
      }
    );
    setNeedsOnboarding(false);
    setSavedResumes([]);
    setSavedJobs([]);
  };

  const handleGuestContinue = (draft: {
    fullName: string;
    phone: string;
    city: string;
    targetCountry: TargetCountry;
    preferredRole: string;
  }) => {
    const guestProfile: UserProfile = {
      uid: 'guest_local',
      fullName: draft.fullName,
      phone: draft.phone,
      email: '',
      city: draft.city,
      targetCountry: draft.targetCountry,
      preferredRole: draft.preferredRole,
      englishScore: 0,
      completedLessons: [],
      interviewsPracticed: 0,
    };
    sessionStorage.setItem('job_ai_pro_guest', JSON.stringify(guestProfile));
    setProfile(guestProfile);
    setIsGuest(true);
  };

  const handleLogout = async () => {
    setShowProfileModal(false);
    sessionStorage.removeItem('job_ai_pro_guest');
    setIsGuest(false);
    setIsAdmin(false);
    setProfile(null);
    setSavedResumes([]);
    setSavedJobs([]);
    setActiveTab('jobs');
    if (firebaseUser) {
      await signOut(auth);
    }
  };

  const handleSaveResume = async (resume: ResumeData, isExisting: boolean) => {
    if (firebaseUser && !isGuest) {
      await saveUserResume(firebaseUser.uid, resume, isExisting);
      const updated = await listUserResumes(firebaseUser.uid);
      setSavedResumes(updated);
    } else {
      setSavedResumes((prev) => {
        const exists = prev.some((r) => r.id === resume.id);
        return exists ? prev.map((r) => (r.id === resume.id ? resume : r)) : [resume, ...prev];
      });
    }
  };

  const handleDeleteResume = async (resumeId: string) => {
    if (firebaseUser && !isGuest) {
      await deleteUserResume(firebaseUser.uid, resumeId);
      setSavedResumes((prev) => prev.filter((r) => r.id !== resumeId));
    } else {
      setSavedResumes((prev) => prev.filter((r) => r.id !== resumeId));
    }
  };

  const handleToggleSaveJob = async (job: JobListing) => {
    const isSaved = savedJobs.some((j) => j.jobId === job.id);
    if (firebaseUser && !isGuest) {
      if (isSaved) {
        await removeJobBookmark(firebaseUser.uid, job.id);
        setSavedJobs((prev) => prev.filter((j) => j.jobId !== job.id));
      } else {
        await saveJobBookmark(firebaseUser.uid, job);
        const updated = await listUserSavedJobs(firebaseUser.uid);
        setSavedJobs(updated);
      }
    } else {
      if (isSaved) {
        setSavedJobs((prev) => prev.filter((j) => j.jobId !== job.id));
      } else {
        setSavedJobs((prev) => [
          {
            uid: 'guest_local',
            jobId: job.id,
            title: job.title,
            company: job.company,
            location: job.location,
            country: job.country,
            salary: job.salary,
            category: job.category,
          },
          ...prev,
        ]);
      }
    }
  };

  const handleCompleteLesson = async (lessonId: string) => {
    if (!profile || profile.completedLessons.includes(lessonId)) return;
    const nextLessons = [...profile.completedLessons, lessonId].slice(0, 50);
    const nextScore = profile.englishScore + 10;
    const updatedProfile = { ...profile, completedLessons: nextLessons, englishScore: nextScore };
    setProfile(updatedProfile);

    if (firebaseUser && !isGuest) {
      await updateUserEnglishProgress(firebaseUser.uid, nextScore, nextLessons);
    } else {
      sessionStorage.setItem('job_ai_pro_guest', JSON.stringify(updatedProfile));
    }
  };

  const handleInterviewTurnComplete = async () => {
    if (!profile) return;
    const nextCount = profile.interviewsPracticed + 1;
    const updatedProfile = { ...profile, interviewsPracticed: nextCount };
    setProfile(updatedProfile);

    if (firebaseUser && !isGuest) {
      await updateUserInterviewCount(firebaseUser.uid, nextCount);
    } else {
      sessionStorage.setItem('job_ai_pro_guest', JSON.stringify(updatedProfile));
    }
  };

  const openProfileModal = () => {
    if (!profile) return;
    setEditName(profile.fullName);
    setEditPhone(profile.phone);
    setEditCity(profile.city);
    setEditCountry(profile.targetCountry);
    setEditRole(profile.preferredRole);
    setShowProfileModal(true);
  };

  const handleSaveProfileModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !editName.trim()) return;
    setEditSaving(true);
    try {
      const fields = {
        fullName: editName.trim(),
        phone: editPhone.trim(),
        email: profile.email,
        city: editCity.trim(),
        targetCountry: editCountry,
        preferredRole: editRole,
      };
      if (firebaseUser && !isGuest) {
        await updateUserProfileFields(firebaseUser.uid, fields);
      }
      const nextProfile = { ...profile, ...fields };
      setProfile(nextProfile);
      if (isGuest) {
        sessionStorage.setItem('job_ai_pro_guest', JSON.stringify(nextProfile));
      }
      setShowProfileModal(false);
    } finally {
      setEditSaving(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="text-xl font-extrabold text-slate-900">Job AI Pro</p>
          <p className="text-sm text-slate-600">लोड हो रहा है...</p>
        </div>
      </div>
    );
  }

  if (!profile || needsOnboarding) {
    return (
      <LoginScreen
        onGoogleLogin={handleGoogleLogin}
        onGuestContinue={handleGuestContinue}
        authLoading={authLoading}
        authError={authError}
        needsOnboarding={needsOnboarding}
        initialUser={
          firebaseUser
            ? {
                uid: firebaseUser.uid,
                displayName: firebaseUser.displayName || '',
                email: firebaseUser.email || '',
              }
            : null
        }
        onCompleteOnboarding={handleCompleteOnboarding}
      />
    );
  }

  const desktopNavItems = isAdmin
    ? [
        ...BASE_NAV_ITEMS,
        { id: 'admin' as ActiveTab, label: 'एडमिन', shortLabel: 'एडमिन', icon: LayoutDashboard },
      ]
    : BASE_NAV_ITEMS;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pb-24 md:pb-10">
      {/* Top Bar Contract: Brand wordmark — nav links — 1 primary action */}
      <header className="sticky top-0 z-30 h-12 md:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 md:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('jobs')}
            className="text-base md:text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Job AI Pro
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
            {desktopNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'border-blue-700 text-blue-700'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab(activeTab === 'admin' ? 'jobs' : 'admin')}
                className={`md:hidden min-h-[36px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1 whitespace-nowrap ${
                  activeTab === 'admin'
                    ? 'bg-blue-700 text-white'
                    : 'bg-blue-50 text-blue-800 border border-blue-200'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Admin</span>
              </button>
            )}
            <button
              type="button"
              onClick={openProfileModal}
              className="min-h-[40px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 max-w-[140px] sm:max-w-[170px]"
            >
              <UserCircle2 className="w-4 h-4 text-blue-700 shrink-0" />
              <span className="truncate">{profile.fullName}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-7">
        {isGuest && (
          <div className="mb-5 bg-white border border-blue-200 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-slate-700">
              आप अभी <span className="font-bold">Guest Mode</span> में हैं। अपने रिज्यूमे और प्रोग्रेस को क्लाउड में सुरक्षित रखने के लिए Google लॉगिन करें।
            </p>
            <button
              type="button"
              onClick={() => void handleGoogleLogin()}
              className="min-h-[40px] px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Google लॉगिन</span>
            </button>
          </div>
        )}

        {activeTab === 'jobs' && (
          <JobsTab
            defaultCountry={profile.targetCountry}
            liveJobs={liveJobs}
            announcements={announcements}
            savedJobs={savedJobs}
            onToggleSaveJob={handleToggleSaveJob}
            isAuthenticated={Boolean(firebaseUser && !isGuest)}
          />
        )}

        {activeTab === 'resume' && (
          <ResumeTab
            profile={profile}
            savedResumes={savedResumes}
            onSaveResume={handleSaveResume}
            onDeleteResume={handleDeleteResume}
            isAuthenticated={Boolean(firebaseUser && !isGuest)}
          />
        )}

        {activeTab === 'interview' && (
          <InterviewTab
            defaultRole={profile.preferredRole}
            defaultCountry={profile.targetCountry}
            interviewsPracticed={profile.interviewsPracticed}
            onInterviewTurnComplete={handleInterviewTurnComplete}
          />
        )}

        {activeTab === 'english' && (
          <EnglishTab
            englishScore={profile.englishScore}
            completedLessons={profile.completedLessons}
            onCompleteLesson={handleCompleteLesson}
          />
        )}

        {activeTab === 'guide' && <GuideTab />}

        {activeTab === 'admin' && isAdmin && firebaseUser && (
          <AdminTab
            adminUid={firebaseUser.uid}
            adminEmail={firebaseUser.email || ''}
            liveJobs={liveJobs}
            announcements={announcements}
            onRefreshPublicData={refreshPublicData}
          />
        )}
      </main>

      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {BASE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-blue-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {showProfileModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowProfileModal(false)}
        >
          <div
            className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto sm:hidden" />
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">आपकी प्रोफ़ाइल</h2>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('admin');
                  setShowProfileModal(false);
                }}
                className="w-full min-h-[44px] px-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-blue-100"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Admin Dashboard खोलें</span>
              </button>
            )}

            <form onSubmit={handleSaveProfileModal} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">पूरा नाम</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">मोबाइल नंबर</label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">शहर</label>
                  <input
                    type="text"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">लक्ष्य देश</label>
                  <select
                    value={editCountry}
                    onChange={(e) => setEditCountry(e.target.value as TargetCountry)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                  >
                    <option value="Both">भारत और दुबई</option>
                    <option value="India">भारत</option>
                    <option value="Dubai">दुबई (UAE)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">पसंदीदा काम</label>
                  <input
                    type="text"
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={editSaving}
                className="w-full min-h-[46px] rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800"
              >
                {editSaving ? 'सेव हो रहा है...' : 'प्रोफ़ाइल अपडेट करें'}
              </button>
            </form>

            <div className="pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="w-full min-h-[46px] rounded-xl border border-red-200 text-red-700 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-red-50"
              >
                <LogOut className="w-4 h-4" />
                <span>लॉग आउट करें (Sign Out)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
import { LoginScreen } from "./components/LoginScreen";
import { JobsTab } from "./components/JobsTab";
