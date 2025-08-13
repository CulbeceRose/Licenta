import React, { useContext } from "react";
import { Link } from "react-router-dom";
import "./Header.css";
import { UserContext } from "../../UserContext";

const Header = () => {
  const { user } = useContext(UserContext);

  return (
    <section className="h-wrapper">
      <div className="flexCenter paddings innerWidth h-container">
        <Link to="/">
          <img src="./logo.png" alt="logo" className="h-logo" />
        </Link>

        <div className="flexCenter h-menu">
          <Link to="/edit-photo">Editează Fotografia</Link>
          <Link to="/make-them-all">Editează-le pe toate</Link>
          <Link to="/edit-me">îmbunătățește-mă</Link>
          <button className="button">
            <Link to={user ? "/profile" : "/contact"}>
              {user ? "Profilul meu" : "Autentificare"}
            </Link>
          </button>
        </div>
      </div>
    </section>
  );
};

export default Header;
