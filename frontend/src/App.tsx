import { Link, Outlet, Route, Routes } from "react-router";

import { ContactPage } from "./features/contacts/ContactPage";
import { ContactsPage } from "./features/contacts/ContactsPage";
import { DashboardPage } from "./features/dashboard/DashboardPage";
import { DealPage } from "./features/deals/DealPage";
import { DealsPage } from "./features/deals/DealsPage";
import { OrganizationPage } from "./features/organizations/OrganizationPage";
import { OrganizationsPage } from "./features/organizations/OrganizationsPage";
import { PipelinePage } from "./features/pipeline/PipelinePage";
import { PageBand } from "./shared/ui/PageBand";
import { Panel } from "./shared/ui/Panel";
import { TopBar } from "./shared/ui/TopBar";

function Shell() {
  return (
    <>
      <TopBar />
      <Outlet />
    </>
  );
}

function NotFound() {
  return (
    <>
      <PageBand>
        <div className="band-row">
          <h1>Page not found</h1>
        </div>
      </PageBand>
      <main className="main">
        <Panel>
          <p>
            There's nothing here.{" "}
            <Link className="link" to="/">
              Go to the dashboard
            </Link>
          </p>
        </Panel>
      </main>
    </>
  );
}

export function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<DashboardPage />} />
        <Route path="organizations" element={<OrganizationsPage />} />
        <Route path="organizations/:id" element={<OrganizationPage />} />
        <Route path="contacts" element={<ContactsPage />} />
        <Route path="contacts/:id" element={<ContactPage />} />
        <Route path="deals" element={<DealsPage />} />
        <Route path="deals/:id" element={<DealPage />} />
        <Route path="pipeline" element={<PipelinePage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
