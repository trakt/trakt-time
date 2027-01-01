import * as m from '$lib/paraglide/messages.js';
import type { CrewPosition } from '$lib/requests/models/CrewPosition.ts';

const POSITION_MAP: Partial<Record<CrewPosition, () => string>> = {
  acting: m.translated_value_position_acting,
  self: m.translated_value_position_self,
  narrator: m.translated_value_position_narrator,
  production: m.translated_value_position_production,
  art: m.translated_value_position_art,
  crew: m.translated_value_position_crew,
  'costume & make-up': m.translated_value_position_costume___make_up,
  directing: m.translated_value_position_directing,
  writing: m.translated_value_position_writing,
  sound: m.translated_value_position_sound,
  camera: m.translated_value_position_camera,
  lighting: m.translated_value_position_lighting,
  'visual effects': m.translated_value_position_visual_effects,
  editing: m.translated_value_position_editing,
  creator: m.translated_value_position_creator,
  'created by': m.translated_value_position_creator,
};

export function toTranslatedPosition(position: CrewPosition): string {
  return POSITION_MAP[position]?.() ?? position;
}
