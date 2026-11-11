
import { redirect } from "next/navigation";
import { createClient } from "../../../../../supabase/server";
import ProductEditForm from "../../components/product-edit-form";
import type {
  Product,
  ProductCategory,
  ProductDigitalFile,
  ProductVariant,
} from "../../../../../lib/products/types";

type EditPageProps = {
  params: Promise<{ productId: string }>;
  searchParams: Promise<{ error?: string }>;
};

function QueryError({
  title,
  message,
  details,
}: {
  title: string;
  message: string;
  details?: string | null;
}) {
  return (
    <main className="mx-auto w-full max-w-[1100px] px-4 py-8">
      <div className="rounded-xl border border-[#f2c7c0] bg-white p-6">
        <h1 className="text-[18px] font-semibold text-[#222222]">
          {title}
        </h1>

        <p className="mt-3 text-[14px] text-[#d04432]">
          {message}
        </p>

        {details && (
          <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-lg bg-[#f8f8f8] p-4 text-[13px] text-[#444444]">
            {details}
          </pre>
        )}
      </div>
    </main>
  );
}

export default async function EditProductPage({
  params,
  searchParams,
}: EditPageProps) {
  const { productId } = await params;
  const { error } = await searchParams;

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("selected_store_id")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Edit product profile query failed:", profileError);

    return (
      <QueryError
        title="Unable to load your store"
        message="We couldn't retrieve your merchant profile."
        details={profileError.message}
      />
    );
  }

  const storeId = profile?.selected_store_id;

  if (!storeId) {
    return (
      <main className="mx-auto w-full max-w-[1100px] px-4 py-8">
        <div className="rounded-xl border border-[#eeeeee] bg-white p-6">
          <h1 className="text-[18px] font-semibold text-[#222222]">
            No store selected
          </h1>
          <p className="mt-2 text-[13px] text-[#777777]">
            Select a store before editing a product.
          </p>
        </div>
      </main>
    );
  }

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id")
    .eq("id", storeId)
    .eq("merchant_id", user.id)
    .maybeSingle();

  if (storeError) {
    console.error("Edit product store query failed:", storeError);

    return (
      <QueryError
        title="Unable to load your store"
        message="There was a problem checking your selected store."
        details={storeError.message}
      />
    );
  }

  if (!store) {
    redirect("/dashboard");
  }

  const { data: productData, error: productError } = await supabase
    .from("products")
    .select(`
      id,
      store_id,
      merchant_id,
      name,
      slug,
      description,
      download_instructions,
      product_type,
      category_id,
      tags,
      price,
      sale_price,
      sale_start_date,
      sale_end_date,
      sku,
      stock_quantity,
      track_inventory,
      allow_backorders,
      minimum_order,
      maximum_order,
      weight,
      weight_unit,
      status,
      published_at,
      image_urls,
      created_at
    `)
    .eq("id", productId)
    .eq("store_id", store.id)
    .eq("merchant_id", user.id)
    .maybeSingle();

  if (productError) {
    console.error("Edit product query failed:", productError);

    return (
      <QueryError
        title="Unable to load this product"
        message="The product database query failed. The details below will help identify the issue."
        details={[
          `Error code: ${productError.code ?? "Not provided"}`,
          `Message: ${productError.message}`,
          `Details: ${productError.details ?? "None"}`,
          `Hint: ${productError.hint ?? "None"}`,
          `Product ID: ${productId}`,
          `Store ID: ${store.id}`,
        ].join("\n")}
      />
    );
  }

  if (!productData) {
    return (
      <QueryError
        title="Product not found"
        message="The database query succeeded, but no product matched this product ID, selected store, and merchant account."
        details={[
          `Product ID: ${productId}`,
          `Selected store ID: ${store.id}`,
          "Check that this product belongs to the currently selected store.",
        ].join("\n")}
      />
    );
  }

  const [
    { data: categories, error: categoriesError },
    { data: digitalFiles, error: digitalFilesError },
    { data: variants, error: variantsError },
  ] = await Promise.all([
    supabase
      .from("product_categories")
      .select("id, name")
      .eq("store_id", store.id)
      .order("name", { ascending: true }),

    supabase
      .from("product_digital_files")
      .select("id, file_name, file_size")
      .eq("product_id", productId)
      .eq("store_id", store.id)
      .order("created_at", { ascending: true }),

    supabase
      .from("product_variants")
      .select(`
        id,
        product_id,
        store_id,
        name,
        sku,
        price,
        sale_price,
        stock_quantity,
        track_inventory,
        options,
        sort_order,
        created_at,
        updated_at
      `)
      .eq("product_id", productId)
      .eq("store_id", store.id)
      .order("sort_order", { ascending: true }),
  ]);

  if (categoriesError) {
    console.error("Product categories query failed:", categoriesError);
  }

  if (digitalFilesError) {
    console.error("Digital files query failed:", digitalFilesError);
  }

  if (variantsError) {
    console.error("Product variants query failed:", variantsError);
  }

  return (
    <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      <ProductEditForm
        product={productData as Product}
        categories={(categories ?? []) as ProductCategory[]}
        digitalFiles={(digitalFiles ?? []) as ProductDigitalFile[]}
        variants={(variants ?? []) as ProductVariant[]}
        error={error}
      />
    </main>
  );
}
