import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Header from "./components/Header/Header";
import Hero from "./components/Hero/Hero";
import EditPhoto from "./pages/EditPhoto/EditPhoto";
import MakeThemAll from "./pages/MakeThemAll/MakeThemAll";
import EditMe from "./pages/EditMe/EditeMe";
import Contact from "./pages/Contact/Contact";
import MyProfile from "./pages/MyProfile/MyProfile";

function App() {
  return (
    <Router>
      <Header />
      <Routes>
        <Route path="/" element={<Hero />} />
        <Route path="/edit-photo" element={<EditPhoto />} />
        <Route path="/make-them-all" element={<MakeThemAll />} />
        <Route path="/edit-me" element={<EditMe />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/profile" element={<MyProfile />} />
      </Routes>
    </Router>
  );
}

export default App;
