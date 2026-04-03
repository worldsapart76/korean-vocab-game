import { Link } from 'react-router-dom';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6">
      <h1 className="text-4xl font-bold text-gray-900 mb-2">🇰🇷 Korean Practice</h1>
      <p className="text-gray-500 mb-10">Choose a game to get started</p>

      <div className="grid gap-4 w-full max-w-sm">
        <Link
          to="/games/vocab/setup"
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl p-5 text-center shadow transition"
        >
          <div className="text-2xl mb-1">📚</div>
          <div className="text-lg font-semibold">Vocabulary</div>
          <div className="text-sm text-blue-100">Korean ↔ English flashcards</div>
        </Link>

        <div className="bg-gray-200 text-gray-400 rounded-xl p-5 text-center cursor-not-allowed">
          <div className="text-2xl mb-1">🔢</div>
          <div className="text-lg font-semibold">Numbers</div>
          <div className="text-sm">Coming soon</div>
        </div>

        <div className="bg-gray-200 text-gray-400 rounded-xl p-5 text-center cursor-not-allowed">
          <div className="text-2xl mb-1">🎵</div>
          <div className="text-lg font-semibold">K-pop Lyrics</div>
          <div className="text-sm">Coming soon</div>
        </div>

        <div className="bg-gray-200 text-gray-400 rounded-xl p-5 text-center cursor-not-allowed">
          <div className="text-2xl mb-1">🛒</div>
          <div className="text-lg font-semibold">Store</div>
          <div className="text-sm">Coming soon</div>
        </div>
      </div>

      <div className="mt-10 flex gap-6 text-sm text-gray-400">
        <Link to="/scores" className="hover:text-gray-600 transition">Scores</Link>
        <Link to="/settings" className="hover:text-gray-600 transition">Settings</Link>
        <Link to="/manage" className="hover:text-gray-600 transition">Manage Vocab</Link>
      </div>
    </div>
  );
}
