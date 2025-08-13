import React from "react";
import "./Under.css";

const categories = [
  { title: "Categorie 1", buttonText: "Vezi mai mult" },
  { title: "Categorie 2", buttonText: "Vezi mai mult" },
  { title: "Categorie 3", buttonText: "Vezi mai mult" },
];

const Under = () => {
  return (
    <div className="category-wrapper">
      {categories.map((cat, index) => (
        <div key={index} className="category-card">
          <div className="frame-container">
            <img src="Frame" alt="Frame" className="frame-image" />
            <div className="frame-text">{cat.title}</div>
          </div>
          <button className="category-button">{cat.buttonText}</button>
        </div>
      ))}
    </div>
  );
};

export default Under;
