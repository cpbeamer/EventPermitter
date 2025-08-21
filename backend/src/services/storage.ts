import * as Minio from 'minio';
import { config } from '../config';

let minioClient: Minio.Client;

export async function initializeStorage() {
  minioClient = new Minio.Client({
    endPoint: config.MINIO_ENDPOINT,
    port: config.MINIO_PORT,
    useSSL: config.MINIO_USE_SSL,
    accessKey: config.MINIO_ACCESS_KEY,
    secretKey: config.MINIO_SECRET_KEY
  });
  
  const bucketExists = await minioClient.bucketExists(config.MINIO_BUCKET);
  
  if (!bucketExists) {
    await minioClient.makeBucket(config.MINIO_BUCKET, 'us-east-1');
    console.log(`Bucket ${config.MINIO_BUCKET} created`);
  }
}

export async function uploadFile(key: string, buffer: Buffer): Promise<string> {
  await minioClient.putObject(
    config.MINIO_BUCKET,
    key,
    buffer,
    buffer.length
  );
  
  return `http://${config.MINIO_ENDPOINT}:${config.MINIO_PORT}/${config.MINIO_BUCKET}/${key}`;
}

export async function getFile(key: string): Promise<Buffer> {
  const stream = await minioClient.getObject(config.MINIO_BUCKET, key);
  const chunks: Buffer[] = [];
  
  return new Promise((resolve, reject) => {
    stream.on('data', (chunk) => chunks.push(chunk));
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', reject);
  });
}

export async function deleteFile(key: string): Promise<void> {
  await minioClient.removeObject(config.MINIO_BUCKET, key);
}

export async function getSignedUrl(key: string, expiry: number = 3600): Promise<string> {
  return minioClient.presignedGetObject(config.MINIO_BUCKET, key, expiry);
}