import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar";
import Loader from "../components/Loader";

function MainLayout() {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:text-blue-700 focus:font-medium focus:px-4 focus:py-2 focus:rounded-lg focus:shadow-md"
      >
        Skip to main content
      </a>

      <header>
        <Navbar />
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="min-h-[calc(100vh-4rem)] focus:outline-none"
      >
        <Suspense fallback={<Loader message="Loading page..." />}>
          <Outlet />
        </Suspense>
      </main>
    </>
  );
}

export default MainLayout;
