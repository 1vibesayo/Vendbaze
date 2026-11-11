import { redirect } from "next/navigation";
import { createClient } from "../../../../supabase/server";
import ProductForm from "../components/product-form";

type Props = {
  searchParams: Promise<{ error?: string }>;
};

export default async function NewProductPage({ searchParams }: Props) {
  const { error } = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("selected_store_id")
    .eq("id", user.id)
    .single();

  if (!profile?.selected_store_id) redirect("/dashboard");

  const { data: store } = await supabase
    .from("stores")
    .select("id")
    .eq("id", profile.selected_store_id)
    .eq("merchant_id", user.id)
    .single();

  if (!store) redirect("/dashboard");

  const { data: categories, error: categoriesError } = await supabase
    .from("product_categories")
    .select("id, name")
    .eq("store_id", store.id)
    .order("name", { ascending: true });

  if (categoriesError) {
    console.error("Product categories fetch failed:", categoriesError.message);
  }

  return (
    <div className="w-full"> 
      <ProductForm categories={categories ?? []} error={error} />
    </div>
  );
}
