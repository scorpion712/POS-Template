import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api/client", () => ({
  apiFetch: vi.fn(),
  apiErrorMessage: vi.fn((error: unknown, fallback: string) =>
    error instanceof Error ? error.message : fallback,
  ),
}));

const authMock = vi.hoisted(() => vi.fn());

vi.mock("@/auth", () => ({
  auth: authMock,
}));

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}));

vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
}));

const SUPER_ADMIN = { user: { role: "SUPER_ADMIN" } };

async function mocks() {
  const { apiFetch } = await import("@/lib/api/client");
  return {
    auth: authMock,
    apiFetch: apiFetch as ReturnType<typeof vi.fn>,
  };
}

describe("superadmin feature and payment actions", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    const { auth, apiFetch } = await mocks();
    auth.mockResolvedValue(SUPER_ADMIN);
    apiFetch.mockReset();
  });

  it("updates a feature without sending the immutable kind field", async () => {
    const { apiFetch } = await mocks();
    apiFetch.mockResolvedValue({
      id: "feature-1",
      key: "hasAfipBilling",
      label: "Facturación ARCA actualizada",
    });

    const { updateFeatureAction } = await import("@/actions/features");
    const result = await updateFeatureAction("feature-1", {
      label: "Facturación ARCA actualizada",
      description: "Emisión fiscal",
      group: "Facturación",
      default: false,
      is_active: true,
      display_order: 1,
      kind: "boolean",
    } as never);

    expect(apiFetch).toHaveBeenCalledWith("/admin/features/feature-1", {
      method: "PATCH",
      json: {
        label: "Facturación ARCA actualizada",
        description: "Emisión fiscal",
        group: "Facturación",
        default: false,
        is_active: true,
        display_order: 1,
      },
    });
    expect(result).toMatchObject({ success: "Feature actualizada" });
  });

  it("registers a manual payment with normalized amount, plan and end date", async () => {
    const { apiFetch } = await mocks();
    apiFetch.mockResolvedValue({ id: "business-1", account_status: "ACTIVO" });

    const { registerPaymentAction } = await import("@/actions/business");
    const result = await registerPaymentAction("business-1", {
      amount: "1500,50",
      plan_name: "PRO",
      end_date: "2027-01-30",
    });

    expect(apiFetch).toHaveBeenCalledWith(
      "/admin/businesses/business-1/payments",
      {
        method: "POST",
        json: {
          amount: "1500.50",
          plan_name: "PRO",
          end_date: "2027-01-30",
        },
      },
    );
    expect(result).toEqual({ success: true });
  });

  it("loads payment history for superadmins", async () => {
    const { apiFetch } = await mocks();
    const payments = [
      {
        id: "payment-1",
        amount: "1500.50",
        currency: "ARS",
        plan_name: "PRO",
        period_end: "2027-01-30T23:59:59",
        method: null,
        reference: null,
        paid_at: "2026-12-30T12:00:00",
        recorded_by_id: "user-1",
        notes: null,
      },
    ];
    apiFetch.mockResolvedValue(payments);

    const { getBusinessPaymentsAction } = await import("@/actions/business");
    const result = await getBusinessPaymentsAction("business-1");

    expect(apiFetch).toHaveBeenCalledWith(
      "/admin/businesses/business-1/payments",
    );
    expect(result).toEqual({ success: true, data: payments });
  });
});
