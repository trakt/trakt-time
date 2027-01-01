import * as m from '$lib/paraglide/messages.js';
import { normalizeTranslationKey } from './normalizeTranslationKey.ts';

const JOB_MAP: Partial<Record<string, () => string>> = {
  director: m.translated_value_job_director,
  writer: m.translated_value_job_writer,
  creator: m.translated_value_job_creator,
  co_director: m.translated_value_job_co_director,
  series_director: m.translated_value_job_series_director,
  screenplay: m.translated_value_job_screenplay,
  story: m.translated_value_job_story,
  teleplay: m.translated_value_job_teleplay,
  novel: m.translated_value_job_novel,
  characters: m.translated_value_job_characters,
  assistant_director: m.translated_value_job_assistant_director,
  first_assistant_director: m.translated_value_job_first_assistant_director,
  second_assistant_director: m.translated_value_job_second_assistant_director,
  script_supervisor: m.translated_value_job_script_supervisor,
};

export function toTranslatedJob(job: string): string {
  return JOB_MAP[normalizeTranslationKey(job)]?.() ?? job;
}
