// src/App.jsx
import { Routes, Route } from "react-router-dom";
import Navbar from "./components/layout/Navbar";
import Home from "./pages/Home";
import Explorer from "./pages/Explorer";
import Rankings from "./pages/Rankings";
import Outbreaks from "./pages/Outbreaks";
import CountryDetail from "./pages/CountryDetail";
import GeoPilotWidget from "./components/geopilot/GeoPilotWidget";

export default function App() {
  return (
    <div className="min-h-screen bg-bg">
      <Navbar />
      <main className="pt-28 md:pt-20 lg:pt-16">
        <div className="p-6 max-w-screen-2xl mx-auto">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/explorer" element={<Explorer />} />
            <Route path="/rankings" element={<Rankings />} />
            <Route path="/outbreaks" element={<Outbreaks />} />
            <Route path="/country/:code" element={<CountryDetail />} />
          </Routes>
        </div>
      </main>
      <GeoPilotWidget />
    </div>
  );
}
