import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Menu, X } from "lucide-react";
import toast from "react-hot-toast";

import { logout } from "../services/auth.service.js";
import { logoutSuccess } from "../features/auth/authSlice.js";

function Navbar() {
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const userRole = useSelector((state) => state.auth.user?.role);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);

  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  const closeMenu = () => setIsMenuOpen(false);

  const handleLogout = async () => {
    closeMenu();

    try {
      const response = await logout();

      toast.success(response.message);
    } catch {
      toast.error("Session expired. Please login again.");
    } finally {
      dispatch(logoutSuccess());

      navigate("/login");
    }
  };

  const renderLinks = (isMobile = false) => {
    const linkClass = isMobile
      ? "block rounded-lg px-3 py-2.5 text-gray-700 hover:bg-gray-100 hover:text-blue-600 transition"
      : "text-gray-700 hover:text-blue-600 transition";

    const logoutClass = isMobile
      ? "w-full text-left rounded-lg px-3 py-2.5 text-red-600 font-medium hover:bg-red-50 transition"
      : "text-red-600 font-medium hover:text-red-700 transition";

    const currentPage = (path) =>
      location.pathname === path ? "page" : undefined;

    return (
      <>
        <Link
          to="/"
          onClick={closeMenu}
          aria-current={currentPage("/")}
          className={linkClass}
        >
          Home
        </Link>

        {isAuthenticated && userRole === "recruiter" && (
          <Link
            to="/recruiter/dashboard"
            onClick={closeMenu}
            aria-current={currentPage("/recruiter/dashboard")}
            className={linkClass}
          >
            Dashboard
          </Link>
        )}

        {!isAuthenticated ? (
          <>
            <Link
              to="/login"
              onClick={closeMenu}
              aria-current={currentPage("/login")}
              className={linkClass}
            >
              Login
            </Link>

            <Link
              to="/register"
              onClick={closeMenu}
              aria-current={currentPage("/register")}
              className={linkClass}
            >
              Register
            </Link>
          </>
        ) : (
          <>
            {userRole === "jobseeker" && (
              <>
                <Link
                  to="/my-applications"
                  onClick={closeMenu}
                  aria-current={currentPage("/my-applications")}
                  className={linkClass}
                >
                  My Applications
                </Link>

                <Link
                  to="/profile"
                  onClick={closeMenu}
                  aria-current={currentPage("/profile")}
                  className={linkClass}
                >
                  Profile
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className={logoutClass}
            >
              Logout
            </button>
          </>
        )}
      </>
    );
  };

  return (
    <nav aria-label="Main navigation" className="bg-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex justify-between items-center h-16">
          <Link
            to="/"
            onClick={closeMenu}
            className="text-xl sm:text-2xl font-bold text-blue-600 shrink-0"
          >
            JobPortal
          </Link>

          <div className="hidden md:flex items-center gap-6">
            {renderLinks(false)}
          </div>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-nav-menu"
            aria-label={
              isMenuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            className="md:hidden inline-flex items-center justify-center p-2 rounded-lg text-gray-700 hover:bg-gray-100 focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {isMenuOpen ? (
              <X size={24} aria-hidden="true" />
            ) : (
              <Menu size={24} aria-hidden="true" />
            )}
          </button>
        </div>

        {isMenuOpen && (
          <div
            id="mobile-nav-menu"
            className="md:hidden border-t border-gray-200 py-3 flex flex-col gap-1"
          >
            {renderLinks(true)}
          </div>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
