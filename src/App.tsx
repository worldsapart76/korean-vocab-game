import { Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './pages/HomePage';
import SetupPage from './pages/SetupPage';
import GamePage from './pages/GamePage';
import ResultsPage from './pages/ResultsPage';
import ScoresPage from './pages/ScoresPage';
import SettingsPage from './pages/SettingsPage';
import ManageVocabPage from './pages/ManageVocabPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/games/vocab/setup" element={<SetupPage />} />
      <Route path="/games/vocab/play" element={<GamePage />} />
      <Route path="/games/vocab/results" element={<ResultsPage />} />
      <Route path="/scores" element={<ScoresPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/manage" element={<ManageVocabPage />} />
      {/* Redirect unknown routes to home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
