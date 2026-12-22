import { lazy, Suspense, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';

const VocabSection = lazy(() =>
  import('./components/VocabSection').then((m) => ({ default: m.VocabSection }))
);
const IpaSection = lazy(() =>
  import('./components/IpaSection').then((m) => ({ default: m.IpaSection }))
);
const GrammarSection = lazy(() =>
  import('./components/GrammarSection').then((m) => ({ default: m.GrammarSection }))
);
const ToeicSection = lazy(() =>
  import('./components/toeic/ToeicSection').then((m) => ({ default: m.ToeicSection }))
);
const CommunicationSection = lazy(() =>
  import('./components/comm/CommunicationSection').then((m) => ({
    default: m.CommunicationSection,
  }))
);
const SettingsSection = lazy(() =>
  import('./components/SettingsSection').then((m) => ({ default: m.SettingsSection }))
);

function SectionLoadingFallback() {
  return (
    <div className="min-h-[280px] flex flex-col items-center justify-center gap-2.5 text-slate-500 dark:text-slate-400">
      <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
      <span className="text-xs font-semibold">Đang tải phân hệ học tập...</span>
    </div>
  );
}

function AppContent() {
  const { activeTab, setActiveTab } = useApp();
  const [vocabTargetTab, setVocabTargetTab] = useState<
    'library' | 'topics' | 'review' | 'add' | 'bulk' | undefined
  >(undefined);

  const openVocabTab = (sub: 'review' | 'add') => {
    setVocabTargetTab(sub);
    setActiveTab('vocab');
  };

  return (
    <Layout>
      {activeTab === 'dashboard' && (
        <Dashboard
          onQuickReview={() => openVocabTab('review')}
          onQuickAddVocab={() => openVocabTab('add')}
        />
      )}
      <Suspense fallback={<SectionLoadingFallback />}>
        {activeTab === 'vocab' && (
          <VocabSection
            initialSubTab={vocabTargetTab}
            onSubTabConsumed={() => setVocabTargetTab(undefined)}
          />
        )}
        {activeTab === 'ipa' && <IpaSection />}
        {activeTab === 'grammar' && <GrammarSection />}
        {activeTab === 'toeic' && <ToeicSection />}
        {activeTab === 'speaking' && <CommunicationSection />}
        {activeTab === 'settings' && <SettingsSection />}
      </Suspense>
    </Layout>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
