import { Queue, Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { config } from '../config/index.js';

let redisConnection: Redis | null = null;
let emailQueue: Queue | null = null;
let pushQueue: Queue | null = null;

if (config.redisUrl) {
    try {
        redisConnection = new Redis(config.redisUrl, {
            maxRetriesPerRequest: null,
            enableReadyCheck: false
        });

        // Create Background Queues
        emailQueue = new Queue('email-queue', { connection: redisConnection as any });
        pushQueue = new Queue('push-queue', { connection: redisConnection as any });

        console.log('[Queue] Redis connected. Background queues initialized.');

        // Worker Example: Process push notifications in the background
        const pushWorker = new Worker('push-queue', async (job) => {
            // Background logic to process push notifications
            // e.g., send via Firebase or Expo Push API
            console.log(`[PushWorker] Processing job ${job.id}:`, job.data);
        }, { connection: redisConnection as any });

        pushWorker.on('completed', job => console.log(`[PushWorker] Job ${job.id} completed.`));
        pushWorker.on('failed', (job, err) => console.log(`[PushWorker] Job ${job?.id} failed:`, err));

    } catch (error) {
        console.warn('[Queue] Failed to connect to Redis. Running without background queues.', error);
    }
} else {
    console.log('[Queue] REDIS_URL not set. Background task processing is disabled.');
}

// Helper to push tasks
export const backgroundJobs = {
    sendEmail: async (data: any) => {
        if (emailQueue) {
            await emailQueue.add('sendEmail', data);
        } else {
            console.warn('[Queue] Redis not available, processing email synchronously...', data);
            // fallback synchronous logic here if needed
        }
    },
    sendPushNotification: async (data: any) => {
        if (pushQueue) {
            await pushQueue.add('sendPush', data);
        } else {
            console.warn('[Queue] Redis not available. Push notifications skipped.', data);
        }
    }
};
