import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BusinessManager } from "@/components/Superadmin/business-manager";
import type { FeatureCatalog, PlanRecord } from "@/types/plans";

const actions = vi.hoisted(() => ({
  getAllBusinesses: vi.fn(),
  getBusinessAdminsAction: vi.fn(),
  createBusinessAdminAction: vi.fn(),
  deactivateBusinessAdminAction: vi.fn(),
  createBusinessAction: vi.fn(),
  updateBusinessAction: vi.fn(),
  saveCustomPlanAction: vi.fn(),
  updateBusinessPlanAction: vi.fn(),
  registerPaymentAction: vi.fn(),
  updateBusinessStatusAction: vi.fn(),
}));

vi.mock("@/actions/superadmin", () => ({
  getAllBusinesses: actions.getAllBusinesses,
  getBusinessAdminsAction: actions.getBusinessAdminsAction,
  createBusinessAdminAction: actions.createBusinessAdminAction,
  deactivateBusinessAdminAction: actions.deactivateBusinessAdminAction,
  createBusinessAction: actions.createBusinessAction,
  updateBusinessAction: actions.updateBusinessAction,
  saveCustomPlanAction: actions.saveCustomPlanAction,
  updateBusinessPlanAction: actions.updateBusinessPlanAction,
}));

vi.mock("@/actions/business", () => ({
  registerPaymentAction: actions.registerPaymentAction,
  updateBusinessStatusAction: actions.updateBusinessStatusAction,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn(), push: vi.fn() }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

const business = {
  id: "business-1",
  name: "Negocio QA",
  slug: "negocio-qa",
  timezone: "America/Argentina/Buenos_Aires",
  account_status: "ACTIVO",
  plan_name: "DEMO",
  last_payment_date: null,
  trial_ends_at: null,
  payment_ends_at: null,
  owner_name: "Admin QA",
  owner_email: "admin@qa.com",
  users_count: 1,
  billed_total: "0.00",
  arca_configured: false,
  created_at: "2026-12-30T00:00:00Z",
  updated_at: "2026-12-30T00:00:00Z",
};

const plans = [
  {
    id: "plan-demo",
    name: "DEMO",
    description: "Demo",
    features: {},
    limits: {},
    is_active: true,
    is_default: false,
    is_custom: false,
    businesses_count: 1,
    users_count: 1,
    display_order: 0,
    created_at: "2026-12-30T00:00:00Z",
    updated_at: "2026-12-30T00:00:00Z",
  },
] as PlanRecord[];

const catalog: FeatureCatalog = { features: [], limits: [] };

describe("BusinessManager detail modals", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.getAllBusinesses.mockResolvedValue({ success: [business] });
    actions.getBusinessAdminsAction.mockResolvedValue({ success: true, data: [] });
  });

  it("keeps the detail modal open when cancelling the payment modal", async () => {
    render(
      <BusinessManager initialBusinesses={[business]} plans={plans} catalog={catalog} />,
    );

    fireEvent.click(screen.getByText("Negocio QA"));
    expect(await screen.findByText("Este negocio no tiene administradores.")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /registrar pago/i }));
    expect(await screen.findByRole("heading", { name: "Registrar pago" })).toBeTruthy();

    const cancel = screen.getByRole("button", { name: "Cancelar" });
    fireEvent.pointerDown(cancel);
    fireEvent.click(cancel);

    await waitFor(() => {
      expect(screen.getAllByRole("dialog").length).toBe(1);
    });
    expect(screen.getByText("Negocio QA", { selector: "h2" })).toBeTruthy();
  });

  it("keeps the detail modal open when cancelling mark as delinquent", async () => {
    render(
      <BusinessManager initialBusinesses={[business]} plans={plans} catalog={catalog} />,
    );

    fireEvent.click(screen.getByText("Negocio QA"));
    expect(await screen.findByText("Este negocio no tiene administradores.")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Marcar moroso" }));
    expect(await screen.findByText("Marcar negocio como moroso")).toBeTruthy();

    const cancel = screen.getByRole("button", { name: "Cancelar" });
    fireEvent.pointerDown(cancel);
    fireEvent.click(cancel);

    await waitFor(() => {
      expect(screen.getAllByRole("dialog").length).toBe(1);
    });
    expect(screen.getByText("Negocio QA", { selector: "h2" })).toBeTruthy();
  });

  it("shows an error instead of an endless loading message when admins fail", async () => {
    actions.getBusinessAdminsAction.mockResolvedValue({
      success: false,
      error: "No se pudieron cargar los administradores",
    });

    render(
      <BusinessManager initialBusinesses={[business]} plans={plans} catalog={catalog} />,
    );

    fireEvent.click(screen.getByText("Negocio QA"));

    expect(
      await screen.findByText("No se pudieron cargar los administradores"),
    ).toBeTruthy();
    expect(screen.queryByText("Cargando administradores...")).toBeNull();
  });
});
