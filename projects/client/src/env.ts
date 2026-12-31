import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value: string | undefined) => value;

export const variables = defineEnvVars({
  TYPESENSE_CLIENT_KEY: { schema: optional },
  TYPESENSE_SERVER: { schema: optional },
});
