import type { ReactNode } from "react";

export const instant = false;

export default function CreateDonationRequestLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}