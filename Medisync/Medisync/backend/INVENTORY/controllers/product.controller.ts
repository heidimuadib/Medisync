import { Request, Response } from 'express';
import * as ProductModel from '../models/inventoryProduct.model.js';
import { uploadSingleImage } from '../middleware/upload.middleware.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { io } from '../../src/server.js';

export const createProduct = async (req: Request, res: Response) => {
  try {
    // Handle image upload
    uploadSingleImage(req, res, async (err) => {
      if (err) {
        return res.status(400).json({ message: 'Image upload failed', error: err.message });
      }

      try {
        const productData = { ...req.body };

        // If image was uploaded, add the Cloudinary URL
        if (req.file) {
          // multer-storage-cloudinary usually puts the URL in path
          const file = req.file as any;
          productData.image_url = file.path || file.secure_url || file.url;
          console.log('Product Image Uploaded to Cloudinary:', {
            path: file.path,
            secure_url: file.secure_url,
            url: file.url,
            saved_url: productData.image_url
          });
        }

        const product = await ProductModel.createProduct(productData);
        console.log('Created product with image_url:', product.image_url);

        // Emit socket event for real-time product updates
        if (io) {
          io.emit('product:created', product);
          io.emit('inventory:updated', { type: 'product', action: 'create', data: product });
        }

        res.status(201).json(product);
      } catch (error: any) {
        res.status(400).json({ message: 'Failed to create product', error: error.message });
      }
    });
  } catch (error: any) {
    res.status(400).json({ message: 'Failed to create product', error: error.message });
  }
};

export const getProductById = async (req: Request, res: Response) => {
  try {
    const product = await ProductModel.getProductById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch product', error: error.message });
  }
};

export const listProducts = async (_req: Request, res: Response) => {
  try {
    const products = await ProductModel.listProducts();
    res.json(products);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch products', error: error.message });
  }
};

export const updateProduct = async (req: Request, res: Response) => {
  try {
    // Handle image upload
    uploadSingleImage(req, res, async (err) => {
      if (err) {
        return res.status(400).json({ message: 'Image upload failed', error: err.message });
      }

      try {
        const productData = { ...req.body };


        // If image was uploaded, add the Cloudinary URL
        if (req.file) {
          const file = req.file as any;
          productData.image_url = file.path || file.secure_url || file.url;
          console.log('Product Image Updated on Cloudinary:', {
            path: file.path,
            secure_url: file.secure_url,
            url: file.url,
            saved_url: productData.image_url
          });
        } else {
          // Preserve old image if not uploading a new one, but only if image_url is not present in the payload
          const existing = await ProductModel.getProductById(req.params.id);
          if (!('image_url' in productData) && existing && existing.image_url) {
            productData.image_url = existing.image_url;
          }
        }
        // Prevent overwriting with empty string
        if ('image_url' in productData && !productData.image_url) {
          delete productData.image_url;
        }

        const updated = await ProductModel.updateProduct(req.params.id, productData);
        if (!updated) return res.status(404).json({ message: 'Product not found or no changes' });

        // Emit socket event for real-time product updates
        if (io) {
          io.emit('product:updated', updated);
          io.emit('inventory:updated', { type: 'product', action: 'update', data: updated });
        }

        res.json(updated);
      } catch (error: any) {
        res.status(400).json({ message: 'Failed to update product', error: error.message });
      }
    });
  } catch (error: any) {
    res.status(400).json({ message: 'Failed to update product', error: error.message });
  }
};

export const deleteProduct = async (req: Request, res: Response) => {
  try {
    await ProductModel.deleteProduct(req.params.id);
    if (io) {
      io.emit('inventory:updated', { type: 'product', action: 'delete', id: req.params.id });
    }
    res.status(204).send();
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to delete product', error: error.message });
  }
};

export const deleteProductImage = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Get the current product to find the image file
    const product = await ProductModel.getProductById(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Note: Cloudinary deletion requires public_id, for now we just clear the DB record
    // We can extract public_id from URL if needed later

    // Update the product to remove the image_url
    const updated = await ProductModel.updateProduct(id, { image_url: null as any });
    if (!updated) {
      return res.status(500).json({ message: 'Failed to update product' });
    }

    // Emit socket event for real-time update
    if (io) {
      io.emit('product:updated', updated);
    }

    res.json({
      message: 'Product image deleted successfully',
      product: updated
    });
  } catch (error: any) {
    console.error('Error deleting product image:', error);
    res.status(500).json({ message: 'Failed to delete product image', error: error.message });
  }
};

export const toggleActive = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;

    if (is_active === undefined) {
      return res.status(400).json({ message: 'is_active is required' });
    }

    const updated = await ProductModel.updateProduct(id, { is_active });
    if (!updated) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Emit socket event for real-time update
    if (io) {
      io.emit('product:updated', updated);
    }

    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to toggle product status', error: error.message });
  }
};



