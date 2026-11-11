
"use server";

import { createClient } from "../../../supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

type ProductType = "physical" | "digital";
type ProductStatus = "draft" | "active" | "archived";

type ProductValues = {
  name: string;
  slug: string;
  description: string | null;
  download_instructions: string | null;
  product_type: ProductType;
  category_id: string | null;
  tags: string[];
  price: number;
  sale_price: number | null;
  sale_start_date: string | null;
  sale_end_date: string | null;
  minimum_order: number;
  maximum_order: number | null;
  sku: string | null;
  stock_quantity: number | null;
  track_inventory: boolean;
  allow_backorders: boolean;
  weight: number | null;
  weight_unit: "kg" | "g" | "lb" | "oz";
  status: ProductStatus;
};

type VariantInput = {
  id?: string;
  name: string;
  sku: string | null;
  price: number;
  sale_price: number | null;
  stock_quantity: number | null;
  track_inventory: boolean;
  options: Record<string, string>;
  sort_order: number;
};

const PRODUCT_IMAGE_MAX_SIZE = 5 * 1024 * 1024;
const DIGITAL_FILE_MAX_SIZE = 100 * 1024 * 1024;

const PRODUCT_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];

const DIGITAL_FILE_TYPES = [
  "application/pdf",
  "application/zip",
  "application/x-zip-compressed",
  "application/epub+zip",
  "audio/mpeg",
  "audio/mp4",
  "audio/wav",
  "audio/x-wav",
  "video/mp4",
  "video/webm",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
];

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function getNumber(formData: FormData, key: string) {
  const value = getText(formData, key);

  if (!value) return null;

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

function getBoolean(formData: FormData, key: string) {
  const value = getText(formData, key).toLowerCase();

  return value === "true" || value === "on" || value === "1";
}

function getFiles(formData: FormData, keys: string[]) {
  const files: File[] = [];

  for (const key of keys) {
    for (const value of formData.getAll(key)) {
      if (
        value instanceof File &&
        value.size > 0 &&
        value.name.trim() !== ""
      ) {
        files.push(value);
      }
    }
  }

  return files;
}

function safeExtension(fileName: string) {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";

  return /^[a-z0-9]{1,10}$/.test(extension)
    ? extension
    : "file";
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

function createSlug(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70);
}

function parseOptionalDate(value: string) {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error("invalid_sale_dates");
  }

  return date.toISOString();
}

function getProductValues(formData: FormData): ProductValues {
  const name = getText(formData, "name");
  const description = getText(formData, "description");
  const downloadInstructions = getText(
    formData,
    "download_instructions"
  );

  const productTypeValue = getText(formData, "product_type");
  const statusValue = getText(formData, "status");

  const productType: ProductType =
    productTypeValue === "digital" ? "digital" : "physical";

  const status: ProductStatus =
    statusValue === "active" || statusValue === "archived"
      ? statusValue
      : "draft";

  const price = getNumber(formData, "price");
  const salePrice = getNumber(formData, "sale_price");

  const categoryId = getText(formData, "category_id");
  const tagsValue = getText(formData, "tags");

  const tags = tagsValue
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 30);

  const trackInventory =
    productType === "physical" &&
    getBoolean(formData, "track_inventory");

  const allowBackorders =
    productType === "physical" &&
    getBoolean(formData, "allow_backorders");

  const stockQuantity =
    productType === "physical" && trackInventory
      ? getNumber(formData, "stock_quantity")
      : null;

  const weight =
    productType === "physical"
      ? getNumber(formData, "weight")
      : null;

  const weightUnitValue = getText(formData, "weight_unit");

  const weightUnit: ProductValues["weight_unit"] =
    weightUnitValue === "g" ||
    weightUnitValue === "lb" ||
    weightUnitValue === "oz"
      ? weightUnitValue
      : "kg";

  const sku = getText(formData, "sku");

  const minimumOrder =
    productType === "physical"
      ? getNumber(formData, "minimum_order") ?? 1
      : 1;

  const maximumOrder =
    productType === "physical"
      ? getNumber(formData, "maximum_order")
      : null;

  const saleStartDate = parseOptionalDate(
    getText(formData, "sale_start_date")
  );

  const saleEndDate = parseOptionalDate(
    getText(formData, "sale_end_date")
  );

  if (name.length < 2 || name.length > 150) {
    throw new Error("invalid_name");
  }

  if (price === null || price < 0) {
    throw new Error("invalid_price");
  }

  if (
    salePrice !== null &&
    (salePrice < 0 || salePrice >= price)
  ) {
    throw new Error("invalid_sale_price");
  }

  if (
    saleStartDate &&
    saleEndDate &&
    new Date(saleEndDate).getTime() <=
      new Date(saleStartDate).getTime()
  ) {
    throw new Error("invalid_sale_dates");
  }

  if (
    minimumOrder < 1 ||
    !Number.isInteger(minimumOrder)
  ) {
    throw new Error("invalid_minimum_order");
  }

  if (
    maximumOrder !== null &&
    (maximumOrder < minimumOrder ||
      !Number.isInteger(maximumOrder))
  ) {
    throw new Error("invalid_maximum_order");
  }

  if (
    trackInventory &&
    (stockQuantity === null ||
      stockQuantity < 0 ||
      !Number.isInteger(stockQuantity))
  ) {
    throw new Error("invalid_stock");
  }

  if (weight !== null && weight < 0) {
    throw new Error("invalid_weight");
  }

  return {
    name,
    slug: createSlug(getText(formData, "slug") || name),
    description: description || null,
    download_instructions:
      productType === "digital"
        ? downloadInstructions || null
        : null,
    product_type: productType,
    category_id: categoryId || null,
    tags,
    price,
    sale_price: salePrice,
    sale_start_date: saleStartDate,
    sale_end_date: saleEndDate,
    minimum_order: minimumOrder,
    maximum_order: maximumOrder,
    sku: productType === "physical" ? sku || null : null,
    stock_quantity: stockQuantity,
    track_inventory: trackInventory,
    allow_backorders: allowBackorders,
    weight,
    weight_unit: weightUnit,
    status,
  };
}

function parseVariants(formData: FormData): VariantInput[] {
  const raw = getText(formData, "variants");

  if (!raw) return [];

  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("invalid_variants");
  }

  if (!Array.isArray(parsed) || parsed.length > 100) {
    throw new Error("invalid_variants");
  }

  return parsed.map((item, index) => {
    if (!item || typeof item !== "object") {
      throw new Error("invalid_variants");
    }

    const variant = item as Record<string, unknown>;

    const name =
      typeof variant.name === "string"
        ? variant.name.trim()
        : "";

    const sku =
      typeof variant.sku === "string"
        ? variant.sku.trim()
        : "";

    const price =
      variant.price === "" ||
      variant.price === null ||
      variant.price === undefined
        ? NaN
        : Number(variant.price);

    const salePrice =
      variant.sale_price === "" ||
      variant.sale_price === null ||
      variant.sale_price === undefined
        ? null
        : Number(variant.sale_price);

    const stockQuantity =
      variant.stock_quantity === "" ||
      variant.stock_quantity === null ||
      variant.stock_quantity === undefined
        ? null
        : Number(variant.stock_quantity);

    const trackInventory =
      variant.track_inventory !== false;

    const id =
      typeof variant.id === "string" && variant.id.trim()
        ? variant.id.trim()
        : undefined;

    if (
      !name ||
      name.length > 150 ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      throw new Error("invalid_variants");
    }

    if (
      salePrice !== null &&
      (!Number.isFinite(salePrice) ||
        salePrice < 0 ||
        salePrice >= price)
    ) {
      throw new Error("invalid_variants");
    }

    if (
      trackInventory &&
      stockQuantity !== null &&
      (!Number.isInteger(stockQuantity) || stockQuantity < 0)
    ) {
      throw new Error("invalid_variants");
    }

    const options: Record<string, string> = {};

    if (
      variant.options &&
      typeof variant.options === "object" &&
      !Array.isArray(variant.options)
    ) {
      for (const [key, value] of Object.entries(
        variant.options as Record<string, unknown>
      )) {
        if (
          typeof value === "string" &&
          key.trim() &&
          value.trim()
        ) {
          options[key.trim().slice(0, 50)] = value.trim().slice(0, 100);
        }
      }
    }

    return {
      id,
      name,
      sku: sku || null,
      price,
      sale_price: salePrice,
      stock_quantity: trackInventory ? stockQuantity : null,
      track_inventory: trackInventory,
      options,
      sort_order: index,
    };
  });
}

function getProductError(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  return "unknown";
}

async function getMerchantAndStore() {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("selected_store_id")
    .eq("id", user.id)
    .single();

  if (profileError || !profile?.selected_store_id) {
    redirect("/dashboard");
  }

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id")
    .eq("id", profile.selected_store_id)
    .eq("merchant_id", user.id)
    .single();

  if (storeError || !store) {
    redirect("/dashboard");
  }

  return { supabase, user, store };
}

async function uploadProductImages(
  supabase: Awaited<ReturnType<typeof createClient>>,
  storeId: string,
  productId: string,
  files: File[]
) {
  const uploadedPaths: string[] = [];
  const publicUrls: string[] = [];

  for (const file of files) {
    if (!PRODUCT_IMAGE_TYPES.includes(file.type)) {
      throw new Error(
        `invalid_image_type:${file.name}:${file.type || "unknown"}`
      );
    }

    if (file.size > PRODUCT_IMAGE_MAX_SIZE) {
      throw new Error(`image_too_large:${file.name}`);
    }

    const extension = safeExtension(file.name);
    const fileName = `${Date.now()}-${crypto.randomUUID()}.${extension}`;
    const path = `${storeId}/${productId}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(path, file, {
        contentType: file.type,
        upsert: false,
        cacheControl: "3600",
      });

    if (uploadError) {
      console.error("Supabase product image upload failed:", {
        message: uploadError.message,
        name: uploadError.name,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        bucket: "product-images",
        path,
      });

      if (uploadedPaths.length) {
        const { error: cleanupError } = await supabase.storage
          .from("product-images")
          .remove(uploadedPaths);

        if (cleanupError) {
          console.error(
            "Product image cleanup failed:",
            cleanupError.message
          );
        }
      }

      throw new Error(`image_upload_failed:${uploadError.message}`);
    }

    uploadedPaths.push(path);

    const { data } = supabase.storage
      .from("product-images")
      .getPublicUrl(path);

    publicUrls.push(data.publicUrl);
  }

  return {
    paths: uploadedPaths,
    urls: publicUrls,
  };
}

async function uploadDigitalFiles(
  supabase: Awaited<ReturnType<typeof createClient>>,
  storeId: string,
  productId: string,
  files: File[]
) {
  const uploadedPaths: string[] = [];

  for (const file of files) {
    if (!DIGITAL_FILE_TYPES.includes(file.type)) {
      throw new Error("invalid_digital_file_type");
    }

    if (file.size > DIGITAL_FILE_MAX_SIZE) {
      throw new Error("digital_file_too_large");
    }

    const extension = safeExtension(file.name);

    const fileName = `${Date.now()}-${crypto.randomUUID()}-${safeFileName(
      file.name
    )}.${extension}`;

    const path = `${storeId}/${productId}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("digital-product-files")
      .upload(path, file, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("Supabase digital file upload failed:", {
        message: uploadError.message,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        path,
      });

      if (uploadedPaths.length) {
        await supabase.storage
          .from("digital-product-files")
          .remove(uploadedPaths);
      }

      throw new Error(`digital_upload_failed:${uploadError.message}`);
    }

    uploadedPaths.push(path);

    const { error: recordError } = await supabase
      .from("product_digital_files")
      .insert({
        product_id: productId,
        store_id: storeId,
        file_name: file.name,
        storage_path: path,
        file_size: file.size,
        mime_type: file.type,
      });

    if (recordError) {
      await supabase.storage
        .from("digital-product-files")
        .remove(uploadedPaths);

      await supabase
        .from("product_digital_files")
        .delete()
        .eq("product_id", productId)
        .in("storage_path", uploadedPaths);

      console.error(
        "Digital file metadata insert failed:",
        recordError.message
      );

      throw new Error(
        `digital_file_record_failed:${recordError.message}`
      );
    }
  }

  return uploadedPaths;
}

function getProductImageStoragePath(url: string) {
  try {
    const parsed = new URL(url);
    const marker = "/storage/v1/object/public/product-images/";
    const markerIndex = parsed.pathname.indexOf(marker);

    if (markerIndex === -1) return null;

    return decodeURIComponent(
      parsed.pathname.slice(markerIndex + marker.length)
    );
  } catch {
    return null;
  }
}

async function removeProductImages(
  supabase: Awaited<ReturnType<typeof createClient>>,
  urls: string[]
) {
  const paths = urls
    .map(getProductImageStoragePath)
    .filter((path): path is string => Boolean(path));

  if (!paths.length) return;

  const { error } = await supabase.storage
    .from("product-images")
    .remove(paths);

  if (error) {
    console.error("Product image cleanup failed:", error.message);
  }
}

async function saveProductVariants(
  supabase: Awaited<ReturnType<typeof createClient>>,
  productId: string,
  storeId: string,
  variants: VariantInput[]
) {
  const { data: currentVariants, error: currentError } = await supabase
    .from("product_variants")
    .select("id")
    .eq("product_id", productId)
    .eq("store_id", storeId);

  if (currentError) {
    console.error(
      "Could not load existing variants:",
      currentError.message
    );

    throw new Error("invalid_variants");
  }

  const currentIds = new Set(
    (currentVariants ?? []).map((variant) => variant.id)
  );

  for (const variant of variants) {
    if (variant.id && !currentIds.has(variant.id)) {
      throw new Error("invalid_variants");
    }
  }

  const rows = variants.map((variant) => ({
    ...(variant.id ? { id: variant.id } : {}),
    product_id: productId,
    store_id: storeId,
    name: variant.name,
    sku: variant.sku,
    price: variant.price,
    sale_price: variant.sale_price,
    stock_quantity: variant.stock_quantity,
    track_inventory: variant.track_inventory,
    options: variant.options,
    sort_order: variant.sort_order,
    updated_at: new Date().toISOString(),
  }));

  if (rows.length) {
    const { error: upsertError } = await supabase
      .from("product_variants")
      .upsert(rows, { onConflict: "id" });

    if (upsertError) {
      console.error(
        "Product variant save failed:",
        upsertError.message
      );

      throw new Error("invalid_variants");
    }
  }

  const retainedIds = new Set(
    variants
      .map((variant) => variant.id)
      .filter((id): id is string => Boolean(id))
  );

  const removedIds = [...currentIds].filter(
    (id) => !retainedIds.has(id)
  );

  if (removedIds.length) {
    const { error: deleteError } = await supabase
      .from("product_variants")
      .delete()
      .eq("product_id", productId)
      .eq("store_id", storeId)
      .in("id", removedIds);

    if (deleteError) {
      console.error(
        "Product variant removal failed:",
        deleteError.message
      );

      throw new Error("invalid_variants");
    }
  }
}

function productErrorRedirect(path: string, error: string): never {
  redirect(`${path}?error=${encodeURIComponent(error)}`);
}

export async function createProduct(formData: FormData) {
  const { supabase, user, store } = await getMerchantAndStore();

  let values: ProductValues;

  try {
    values = getProductValues(formData);
  } catch (error) {
    productErrorRedirect(
      "/dashboard/products/new",
      getProductError(error)
    );
  }

  const imageFiles = getFiles(formData, [
    "images",
    "product_images",
    "image_files",
  ]);

  const digitalFiles = getFiles(formData, [
    "digitalFiles",
    "digital_files",
    "files",
  ]);

  if (
    values.product_type === "digital" &&
    digitalFiles.length === 0
  ) {
    productErrorRedirect(
      "/dashboard/products/new",
      "digital_file_required"
    );
  }

  if (
    values.product_type === "physical" &&
    values.track_inventory &&
    values.stock_quantity === null
  ) {
    productErrorRedirect(
      "/dashboard/products/new",
      "invalid_stock"
    );
  }

  const { data: product, error: insertError } = await supabase
    .from("products")
    .insert({
      ...values,
      store_id: store.id,
      merchant_id: user.id,
      image_urls: [],
      published_at:
        values.status === "active"
          ? new Date().toISOString()
          : null,
    })
    .select("id")
    .single();

  if (insertError || !product) {
    console.error("Product creation failed:", insertError?.message);

    productErrorRedirect(
      "/dashboard/products/new",
      "create_failed"
    );
  }

  const uploadedImagePaths: string[] = [];

  try {
    if (imageFiles.length) {
      const uploadedImages = await uploadProductImages(
        supabase,
        store.id,
        product.id,
        imageFiles
      );

      uploadedImagePaths.push(...uploadedImages.paths);

      const { error: imageUpdateError } = await supabase
        .from("products")
        .update({
          image_urls: uploadedImages.urls,
        })
        .eq("id", product.id)
        .eq("store_id", store.id)
        .eq("merchant_id", user.id);

      if (imageUpdateError) {
        throw new Error(
          `image_save_failed:${imageUpdateError.message}`
        );
      }
    }

    if (values.product_type === "digital") {
      await uploadDigitalFiles(
        supabase,
        store.id,
        product.id,
        digitalFiles
      );
    }
  } catch (error) {
    console.error("Product upload failed:", error);

    if (uploadedImagePaths.length) {
      await supabase.storage
        .from("product-images")
        .remove(uploadedImagePaths);
    }

    await supabase
      .from("product_digital_files")
      .delete()
      .eq("product_id", product.id);

    await supabase
      .from("products")
      .delete()
      .eq("id", product.id)
      .eq("store_id", store.id)
      .eq("merchant_id", user.id);

    productErrorRedirect(
      "/dashboard/products/new",
      getProductError(error)
    );
  }

  revalidatePath("/dashboard/products");
  redirect("/dashboard/products?success=created");
}

export async function updateProduct(
  productId: string,
  formData: FormData
) {
  const { supabase, user, store } = await getMerchantAndStore();

  const editPath = `/dashboard/products/${productId}/edit`;

  let values: ProductValues;
  let variants: VariantInput[] = [];

  try {
    values = getProductValues(formData);

    if (formData.has("variants")) {
      variants = parseVariants(formData);
    }
  } catch (error) {
    productErrorRedirect(editPath, getProductError(error));
  }

  const { data: existing, error: existingError } = await supabase
    .from("products")
    .select("id, product_type, image_urls, published_at")
    .eq("id", productId)
    .eq("store_id", store.id)
    .eq("merchant_id", user.id)
    .single();

  if (existingError || !existing) {
    redirect("/dashboard/products");
  }

  const originalImageUrls =
    (existing.image_urls as string[] | null) ?? [];

  // Only allow URLs that already belong to this product.
  // This prevents a manipulated form from attaching arbitrary URLs.
  let retainedImageUrls = originalImageUrls;

  if (formData.has("image_urls")) {
    try {
      const parsedImages = JSON.parse(
        getText(formData, "image_urls")
      );

      if (!Array.isArray(parsedImages)) {
        throw new Error("invalid_images");
      }

      retainedImageUrls = parsedImages.filter(
        (url): url is string =>
          typeof url === "string" &&
          originalImageUrls.includes(url)
      );
    } catch {
      productErrorRedirect(editPath, "update_failed");
    }
  }

  const { data: currentDigitalFiles, error: digitalFilesError } =
    await supabase
      .from("product_digital_files")
      .select("id, storage_path")
      .eq("product_id", productId)
      .eq("store_id", store.id);

  if (digitalFilesError) {
    productErrorRedirect(editPath, "update_failed");
  }

  const imageFiles = getFiles(formData, [
    "images",
    "product_images",
    "image_files",
  ]);

  const newDigitalFiles = getFiles(formData, [
    "digitalFiles",
    "digital_files",
    "files",
  ]);

  const existingDigitalFileCount =
    currentDigitalFiles?.length ?? 0;

  if (
    values.product_type === "digital" &&
    existing.product_type === "physical" &&
    newDigitalFiles.length === 0
  ) {
    productErrorRedirect(editPath, "digital_file_required");
  }

  if (
    values.product_type === "digital" &&
    existing.product_type === "digital" &&
    existingDigitalFileCount === 0 &&
    newDigitalFiles.length === 0
  ) {
    productErrorRedirect(editPath, "digital_file_required");
  }

  const updatedSlug = `${
    values.slug || "product"
  }-${productId.slice(0, 6)}`;

  const publishedAt =
    values.status === "active"
      ? existing.published_at ?? new Date().toISOString()
      : null;

  const { error: updateError } = await supabase
    .from("products")
    .update({
      ...values,
      slug: updatedSlug,
      published_at: publishedAt,
    })
    .eq("id", productId)
    .eq("store_id", store.id)
    .eq("merchant_id", user.id);

  if (updateError) {
    console.error("Product update failed:", updateError.message);

    productErrorRedirect(editPath, "update_failed");
  }

  const uploadedImagePaths: string[] = [];

  try {
    let updatedImageUrls = [...retainedImageUrls];

    if (imageFiles.length) {
      const uploadedImages = await uploadProductImages(
        supabase,
        store.id,
        productId,
        imageFiles
      );

      uploadedImagePaths.push(...uploadedImages.paths);

      updatedImageUrls = [
        ...updatedImageUrls,
        ...uploadedImages.urls,
      ];
    }

    if (
      formData.has("image_urls") ||
      imageFiles.length > 0
    ) {
      const { error: imageUpdateError } = await supabase
        .from("products")
        .update({
          image_urls: updatedImageUrls,
        })
        .eq("id", productId)
        .eq("store_id", store.id)
        .eq("merchant_id", user.id);

      if (imageUpdateError) {
        throw new Error(
          `image_save_failed:${imageUpdateError.message}`
        );
      }
    }

    if (
      values.product_type === "digital" &&
      newDigitalFiles.length
    ) {
      await uploadDigitalFiles(
        supabase,
        store.id,
        productId,
        newDigitalFiles
      );
    }

    // The form always submits variants.
    // Only synchronize them when the field is present.
    if (formData.has("variants")) {
      await saveProductVariants(
        supabase,
        productId,
        store.id,
        variants
      );
    }

    // Remove storage files only after the new image list has saved.
    const removedImageUrls = originalImageUrls.filter(
      (url) => !retainedImageUrls.includes(url)
    );

    if (removedImageUrls.length) {
      await removeProductImages(supabase, removedImageUrls);
    }
  } catch (error) {
    console.error("Product file or variant update failed:", error);

    if (uploadedImagePaths.length) {
      await supabase.storage
        .from("product-images")
        .remove(uploadedImagePaths);
    }

    productErrorRedirect(
      editPath,
      getProductError(error)
    );
  }

  if (
    existing.product_type === "digital" &&
    values.product_type === "physical"
  ) {
    const paths = (currentDigitalFiles ?? []).map(
      (file) => file.storage_path
    );

    if (paths.length) {
      const { error: removeError } = await supabase.storage
        .from("digital-product-files")
        .remove(paths);

      if (removeError) {
        console.error(
          "Digital file cleanup failed:",
          removeError.message
        );
      }
    }

    const { error: deleteFilesError } = await supabase
      .from("product_digital_files")
      .delete()
      .eq("product_id", productId)
      .eq("store_id", store.id);

    if (deleteFilesError) {
      console.error(
        "Digital file records cleanup failed:",
        deleteFilesError.message
      );
    }
  }

  revalidatePath("/dashboard/products");
  revalidatePath(editPath);

  redirect("/dashboard/products?success=updated");
}

export async function deleteProduct(productId: string) {
  const { supabase, user, store } = await getMerchantAndStore();

  const { data: product, error: productError } = await supabase
    .from("products")
    .select("id, product_type, image_urls")
    .eq("id", productId)
    .eq("store_id", store.id)
    .eq("merchant_id", user.id)
    .single();

  if (productError || !product) {
    redirect("/dashboard/products?error=product_not_found");
  }

  const { data: digitalFiles, error: filesError } = await supabase
    .from("product_digital_files")
    .select("storage_path")
    .eq("product_id", productId)
    .eq("store_id", store.id);

  if (filesError) {
    redirect("/dashboard/products?error=delete_failed");
  }

  const digitalPaths = (digitalFiles ?? []).map(
    (file) => file.storage_path
  );

  if (digitalPaths.length) {
    const { error: removeError } = await supabase.storage
      .from("digital-product-files")
      .remove(digitalPaths);

    if (removeError) {
      console.error(
        "Digital file deletion failed:",
        removeError.message
      );

      redirect("/dashboard/products?error=delete_failed");
    }
  }

  const { error: deleteError } = await supabase
    .from("products")
    .delete()
    .eq("id", productId)
    .eq("store_id", store.id)
    .eq("merchant_id", user.id);

  if (deleteError) {
    console.error("Product deletion failed:", deleteError.message);

    redirect("/dashboard/products?error=delete_failed");
  }

  // The product row is deleted, so clean up its image storage objects.
  await removeProductImages(
    supabase,
    (product.image_urls as string[] | null) ?? []
  );

  revalidatePath("/dashboard/products");

  redirect("/dashboard/products?success=deleted");
}
