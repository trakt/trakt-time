import { toPathValue } from '$lib/requests/_internal/toPathValue.ts';
import { defineQuery } from '$lib/features/query/defineQuery.ts';
import { type ApiParams, rawApiFetch } from '$lib/requests/api.ts';
import { time } from '$lib/utils/timing/time.ts';
import { mapToSentimentAnalysis } from '../../_internal/mapToSentimentAnalysis.ts';
import { SentimentAnalysisSchema } from '../../models/SentimentAnalysis.ts';
import type { SentimentResponse } from '../../models/SentimentResponse.ts';

type ShowSentimentParams = { slug: string; enabled: boolean } & ApiParams;

const showSentimentRequest = async ({ fetch, slug }: ShowSentimentParams) => {
  const response = await rawApiFetch({
    fetch,
    path: `/v3/media/show/${toPathValue(slug)}/info/0/version/2`,
  });

  return response.ok
    ? {
        body: (await response.json()) as SentimentResponse,
        status: 200,
      }
    : { body: undefined, status: 200 };
};

export const showSentimentQuery = defineQuery({
  key: 'showSentiment:v2',
  invalidations: [],
  dependencies: (params) => [params.slug],
  request: showSentimentRequest,
  mapper: (response) => mapToSentimentAnalysis(response.body),
  schema: SentimentAnalysisSchema.nullish(),
  ttl: time.hours(3),
  enabled: (params) => params.enabled,
});
