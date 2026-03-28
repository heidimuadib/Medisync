import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import { config } from './index.js';

// Configuration for Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Generic storage for Chat Images (also handles videos)
export const chatImagesStorage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: async (req, file) => {
        const isVideo = file.mimetype.startsWith('video/');
        return {
            folder: 'medisync/chat/media',
            resource_type: isVideo ? 'video' : 'image',
            allowed_formats: ['jpg', 'png', 'jpeg', 'gif', 'webp', 'mp4', 'mov', 'avi', 'webm', 'mpeg'],
            public_id: `chat-${Date.now()}-${Math.round(Math.random() * 1e9)}`,
        };
    },
});

// Storage for Chat Audio
export const chatAudioStorage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: async (req, file) => {
        return {
            folder: 'medisync/chat/audio',
            resource_type: 'video', // Cloudinary treats audio as 'video' resource type
            allowed_formats: ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'webm', 'mp4', 'mpeg', '3gp'],
            public_id: `audio-${Date.now()}-${Math.round(Math.random() * 1e9)}`,
        };
    },
});

// Storage for Files/Attachments
export const chatFilesStorage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: async (req, file) => {
        return {
            folder: 'medisync/chat/files',
            resource_type: 'raw',
            public_id: `file-${Date.now()}-${file.originalname.split('.')[0]}`,
        };
    },
});

// Storage for Avatars
export const avatarStorage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: async (req, file) => {
        return {
            folder: 'medisync/avatars',
            resource_type: 'image',
            transformation: [{ width: 500, height: 500, crop: 'limit' }],
            allowed_formats: ['jpg', 'png', 'jpeg', 'webp'],
            public_id: `avatar-${Date.now()}`,
        };
    },
});

// Storage for Inventory Product Images
export const productStorage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: async (req, file) => {
        return {
            folder: 'medisync/inventory/products',
            resource_type: 'image',
            transformation: [{ width: 1000, height: 1000, crop: 'limit' }],
            allowed_formats: ['jpg', 'png', 'jpeg', 'webp'],
            public_id: `product-${Date.now()}`,
        };
    },
});

// Storage for Medical Records (supports images and raw files like PDF)
export const medicalRecordStorage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: async (req, file) => {
        const isRaw = file.mimetype === 'application/pdf';
        return {
            folder: 'medisync/medical-records',
            resource_type: isRaw ? 'raw' : 'image',
            allowed_formats: ['jpg', 'png', 'jpeg', 'webp', 'pdf'],
            public_id: `mr-${Date.now()}-${file.originalname.split('.')[0].replace(/[^a-zA-Z0-9]/g, '_')}`,
        };
    },
});

export default cloudinary;
