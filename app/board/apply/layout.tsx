import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Apply for Board",
  description: "Apply to join the MTC executive board at Ohio State. Help lead community events, Luma Consulting projects, and shape Muslim representation in tech.",
};

export default function BoardApplyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
