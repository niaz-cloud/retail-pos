import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../../components/common/PageHeader.jsx";
import { LoadingSpinner } from "../../components/common/LoadingSpinner.jsx";
import { ModuleStatus } from "../../components/common/ModuleStatus.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { api, resolveApiUrl } from "../../services/api.js";
import { getApiErrorMessage } from "../../utils/apiError.js";
import { formatCurrency } from "../../utils/format.js";
import { canAccess } from "../../utils/permissions.js";

export function ProductsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    name: "",
    sku: "",
    barcode: "",
    categoryId: "",
    brandId: "",
    purchasePrice: "",
    sellingPrice: "",
    reorderLevel: 0,
    imageUrl: "",
  });
  const [categoryForm, setCategoryForm] = useState({ name: "", description: "" });
  const [brandForm, setBrandForm] = useState({ name: "", description: "" });
  const [errorMessage, setErrorMessage] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const canManageProducts = canAccess(user, "products.manage");

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const response = await api.get("/products", { params: { limit: 50 } });
      return response.data.data;
    },
    retry: false,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const response = await api.get("/categories", { params: { limit: 100 } });
      return response.data.data;
    },
    retry: false,
  });

  const { data: brands = [] } = useQuery({
    queryKey: ["brands"],
    queryFn: async () => {
      const response = await api.get("/brands", { params: { limit: 100 } });
      return response.data.data;
    },
    retry: false,
  });

  const productMutation = useMutation({
    mutationFn: async (payload) => {
      const response = await api.post("/products", payload);
      return response.data.data;
    },
    onSuccess: () => {
      setForm({
        name: "",
        sku: "",
        barcode: "",
        categoryId: "",
        brandId: "",
        purchasePrice: "",
        sellingPrice: "",
        reorderLevel: 0,
        imageUrl: "",
      });
      setErrorMessage("");
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (error) => setErrorMessage(getApiErrorMessage(error, "Unable to save product.")),
  });

  const categoryMutation = useMutation({
    mutationFn: async (payload) => (await api.post("/categories", payload)).data.data,
    onSuccess: () => {
      setCategoryForm({ name: "", description: "" });
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });

  const brandMutation = useMutation({
    mutationFn: async (payload) => (await api.post("/brands", payload)).data.data,
    onSuccess: () => {
      setBrandForm({ name: "", description: "" });
      queryClient.invalidateQueries({ queryKey: ["brands"] });
    },
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    await productMutation.mutateAsync({
      ...form,
      purchasePrice: Number(form.purchasePrice),
      sellingPrice: Number(form.sellingPrice),
      reorderLevel: Number(form.reorderLevel),
      brandId: form.brandId || null,
      barcode: form.barcode || null,
      imageUrl: form.imageUrl || null,
    });
  };

  const handleProductImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      setUploadingImage(true);
      setErrorMessage("");
      const formData = new FormData();
      formData.append("file", file);
      const response = await api.post("/uploads/PRODUCT_IMAGE", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setForm((current) => ({ ...current, imageUrl: response.data.data.publicUrl }));
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Unable to upload the product image."));
    } finally {
      setUploadingImage(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (!products || !categories || !brands) {
    return <ModuleStatus title="Products unavailable" message="Product, category, or brand data could not be loaded from the backend." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        description="Catalog management for products, categories, brands, SKU setup, barcode support, pricing, and product media."
      />
      {!canManageProducts ? (
        <div className="rounded-3xl border border-blue-200 bg-blue-50 p-5 text-sm text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-100">
          You are in catalog view mode. This role can review product, brand, and category data, but only inventory admins can add or edit catalog records.
        </div>
      ) : null}
      <div className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
        {canManageProducts ? (
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70"
          >
            <h2 className="text-xl font-semibold">Add Product</h2>
            {[
              ["name", "Product name"],
              ["sku", "SKU"],
              ["barcode", "Barcode"],
              ["purchasePrice", "Purchase price"],
              ["sellingPrice", "Selling price"],
              ["reorderLevel", "Reorder level"],
            ].map(([field, label]) => (
              <input
                key={field}
                placeholder={label}
                value={form[field]}
                onChange={(event) => setForm((current) => ({ ...current, [field]: event.target.value }))}
                className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
              />
            ))}
            <select
              value={form.categoryId}
              onChange={(event) => setForm((current) => ({ ...current, categoryId: event.target.value }))}
              className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
            >
              <option value="">Select category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <select
              value={form.brandId}
              onChange={(event) => setForm((current) => ({ ...current, brandId: event.target.value }))}
              className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
            >
              <option value="">Select brand</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </select>
            <label className="block">
              <span className="mb-2 block text-sm font-medium">Product image</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleProductImageUpload}
                className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-950/50"
              />
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-300">
                {uploadingImage ? "Uploading and optimizing image..." : form.imageUrl ? "Image attached." : "PNG, JPG, or WebP up to the configured size limit."}
              </p>
            </label>
            <button
              type="submit"
              disabled={productMutation.isPending}
              className="w-full rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
            >
              Save Product
            </button>

            {errorMessage ? <p className="text-sm text-red-700 dark:text-red-300">{errorMessage}</p> : null}
          </form>
        ) : (
          <div className="space-y-6">
            <div className="rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70">
              <h2 className="text-xl font-semibold">Catalog Snapshot</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800">
                  <p className="text-sm text-slate-500 dark:text-slate-300">Products</p>
                  <p className="mt-2 text-2xl font-semibold">{products.length}</p>
                </div>
                <div className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800">
                  <p className="text-sm text-slate-500 dark:text-slate-300">Categories</p>
                  <p className="mt-2 text-2xl font-semibold">{categories.length}</p>
                </div>
                <div className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800">
                  <p className="text-sm text-slate-500 dark:text-slate-300">Brands</p>
                  <p className="mt-2 text-2xl font-semibold">{brands.length}</p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70">
              <h2 className="text-xl font-semibold">Category & Brand Reference</h2>
              <div className="mt-4 grid gap-6 lg:grid-cols-2">
                <div>
                  <p className="text-sm font-semibold text-slate-500 dark:text-slate-300">Categories</p>
                  <div className="mt-3 space-y-2">
                    {categories.map((category) => (
                      <div key={category.id} className="rounded-2xl border border-slate-200/70 px-4 py-3 dark:border-slate-800">
                        <p className="font-medium">{category.name}</p>
                        <p className="text-sm text-slate-500 dark:text-slate-300">{category.description || "No description"}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-500 dark:text-slate-300">Brands</p>
                  <div className="mt-3 space-y-2">
                    {brands.map((brand) => (
                      <div key={brand.id} className="rounded-2xl border border-slate-200/70 px-4 py-3 dark:border-slate-800">
                        <p className="font-medium">{brand.name}</p>
                        <p className="text-sm text-slate-500 dark:text-slate-300">{brand.description || "No description"}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-6">
          {canManageProducts ? (
            <div className="grid gap-6 lg:grid-cols-2">
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  categoryMutation.mutate(categoryForm);
                }}
                className="rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70"
              >
                <h2 className="text-xl font-semibold">Add Category</h2>
                <div className="mt-4 space-y-3">
                  <input
                    value={categoryForm.name}
                    onChange={(event) => setCategoryForm((current) => ({ ...current, name: event.target.value }))}
                    placeholder="Category name"
                    className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
                  />
                  <input
                    value={categoryForm.description}
                    onChange={(event) =>
                      setCategoryForm((current) => ({ ...current, description: event.target.value }))
                    }
                    placeholder="Description"
                    className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
                  />
                  <button className="w-full rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white dark:bg-slate-100 dark:text-slate-950">
                    Save Category
                  </button>
                </div>
              </form>

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  brandMutation.mutate(brandForm);
                }}
                className="rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70"
              >
                <h2 className="text-xl font-semibold">Add Brand</h2>
                <div className="mt-4 space-y-3">
                  <input
                    value={brandForm.name}
                    onChange={(event) => setBrandForm((current) => ({ ...current, name: event.target.value }))}
                    placeholder="Brand name"
                    className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
                  />
                  <input
                    value={brandForm.description}
                    onChange={(event) =>
                      setBrandForm((current) => ({ ...current, description: event.target.value }))
                    }
                    placeholder="Description"
                    className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
                  />
                  <button className="w-full rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white dark:bg-slate-100 dark:text-slate-950">
                    Save Brand
                  </button>
                </div>
              </form>
            </div>
          ) : null}

          <div className="rounded-3xl border border-white/40 bg-white/70 p-6 shadow-panel dark:border-slate-800 dark:bg-slate-900/70">
            <h2 className="text-xl font-semibold">Product List</h2>
            <div className="mt-4 space-y-3">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{product.name}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-300">
                        {product.category?.name} {product.brand?.name ? ` - ${product.brand.name}` : ""}
                      </p>
                    </div>
                    <span className="font-semibold">{formatCurrency(product.sellingPrice)}</span>
                  </div>
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="mt-3 h-24 w-full rounded-2xl object-cover"
                    />
                  ) : null}
                  <p className="mt-2 text-sm text-slate-500 dark:text-slate-300">
                    SKU: {product.sku} - Barcode: {product.barcode ?? "N/A"}
                  </p>
                  <div className="mt-3 flex gap-3">
                    <a
                      href={resolveApiUrl(`/products/${product.id}/barcode.png`)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-semibold text-amber-700 dark:text-amber-300"
                    >
                      View Barcode
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        window.open(
                          resolveApiUrl(`/products/${product.id}/barcode.png`),
                          "_blank",
                          "noopener,noreferrer",
                        )
                      }
                      className="text-sm font-semibold text-slate-700 dark:text-slate-200"
                    >
                      Print Label
                    </button>
                  </div>
                </div>
              ))}
              {products.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-300">
                  No products created yet.
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
