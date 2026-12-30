export const formatPaymentDateTime = (value: string | null | undefined): string => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" });
};

export const formatPaymentEndDate = (value: string | null | undefined): string => {
  if (!value) return "Sin fecha de fin";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Sin fecha de fin";
  return date.toLocaleDateString("es-AR", { dateStyle: "medium" });
};

export const formatPaymentAmount = (value: string | number): string => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "$ —";
  return `$${amount.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const defaultPaymentEndDate = (): string => {
  const date = new Date();
  date.setDate(date.getDate() + 30);
  return date.toISOString().slice(0, 10);
};
