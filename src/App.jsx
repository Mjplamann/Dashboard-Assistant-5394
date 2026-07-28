import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { DataProvider } from './data/DataContext.jsx';
import Layout from './components/Layout.jsx';
import Overview from './pages/Overview.jsx';
import Conferences from './pages/Conferences.jsx';
import TeamPage from './pages/TeamPage.jsx';
import PlayerPage from './pages/PlayerPage.jsx';
import LiveHub from './pages/LiveHub.jsx';
import GameCenter from './pages/GameCenter.jsx';
import Playoffs from './pages/Playoffs.jsx';
import Portal from './pages/Portal.jsx';
import Explorer from './pages/Explorer.jsx';
import Teams from './pages/Teams.jsx';
import Methodology from './pages/Methodology.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';

export default function App() {
  return (
    <Router>
      <DataProvider>
        <ScrollToTop />
        <Layout>
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/live" element={<LiveHub />} />
            <Route path="/game/:gameId" element={<GameCenter />} />
            <Route path="/conferences" element={<Conferences />} />
            <Route path="/conferences/:confId" element={<Conferences />} />
            <Route path="/team/:teamId" element={<TeamPage />} />
            <Route path="/player/:playerId" element={<PlayerPage />} />
            <Route path="/teams" element={<Teams />} />
            <Route path="/stats" element={<Explorer />} />
            <Route path="/playoffs" element={<Playoffs />} />
            <Route path="/portal" element={<Portal />} />
            <Route path="/methodology" element={<Methodology />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </DataProvider>
    </Router>
  );
}
