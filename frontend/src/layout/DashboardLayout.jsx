import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

const DashboardLayout = () => (
  <div className="h-screen flex" style={{ background: "var(--bg)" }}>
    {/* Fixed sidebar */}
    <div className="fixed left-0 top-0 h-screen w-64 z-20">
      <Sidebar />
    </div>

    {/* Main area */}
    <div className="flex-1 flex flex-col ml-64">
      {/* Fixed topbar */}
      <div className="fixed top-0 left-64 right-0 z-10">
        <Topbar />
      </div>

      {/* Scrollable page content */}
      <main
        className="mt-[65px] flex-1 overflow-y-auto p-8"
        style={{ background: "var(--bg)" }}
      >
        <Outlet />
      </main>
    </div>
  </div>
);

export default DashboardLayout;
