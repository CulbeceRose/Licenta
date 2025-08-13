"use client";

import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./MyProfile.css";
import { UserContext } from "../../UserContext";

const MyProfile = () => {
  const { user, setUser } = useContext(UserContext);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchImages = async () => {
    setLoading(true);
    try {
      const res = await fetch("/get-images", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        setImages(data.images);
      } else {
        console.error("Error fetching images.");
      }
    } catch (err) {
      console.error("Network error while fetching images:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchImages();
    }
  }, [user]);

  const handleLogout = async () => {
    if (!window.confirm("Are you sure you want to log out?")) return;
    try {
      const res = await fetch("/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      if (res.ok) {
        setUser(null);
        navigate("/contact");
      } else {
        console.error("Logout failed.");
      }
    } catch (error) {
      console.error("Network error during logout:", error);
    }
  };

  const handleDeleteAccount = async () => {
    if (
      !window.confirm(
        "Are you sure you want to delete your account? This action cannot be undone."
      )
    )
      return;
    try {
      const res = await fetch("/delete-account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      if (res.ok) {
        setUser(null);
        navigate("/contact");
      } else {
        console.error("Account deletion failed.");
      }
    } catch (error) {
      console.error("Network error during account deletion:", error);
    }
  };

  const handleViewImage = (imagePath) => {
    console.log("View image:", imagePath);
  };

  const handleDownloadImage = (imagePath) => {
    const link = document.createElement("a");
    link.href = imagePath;
    link.download = imagePath.split("/").pop();
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!user) {
    return (
      <div className="not-logged-in">
        <h2>You are not logged in</h2>
        <p>Please log in to view your profile and saved images.</p>
        <a href="/contact" className="login-btn">
          Go to Login
        </a>
      </div>
    );
  }

  const getInitials = () => {
    if (!user || !user.firstName) return "U";
    return user.firstName.charAt(0).toUpperCase();
  };

  return (
    <div className="myprofile-wrapper">
      <div className="profile-header">
        <div className="profile-avatar">
          <div className="profile-avatar-placeholder">{getInitials()}</div>
        </div>
        <h1>Profilul meu</h1>
      </div>

      <div className="profile-content">
        <div className="profile-info-card">
          <h2 className="profile-info-title">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
            Personal Information
          </h2>

          <div className="profile-info-item">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
              <polyline points="22,6 12,13 2,6"></polyline>
            </svg>
            <div>
              <p className="profile-info-label">Email</p>
              <p className="profile-info-value">{user.email}</p>
            </div>
          </div>

          <div className="profile-info-item">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
            <div>
              <p className="profile-info-label">Name</p>
              <p className="profile-info-value">{user.firstName}</p>
            </div>
          </div>

          <div className="profile-info-item">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
            <div>
              <p className="profile-info-label">Member Since</p>
              <p className="profile-info-value">
                {new Date().toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="profile-actions">
            <button onClick={handleLogout} className="btn logout-btn">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
              Log Out
            </button>
            <button onClick={handleDeleteAccount} className="btn delete-btn">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                <line x1="10" y1="11" x2="10" y2="17"></line>
                <line x1="14" y1="11" x2="14" y2="17"></line>
              </svg>
              Delete Account
            </button>
          </div>
        </div>

        <div className="saved-images-section">
          <div className="saved-images-header">
            <h2 className="saved-images-title">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                <polyline points="21 15 16 10 5 21"></polyline>
              </svg>
              Imagini salvate
            </h2>
            <span className="saved-images-count">{images.length}</span>
          </div>

          {loading ? (
            <div className="loading-spinner"></div>
          ) : images.length === 0 ? (
            <div className="no-images">
              <div className="no-images-icon">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                  <circle cx="8.5" cy="8.5" r="1.5"></circle>
                  <polyline points="21 15 16 10 5 21"></polyline>
                </svg>
              </div>
              <p>Nu sunt imagini salvate incă!</p>
            </div>
          ) : (
            <div className="images-grid">
              {images.map((img) => (
                <div
                  key={img.id}
                  className="image-container"
                  onClick={() => handleViewImage(img.imagePath)}
                >
                  <img
                    src={img.imagePath || "/placeholder.svg"}
                    alt="Saved"
                    className="saved-image"
                  />
                  <div className="image-overlay">
                    <p className="image-date">
                      {new Date(img.date).toLocaleString()}
                    </p>
                    <div className="image-actions">
                      <button
                        className="image-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownloadImage(img.imagePath);
                        }}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                          <polyline points="7 10 12 15 17 10"></polyline>
                          <line x1="12" y1="15" x2="12" y2="3"></line>
                        </svg>
                      </button>
                      <button
                        className="image-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                        }}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polyline points="3 6 5 6 21 6"></polyline>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyProfile;
