import { Routes, Route, Navigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ROLES, HOME_BY_ROLE } from "../constants/roles";
import { NAVIGATION } from "../constants/navigation";
import LoadingSpinner from "../components/common/LoadingSpinner";
import EmptyState from "../components/common/EmptyState";
import AppLayout from "../components/layout/AppLayout";
import LoginPage from "../pages/auth/LoginPage";
import Dashboard from "../pages/shared/Dashboard";
import MenuPage from "../pages/admin/MenuPage";
import TablesPage from "../pages/admin/TablesPage";
import WaitersPage from "../pages/admin/WaitersPage";
import WaiterTables from "../pages/waiter/TablesPage";
import WaiterMenu from "../pages/waiter/MenuPage";
import OrdersPage from "../pages/waiter/OrdersPage";
import CashPage from "../pages/cashier/CashPage";
import OwnerDashboard from "../pages/owner/OwnerDashboard";
import FinancePage from "../pages/owner/FinancePage";
import SalaryPage from "../pages/owner/SalaryPage";
import ProtectedRoute from "./ProtectedRoute";

const PAGES = {
  admin: {
    menu: <MenuPage />,
    tables: <TablesPage />,
    waiters: <WaitersPage />,
    orders: <OrdersPage />,
    finance: <FinancePage />,
  },
  waiter: {
    tables: <WaiterTables />,
    menu: <WaiterMenu />,
    orders: <OrdersPage />,
  },
  cashier: { orders: <CashPage /> },
  owner: { waiters: <SalaryPage />, finance: <FinancePage /> },
};

export default function AppRoutes() {
  const { status, profile } = useSelector((state) => state.auth);
  if (status === "loading") return <LoadingSpinner />;
  const home = profile ? HOME_BY_ROLE[profile.role] : "/login";

  return (
    <Routes>
      <Route
        path="/login"
        element={profile ? <Navigate to={home} replace /> : <LoginPage />}
      />
      {Object.values(ROLES).map((section) => (
        <Route
          key={section}
          element={<ProtectedRoute roles={[section, ROLES.ADMIN]} />}
        >
          <Route
            path={HOME_BY_ROLE[section]}
            element={<AppLayout key={section} section={section} />}
          >
            <Route
              index
              element={
                section === ROLES.CASHIER ? (
                  <CashPage />
                ) : section === ROLES.OWNER ? (
                  <OwnerDashboard />
                ) : (
                  <Dashboard section={section} />
                )
              }
            />
            {NAVIGATION[section]
              .filter((i) => i.path)
              .map((i) => (
                <Route
                  key={i.path}
                  path={i.path}
                  element={
                    PAGES[section]?.[i.path] || (
                      <EmptyState
                        title={i.label}
                        text="Bu bo‘lim keyingi bosqichlarda qo‘shiladi."
                      />
                    )
                  }
                />
              ))}
          </Route>
        </Route>
      ))}
      <Route path="*" element={<Navigate to={home} replace />} />
    </Routes>
  );
}
