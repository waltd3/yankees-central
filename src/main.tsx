import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "./styles.css";
import { Layout } from "./components/Layout";
import { Loading, PageTitle } from "./components/ui";
import Home from "./pages/Home";
import Tickets from "./pages/Tickets";
import Game from "./pages/Game";
import ThankYou from "./pages/ThankYou";
import Videos from "./pages/Videos";
import Quotes from "./pages/Quotes";
import StadiumFaq from "./pages/StadiumFaq";
import About from "./pages/About";
import Seats from "./pages/Seats";
import { BlogList, BlogPost } from "./pages/Blog";

// The admin is only loaded by people who open /admin.
const Admin = lazy(() => import("./admin/AdminRoutes"));

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } },
});

function NotFound() {
  return (
    <div className="py-10 text-center">
      <PageTitle sub="That page isn't here. Maybe it was traded.">Page not found</PageTitle>
      <Link to="/">Go to the home page</Link>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/admin/*" element={<Suspense fallback={<Loading />}><Admin /></Suspense>} />
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="tickets" element={<Tickets />} />
            <Route path="tickets/:year/:month" element={<Tickets />} />
            <Route path="tickets/buy/:date" element={<Game />} />
            <Route path="tickets/thankyou" element={<ThankYou />} />
            <Route path="videos" element={<Videos />} />
            <Route path="videos/category/:id" element={<Videos />} />
            <Route path="quotes" element={<Quotes />} />
            <Route path="seats" element={<Seats />} />
            <Route path="links" element={<Navigate to="/about#press" replace />} />
            <Route path="about/other-sites" element={<Navigate to="/about#press" replace />} />
            <Route path="stadium" element={<StadiumFaq />} />
            <Route path="about" element={<About />} />
            <Route path="about/contact-us" element={<Navigate to="/about#contact" replace />} />
            <Route path="blog" element={<BlogList />} />
            <Route path="blog/:slug" element={<BlogPost />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
