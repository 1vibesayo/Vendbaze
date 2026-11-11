
import type { Metadata } from "next";
import CreateStoreForm from "./create-store-form";

export const metadata: Metadata = {
  title: "Create Storefront",
};

export default function CreateStorePage() {
  return <CreateStoreForm />;
}
