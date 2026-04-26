import { z } from 'zod';

export const confirmOperationSchema = {
  token: z.string().describe('Confirmation token received from a destructive operation'),
};
