import db from "./models/index.js";
export async function shopifyProducts(data, storeId) {
  // console.log("Inside shopify products:");
  const product = data;
  const createdAt = new Date();
  const publishedDate = product.published_at
    ? new Date(product.published_at).toISOString()
    : null;
  const title = product.title ? mysql_real_escape_string(product.title) : "";
  const bodyHtml = product.body_html
    ? mysql_real_escape_string(product.body_html)
    : "";

  try {
    // Fetch existing product
    const existingProduct = await db.Products.findOne({
      where: { store_id: storeId, product_id: product.id },
    });

    // console.log("existingProduct", existingProduct);

    if (existingProduct) {
      // Update product if it exists
      const updatedProduct = {
        title,
        description: bodyHtml,
        tags: product.tags,
        handle: product.handle,
        published_at: publishedDate,
        product_type: product.product_type,
        is_active: product.status == "active" ? "1" : "0",
        updated_at: createdAt,
      };
      await existingProduct.update(updatedProduct);
    } else {
      // Create new product
      // console.log("product.status", product.status);
      const createResponse = await db.Products.create({
        store_id: storeId,
        product_id: product.id,
        title,
        description: bodyHtml,
        tags: product.tags,
        handle: product.handle,
        published_at: publishedDate,
        product_type: product.product_type,
        is_active: product.status == "active" ? "1" : "0",
        is_delete: "0",
        created_at: createdAt,
        updated_at: createdAt,
      });
      // console.log("createResponse", createResponse);
    }

    // Handle images and variants after product update/creation
    await Promise.all([
      handleImages(data, storeId),
      handleVariants(data, storeId),
    ]);
  } catch (error) {
    console.error("Error in shopifyProducts:", error);
    throw error;
  }
}

async function handleImages(data, storeId) {
  try {
    // console.log("handle image");
    const product = await db.Products.findOne({
      where: { store_id: storeId, product_id: data.id },
    });

    if (product && data.images.length > 0) {
      // Get existing images
      const existingImages = await db.ProductImages.findAll({
        where: { store_id: storeId, product_id: product.id },
      });

      const newImages = data.images.map((img) => ({
        store_id: storeId,
        product_id: product.id,
        image_id: img.id,
        image_url: img.src,
      }));

      // Upsert new images
      await db.ProductImages.bulkCreate(newImages, {
        updateOnDuplicate: ["image_url"],
      });

      // Find and delete images not present in new data
      const imageIds = data.images.map((img) => img.id);
      const imagesToDelete = existingImages.filter(
        (img) => !imageIds.includes(Number(img.image_id))
      );

      if (imagesToDelete.length > 0) {
        await db.ProductImages.destroy({
          where: {
            id: imagesToDelete.map((img) => img.id),
          },
        });
      }
    }
  } catch (error) {
    throw error;
  }
}

async function handleVariants(data, storeId) {
  try {
    const product = await db.Products.findOne({
      where: { store_id: storeId, product_id: data.id },
    });

    if (!product) return;

    // Get existing variants
    const existingVariants = await db.ProductVariants.findAll({
      where: { store_id: storeId, product_id: product.id },
    });

    // Get image IDs for variants
    const imageIds = data.variants
      .filter((variant) => variant.image_id)
      .map((variant) => variant.image_id);

    const images = await db.ProductImages.findAll({
      where: {
        product_id: product.id,
        image_id: imageIds,
      },
    });

    const imageMap = new Map(images.map((image) => [image.image_id, image.id]));

    // Prepare new variants
    const newVariants = data.variants.map((variant) => {
      const imageId = variant.image_id ? imageMap.get(variant.image_id) : null;

      return {
        store_id: storeId,
        product_id: product.id,
        variant_id: variant.id,
        title: variant.title ? mysql_real_escape_string(variant.title) : "",
        sku: variant.sku,
        image_id: imageId,
        grams: variant.grams,
        price: variant.price,
        weight: variant.weight,
        barcode: variant.barcode,
        option_1: variant.options1 ? data.options[0].name : "",
        option_value_1: variant.option1
          ? mysql_real_escape_string(variant.option1)
          : "",
        option_2: variant.options2 ? data.options[1].name : "",
        option_value_2: variant.option2
          ? mysql_real_escape_string(variant.option2)
          : "",
        option_3: variant.options3 ? data.options[2].name : "",
        option_value_3: variant.option3
          ? mysql_real_escape_string(variant.option3)
          : "",
        position: variant.position,
        compared_at_price: variant.compare_at_price || "0.00",
        inventory_policy: variant.inventory_policy,
        inventory_quantity: variant.inventory_quantity,
        updated_at: new Date(),
      };
    });

    // Upsert variants
    await db.ProductVariants.bulkCreate(newVariants, {
      updateOnDuplicate: ["title", "price", "inventory_quantity", "updated_at"],
    });

    // Delete removed variants
    const variantIds = data.variants.map((v) => v.id);
    const variantsToDelete = existingVariants.filter(
      (variant) => !variantIds.includes(Number(variant.variant_id))
    );

    if (variantsToDelete.length > 0) {
      await db.ProductVariants.destroy({
        where: {
          id: variantsToDelete.map((variant) => variant.id),
        },
      });
    }
  } catch (error) {
    throw error;
  }
}

export async function deleteProduct(data, storeId) {
  try {
    const product = await db.Products.findOne({
      where: {
        store_id: storeId,
        product_id: data.id,
      },
    });

    if (product) {
      await db.Products.update(
        { is_active: "0", is_delete: "1" },
        {
          where: {
            store_id: storeId,
            product_id: data.id,
          },
        }
      );

      await db.ProductVariants.update(
        { is_delete: "1" },
        { where: { product_id: product.id } }
      );

      const offers = await db.Offers.findAll({
        where: {
          store_id: storeId,
          product_id: product.id,
          is_active: "1",
        },
      });

      for (let offer of offers) {
        // console.log("product delete for loop");
        await offer.destroy();
      }
    }
  } catch (error) {
    console.error("Error in deleteProduct:", error.message);
    throw error;
  }
}

function mysql_real_escape_string(str) {
  return str.replace(/[\0\x08\x09\x1a\n\r"'\\\%]/g, function (char) {
    switch (char) {
      case "\0":
        return "\\0";
      case "\x08":
        return "\\b";
      case "\x09":
        return "\\t";
      case "\x1a":
        return "\\z";
      case "\n":
        return "\\n";
      case "\r":
        return "\\r";
      case '"':
      case "'":
      case "\\":
      case "%":
        return "\\" + char;
    }
  });
}
