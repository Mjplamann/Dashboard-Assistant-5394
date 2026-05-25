import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Welcome from '@/pages/Welcome';
import MysterySelect from '@/pages/MysterySelect';
import Pray from '@/pages/Pray';
import Reveal from '@/pages/Reveal';
import Collection from '@/pages/Collection';
import './App.css';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Welcome />} />
        <Route path="/mysteries" element={<MysterySelect />} />
        <Route path="/pray/:mysteryId" element={<Pray />} />
        <Route path="/reveal" element={<Reveal />} />
        <Route path="/collection" element={<Collection />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
