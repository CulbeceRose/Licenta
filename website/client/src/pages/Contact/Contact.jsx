import React, { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import "./Contact.css";
import loginImage from "./login.png";
import { UserContext } from "../../UserContext";

const Contact = () => {
  const [isRegistering, setIsRegistering] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    firstName: "",
    password1: "",
    password2: "",
  });

  const [serverMessage, setServerMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const { setUser } = useContext(UserContext);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const endpoint = isRegistering ? "/sign-up" : "/login";

    let body;
    if (isRegistering) {
      body = {
        email: formData.email,
        firstName: formData.firstName,
        password1: formData.password1,
        password2: formData.password2,
      };
    } else {
      body = {
        email: formData.email,
        password: formData.password,
      };
    }

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (res.ok) {
        setServerMessage(data.message);
        setErrorMessage("");
        console.log("SUCCESS:", data);

        const loggedInUser = {
          email: formData.email,
          firstName: formData.firstName || data.firstName || "User",
        };
        setUser(loggedInUser);

        navigate("/profile");
      } else {
        setErrorMessage(data.error);
        setServerMessage("");
        console.error("ERROR:", data);
      }
    } catch (err) {
      setErrorMessage("Network error or server unavailable.");
      setServerMessage("");
      console.error("Network error:", err);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-left">
        <img src={loginImage} alt="login visual" className="login-image" />
      </div>

      <div className="login-card">
        <h3 align="center">{isRegistering ? "Sign Up" : "Login"}</h3>

        {}
        {serverMessage && (
          <div style={{ color: "green", marginBottom: "1rem" }}>
            {serverMessage}
          </div>
        )}
        {errorMessage && (
          <div style={{ color: "red", marginBottom: "1rem" }}>
            {errorMessage}
          </div>
        )}

        <form method="POST" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Adresa de email</label>
            <input
              type="email"
              className="form-control"
              id="email"
              name="email"
              placeholder="Introdu email"
              value={formData.email}
              onChange={handleChange}
            />
          </div>

          {isRegistering && (
            <div className="form-group">
              <label htmlFor="firstName">Nume</label>
              <input
                type="text"
                className="form-control"
                id="firstName"
                name="firstName"
                placeholder="Introdu numele"
                value={formData.firstName}
                onChange={handleChange}
              />
            </div>
          )}

          {isRegistering ? (
            <>
              <div className="form-group">
                <label htmlFor="password1">Parolă</label>
                <input
                  type="password"
                  className="form-control"
                  id="password1"
                  name="password1"
                  placeholder="Introdu parola"
                  value={formData.password1}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label htmlFor="password2">Parolă (Confirmare)</label>
                <input
                  type="password"
                  className="form-control"
                  id="password2"
                  name="password2"
                  placeholder="Confirm password"
                  value={formData.password2}
                  onChange={handleChange}
                />
              </div>
            </>
          ) : (
            <div className="form-group">
              <label htmlFor="password">Parolă</label>
              <input
                type="password"
                className="form-control"
                id="password"
                name="password"
                placeholder="Introdu parola"
                value={formData.password}
                onChange={handleChange}
              />
            </div>
          )}

          <br />

          <button type="submit" className="btn btn-primary">
            {isRegistering ? "Submit" : "Login"}
          </button>
        </form>

        <p className="signup-text">
          {isRegistering ? "Ai deja cont?" : "Nu ai cont?"}{" "}
          <span
            onClick={() => setIsRegistering(!isRegistering)}
            style={{ cursor: "pointer", color: "blue" }}
          >
            {isRegistering ? "Login" : "Sign Up"}
          </span>
        </p>
      </div>
    </div>
  );
};

export default Contact;
