import { z } from 'zod';

export const myselfSchema = {
  expand: z.array(z.string()).optional().describe('Fields to expand (e.g. groups, applicationRoles)'),
};

export const serverInfoSchema = {};
