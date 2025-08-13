import { Link } from "react-router-dom";
import "./Hero.css";

const categories = [
  {
    title: "Editare Simplă",
    description: "Ajustează fotografiile așa cum dorești.",
    buttonText: "îmbunătățește-mă",
    link: "/edit-me",
  },
  {
    title: "Editare Avansată",
    description: "Aplică filtre și efecte speciale pentru imagini.",
    buttonText: "Editează Fotografia",
    link: "/edit-photo",
  },
  {
    title: "Albume Creative",
    description: "Crează albume speciale pentru toți cei dragi.",
    buttonText: "Editează-le pe toate",
    link: "/make-them-all",
  },
];

const Hero = () => {
  return (
    <section className="hero-wrapper">
      <div className="hero-top-section">
        {}
        <div className="top-circles">
          <div className="circle circle-1"></div>
          <div className="circle circle-2"></div>
          <div className="circle circle-3"></div>
        </div>

        <img src="./logo.png" alt="Logo" className="logo-test" />

        <div className="text-over-circles">
          <h2 className="headline">Transformă-ți Fotografiile</h2>
          <p className="subheadline">
            Editor foto intuitiv pentru rezultate profesionale
          </p>
        </div>
      </div>

      {}
      <div className="wave-divider">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
        >
          <path
            fill="#a37fd8"
            fillOpacity="1"
            d="M0,96L48,112C96,128,192,160,288,160C384,160,480,128,576,128C672,128,768,160,864,176C960,192,1056,192,1152,176C1248,160,1344,128,1392,112L1440,96L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
          ></path>
        </svg>
      </div>

      <div className="hero-bottom-section">
        {}
        <div className="bottom-circles">
          <div className="circle circle-4"></div>
          <div className="circle circle-5"></div>
          <div className="circle circle-6"></div>
        </div>

        <div className="bottom-content">
          <div className="category-wrapper">
            {categories.map((cat, index) => (
              <div key={index} className="category-card">
                <div className="frame-container">
                  <img src="./Frame.png" alt="Frame" className="frame-image" />
                  <div className="frame-content">
                    <h3 className="frame-title">{cat.title}</h3>
                    <p className="frame-description">{cat.description}</p>
                  </div>
                </div>
                <Link to={cat.link} className="category-button">
                  {cat.buttonText}
                </Link>
              </div>
            ))}
          </div>

          <div className="decor-text-container">
            <div className="text-now">
              <h2 className="headline-dark">
                Creează imagini uimitoare în câteva minute
              </h2>
              <p className="feature-text">
                Aplicația noastră îți oferă toate instrumentele necesare pentru
                a-ți transforma fotografiile în opere de artă.
              </p>
            </div>
            <div className="model-image-container">
              <img
                src="./Model.png"
                alt="Decoratie"
                className="film-decor-image"
              />
            </div>
          </div>
        </div>
      </div>

      {}
      <div className="bottom-footer-bar">
        <div className="footer-column">
          <div className="footer-item">Facebook Page</div>
          <div className="footer-item">Instagram</div>
          <div className="footer-item">Twitter</div>
        </div>
        <div className="footer-column">
          <div className="footer-item">Pinterest</div>
          <div className="footer-item">TikTok</div>
          <div className="footer-item">Tutoriale</div>
        </div>
        <div className="footer-column">
          <div className="footer-item">Termeni & Condiții</div>
          <div className="footer-item">Politica de Confidențialitate</div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
