"use server";

import { auth } from "../../auth";
import { revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { apiErrorMessage, apiFetch } from "@/lib/api/client";
import { registerPaymentSchema, type RegisterPaymentFormInput } from "@/schemas/payments";
import type { BusinessPaymentRecord } from "@/types/payments";

type ApiBusiness = {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  account_status: string;
  last_payment_date: string | null;
  cuit: string | null;
  razon_social: string | null;
  inicio_actividades: string | null;
  condicion_iva: string;
  address: string | null;
};

export const getBusinessBySlug = async (slug: string) => {
  try {
    const business = await apiFetch<ApiBusiness>(
      `/public/businesses/${encodeURIComponent(slug)}/lookup`,
    );
    return {
      id: business.id,
      name: business.name,
      slug: business.slug,
      logo: business.logo,
    };
  } catch (error) {
    console.error("Error fetching business by slug:", error);
    return null;
  }
};

export const getBusinessStatusAction = async () => {
  const session = await auth();
  if (!session?.user?.businessId) return null;

  try {
    const business = await apiFetch<ApiBusiness>("/businesses/me");

    if (business.account_status === "DESACTIVADO") {
      return {
        status: business.account_status,
        message:
          "Tu cuenta ha sido desactivada por falta de pago. Contacta al soporte.",
        shouldBlock: true,
        type: "error" as const,
      };
    }

    if (business.account_status === "MOROSO") {
      return {
        status: business.account_status,
        message:
          "Tu cuenta está marcada como morosa. Regularizá el pago para continuar operando.",
        shouldBlock: false,
        type: "error" as const,
      };
    }

    return {
      status: business.account_status,
      message: null,
      shouldBlock: false,
      type: "info" as const,
    };
  } catch (error) {
    console.error("Error checking business status:", error);
    return null;
  }
};

export const updateBusinessStatusAction = async (
  businessId: string,
  status: "ACTIVO" | "MOROSO" | "DESACTIVADO",
) => {
  const session = await auth();
  if (session?.user?.role !== "SUPER_ADMIN") return { error: "No autorizado" };

  try {
    await apiFetch(`/admin/businesses/${encodeURIComponent(businessId)}/status`, {
      method: "PATCH",
      json: { status },
    });
    revalidateTag(CACHE_TAGS.SUPERADMIN, "max");
    revalidateTag(CACHE_TAGS.BUSINESS, "max");
    return { success: true };
  } catch (error) {
    console.error("Error updating business status:", error);
    return { error: apiErrorMessage(error, "Error al actualizar estado") };
  }
};

export const registerPaymentAction = async (
  businessId: string,
  input: RegisterPaymentFormInput,
) => {
  const session = await auth();
  if (session?.user?.role !== "SUPER_ADMIN") return { error: "No autorizado" };
  const parsed = registerPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  try {
    await apiFetch(`/admin/businesses/${encodeURIComponent(businessId)}/payments`, {
      method: "POST",
      json: {
        amount: parsed.data.amount.replace(",", "."),
        plan_name: parsed.data.plan_name,
        end_date: parsed.data.end_date,
      },
    });
    revalidateTag(CACHE_TAGS.SUPERADMIN, "max");
    revalidateTag(CACHE_TAGS.BUSINESS, "max");
    return { success: true as const };
  } catch (error) {
    console.error("Error registering payment:", error);
    return { error: apiErrorMessage(error, "Error al registrar pago") };
  }
};

export const getBusinessPaymentsAction = async (businessId: string) => {
  const session = await auth();
  if (session?.user?.role !== "SUPER_ADMIN") return { error: "No autorizado" };

  try {
    const payments = await apiFetch<BusinessPaymentRecord[]>(
      `/admin/businesses/${encodeURIComponent(businessId)}/payments`,
    );
    return { success: true as const, data: payments };
  } catch (error) {
    console.error("Error fetching business payments:", error);
    return { error: apiErrorMessage(error, "No se pudieron cargar los pagos") };
  }
};

export const getBusinessBillingInfoAction = async () => {
  const session = await auth();
  if (!session?.user?.businessId) return null;

  try {
    const business = await apiFetch<ApiBusiness>("/businesses/me");
    return {
      cuit: business.cuit,
      razonSocial: business.razon_social,
      inicioActividades: business.inicio_actividades
        ? new Date(business.inicio_actividades)
        : null,
      condicionIva: business.condicion_iva,
      address: business.address,
    };
  } catch (error) {
    console.error("Error fetching business billing info:", error);
    return null;
  }
};
