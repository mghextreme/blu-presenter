import { z } from 'zod';
import type { OptionalOrganization } from '@/components/app/organization-bar';

export const songSearchFormSchema = z.object({
  query: z.string(),
  languages: z.array(z.string()),
  tags: z.array(z.string()),
  organizations: z.array(z.custom<OptionalOrganization>()),
});

export type SongSearchFormValues = z.infer<typeof songSearchFormSchema>;
