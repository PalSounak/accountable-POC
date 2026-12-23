import { Routes, Route, Navigate } from "react-router-dom";
import Dashboard from "../features/dashboard/Dashboard";
import Organizations from "../features/organizations/Organizations";
import Contacts from "../features/contacts/Contacts";
import Deals from "../features/deals/Deals";
import Pipeline from "../features/pipeline/Pipeline";
import Detail from "../features/shared/Detail";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/organizations" element={<Organizations />} />
      <Route
        path="/organizations/:id"
        element={<Detail kind="organization" />}
      />
      <Route path="/contacts" element={<Contacts />} />
      <Route path="/contacts/:id" element={<Detail kind="contact" />} />
      <Route path="/deals" element={<Deals />} />
      <Route path="/deals/:id" element={<Detail kind="deal" />} />
      <Route path="/pipeline" element={<Pipeline />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
