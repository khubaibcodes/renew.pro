import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import ProviderDashboard from "./pages/ProviderDashboard"
import AdminPanel from "./pages/AdminPanel"
import "./styles/theme.css"

// Route: /admin → AdminPanel, everything else → ProviderDashboard
const isAdmin = window.location.pathname.startsWith("/admin")

createRoot(document.getElementById("root")).render(
  <StrictMode>
    {isAdmin ? <AdminPanel /> : <ProviderDashboard />}
  </StrictMode>
)
