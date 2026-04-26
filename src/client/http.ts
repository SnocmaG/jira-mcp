import axios, { type AxiosInstance } from 'axios';
import axiosRetry from 'axios-retry';
import Bottleneck from 'bottleneck';
import type { JiraConfig } from '../config/schema.js';
import { logger } from '../utils/logger.js';

export function createHttpClient(config: JiraConfig): AxiosInstance {
  const client = axios.create({
    baseURL: config.baseUrl,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    auth: {
      username: config.email,
      password: config.apiToken,
    },
    timeout: 30_000,
  });

  axiosRetry(client, {
    retries: 3,
    retryDelay: axiosRetry.exponentialDelay,
    retryCondition: (error) => {
      return axiosRetry.isNetworkOrIdempotentRequestError(error)
        || error.response?.status === 429;
    },
    onRetry: (count, error) => {
      logger.warn(`Retry #${count}`, { url: error.config?.url, status: error.response?.status });
    },
  });

  return client;
}

export function createLimiter(): Bottleneck {
  return new Bottleneck({
    maxConcurrent: 5,
    minTime: 100, // 10 req/s
  });
}
