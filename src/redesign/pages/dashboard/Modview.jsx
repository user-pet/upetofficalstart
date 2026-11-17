import { Navigate, Route, Routes } from "react-router-dom";
import ModviewApp from "./modview/ModviewApp";
import { StaffArticlePage, StaffLegalPage, StaffTicketPage, StaffTicketsPage } from "../../../help/pages/StaffPages.jsx";
import "../../../help/help.css";

const basePath = "/dashboard/modview";

// Modview: the staff and founder console. Ticket threads, articles and legal
// pages still use the Help Centre's staff screens.
export default function DashboardModview() {
  return (
    <Routes>
      <Route index element={<ModviewApp />} />
      <Route path="tickets" element={<StaffTicketsPage />} />
      <Route path="tickets/:ticketId" element={<StaffTicketPage />} />
      <Route path="articles" element={<StaffArticlePage />} />
      <Route path="legal" element={<StaffLegalPage />} />
      <Route path="founder/*" element={<Navigate to={basePath} replace />} />
      <Route path="accounts" element={<Navigate to={`${basePath}/case`} replace />} />
      <Route path="badges" element={<Navigate to={`${basePath}/case`} replace />} />
      <Route path=":section" element={<ModviewApp />} />
      <Route path="*" element={<Navigate to={basePath} replace />} />
    </Routes>
  );
}
