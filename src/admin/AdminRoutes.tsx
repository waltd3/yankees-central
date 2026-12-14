import { Route, Routes } from "react-router";
import { AdminLayout } from "./AdminLayout";
import Dashboard from "./Dashboard";
import Games from "./Games";
import Craigslist from "./Craigslist";
import { BlogAdmin, FaqAdmin, LinksAdmin, MessagesAdmin, QuotesAdmin, SeatsAdmin, SettingsAdmin, SubscribersAdmin, VideosAdmin } from "./Sections";

export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="games" element={<Games />} />
        <Route path="craigslist" element={<Craigslist />} />
        <Route path="seats" element={<SeatsAdmin />} />
        <Route path="messages" element={<MessagesAdmin />} />
        <Route path="email-list" element={<SubscribersAdmin />} />
        <Route path="blog" element={<BlogAdmin />} />
        <Route path="videos" element={<VideosAdmin />} />
        <Route path="quotes" element={<QuotesAdmin />} />
        <Route path="links" element={<LinksAdmin />} />
        <Route path="faq" element={<FaqAdmin />} />
        <Route path="settings" element={<SettingsAdmin />} />
        <Route path="*" element={<p>Page not found.</p>} />
      </Route>
    </Routes>
  );
}
