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

export const proxyMedicineImage = async (req: Request, res: Response) => {
  const { query } = req.query;
  if (!query) {
    return res.status(400).json({ message: 'Medicine name is required' });
  }

  try {
    // 1. Search for RxCUI using the drug name (NIH RxNav)
    const searchRes = await fetch(`https://rxnav.nlm.nih.gov/REST/approximateTerm.json?term=${encodeURIComponent(query as string)}&maxEntries=1`);
    const searchData: any = await searchRes.json();
    
    const rxcui = searchData?.approximateGroup?.candidate?.[0]?.rxcui;
    
    if (!rxcui) {
      return res.status(404).json({ message: 'Medicine not found in medical database (RxNorm)' });
    }

    // 2. Locate the DailyMed SPL (Structured Product Label) for this drug
    const splRes = await fetch(`https://dailymed.nlm.nih.gov/dailymed/services/v2/spls.json?rxcui=${rxcui}`);
    const splData: any = await splRes.json();
    
    const setId = splData?.data?.[0]?.setid;
    
    if (!setId) {
      return res.status(404).json({ message: 'Drug metadata found, but no Structured Product Label (SPL) exists' });
    }

    // 3. Fetch Media (Images) for the SPL Set ID
    const mediaRes = await fetch(`https://dailymed.nlm.nih.gov/dailymed/services/v2/spls/${setId}/media.json`);
    const mediaData: any = await mediaRes.json();
    
    const images = mediaData?.data?.filter((m: any) => m.mime_type.startsWith('image/')) || [];
    
    if (images.length > 0) {
      const bestImage = images.find((i: any) => i.name?.toLowerCase().includes('pill') || i.name?.toLowerCase().includes('clinical')) || images[0];
      
      if (bestImage.url) {
        return res.json({ imageUrl: bestImage.url });
      }
    }

    res.status(404).json({ message: 'Medicine identified, but no official pharmaceutical images were found' });
  } catch (error: any) {
    console.error('Error fetching drug image proxy:', error);
    res.status(500).json({ message: 'Failed to connect to NIH/DailyMed servers', error: error.message });
  }
};
