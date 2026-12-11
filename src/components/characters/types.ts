// Shared vocabulary for every mathshoes character (the frog and the
// Taiwan-native companions). Keep the API identical across characters so a
// page can swap the host of an activity without changing anything else.
//
// Moods describe what the character is doing in the learning moment, never a
// judgment of the child: no angry, sad, disappointed, scared or mocking faces.
//   default   — calm smile, talking or waiting
//   thinking  — eyes look up/aside, small mouth: "let me think"
//   hint      — eyes look down toward the math, mouth slightly open: "look here"
//   happy     — closed smiling eyes, open smile: a discovery, a finish
//   listening — attentive, sound arcs: read-aloud is playing
//   stuck     — puzzled, NOT upset: one eyebrow/eye tilt, wavy mouth ("hmm…")
//   breathe   — eyes closed, cheeks round, slow breath: calming before retrying
export type CharacterMood = 'default' | 'thinking' | 'hint' | 'happy' | 'listening' | 'stuck' | 'breathe';

/** Full-body poses. Characters without a body variant ignore `pose`. */
export type CharacterPose = 'stand' | 'wave' | 'jump' | 'point' | 'sit';

export const CHARACTER_MOODS: CharacterMood[] = ['default', 'thinking', 'hint', 'happy', 'listening', 'stuck', 'breathe'];
export const CHARACTER_POSES: CharacterPose[] = ['stand', 'wave', 'jump', 'point', 'sit'];

export interface CharacterProps {
  mood?: CharacterMood;
  /** draw the full body; omit for the head only (small places) */
  pose?: CharacterPose;
  /** rendered width in CSS px */
  size?: number;
  /** accessible name; omit when decorative next to visible text */
  title?: string;
  className?: string;
}
