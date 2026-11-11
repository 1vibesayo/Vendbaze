
"use server";

import { createClient } from "../../../supabase/server";
import { revalidatePath } from "next/cache";

function createSlug(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70);
}

function safeFileName(fileName: string) {
  const name = fileName
    .replace(/\.[^/.]+$/, "")
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70);

  return name || "file";
}

function safeExtension(fileName: string) {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  return /^[a-z0-9]{1,10}$/.test(extension) ? extension : "file";
}

export async function duplicateProduct(productId: string) {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { success: false, error: "Your session has expired. Please sign in again." };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("selected_store_id")
    .eq("id", user.id)
    .single();

  if (profileError || !profile?.selected_store_id) {
    return { success: false, error: "No store is currently selected." };
  }

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id")
    .eq("id", profile.selected_store_id)
    .eq("merchant_id", user.id)
    .single();

  if (storeError || !store) {
    return { success: false, error: "Unable to find your selected store." };
  }

  const { data: original, error: productError } = await supabase
    .from("products")
    .select(
      "id, name, description, download_instructions, product_type, category_id, tags, price, sale_price, sku, stock_quantity, track_inventory, allow_backorders, weight, weight_unit, image_urls"
    )
    .eq("id", productId)
    .eq("store_id", store.id)
    .eq("merchant_id", user.id)
    .single();

  if (productError || !original) {
    return { success: false, error: "Product not found." };
  }

  const duplicateName = `${original.name} (Copy)`;
  const duplicateSlug = `${createSlug(duplicateName) || "product"}-${crypto.randomUUID().slice(0, 8)}`;

  const { data: duplicate, error: duplicateError } = await supabase
    .from("products")
    .insert({
      name: duplicateName,
      slug: duplicateSlug,
      description: original.description,
      download_instructions: original.download_instructions,
      product_type: original.product_type,
      category_id: original.category_id,
      tags: original.tags ?? [],
      price: original.price,
      sale_price: original.sale_price,
      sku: null,
      stock_quantity:
        original.product_type === "physical" && original.track_inventory
          ? 0
          : null,
      track_inventory: original.product_type === "physical"
        ? original.track_inventory
        : false,
      allow_backorders:
        original.product_type === "physical"
          ? original.allow_backorders
          : false,
      weight:
        original.product_type === "physical" ? original.weight : null,
      weight_unit: original.weight_unit,
      image_urls: original.image_urls ?? [],
      status: "draft",
      published_at: null,
      store_id: store.id,
      merchant_id: user.id,
    })
    .select("id")
    .single();

  if (duplicateError || !duplicate) {
    console.error("Product duplication failed:", duplicateError?.message);
    return { success: false, error: "Unable to duplicate this product." };
  }

  if (original.product_type === "digital") {
    const { data: files, error: filesError } = await supabase
      .from("product_digital_files")
      .select("file_name, storage_path, file_size, mime_type")
      .eq("product_id", productId)
      .eq("store_id", store.id);

    if (filesError) {
      await supabase
        .from("products")
        .delete()
        .eq("id", duplicate.id)
        .eq("store_id", store.id)
        .eq("merchant_id", user.id);

      return {
        success: false,
        error: "Unable to retrieve the original digital files.",
      };
    }

    const copiedPaths: string[] = [];

    for (const file of files ?? []) {
      const { data: downloadedFile, error: downloadError } =
        await supabase.storage
          .from("digital-product-files")
          .download(file.storage_path);

      if (downloadError || !downloadedFile) {
        await supabase.storage
          .from("digital-product-files")
          .remove(copiedPaths);

        await supabase
          .from("product_digital_files")
          .delete()
          .eq("product_id", duplicate.id)
          .eq("store_id", store.id);

        await supabase
          .from("products")
          .delete()
          .eq("id", duplicate.id)
          .eq("store_id", store.id)
          .eq("merchant_id", user.id);

        return {
          success: false,
          error: `Unable to copy "${file.file_name}".`,
        };
      }

      const extension = safeExtension(file.file_name);
      const newFileName = `${Date.now()}-${crypto.randomUUID()}-${safeFileName(file.file_name)}.${extension}`;
      const newPath = `${store.id}/${duplicate.id}/${newFileName}`;

      const { error: uploadError } = await supabase.storage
        .from("digital-product-files")
        .upload(newPath, downloadedFile, {
          contentType: file.mime_type,
          upsert: false,
        });

      if (uploadError) {
        await supabase.storage
          .from("digital-product-files")
          .remove(copiedPaths);

        await supabase
          .from("product_digital_files")
          .delete()
          .eq("product_id", duplicate.id)
          .eq("store_id", store.id);

        await supabase
          .from("products")
          .delete()
          .eq("id", duplicate.id)
          .eq("store_id", store.id)
          .eq("merchant_id", user.id);

        return {
          success: false,
          error: `Unable to upload the copied file "${file.file_name}".`,
        };
      }

      copiedPaths.push(newPath);

      const { error: recordError } = await supabase
        .from("product_digital_files")
        .insert({
          product_id: duplicate.id,
          store_id: store.id,
          file_name: file.file_name,
          storage_path: newPath,
          file_size: file.file_size,
          mime_type: file.mime_type,
        });

      if (recordError) {
        await supabase.storage
          .from("digital-product-files")
          .remove(copiedPaths);

        await supabase
          .from("product_digital_files")
          .delete()
          .eq("product_id", duplicate.id)
          .eq("store_id", store.id);

        await supabase
          .from("products")
          .delete()
          .eq("id", duplicate.id)
          .eq("store_id", store.id)
          .eq("merchant_id", user.id);

        console.error("Duplicated digital file record failed:", recordError.message);

        return {
          success: false,
          error: "Unable to save the duplicated digital files.",
        };
      }
    }
  }

  revalidatePath("/dashboard/products");

  return {
    success: true,
    productId: duplicate.id,
  };
}
